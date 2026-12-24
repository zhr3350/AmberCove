import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PALETTES, TEX, windowMat, bulbMat, lampMat, mat, applySharedEmissives } from './palette.js';
import { box, cyl, sph, grp, mark, roundedRectShape, polyShape } from './helpers.js';
import { WORLD_CONFIG } from './world.js';
import { findCatalogItemBySceneType, getCatalogItem } from './registry.js';

/* ============================================================
 * 1. RENDERER / CAMERA / LIGHTS / SKY
 * ============================================================ */
let scene, camera, renderer, controls, composer = null, bloomPass = null, postReady = false;
let skyMat, waterMat, cloudMats = [];
let sunLight, hemiLight, ambientLight, fillLight = null, lighthouseRefs = null;
let gridHelper, axesHelper;
let currentPalette = 'sunset';
let elapsed = 0, lastFrame = 0, rafId = 0;

const actors = [];
const pickables = [];
const world = new THREE.Group();
const stage = document.getElementById('stage');
const view = { height: 24.0, width: 27.4, target: new THREE.Vector3(0.1, 1.2, 0.55), pos: new THREE.Vector3(18.2, 19.1, 25.2) };

function initRenderer() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.autoClear = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = PALETTES.sunset.exposure;
  stage.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(PALETTES.sunset.fogTint, PALETTES.sunset.fogNear, PALETTES.sunset.fogFar);
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
  camera.position.copy(view.pos);
  updateCameraFrustum();
  camera.lookAt(view.target);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(view.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.minPolarAngle = Math.PI * 0.16;
  controls.maxPolarAngle = Math.PI * 0.43;
  controls.minZoom = 0.72;
  controls.maxZoom = 2.25;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.7;
  controls.update();
  controls.saveState();

  initSky();
  initLights();
  initGridHelpers();
  scene.add(world);
}

function updateCameraFrustum() {
  const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  const h = Math.max(view.height, view.width / aspect);
  const w = h * aspect;
  camera.left = -w / 2; camera.right = w / 2; camera.top = h / 2; camera.bottom = -h / 2;
  camera.updateProjectionMatrix();
  if (skyMat) skyMat.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
}

function initSky() {
  skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: {
      uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() },
      uSkyStops: { value: new THREE.Vector3(0.80, 0.94, 1.03) },
      uSunUv: { value: new THREE.Vector2(0.79, 0.63) }, uSunGlow: { value: new THREE.Color() },
      uSunDisc: { value: new THREE.Color() }, uStars: { value: 0 }, uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vec3 dir = position;
        float dirLen = sqrt(max(dot(dir, dir), 0.0));
        vDir = dirLen > 1e-5 ? dir / max(dirLen, 1e-4) : vec3(0.0, 1.0, 0.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uTop, uMid, uHorizon, uBottom, uSunGlow, uSunDisc;
      uniform vec2 uSunUv, uResolution;
      uniform vec3 uSkyStops;
      uniform float uStars, uTime;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 uv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
        float v = uv.y;
        float hStop = clamp(uSkyStops.x, 0.06, 1.10);
        float mStop = clamp(uSkyStops.y, hStop + 0.02, 1.12);
        float tStop = clamp(uSkyStops.z, mStop + 0.02, 1.15);
        vec3 col = mix(uBottom, uHorizon, smoothstep(0.0, hStop, v));
        col = mix(col, uMid, smoothstep(hStop * 0.80, mStop, v));
        col = mix(col, uTop, smoothstep(mStop * 0.86, tStop, v));
        float band = sin(uv.x * 5.0 + uv.y * 8.0 + uTime * 0.03) * 0.012;
        col += band * vec3(1.0, 0.85, 0.7);
        vec2 sd = (uv - uSunUv) * vec2(max(uResolution.x, 1.0) / max(uResolution.y, 1.0), 1.0);
        float dist = sqrt(max(dot(sd, sd), 0.0));
        float glow = exp(-dist * 4.6) * 0.34 + exp(-dist * 12.0) * 0.2;
        col += uSunGlow * glow * 0.5;
        float disc = 1.0 - smoothstep(0.036, 0.046, dist);
        col = mix(col, uSunDisc, disc * 0.86);
        col += uSunDisc * (1.0 - smoothstep(0.05, 0.14, dist)) * 0.06;
        if (uStars > 0.01) {
          vec2 cell = floor(uv * vec2(92.0, 62.0));
          float rnd = hash(cell);
          vec2 f = fract(uv * vec2(92.0, 62.0)) - 0.5;
          float star = step(0.988, rnd) * (1.0 - smoothstep(0.02, 0.18, sqrt(max(dot(f, f), 0.0))));
          star *= 0.55 + 0.45 * sin(uTime * 1.6 + rnd * 80.0);
          col += vec3(0.85, 0.92, 1.0) * star * uStars * (1.0 - smoothstep(0.3, 0.72, v)) * 1.8;
        }
        col += (hash(gl_FragCoord.xy + fract(uTime) * 7.0) - 0.5) / 180.0;
        if (!(col.r == col.r && col.g == col.g && col.b == col.b)) col = vec3(0.0);
        col = clamp(col, vec3(0.0), vec3(10.0));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 20), skyMat);
  sky.name = 'sky-dome';
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  sky.castShadow = false;
  sky.receiveShadow = false;
  scene.add(sky);
}

function initLights() {
  hemiLight = new THREE.HemisphereLight('#789dff', '#6d5fa8', 1.28);
  hemiLight.name = 'hemi-fill';
  scene.add(hemiLight);

  ambientLight = new THREE.AmbientLight('#9cb8ff', 0.16);
  ambientLight.name = 'ambient-fill';
  scene.add(ambientLight);

  sunLight = new THREE.DirectionalLight('#ffd095', 3.35);
  sunLight.name = 'sun-key';
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -15; sunLight.shadow.camera.right = 15;
  sunLight.shadow.camera.top = 15; sunLight.shadow.camera.bottom = -13;
  sunLight.shadow.camera.near = 1; sunLight.shadow.camera.far = 55;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.035;
  sunLight.shadow.radius = 3.2;
  scene.add(sunLight);
  scene.add(sunLight.target);
  sunLight.target.position.set(0, 0.8, 0);

  // 背向冷调补光（不投影）：提亮 -Z 背面悬崖与岩壁的暗部
  fillLight = new THREE.DirectionalLight('#9fb6ff', 0.6);
  fillLight.name = 'back-cool-fill';
  fillLight.castShadow = false;
  fillLight.position.set(-10, 9, -16);
  fillLight.target.position.set(0, 1.5, 0.5);
  scene.add(fillLight);
  scene.add(fillLight.target);
}

function initGridHelpers() {
  gridHelper = new THREE.GridHelper(26, 26, 0xff5a3c, 0xffffff);
  gridHelper.position.y = 0.26;
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.42;
  gridHelper.visible = false;
  gridHelper.name = 'debug-grid';
  scene.add(gridHelper);

  axesHelper = new THREE.AxesHelper(4.5);
  axesHelper.position.set(-11.4, 0.27, 8.9);
  axesHelper.visible = false;
  axesHelper.name = 'debug-axes';
  scene.add(axesHelper);
}

/* ============================================================
 * 2. TERRAIN / CLIFF / QUAY / WATER
 * ============================================================ */
function extrudeUp(shape, depth, topY, mats, curveSegments = 12) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments });
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mats);
  m.position.y = topY - depth;
  m.receiveShadow = true; m.castShadow = Array.isArray(mats) ? false : true;
  return m;
}

function groundStrip(parent, ax, az, bx, bz, width, height, material, topY, name = '') {
  const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
  const m = box(parent, len, height, width, material, (ax + bx) / 2, topY - height / 2, (az + bz) / 2, name);
  m.rotation.y = -Math.atan2(dz, dx);
  m.castShadow = false;
  m.receiveShadow = true;
  return m;
}

function buildBaseIsland() {
  const I = WORLD_CONFIG.island;
  const g = grp(world, 'island-base');
  const hx = I.halfX, hz = I.halfZ;
  const layers = [
    { hx: hx - 0.35, hz: hz - 0.3, r: I.radius - 0.1, y0: -2.0, y1: -1.32, side: '#b09f8d', top: '#c2b29f' },
    { hx: hx - 0.12, hz: hz - 0.1, r: I.radius, y0: -1.36, y1: -0.68, side: '#8f7a66', top: '#9d8976' },
    { hx: hx, hz: hz, r: I.radius + 0.08, y0: -0.72, y1: 0.0, side: '#6c4f3d', top: '#1e5064' }
  ];
  layers.forEach((L, i) => {
    const s = roundedRectShape(L.hx * 2, L.hz * 2, L.r);
    const m = extrudeUp(s, L.y1 - L.y0, L.y1, [mat(L.top, { roughness: 0.88 }), mat(L.side, { roughness: 0.94 })], 14);
    m.name = `island-layer-${i + 1}`;
    m.castShadow = i === 2; m.receiveShadow = true;
    g.add(m);
  });
  const rimShape = roundedRectShape(hx * 2 + 0.08, hz * 2 + 0.08, I.radius + 0.08);
  const rimPts = rimShape.getPoints(48);
  const rimGeo = new THREE.BufferGeometry();
  const verts = [], idx = [];
  rimPts.forEach((p, i) => { verts.push(p.x, 0.07, -p.y, p.x * 0.992, 0.0, -p.y * 0.992); if (i < rimPts.length - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  rimGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); rimGeo.setIndex(idx); rimGeo.computeVertexNormals();
  const rim = new THREE.Mesh(rimGeo, mat('#d2b38b', { side: THREE.DoubleSide, roughness: 0.92 }));
  rim.name = 'island-sand-rim'; rim.receiveShadow = true; g.add(rim);
  return g;
}

function facetRock(parent, x, y, z, sx, sy, sz, color, ry = 0) {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), mat(color, { roughness: 0.96, flatShading: true }));
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(0.2, ry, 0.12);
  mark(m, true, true); m.name = 'facet-rock'; parent.add(m); return m;
}

function buildUpperPlateau() {
  const I = WORLD_CONFIG.island, top = I.upperY;
  const g = grp(world, 'upper-plateau');
  const shape = polyShape(I.plateau);
  const rock = extrudeUp(shape, 1.92, top - 0.62, [mat('#8e7d6b'), mat('#9c8a77', { roughness: 0.96 })]);
  rock.name = 'cliff-rock'; rock.castShadow = true; g.add(rock);
  const earth = extrudeUp(shape, 0.35, top - 0.27, [mat('#6c4f3d'), mat('#6c4f3d', { roughness: 0.95 })]);
  earth.name = 'cliff-earth'; earth.castShadow = true; g.add(earth);
  const grass = extrudeUp(shape, 0.275, top + 0.005, [mat('#61bf68', { roughness: 0.9 }), mat('#3e9d5c', { roughness: 0.9 })]);
  grass.name = 'cliff-grass-cap'; grass.castShadow = true; g.add(grass);

  const rocks = [
    [-9.9,1.05,-1.75,.62,.8,.55,'#a79682'],[-8.6,0.72,-0.65,.6,.75,.5,'#b4a28d'],[-7.0,0.88,-0.1,.58,.94,.58,'#9f8d79'],
    [-5.4,0.86,0.45,.62,.9,.56,'#b5a28b'],[-3.9,0.6,-0.4,.6,.68,.56,'#9e8b77'],[-2.1,0.72,-1.15,.58,.82,.5,'#b3a18b'],
    [-0.4,0.62,-1.68,.55,.7,.55,'#a08d78'],[0.9,0.72,-1.85,.6,.84,.52,'#b5a48e'],[2.3,0.82,-0.98,.62,.95,.55,'#9e8c78'],
    [6.35,0.9,-1.2,.72,1.02,.62,'#ad9b86'],[6.9,0.55,-2.15,.5,.68,.5,'#bca991'],[5.8,0.2,-0.72,.46,.42,.4,'#c0ae96'],
    [-10.25,0.5,-0.85,.55,.6,.45,'#a89681']
  ];
  rocks.forEach((r, i) => facetRock(g, r[0], r[1], r[2], r[3], r[4], r[5], r[6], i * 1.17));
  return g;
}

function buildPlaza() {
  const top = WORLD_CONFIG.island.upperY;
  const g = grp(world, 'upper-plaza');
  const streetMat = new THREE.MeshStandardMaterial({ map: TEX.cobble.clone(), color: '#dcd4c7', roughness: 0.86 });
  streetMat.map.repeat.set(5.2, 1.0); streetMat.map.needsUpdate = true;
  const street = box(g, 12.9, 0.075, 2.15, streetMat, -3.55, top + 0.035, -4.07, 'cobble-street');
  street.castShadow = false; street.receiveShadow = true;
  const pathMat = new THREE.MeshStandardMaterial({ map: TEX.cobble.clone(), color: '#d8cfc0', roughness: 0.88 });
  pathMat.map.repeat.set(2.4, 0.7); pathMat.map.needsUpdate = true;
  groundStrip(g, -9.55, -4.15, -8.72, -2.55, 1.55, 0.10, pathMat, top + 0.042, 'ramp-approach');
  groundStrip(g, -8.72, -2.55, -7.35, -1.45, 1.42, 0.10, pathMat, top + 0.042, 'ramp-top-landing');
  const laneMat = new THREE.MeshStandardMaterial({ map: TEX.cobble.clone(), color: '#d6cec1', roughness: 0.88 });
  laneMat.map.repeat.set(2.2, 0.6); laneMat.map.needsUpdate = true;
  // 楼梯顶部平台：顶面 2.674（顶级踏面 2.675 下方 1mm 防共面），承接楼梯与斜铺石砖
  const padMat = new THREE.MeshStandardMaterial({ map: TEX.cobble.clone(), color: '#d8d0c2', roughness: 0.88 });
  padMat.map.repeat.set(1.2, 0.85); padMat.map.needsUpdate = true;
  const landingPad = box(g, 1.72, 0.075, 1.205, padMat, 3.55, top + 0.0365, -2.02, 'stair-landing-pad');
  landingPad.castShadow = false; landingPad.receiveShadow = true;
  // 斜铺石砖收进平台下方 4mm，不与平台/踏步共面
  groundStrip(g, 2.2, -3.65, 3.55, -2.25, 1.42, 0.10, laneMat, top + 0.042, 'stair-landing');
  // 通往灯塔基座边缘的单条石板路（替代原先首尾重叠的 path-a / path-b）
  groundStrip(g, 3.95, -2.67, 4.81, -3.69, 1.12, 0.10, laneMat, top + 0.042, 'lighthouse-path');
  const curb = mat('#b9ae9d', { roughness: 0.92 });
  const streetCurb = box(g, 12.9, 0.16, 0.12, curb, -3.55, top - 0.06, -2.97, 'street-curb');
  streetCurb.castShadow = false; streetCurb.receiveShadow = true;
  const cobbleSlab = (w, d, cx, cz, rx, ry, tint) => {
    const m = new THREE.MeshStandardMaterial({ map: TEX.cobble.clone(), color: tint, roughness: 0.88 });
    m.map.repeat.set(rx, ry); m.map.needsUpdate = true;
    const slab = box(g, w, 0.10, d, m, cx, top + 0.002, cz, 'plaza-terrace');
    slab.castShadow = false; slab.receiveShadow = true;
    return slab;
  };
  cobbleSlab(6.85, 1.36, -0.95, -2.4, 3.1, 0.66, '#dcd2c2');
  cobbleSlab(1.70, 0.69, -3.35, -1.375, 0.85, 0.35, '#d8cebf');
  cobbleSlab(1.15, 0.18, -1.925, -1.63, 0.58, 0.11, '#d6ccbd');
  return g;
}

function buildQuay() {
  const I = WORLD_CONFIG.island;
  const g = grp(world, 'stone-quay');
  const qMat = new THREE.MeshStandardMaterial({ map: TEX.cobble.clone(), color: '#d7cec0', roughness: 0.9 });
  qMat.map.repeat.set(2.6, 1.5); qMat.map.needsUpdate = true;
  const q = box(g, 4.7, 0.42, 2.65, qMat, -5.5, I.lowerY - 0.21, 0.78, 'quay-slab');
  q.geometry.attributes.uv.needsUpdate = true;
  const wall = mat('#91806d', { roughness: 0.95 });
  box(g, 4.76, 0.34, 0.18, wall, -5.5, I.lowerY - 0.24, 2.12, 'quay-wall-front');
  box(g, 0.18, 0.34, 2.68, wall, -3.13, I.lowerY - 0.24, 0.78, 'quay-wall-right');
  const cap = mat('#c1b6a4', { roughness: 0.9 });
  for (let i = 0; i < 6; i++) box(g, 0.7, 0.12, 0.24, cap, -7.65 + i * 0.77, I.lowerY + 0.02, 2.16, `quay-cap-${i}`);
  facetRock(g, -7.55, 0.28, 2.0, 0.28, 0.34, 0.24, '#a99884', 0.7);
  facetRock(g, -3.3, 0.22, 1.75, 0.25, 0.3, 0.22, '#b3a18c', 1.4);
  return g;
}

function initWater() {
  const I = WORLD_CONFIG.island;
  const geo = new THREE.ShapeGeometry(roundedRectShape(I.halfX * 2 - 0.18, I.halfZ * 2 - 0.18, I.radius), 20);
  geo.rotateX(-Math.PI / 2);
  const shore = [];
  for (let i = 0; i < 8; i++) { const s = I.shoreCircles[i]; shore.push(s ? new THREE.Vector4(...s) : new THREE.Vector4(0, 0, 0, 0)); }
  waterMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      uTime: { value: 0 }, uDeep: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() },
      uGlintColor: { value: new THREE.Color() }, uFoam: { value: new THREE.Color() },
      uGlint: { value: 1 }, uBay: { value: new THREE.Vector4(I.bayCenter[0], I.bayCenter[1], I.bayRadii[0], I.bayRadii[1]) },
      uShore: { value: shore }
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime, uGlint;
      uniform vec3 uDeep, uShallow, uGlintColor, uFoam;
      uniform vec4 uBay;
      uniform vec4 uShore[8];
      varying vec3 vWorld;
      float safeAtan(float y, float x) {
        return (abs(x) + abs(y) > 1e-5) ? atan(y, x) : 0.0;
      }
      void main() {
        vec2 w = vWorld.xz;
        vec2 bayRadii = max(abs(uBay.zw), vec2(1e-4));
        vec2 p = (w - uBay.xy) / bayRadii;
        float d = sqrt(max(dot(p, p), 0.0));
        float ang = safeAtan(p.y, p.x);
        float edgeWave = sin(ang * 17.0 + uTime * 0.55) * 0.018 + sin(ang * 9.0 - uTime * 0.36) * 0.024;
        float dm = d + edgeWave;
        float shallow = 1.0 - smoothstep(0.18, 1.04, dm);
        float shoreLight = 1.0 - smoothstep(0.72, 1.18, dm);
        vec3 col = mix(uDeep, uShallow, clamp(shallow * 0.94 + shoreLight * 0.08, 0.0, 1.0));
        col += vec3(0.0, 0.16, 0.18) * pow(max(shallow, 0.0001), 2.2);
        col *= 0.84 + 0.16 * (1.0 - smoothstep(0.62, 1.25, d));
        float rip = sin(dm * 30.0 - uTime * 0.95 + sin(ang * 5.0 + uTime * 0.22) * 2.4);
        col += vec3(0.14, 0.46, 0.44) * (rip * 0.5 + 0.5) * 0.045 * (0.3 + 0.7 * shallow);
        float c1 = sin(w.x * 1.2 + uTime * 0.5 + sin(w.y * 0.9 - uTime * 0.3) * 1.8);
        float c2 = sin(w.y * 1.45 - uTime * 0.42 + sin(w.x * 1.1 + uTime * 0.28) * 1.7);
        float c3 = sin((w.x + w.y) * 1.25 + uTime * 0.35);
        float caustBase = clamp((c1 + c2 + c3) * 0.17 + 0.5, 0.0, 1.0);
        float caust = pow(max(caustBase, 0.0001), 4.2);
        float p1 = w.x * 9.6 + w.y * 3.0 + uTime * 1.55 + sin(w.y * 2.6 + uTime * 0.5) * 2.4;
        float p2 = w.y * 11.0 - w.x * 2.8 - uTime * 1.28 + sin(w.x * 2.9 - uTime * 0.6) * 2.2;
        float p3 = w.x * 6.2 - w.y * 7.4 + uTime * 1.05 + 2.1 + sin(w.y * 3.4 + uTime * 0.4) * 1.8;
        float p4 = w.y * 5.4 + w.x * 8.2 - uTime * 0.9 + sin(w.x * 2.2 - uTime * 0.45) * 1.9;
        float env = smoothstep(0.18, 0.82, sin(w.x * 0.95 + w.y * 0.72 + uTime * 0.24 + 1.4) * 0.5 + 0.5);
        float spark = pow(max(sin(p1) * sin(p2), 0.0001), 24.0) * 1.0 + pow(max(sin(p3) * sin(p4), 0.0001), 28.0) * 0.85;
        spark *= 0.3 + 0.7 * env;
        float region = (0.1 + 0.9 * (1.0 - smoothstep(0.25, 1.08, d))) * (0.35 + 0.65 * shallow);
        col += uGlintColor * (caust * 0.09 + spark * 2.85) * uGlint * region;
        float ring = abs(dm - 1.0);
        float scallop = 0.5 + 0.5 * sin(ang * 23.0 + uTime * 0.9);
        float foam = (1.0 - smoothstep(0.006, 0.060, ring)) * (0.34 + 0.44 * scallop);
        float ring2 = abs(dm - 1.072 - 0.012 * sin(ang * 11.0 - uTime * 0.6));
        foam += (1.0 - smoothstep(0.003, 0.034, ring2)) * 0.26 * (0.45 + 0.55 * scallop);
        for (int i = 0; i < 8; i++) {
          vec4 s = uShore[i];
          if (s.w > 0.0) {
            vec2 q = w - s.xy;
            float dd = sqrt(max(dot(q, q), 0.0)) - s.z;
            float aa = safeAtan(q.y, q.x);
            float wave = sin(aa * 5.0 + uTime * 1.25) * 0.034;
            float lapping = 0.5 + 0.5 * sin(aa * 9.0 - uTime * 1.1);
            float f = (1.0 - smoothstep(0.012, 0.095, abs(dd - wave))) * s.w * (0.34 + 0.34 * lapping);
            foam = max(foam, f);
          }
        }
        col = mix(col, uFoam, clamp(foam, 0.0, 1.0) * 0.68);
        if (!(col.r == col.r && col.g == col.g && col.b == col.b)) col = vec3(0.0);
        col = clamp(col, vec3(0.0), vec3(10.0));
        gl_FragColor = vec4(col, 0.90);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const water = new THREE.Mesh(geo, waterMat);
  water.name = 'bay-water';
  water.position.y = I.waterY;
  water.renderOrder = 2;
  world.add(water);
}

/* ============================================================
 * 3. 通过统一资产目录实例化主岛物品
 * ============================================================ */
function createEntry(entry) {
  const item = findCatalogItemBySceneType(entry.type);
  if (!item) { console.warn(`[HarborTown] 未注册的类型: ${entry.type}`); return null; }
  const asset = item.builder(entry.args || {}, entry);
  if (!asset || !asset.group) return null;
  const obj = asset.group;
  obj.name = entry.name;
  obj.userData.pickName = entry.name;
  obj.userData.configType = entry.type;
  obj.userData.asset = asset;
  const p = entry.pos || [0, 0, 0];
  const rot = entry.rot || 0;
  const off = asset.placementOffset || [0, 0, 0];
  // normalizeAsset 会把物品居中/落地并旋转正面，这里按原世界位姿还原
  const cos = Math.cos(rot), sin = Math.sin(rot);
  obj.position.set(p[0] + off[0] * cos + off[2] * sin, p[1] + off[1], p[2] - off[0] * sin + off[2] * cos);
  obj.rotation.y = rot + (asset.placementRot || 0);
  obj.userData.baseY = obj.position.y;
  obj.userData.phase = Math.abs(p[0]) * 1.3 + p[2];
  // 主岛按需隐藏多余装饰（不影响管理台单品造型）
  if (entry.type === 'ice-cream' && entry.args && entry.args.hideUmbrella) {
    obj.traverse(o => { if (o.isMesh && /^umbrella-/.test(o.name)) o.visible = false; });
  }
  world.add(obj);
  pickables.push(obj);

  if (asset.refs && asset.refs.lighthouse) lighthouseRefs = asset.refs.lighthouse;

  if (asset.update && !asset.worldDriven) actors.push({ type: 'local', asset });
  if (entry.type === 'sailboat' || entry.type === 'tugboat') {
    const path = entry.args && entry.args.path || {};
    let curve = null;
    if (Array.isArray(path.points) && path.points.length >= 4) {
      curve = new THREE.CatmullRomCurve3(path.points.map(pt => new THREE.Vector3(pt[0], 0, pt[1])), true, 'catmullrom', 0.5);
    }
    actors.push({
      type: 'boat', kind: entry.type === 'tugboat' ? 'tug' : 'sail', obj, body: asset.refs.body,
      path, curve, duration: path.duration || 26, phase: path.phase || 0, funnelLocal: asset.refs.funnelLocal
    });
  } else if (entry.type === 'gull') {
    actors.push({ type: 'gull', obj, bank: asset.refs.bank, wingL: asset.refs.wingL, wingR: asset.refs.wingR, args: entry.args });
  } else if (entry.type === 'truck') {
    const route = (entry.args && entry.args.route) || {};
    const pts = Array.isArray(route.points) ? route.points : [];
    const ty = route.y ?? p[1];
    const curve = pts.length >= 2
      ? new THREE.CatmullRomCurve3(pts.map(pt => new THREE.Vector3(pt[0], ty, pt[1])), false, 'catmullrom', 0.5)
      : new THREE.CatmullRomCurve3([new THREE.Vector3(p[0], ty, p[2])], false, 'catmullrom', 0.5);
    const startTan = curve.getTangentAt(0.02);
    actors.push({
      type: 'truck', obj, curve, y: ty, speed: route.speed ?? 0.62, turnDur: route.turnDur ?? 1.8,
      u: 0.18, dir: 1, yaw: Math.atan2(startTan.x, startTan.z), turn: 0, fromYaw: 0, toYaw: 0
    });
  }
  const smokeAnchors = asset.smokeAnchors || obj.userData.smokeAnchors || [];
  smokeAnchors.forEach((local, i) => actors.push({
    type: 'smoke', anchor: obj,
    local: local.isVector3 ? local.clone() : new THREE.Vector3(local.x, local.y, local.z),
    phase: i * 1.7 + Math.abs(p[0]) * 0.31
  }));
  return obj;
}

/* 角色按 catalog id 直接取 builder（角色无 sceneType）；位置按归一化后的中心/落地坐标直接摆放 */
function createCharacterEntry(entry) {
  const item = getCatalogItem(entry.id);
  if (!item || typeof item.builder !== 'function') { console.warn(`[HarborTown] 未注册的角色: ${entry.id}`); return null; }
  const asset = item.builder(entry.args || {}, entry);
  if (!asset || !asset.group) return null;
  const obj = asset.group;
  obj.name = entry.name || entry.id;
  obj.userData.pickName = obj.name;
  obj.userData.configType = 'character';
  obj.userData.asset = asset;
  const p = entry.pos || [0, 0, 0], rot = entry.rot || 0;
  obj.position.set(p[0], p[1], p[2]);
  obj.rotation.y = rot;
  obj.userData.baseY = p[1];
  obj.userData.phase = Math.abs(p[0]) * 1.3 + p[2];
  world.add(obj);
  pickables.push(obj);
  if (asset.update && !asset.worldDriven) actors.push({ type: 'local', asset });
  actors.push({ type: 'character', obj, baseRot: rot, phase: Math.abs(p[0]) * 0.73 + p[2] * 0.41 });
  return obj;
}

/* ============================================================
 * 4. CLOUDS（同样走资产目录的 cloud builder）/ PARTICLE POOLS
 * ============================================================ */
const cloudEntries = [];
let cloudBaseCamAz = 0;
const CLOUD_VIEW_LAYOUT = [
  { right: -2.6, up: 6.90, depth: 24.0, scale: 1.12, seed: 11, warm: 1.00, flat: 0.98 },
  { right: 5.7, up: 6.10, depth: 22.0, scale: 1.32, seed: 23, warm: 0.96, flat: 0.98 },
  { right: 10.8, up: 7.05, depth: 26.0, scale: 1.02, seed: 37, warm: 0.92, flat: 0.98 }
];
function buildClouds() {
  const item = findCatalogItemBySceneType('cloud');
  if (!item) return;
  camera.updateMatrixWorld(true);
  const back0 = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2);
  cloudBaseCamAz = Math.atan2(back0.x, back0.z);
  CLOUD_VIEW_LAYOUT.forEach((c, ci) => {
    const asset = item.builder({ seed: c.seed, scale: c.scale, warm: c.warm, flat: c.flat }, { name: `cloud-${ci + 1}` });
    const g = asset.group;
    const yawOffset = (ci - 1) * 0.045;
    g.name = `cumulus-cloud-${ci + 1}`;
    g.rotation.y = cloudBaseCamAz + yawOffset;
    cloudMats.push(asset.refs.cloudMat);
    cloudEntries.push({
      group: g,
      right: c.right,
      up: c.up,
      depth: c.depth,
      relRot: yawOffset,
      scale: c.scale,
      phase: ci * 1.37
    });
    g.userData.pickName = `cloud-${ci + 1}`; g.userData.configType = 'cloud';
    pickables.push(g);
    scene.add(g);
  });
  updateClouds(0);
}
// 云团锚定在相机空间中（位于岛体后方深度）：任意水平/垂直旋转都保持天空构图且绝不低于岛体前景遮挡
const _cldRight = new THREE.Vector3(), _cldUp = new THREE.Vector3(), _cldBack = new THREE.Vector3();
function updateClouds(time) {
  if (!cloudEntries.length) return;
  camera.updateMatrixWorld();
  _cldRight.setFromMatrixColumn(camera.matrixWorld, 0);
  _cldUp.setFromMatrixColumn(camera.matrixWorld, 1);
  _cldBack.setFromMatrixColumn(camera.matrixWorld, 2);
  const camAz = Math.atan2(_cldBack.x, _cldBack.z);
  const t = controls.target;
  for (const c of cloudEntries) {
    const drift = Math.sin(time * 0.17 + c.phase * 0.6) * 0.10 * c.scale;
    const bob = Math.sin(time * 0.45 + c.phase) * 0.06 * c.scale;
    c.group.position.copy(t)
      .addScaledVector(_cldRight, c.right + drift)
      .addScaledVector(_cldUp, c.up + bob)
      .addScaledVector(_cldBack, -c.depth);
    c.group.rotation.y = camAz + c.relRot + Math.sin(time * 0.22 + c.phase) * 0.035;
  }
}

const particlePools = {};
function createSpritePool(kind, texture, count, color = '#ffffff', additive = false) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.SpriteMaterial({ map: texture, color, transparent: true, opacity: 0, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    const s = new THREE.Sprite(m);
    s.visible = false; s.renderOrder = 8; s.name = `${kind}-${i}`;
    scene.add(s);
    list.push({ sprite: s, active: false, age: 0, life: 1, startSize: 1, endSize: 1, peak: 1, vel: new THREE.Vector3(), grow: 1, spin: 0, drag: 0, fadePow: 1 });
  }
  particlePools[kind] = list;
  return list;
}
function initParticlePools() {
  createSpritePool('smoke', TEX.smoke, 40, '#fffaf4');
  createSpritePool('ring', TEX.ring, 34, '#fffdf8');
  createSpritePool('wake', TEX.softDot, 76, '#fffdf4');
}
function spawnParticle(kind, pos, cfg) {
  const pool = particlePools[kind];
  const p = pool.find(q => !q.active);
  if (!p) return null;
  p.active = true; p.age = 0; p.life = cfg.life * (0.85 + Math.random() * 0.3);
  p.startSize = cfg.startSize; p.endSize = cfg.endSize; p.peak = cfg.peak;
  p.vel.copy(cfg.vel); p.grow = cfg.grow ?? 0; p.spin = cfg.spin ?? 0; p.drag = cfg.drag ?? 0; p.fadePow = cfg.fadePow ?? 1;
  p.baseOpacity = cfg.peak;
  p.sprite.position.copy(pos);
  p.sprite.visible = true;
  p.sprite.material.rotation = cfg.rotation ?? Math.random() * Math.PI * 2;
  p.sprite.scale.setScalar(cfg.startSize);
  p.sprite.material.opacity = cfg.peak;
  p.color = cfg.color || null;
  if (p.color) p.sprite.material.color.set(p.color);
  return p;
}
function updateSpritePools(dt) {
  for (const kind in particlePools) {
    for (const p of particlePools[kind]) {
      if (!p.active) continue;
      p.age += dt;
      const t = p.age / p.life;
      if (t >= 1) { p.active = false; p.sprite.visible = false; continue; }
      p.vel.y += p.grow * dt;
      if (p.drag > 0) p.vel.multiplyScalar(Math.max(0, 1 - p.drag * dt));
      p.sprite.position.addScaledVector(p.vel, dt);
      const sz = p.startSize + (p.endSize - p.startSize) * Math.pow(t, 0.72);
      p.sprite.scale.setScalar(sz);
      p.sprite.material.rotation += p.spin * dt;
      p.sprite.material.opacity = p.peak * Math.pow(1 - t, p.fadePow) * Math.min(1, t * 10 + 0.25);
    }
  }
}

function updateActors(dt, time) {
  for (const ac of actors) {
    if (ac.type === 'local') {
      ac.asset.update(dt, time);
    } else if (ac.type === 'character') {
      // 轻柔站姿微晃 + 偶尔转身张望
      const t = time * 0.32 + ac.phase;
      const glance = Math.pow(Math.max(0, Math.sin(t)), 6);
      ac.obj.rotation.y = ac.baseRot + Math.sin(time * 0.55 + ac.phase) * 0.035 + glance * Math.sin(time * 1.1 + ac.phase * 2.0) * 0.42;
    } else if (ac.type === 'gull') {
      const A = ac.args, ang = time * A.speed + A.phase;
      const x = A.center[0] + Math.cos(ang) * A.radius, z = A.center[2] + Math.sin(ang) * A.radius;
      const y = A.center[1] + Math.sin(time * 0.9 + A.phase) * A.bob;
      ac.obj.position.set(x, y, z);
      const dx = -Math.sin(ang) * A.radius * A.speed, dz = Math.cos(ang) * A.radius * A.speed;
      ac.obj.rotation.y = Math.atan2(dx, dz);
      ac.bank.rotation.z = Math.sin(time * 0.8 + A.phase) * 0.10 + (A.speed > 0 ? 0.18 : -0.18);
      ac.bank.rotation.x = Math.sin(time * 1.1 + A.phase) * 0.03;
      const flap = Math.sin(time * 5.2 + A.phase * 2.0) * 0.32 + 0.10;
      ac.wingL.rotation.z = flap; ac.wingR.rotation.z = -flap;
    } else if (ac.type === 'boat') {
      const P = ac.path || {};
      if (ac.curve) {
        const dur = ac.duration || 26;
        const t = ((time / dur + ac.phase) % 1 + 1) % 1;
        const pos = ac.curve.getPointAt(t), tan = ac.curve.getTangentAt(t);
        ac.obj.position.set(pos.x, 0.245 + Math.sin(time * 1.4 + ac.phase * 2.0) * 0.024, pos.z);
        ac.obj.rotation.y = Math.atan2(tan.x, tan.z);
        ac.body.rotation.z = Math.sin(time * 1.35 + ac.phase * 2.0) * 0.034;
        ac.body.rotation.x = Math.sin(time * 1.05 + ac.phase * 2.0) * 0.024;
        ac.obj.updateMatrixWorld(true);
        const isTug = ac.kind === 'tug';
        ac.emit = (ac.emit || 0) + dt;
        const interval = isTug ? 0.14 : 0.12;
        if (ac.emit > interval) {
          ac.emit %= interval;
          const stern = ac.obj.localToWorld(new THREE.Vector3(0, 0, isTug ? -1.15 : -1.45));
          const lat = new THREE.Vector3(Math.cos(ac.obj.rotation.y), 0, -Math.sin(ac.obj.rotation.y));
          const n = isTug ? 2 : 2;
          for (let s = -1, k = 0; k < n; s = 1, k++) {
            const pos2 = stern.clone().addScaledVector(lat, s * (isTug ? 0.28 : 0.18) + (Math.random() - 0.5) * 0.05);
            pos2.y = isTug ? 0.265 : 0.262;
            if (isTug) {
              spawnParticle('wake', pos2, {
                life: 1.7, startSize: 0.26, endSize: 1.1, peak: 0.5,
                vel: new THREE.Vector3(-tan.x * 0.10 + s * 0.08, 0, -tan.z * 0.10 + s * 0.08), fadePow: 1.4
              });
            } else {
              spawnParticle('wake', pos2, {
                life: 1.25, startSize: 0.18, endSize: 0.85, peak: 0.6,
                vel: new THREE.Vector3(-tan.x * 0.09 + s * 0.12, 0, -tan.z * 0.09 + s * 0.12), fadePow: 1.5
              });
            }
          }
        }
        if (isTug) {
          ac.ringEmit = (ac.ringEmit || 0) + dt;
          if (ac.ringEmit > 1.0) {
            ac.ringEmit %= 1.0;
            const fp = ac.body.localToWorld(ac.funnelLocal ? ac.funnelLocal.clone() : new THREE.Vector3(0, 2.02, -0.42));
            spawnParticle('ring', fp, {
              life: 2.6, startSize: 0.28, endSize: 1.05, peak: 0.90,
              vel: new THREE.Vector3((Math.random() - 0.5) * 0.14, 0.60 + Math.random() * 0.10, (Math.random() - 0.5) * 0.14),
              spin: (Math.random() - 0.5) * 0.9, drag: 0.2, fadePow: 1.1, rotation: Math.random() * 6.28
            });
            spawnParticle('smoke', fp, {
              life: 2.2, startSize: 0.26, endSize: 1.0, peak: 0.42,
              vel: new THREE.Vector3((Math.random() - 0.5) * 0.12, 0.42 + Math.random() * 0.08, (Math.random() - 0.5) * 0.12),
              spin: (Math.random() - 0.5) * 0.3, drag: 0.15, fadePow: 1.3
            });
          }
        }
      }
    } else if (ac.type === 'truck') {
      if (ac.turn > 0) {
        ac.turn = Math.max(0, ac.turn - dt);
        const k = 1 - ac.turn / ac.turnDur;
        const e = k * k * (3 - 2 * k);
        ac.yaw = ac.fromYaw + (ac.toYaw - ac.fromYaw) * e;
        ac.obj.rotation.y = ac.yaw;
        const pos = ac.curve.getPointAt(ac.dir > 0 ? 1 : 0);
        ac.obj.position.set(pos.x, ac.y, pos.z);
        if (ac.turn <= 0) { ac.dir *= -1; ac.u = ac.dir > 0 ? 0 : 1; }
      } else {
        const len = Math.max(0.01, ac.curve.getLength());
        const near = Math.min(ac.u, 1 - ac.u);
        const factor = 0.32 + 0.68 * Math.min(1, near / 0.14);
        ac.u += (ac.speed * dt / len) * ac.dir * factor;
        if (ac.u >= 1 || ac.u <= 0) {
          ac.u = Math.max(0, Math.min(1, ac.u));
          const pos = ac.curve.getPointAt(ac.u), tan = ac.curve.getTangentAt(ac.u);
          ac.fromYaw = Math.atan2(tan.x * ac.dir, tan.z * ac.dir);
          ac.toYaw = ac.fromYaw + Math.PI;
          ac.yaw = ac.fromYaw;
          ac.obj.position.set(pos.x, ac.y, pos.z);
          ac.obj.rotation.y = ac.yaw;
          ac.turn = ac.turnDur;
        } else {
          const pos = ac.curve.getPointAt(ac.u), tan = ac.curve.getTangentAt(ac.u);
          ac.obj.position.set(pos.x, ac.y, pos.z);
          ac.yaw = Math.atan2(tan.x * ac.dir, tan.z * ac.dir);
          ac.obj.rotation.y = ac.yaw;
        }
      }
    } else if (ac.type === 'smoke') {
      ac.acc = (ac.acc ?? Math.random() * 0.45) + dt;
      if (ac.acc > 0.43) {
        ac.acc = 0;
        const wp = ac.anchor.localToWorld(ac.local.clone());
        spawnParticle('smoke', wp, {
          life: 2.7, startSize: 0.16, endSize: 0.82, peak: 0.58,
          vel: new THREE.Vector3(0.12 + Math.random() * 0.09, 0.34 + Math.random() * 0.1, 0.06 + Math.random() * 0.06),
          grow: 0.1, spin: (Math.random() - 0.5) * 0.25, drag: 0.12, fadePow: 1.25
        });
      }
    }
  }
  updateSpritePools(dt);
}

/* ============================================================
 * 5. TIME OF DAY / LIGHTING / POST-PROCESSING
 * ============================================================ */
const tuning = { bloom: null, exposure: null, sunAngle: 0, glint: null };
const sliderEls = {};
const COLOR_KEYS = ['skyTop', 'skyMid', 'skyHorizon', 'skyBottom', 'sunGlow', 'sunDisc', 'sunColor', 'hemiSky', 'hemiGround', 'fillColor', 'waterDeep', 'waterShallow', 'waterGlint', 'waterFoam', 'cloudLight', 'cloudShadow', 'cloudRim', 'windowColor', 'windowEmissiveColor', 'lampColor', 'lampEmissiveColor', 'bulbColor', 'bulbEmissiveColor', 'beamColor', 'fogTint'];
const NUM_KEYS = ['sunIntensity', 'hemiIntensity', 'ambient', 'fillIntensity', 'exposure', 'bloomStrength', 'bloomRadius', 'bloomThreshold', 'glint', 'windowEmissive', 'lampEmissive', 'lampIntensity', 'beamOpacity', 'bulbIntensity', 'glassEmissive', 'cloudRimPower', 'cloudRimStrength', 'stars', 'fogNear', 'fogFar'];

function makePaletteState(src) {
  const st = {};
  for (const k of COLOR_KEYS) st[k] = new THREE.Color(src[k] || '#000000');
  for (const k of NUM_KEYS) st[k] = src[k] ?? 0;
  st.sunUv = new THREE.Vector2(src.sunUv ? src.sunUv[0] : 0.5, src.sunUv ? src.sunUv[1] : 0.5);
  st.sunDir = Array.isArray(src.sunDir) ? [...src.sunDir] : [8, 14, 8];
  st.skyStops = Array.isArray(src.skyStops) ? src.skyStops.slice(0, 3) : [0.25, 0.55, 0.92];
  return st;
}
function clonePaletteState(st) {
  const o = {};
  for (const k of COLOR_KEYS) o[k] = st[k].clone();
  for (const k of NUM_KEYS) o[k] = st[k];
  o.sunUv = st.sunUv.clone();
  o.sunDir = [...st.sunDir];
  o.skyStops = [...st.skyStops];
  return o;
}
function lerpPaletteState(a, b, t, out) {
  for (const k of COLOR_KEYS) out[k].copy(a[k]).lerp(b[k], t);
  for (const k of NUM_KEYS) out[k] = a[k] + (b[k] - a[k]) * t;
  out.sunUv.copy(a.sunUv).lerp(b.sunUv, t);
  out.sunDir = a.sunDir.map((v, i) => v + (b.sunDir[i] - v) * t);
  out.skyStops = a.skyStops.map((v, i) => v + (b.skyStops[i] - v) * t);
  return out;
}

let paletteState = makePaletteState(PALETTES.sunset);
let paletteFrom = null, paletteTo = null, paletteT = 1;
const PALETTE_TRANSITION_DUR = 1.2;
const AUTO_ORDER = ['day', 'sunset', 'night'];
const AUTO_PERIOD = 36;
let autoCycleOn = false, autoCycleTimer = 0;

function applyPaletteState(st) {
  if (!skyMat || !sunLight) return;
  skyMat.uniforms.uTop.value.copy(st.skyTop);
  skyMat.uniforms.uMid.value.copy(st.skyMid);
  skyMat.uniforms.uHorizon.value.copy(st.skyHorizon);
  skyMat.uniforms.uBottom.value.copy(st.skyBottom);
  skyMat.uniforms.uSkyStops.value.set(st.skyStops[0], st.skyStops[1], st.skyStops[2]);
  skyMat.uniforms.uSunUv.value.copy(st.sunUv);
  skyMat.uniforms.uSunGlow.value.copy(st.sunGlow);
  skyMat.uniforms.uSunDisc.value.copy(st.sunDisc);
  skyMat.uniforms.uStars.value = st.stars;

  sunLight.color.copy(st.sunColor);
  sunLight.intensity = st.sunIntensity;
  hemiLight.color.copy(st.hemiSky);
  hemiLight.groundColor.copy(st.hemiGround);
  hemiLight.intensity = st.hemiIntensity;
  ambientLight.intensity = st.ambient;
  if (fillLight) { fillLight.color.copy(st.fillColor); fillLight.intensity = st.fillIntensity; }

  waterMat.uniforms.uDeep.value.copy(st.waterDeep);
  waterMat.uniforms.uShallow.value.copy(st.waterShallow);
  waterMat.uniforms.uGlintColor.value.copy(st.waterGlint);
  waterMat.uniforms.uFoam.value.copy(st.waterFoam);
  waterMat.uniforms.uGlint.value = tuning.glint ?? st.glint;

  cloudMats.forEach(m => {
    m.uniforms.uLight.value.copy(st.cloudLight);
    m.uniforms.uShadow.value.copy(st.cloudShadow);
    m.uniforms.uRim.value.copy(st.cloudRim);
    m.uniforms.uRimPower.value = st.cloudRimPower;
    m.uniforms.uWarm.value = (st.cloudRimStrength ?? 1) * (m.userData.cloudWarm ?? 1);
  });

  applySharedEmissives(st);
  if (lighthouseRefs) {
    const L = lighthouseRefs;
    L.bulb.material.color.copy(st.bulbColor);
    L.bulb.material.emissive.copy(st.bulbEmissiveColor);
    L.bulb.material.emissiveIntensity = st.bulbIntensity;
    L.light.color.copy(st.beamColor);
    L.light.intensity = st.lampIntensity * 2.2;
    if (L.glassMat) {
      L.glassMat.color.copy(st.windowColor);
      L.glassMat.emissive.copy(st.beamColor);
      L.glassMat.emissiveIntensity = st.glassEmissive;
    }
    if (L.beamMat.uniforms) {
      L.beamMat.uniforms.uColor.value.copy(st.beamColor);
      L.beamMat.uniforms.uOpacity.value = st.beamOpacity;
    }
    const beamOn = st.beamOpacity > 0.002;
    L.pivot.visible = beamOn;
    L.halo.visible = beamOn;
    L.halo.material.opacity = st.beamOpacity * 0.55;
    L.halo.material.color.copy(st.beamColor);
    L.baseOpacity = st.beamOpacity;
  }
  if (bloomPass) {
    bloomPass.strength = tuning.bloom ?? st.bloomStrength;
    bloomPass.threshold = st.bloomThreshold;
    bloomPass.radius = st.bloomRadius;
  }
  renderer.toneMappingExposure = tuning.exposure ?? st.exposure;
  if (scene.fog) {
    scene.fog.color.copy(st.fogTint);
    scene.fog.near = st.fogNear;
    scene.fog.far = st.fogFar;
  }

  const rad = THREE.MathUtils.degToRad(tuning.sunAngle), [bx, by, bz] = st.sunDir;
  sunLight.position.set(bx * Math.cos(rad) + bz * Math.sin(rad), by, -bx * Math.sin(rad) + bz * Math.cos(rad));
  sunLight.target.position.set(0, 0.8, 0);
  sunLight.target.updateMatrixWorld();
}
function applyTuning() { applyPaletteState(paletteState); }

function updateAutoCycleUI() {
  const btn = document.getElementById('autoCycle');
  if (!btn) return;
  btn.classList.toggle('on', autoCycleOn);
  btn.setAttribute('aria-pressed', String(autoCycleOn));
  btn.textContent = autoCycleOn ? '⏸ 自动昼夜' : '▶ 自动昼夜';
}
function toggleAutoCycle() {
  autoCycleOn = !autoCycleOn; autoCycleTimer = 0; updateAutoCycleUI();
  return autoCycleOn;
}

function setTimeOfDay(name, opts = {}) {
  const p = PALETTES[name];
  if (!p) { console.warn(`[HarborTown] 未知色板: ${name}`); return false; }
  currentPalette = name;
  tuning.bloom = null; tuning.exposure = null; tuning.glint = null; tuning.sunAngle = 0;
  if (opts.immediate) {
    paletteState = makePaletteState(p);
    paletteFrom = null; paletteTo = null; paletteT = 1;
    applyPaletteState(paletteState);
  } else {
    paletteFrom = clonePaletteState(paletteState);
    paletteTo = makePaletteState(p);
    paletteT = 0;
  }
  if (!opts.keepAutoTimer) autoCycleTimer = 0;
  syncDebugSliders();
  document.body.dataset.mode = name;
  document.querySelectorAll('#controls button[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === name));
  return true;
}
function updatePaletteTransition(dt) {
  if (!paletteTo || paletteT >= 1) return;
  paletteT = Math.min(1, paletteT + dt / PALETTE_TRANSITION_DUR);
  const e = paletteT * paletteT * (3 - 2 * paletteT);
  lerpPaletteState(paletteFrom, paletteTo, e, paletteState);
  applyPaletteState(paletteState);
  if (paletteT >= 1) { paletteFrom = null; paletteTo = null; }
}
function updateAutoCycle(dt) {
  if (!autoCycleOn) return;
  autoCycleTimer += dt;
  if (autoCycleTimer >= AUTO_PERIOD) {
    autoCycleTimer = 0;
    const idx = AUTO_ORDER.indexOf(currentPalette);
    const next = AUTO_ORDER[(idx + 1) % AUTO_ORDER.length];
    setTimeOfDay(next, { keepAutoTimer: true });
  }
}

async function initPostProcessing() {
  try {
    const gl = renderer.getContext();
    const halfFloatColorBuffer = !!(gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float'));
    if (!renderer.capabilities.isWebGL2 || !halfFloatColorBuffer) {
      console.warn('[HarborTown] HalfFloat 帧缓冲不可用，已自动降级为普通 renderer.render。');
      composer = null; bloomPass = null; postReady = false;
      return;
    }
    const mods = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'),
      import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'),
      import('three/addons/postprocessing/OutputPass.js')
    ]);
    const { EffectComposer } = mods[0], { RenderPass } = mods[1], { UnrealBloomPass } = mods[2], { OutputPass } = mods[3];
    const pr = Math.min(window.devicePixelRatio, 2);
    const renderTarget = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
      type: THREE.HalfFloatType, format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      depthBuffer: true, stencilBuffer: false
    });
    renderTarget.texture.name = 'HarborTown.Composer';
    composer = new EffectComposer(renderer, renderTarget);
    if (composer.setPixelRatio) composer.setPixelRatio(pr);
    composer.setSize(window.innerWidth, window.innerHeight);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.20, 0.46, 0.82);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
    postReady = true;
  } catch (err) {
    console.warn('[HarborTown] 后处理模块加载失败，已自动降级为普通 renderer.render：', err);
    composer = null; bloomPass = null; postReady = false;
  }
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight, pr = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h);
  updateCameraFrustum();
  if (composer) {
    if (composer.setPixelRatio) composer.setPixelRatio(pr);
    composer.setSize(w, h);
  }
}

/* ============================================================
 * 6. UI / DEBUG PANEL / PICKING
 * ============================================================ */
const debugUI = { open: false, selected: null, sliderDefs: [
  { key: 'bloom', label: '泛光强度', min: 0, max: 1, step: 0.01, digits: 2 },
  { key: 'exposure', label: '曝光度', min: 0.6, max: 1.8, step: 0.01, digits: 2 },
  { key: 'sunAngle', label: '太阳角度', min: -60, max: 60, step: 1, unit: '°', digits: 0 },
  { key: 'glint', label: '水面波光', min: 0, max: 2, step: 0.02, digits: 2 }
] };
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const tmpVec = new THREE.Vector3();
let pickDown = null, pickInfoAcc = 0;

function setDebugOpen(open) {
  debugUI.open = !!open;
  document.getElementById('debugPanel').classList.toggle('open', debugUI.open);
  const btn = document.getElementById('debugToggle');
  btn.setAttribute('aria-expanded', String(debugUI.open));
  btn.textContent = debugUI.open ? '🛠 收起调试' : '🛠 调试';
}

function formatSliderValue(def, v) {
  return def.digits === 0 ? `${Math.round(v)}${def.unit || ''}` : `${Number(v).toFixed(def.digits)}${def.unit || ''}`;
}

function currentSliderValues() {
  const p = PALETTES[currentPalette];
  return {
    bloom: tuning.bloom ?? p.bloomStrength,
    exposure: tuning.exposure ?? p.exposure,
    sunAngle: tuning.sunAngle,
    glint: tuning.glint ?? p.glint
  };
}

function syncDebugSliders() {
  if (!sliderEls.bloom) return;
  const vals = currentSliderValues();
  debugUI.sliderDefs.forEach(def => {
    sliderEls[def.key].input.value = vals[def.key];
    sliderEls[def.key].output.textContent = formatSliderValue(def, vals[def.key]);
  });
}

function initUI() {
  const wrap = document.getElementById('sliders');
  debugUI.sliderDefs.forEach(def => {
    const row = document.createElement('div'); row.className = 'dbg-row';
    const label = document.createElement('label'); label.htmlFor = `dbg-${def.key}`; label.textContent = def.label;
    const input = document.createElement('input'); input.type = 'range'; input.id = `dbg-${def.key}`;
    input.min = def.min; input.max = def.max; input.step = def.step;
    const output = document.createElement('output'); output.htmlFor = input.id;
    input.addEventListener('input', () => {
      const v = parseFloat(input.value);
      if (def.key === 'sunAngle') tuning.sunAngle = v; else tuning[def.key] = v;
      applyTuning(); output.textContent = formatSliderValue(def, v);
    });
    row.append(label, input, output); wrap.appendChild(row);
    sliderEls[def.key] = { input, output };
  });

  document.querySelectorAll('#controls button[data-mode]').forEach(btn => btn.addEventListener('click', () => setTimeOfDay(btn.dataset.mode)));
  document.getElementById('resetView').addEventListener('click', resetView);
  const autoBtn = document.getElementById('autoCycle');
  if (autoBtn) { autoBtn.addEventListener('click', toggleAutoCycle); updateAutoCycleUI(); }
  document.getElementById('debugToggle').addEventListener('click', () => setDebugOpen(!debugUI.open));
  document.getElementById('gridToggle').addEventListener('change', e => { gridHelper.visible = e.target.checked; });
  document.getElementById('axesToggle').addEventListener('change', e => { axesHelper.visible = e.target.checked; });
  document.getElementById('resetSliders').addEventListener('click', () => {
    tuning.bloom = null; tuning.exposure = null; tuning.glint = null; tuning.sunAngle = 0;
    applyTuning(); syncDebugSliders();
  });
  document.getElementById('clearPick').addEventListener('click', () => { debugUI.selected = null; updatePickInfo(); });
  syncDebugSliders();
}

function resetView() {
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = true;
  controls.reset();
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  controls.target.copy(view.target);
  controls.update();
}

function getPickRoot(obj) {
  let o = obj;
  while (o && o !== scene) {
    if (o.userData && o.userData.pickName) return o;
    o = o.parent;
  }
  return null;
}

function updatePickInfo() {
  const boxEl = document.getElementById('pickedInfo');
  boxEl.replaceChildren();
  if (!debugUI.selected) {
    const s = document.createElement('strong'); s.textContent = '未选中物体';
    boxEl.append(s, document.createElement('br'), document.createTextNode('点击场景中的建筑、船只或装饰物'), document.createElement('br'), document.createTextNode('查看 name 与世界坐标'));
    return;
  }
  debugUI.selected.getWorldPosition(tmpVec);
  const s = document.createElement('strong'); s.textContent = debugUI.selected.userData.pickName;
  const l1 = document.createElement('div'); l1.textContent = `类型 · ${debugUI.selected.userData.configType || 'cloud'}`;
  const l2 = document.createElement('div'); l2.style.marginTop = '3px';
  const code = document.createElement('code');
  code.textContent = `(${tmpVec.x.toFixed(2)}, ${tmpVec.y.toFixed(2)}, ${tmpVec.z.toFixed(2)})`;
  l2.append(document.createTextNode('世界坐标 '), code);
  boxEl.append(s, l1, l2);
}

function selectByName(name) {
  const found = pickables.find(o => o.userData.pickName === name || o.name === name);
  if (!found) return false;
  debugUI.selected = found; updatePickInfo();
  return true;
}

function pickAt(clientX, clientY) {
  const r = renderer.domElement.getBoundingClientRect();
  pointerNdc.x = ((clientX - r.left) / r.width) * 2 - 1;
  pointerNdc.y = -((clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObjects(pickables, true);
  for (const hit of hits) {
    const root = getPickRoot(hit.object);
    if (root) {
      debugUI.selected = root; updatePickInfo(); setDebugOpen(true);
      return root;
    }
  }
  return null;
}

function setupPicking() {
  const el = renderer.domElement;
  el.addEventListener('pointerdown', e => { if (e.button === 0 || e.pointerType === 'touch') pickDown = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  el.addEventListener('pointerup', e => {
    if (!pickDown) return;
    const moved = Math.hypot(e.clientX - pickDown.x, e.clientY - pickDown.y);
    const elapsedMs = performance.now() - pickDown.t;
    pickDown = null;
    if (moved < 6 && elapsedMs < 650) pickAt(e.clientX, e.clientY);
  });
  el.addEventListener('pointercancel', () => { pickDown = null; });
}

/* ============================================================
 * 7. MAIN LOOP / GLOBAL API / BOOT
 * ============================================================ */
function hardenShaderMaterials() {
  const safeNormalizeGLSL = `// HarborTown safeNormalize
vec2 safeNormalize(vec2 v){ float l2=dot(v,v); return l2>1e-10 ? v*inversesqrt(max(l2,1e-10)) : vec2(1.0,0.0); }
vec3 safeNormalize(vec3 v){ float l2=dot(v,v); return l2>1e-10 ? v*inversesqrt(max(l2,1e-10)) : vec3(0.0,1.0,0.0); }
vec4 safeNormalize(vec4 v){ float l2=dot(v,v); return l2>1e-10 ? v*inversesqrt(max(l2,1e-10)) : vec4(0.0,1.0,0.0,0.0); }
`;
  const outputGuardGLSL = `if (!(gl_FragColor.r == gl_FragColor.r && gl_FragColor.g == gl_FragColor.g && gl_FragColor.b == gl_FragColor.b)) gl_FragColor.rgb = vec3(0.0);
gl_FragColor.rgb = clamp(gl_FragColor.rgb, vec3(0.0), vec3(10.0));`;
  const patchNormalize = src => {
    if (!src || typeof src !== 'string' || !/\bnormalize\s*\(/.test(src)) return src;
    const body = src.replace(/\bnormalize\s*\(/g, 'safeNormalize(');
    return body.includes('// HarborTown safeNormalize') ? body : safeNormalizeGLSL + body;
  };
  scene.traverse(obj => {
    const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
    for (const mat of mats) {
      if (!mat || !mat.isShaderMaterial || mat.userData.shaderHardened) continue;
      mat.vertexShader = patchNormalize(mat.vertexShader);
      let frag = patchNormalize(mat.fragmentShader) || '';
      if (!frag.includes('clamp(gl_FragColor.rgb')) {
        if (frag.includes('#include <tonemapping_fragment>')) {
          frag = frag.replace('#include <tonemapping_fragment>', `${outputGuardGLSL}\n#include <tonemapping_fragment>`);
        } else {
          const end = frag.lastIndexOf('}');
          if (end >= 0) frag = frag.slice(0, end) + `\n${outputGuardGLSL}\n` + frag.slice(end);
        }
      }
      mat.fragmentShader = frag;
      mat.userData.shaderHardened = true;
      mat.needsUpdate = true;
    }
  });
}

function buildWorld() {
  buildBaseIsland();
  buildUpperPlateau();
  buildPlaza();
  buildQuay();
  initWater();
  ['buildings', 'props', 'vehicles'].forEach(key => WORLD_CONFIG[key].forEach(entry => createEntry(entry)));
  (WORLD_CONFIG.characters || []).forEach(entry => createCharacterEntry(entry));
  buildClouds();
  initParticlePools();
  hardenShaderMaterials();
}

function renderFrame() {
  if (postReady && composer) composer.render();
  else renderer.render(scene, camera);
}

function tick(now) {
  if (document.hidden) { rafId = 0; return; }
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;
  elapsed += dt;
  controls.update();
  skyMat.uniforms.uTime.value = elapsed;
  waterMat.uniforms.uTime.value = elapsed;
  updateActors(dt, elapsed);
  updateClouds(elapsed);
  updatePaletteTransition(dt);
  updateAutoCycle(dt);
  if (debugUI.selected) {
    pickInfoAcc += dt;
    if (pickInfoAcc > 0.15) { pickInfoAcc = 0; updatePickInfo(); }
  }
  renderFrame();
  rafId = requestAnimationFrame(tick);
}

function onVisibilityChange() {
  if (document.hidden) {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  } else if (!rafId) {
    lastFrame = performance.now();
    rafId = requestAnimationFrame(tick);
  }
}

function showBootError(err) {
  console.error('[HarborTown] 启动失败:', err);
  const loading = document.getElementById('loading'); if (loading) loading.style.display = 'none';
  const boxEl = document.getElementById('errorBox');
  if (!boxEl) return;
  boxEl.replaceChildren();
  const h = document.createElement('strong'); h.textContent = '海湾场景未能启动';
  const p = document.createElement('p'); p.textContent = '请确认通过本地 HTTP 服务访问（如 python3 -m http.server 8000），并检查网络是否可以访问 cdn.jsdelivr.net（Three.js 通过 CDN 加载），以及浏览器是否支持 WebGL2 / ES Module importmap。';
  const pre = document.createElement('pre'); pre.style.cssText = 'white-space:pre-wrap;font-size:12px;color:#a54b38;margin:8px 0 0'; pre.textContent = String(err && err.message ? err.message : err);
  boxEl.append(h, p, pre); boxEl.style.display = 'block';
}

function addProp(entry) {
  if (!entry || typeof entry.name !== 'string' || typeof entry.type !== 'string') throw new TypeError('addProp(entry) 需要 { name, type, pos, rot, args }');
  if (!findCatalogItemBySceneType(entry.type)) throw new Error(`未注册的物体类型: ${entry.type}`);
  if (pickables.some(o => o.userData.pickName === entry.name)) throw new Error(`物体 name 已存在: ${entry.name}`);
  const normalized = { ...entry, pos: entry.pos || [0, 0, 0], rot: entry.rot || 0, args: entry.args || {} };
  const obj = createEntry(normalized);
  if (!obj) throw new Error(`创建物体失败: ${entry.name}`);
  WORLD_CONFIG.props.push(normalized);
  return obj.name;
}

function triggerDebugEvent(type, payload = {}) {
  switch (type) {
    case 'reset-view':
      resetView(); return true;
    case 'toggle-grid': {
      const v = payload && typeof payload.visible === 'boolean' ? payload.visible : !gridHelper.visible;
      gridHelper.visible = v; document.getElementById('gridToggle').checked = v; return v;
    }
    case 'toggle-axes': {
      const v = payload && typeof payload.visible === 'boolean' ? payload.visible : !axesHelper.visible;
      axesHelper.visible = v; document.getElementById('axesToggle').checked = v; return v;
    }
    case 'toggle-debug': {
      const v = payload && typeof payload.open === 'boolean' ? payload.open : !debugUI.open;
      setDebugOpen(v); return v;
    }
    case 'select': {
      const name = typeof payload === 'string' ? payload : payload && payload.name;
      const ok = selectByName(name);
      if (ok) setDebugOpen(true);
      return ok;
    }
    default:
      console.warn(`[HarborTown] 未知调试事件: ${type}`);
      return false;
  }
}

window.HarborTown = Object.freeze({ setTimeOfDay, triggerDebugEvent, addProp });

async function boot() {
  try {
    initRenderer();
    buildWorld();
    initUI();
    setupPicking();
    await initPostProcessing();
    setTimeOfDay('sunset', { immediate: true });
    onResize();
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.__harborBooted = true;
    const loading = document.getElementById('loading');
    if (loading) { loading.classList.add('hide'); setTimeout(() => loading.remove(), 900); }
    lastFrame = performance.now();
    rafId = requestAnimationFrame(tick);
  } catch (err) {
    showBootError(err);
  }
}

boot();
