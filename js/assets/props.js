import * as THREE from 'three';
import { mat, TEX, lampMat } from '../palette.js';
import {
  grp, box, cyl, sph, mark, makeCrate, makeBarrel, createFence,
  normalizeAsset, finalizeAsset, mulberry32
} from '../helpers.js';

/* ============================================================
 * 道具类资产工厂
 * 规范：水平中心 (0,0)，底面 y=0，默认正面 +Z
 * ============================================================ */

/* ---------------- 街灯 ---------------- */
export function buildLamppost(args = {}) {
  const a = { scale: 1, ...(args || {}) };
  const g = grp(null, 'lamppost-root');
  const metal = mat('#263b50', { roughness: 0.48, metalness: 0.35 });
  cyl(g, 0.17, 0.23, 0.14, 12, metal, 0, 0.07, 0, 'lamp-base');
  cyl(g, 0.13, 0.17, 0.2, 12, metal, 0, 0.24, 0, 'lamp-base-upper');
  cyl(g, 0.055, 0.075, 1.8, 10, metal, 0, 1.18, 0, 'lamp-pole');
  cyl(g, 0.09, 0.09, 0.08, 10, mat('#d8b067', { metalness: 0.4, roughness: 0.4 }), 0, 1.34, 0, 'lamp-collar');
  cyl(g, 0.19, 0.14, 0.4, 6, lampMat, 0, 2.22, 0, 'lamp-glass');
  cyl(g, 0.13, 0.15, 0.07, 6, metal, 0, 1.99, 0, 'lamp-bottom');
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.19, 6), metal);
  roof.position.y = 2.51; roof.castShadow = true; roof.name = 'lamp-roof'; g.add(roof);
  sph(g, 0.055, metal, 0, 2.64, 0, 'lamp-finial', 8);
  for (let i = 0; i < 4; i++) { const ang = i * Math.PI / 2; box(g, 0.028, 0.42, 0.028, metal, Math.sin(ang) * 0.15, 2.22, Math.cos(ang) * 0.15, 'lamp-bar'); }
  const norm = normalizeAsset(g, { scale: a.scale || 1 });
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

/* ---------------- 木箱 ---------------- */
export function buildCrateProp(args = {}) {
  const a = { size: 0.62, color: '#cb9a61', trim: '#9f6c3d', ...(args || {}) };
  const g = grp(null, 'crate-root');
  const crateG = makeCrate(g, a.size, 0, a.size / 2, 0, 0, a.color, a.trim);
  // 独立木箱道具：其余 3 个侧面也补斜向加强木条（与 +Z 正面一致，不影响其他资产中的木箱）
  const s = a.size, trim = mat(a.trim, { roughness: 0.8 });
  const braceZ = box(crateG, s * 1.08, s * 0.075, s * 0.045, trim, 0, 0, -s * 0.445, 'crate-brace');
  braceZ.rotation.z = Math.PI / 4;
  const braceXp = box(crateG, s * 0.045, s * 0.075, s * 1.08, trim, s * 0.445, 0, 0, 'crate-brace');
  braceXp.rotation.x = Math.PI / 4;
  const braceXm = box(crateG, s * 0.045, s * 0.075, s * 1.08, trim, -s * 0.445, 0, 0, 'crate-brace');
  braceXm.rotation.x = -Math.PI / 4;
  const norm = normalizeAsset(g);
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

/* ---------------- 邮筒 ---------------- */
export function buildPostbox(args = {}) {
  const g = grp(null, 'postbox-root');
  const blue = mat('#2674dc', { roughness: 0.48, metalness: 0.1 }), dark = mat('#1a4fa3', { roughness: 0.5, metalness: 0.15 });
  cyl(g, 0.34, 0.4, 0.14, 16, mat('#d9d0c2'), 0, 0.07, 0, 'postbox-base');
  cyl(g, 0.29, 0.3, 0.78, 16, blue, 0, 0.53, 0, 'postbox-body');
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), blue);
  dome.position.y = 0.92; dome.castShadow = true; dome.name = 'postbox-dome'; g.add(dome);
  cyl(g, 0.31, 0.31, 0.06, 16, dark, 0, 0.93, 0, 'postbox-rim');
  box(g, 0.34, 0.075, 0.1, mat('#102f5e'), 0, 0.74, 0.255, 'postbox-slot');
  box(g, 0.3, 0.035, 0.11, mat('#e8eef7'), 0, 0.8, 0.27, 'postbox-slot-lip');
  const plate = box(g, 0.25, 0.2, 0.04, mat('#fff7e8', { roughness: 0.6 }), 0, 0.48, 0.282, 'postbox-plate');
  plate.rotation.x = -0.04;
  box(g, 0.16, 0.035, 0.015, mat('#e05a47'), 0, 0.5, 0.307, 'postbox-mark');
  box(g, 0.1, 0.035, 0.015, mat('#e05a47'), 0, 0.44, 0.307, 'postbox-mark');
  const norm = normalizeAsset(g);
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

/* ---------------- 太阳伞 ---------------- */
export function buildSunUmbrella(args = {}) {
  const a = { colorA: '#ff7f8f', colorB: '#fff4e4', radius: 0.98, height: 2.25, ...(args || {}) };
  const g = grp(null, 'umbrella-root');
  const poleMat = mat('#7a5138', { roughness: 0.8 });
  cyl(g, 0.34, 0.4, 0.1, 18, mat('#d8cbb8', { roughness: 0.9 }), 0, 0.05, 0, 'umbrella-base');
  cyl(g, 0.035, 0.05, a.height, 8, poleMat, 0, a.height / 2 + 0.05, 0, 'umbrella-pole');
  const uy = a.height + 0.36;
  for (let i = 0; i < 8; i++) {
    const wedgeMat = mat(i % 2 ? a.colorB : a.colorA, { roughness: 0.7, side: THREE.DoubleSide });
    const wedge = new THREE.Mesh(new THREE.ConeGeometry(a.radius, 0.4, 1, 1, true, i * Math.PI / 4, Math.PI / 4), wedgeMat);
    wedge.position.set(0, uy, 0); wedge.rotation.y = Math.PI / 8; wedge.castShadow = true; wedge.name = 'umbrella-wedge'; g.add(wedge);
  }
  sph(g, 0.08, mat('#ffd45e'), 0, uy + 0.24, 0, 'umbrella-finial', 10);
  for (let i = 0; i < 8; i++) {
    const ang = i * Math.PI / 4 + Math.PI / 8;
    sph(g, 0.075, mat(i % 2 ? a.colorB : a.colorA), Math.sin(ang) * a.radius * 0.96, uy - 0.2, Math.cos(ang) * a.radius * 0.96, 'umbrella-scallop', 8);
  }
  // 伞下小圆桌，丰富展台轮廓
  cyl(g, 0.36, 0.36, 0.05, 18, mat('#fff4e4', { roughness: 0.7 }), 0, 0.82, 0, 'umbrella-table');
  cyl(g, 0.05, 0.07, 0.72, 8, poleMat, 0, 0.46, 0, 'umbrella-table-leg');
  const norm = normalizeAsset(g);
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

/* ---------------- 木桶 ---------------- */
export function buildBarrelProp(args = {}) {
  const a = { scale: 1, color: '#b77a46', ...(args || {}) };
  const g = grp(null, 'barrel-root');
  const barrel = makeBarrel(g, 0, 0, 0, a.scale, a.color);
  // 独立木桶道具：两道木箍收紧贴合桶身外壁（不影响其他资产中的木桶）
  barrel.traverse(o => {
    if (o.isMesh && o.name === 'barrel-hoop') {
      const r = o.position.y < 0.3 ? 0.225 / 0.26 : 0.241 / 0.27;
      o.scale.set(r, 1, r);
    }
  });
  const norm = normalizeAsset(g);
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

/* ---------------- 救生圈 ---------------- */
export function buildLifeRing(args = {}) {
  const g = grp(null, 'life-ring-root');
  const R = 0.36, tube = 0.115, cy = R + tube;
  const ringMat = mat('#fff5e4', { roughness: 0.6 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 10, 28), ringMat);
  ring.position.y = cy; ring.castShadow = true; ring.receiveShadow = true; ring.name = 'life-ring-body'; g.add(ring);
  const stripeMat = mat('#e8523f', { roughness: 0.6 });
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(R, tube + 0.006, 10, 8, 0.46), stripeMat);
    seg.position.y = cy; seg.rotation.z = i * Math.PI / 2 + 0.32; seg.castShadow = true; seg.name = 'life-ring-stripe'; g.add(seg);
  }
  // 顶部细绳挂环
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 14), mat('#e0bd86', { roughness: 0.9 }));
  rope.position.y = cy + R + tube + 0.04; rope.name = 'life-ring-rope'; g.add(rope);
  const norm = normalizeAsset(g);
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

/* ---------------- 海鸥 ---------------- */
export function buildGull(args = {}) {
  const a = { ...(args || {}) };
  const g = grp(null, 'gull-root');
  const bank = grp(g, 'gull-bank');
  const white = mat('#fffdf7', { roughness: 0.78 }), grey = mat('#cfd9e2', { roughness: 0.8 }), beakMat = mat('#ffb23e', { roughness: 0.55 });
  const bodyMesh = sph(bank, 0.2, white, 0, 0, 0, 'gull-body', 12); bodyMesh.scale.set(0.82, 0.7, 2.0);
  sph(bank, 0.125, white, 0, 0.055, 0.38, 'gull-head', 12);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.19, 7), beakMat);
  beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.03, 0.57); beak.castShadow = true; beak.name = 'gull-beak'; bank.add(beak);
  for (let side = -1; side <= 1; side += 2) sph(bank, 0.024, mat('#22303c', { roughness: 0.3 }), side * 0.075, 0.095, 0.46, 'gull-eye', 7);
  const tailGeo = new THREE.ConeGeometry(0.18, 0.4, 3); tailGeo.rotateX(-Math.PI / 2); tailGeo.scale(1, 0.18, 1);
  const tail = new THREE.Mesh(tailGeo, grey); tail.position.set(0, 0.01, -0.48); tail.castShadow = true; tail.name = 'gull-tail'; bank.add(tail);
  const ws = new THREE.Shape();
  ws.moveTo(0, -0.17); ws.quadraticCurveTo(0.34, -0.25, 0.86, -0.14); ws.quadraticCurveTo(1.05, -0.08, 1.12, 0.0);
  ws.quadraticCurveTo(0.8, 0.07, 0.56, 0.15); ws.lineTo(0.28, 0.17); ws.lineTo(0, 0.12); ws.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(ws, { depth: 0.035, bevelEnabled: false, curveSegments: 6 });
  wingGeo.rotateX(-Math.PI / 2);
  const wingL = grp(bank, 'gull-wing-left'); wingL.position.set(0.07, 0.05, 0.04);
  const lm = new THREE.Mesh(wingGeo, white); lm.castShadow = true; lm.name = 'wing-mesh'; wingL.add(lm);
  const tipL = box(wingL, 0.34, 0.042, 0.13, grey, 0.94, 0.005, 0.06, 'wing-tip'); tipL.rotation.y = -0.05;
  const wingR = grp(bank, 'gull-wing-right'); wingR.position.set(-0.07, 0.05, 0.04);
  const rm = new THREE.Mesh(wingGeo, white); rm.scale.x = -1; rm.castShadow = true; rm.name = 'wing-mesh'; wingR.add(rm);
  box(wingR, 0.34, 0.042, 0.13, grey, -0.94, 0.005, 0.06, 'wing-tip').rotation.y = 0.05;
  g.scale.setScalar(1.16);

  const update = (dt, time) => {
    const phase = a.phase ?? 0;
    g.position.y = Math.sin(time * 1.2 + phase) * 0.14;
    bank.rotation.z = Math.sin(time * 0.8 + phase) * 0.12 + 0.14;
    bank.rotation.x = Math.sin(time * 1.1 + phase) * 0.035;
    const flap = Math.sin(time * 5.6 + phase * 2.0) * 0.46 + 0.14;
    wingL.rotation.z = flap; wingR.rotation.z = -flap;
  };
  return finalizeAsset(g, update, {
    placementOffset: [0, 0, 0], placementRot: 0, worldDriven: true,
    refs: { bank, wingL, wingR }
  });
}

/* ---------------- 云团 ---------------- */
export function buildCloud(args = {}) {
  const a = { seed: 11, scale: 1, warm: 1.0, ...(args || {}) };
  const g = grp(null, 'cloud-root');
  const puffGeo = new THREE.SphereGeometry(1, 16, 12);
  const rng = mulberry32(a.seed);
  const cm = new THREE.ShaderMaterial({
    uniforms: {
      uLight: { value: new THREE.Color('#ffc99c') }, uShadow: { value: new THREE.Color('#7b63ba') },
      uRim: { value: new THREE.Color('#ff963f') }, uRimPower: { value: 1.0 }, uWarm: { value: a.warm ?? 1 }
    },
    vertexShader: `
      varying vec3 vN; varying vec3 vV; varying float vH;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        vH = position.y;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform vec3 uLight, uShadow, uRim; uniform float uRimPower, uWarm;
      varying vec3 vN; varying vec3 vV; varying float vH;
      void main() {
        vec3 n = normalize(vN), v = normalize(vV);
        vec3 l = normalize(vec3(0.45, 0.72, 0.52));
        float ndl = clamp(dot(n, l) * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uShadow, uLight, smoothstep(0.28, 0.92, ndl));
        col = mix(col, uLight * 1.06, smoothstep(0.3, 0.9, vH) * 0.35);
        float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.7);
        col = mix(col, uRim, clamp(rim * uWarm, 0.0, 1.0));
        col += uRim * pow(clamp(dot(n, normalize(vec3(-0.3, 0.4, -0.6))) * 0.5 + 0.5, 0.0, 1.0), 6.0) * 0.08 * uWarm;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  cm.userData.paletteRole = 'cloud';
  const count = 15;
  for (let i = 0; i < count; i++) {
    const t = (i / (count - 1)) * 2 - 1;
    const x = t * (1.92 + (rng() - 0.5) * 0.25);
    const arch = Math.sqrt(Math.max(0.05, 1 - Math.abs(t) * 0.74));
    const r = 0.42 + arch * (0.5 + rng() * 0.42);
    const y = 0.12 + arch * 0.62 + rng() * 0.2 + (i % 4 === 0 ? 0.32 : 0);
    const z = (rng() - 0.5) * 0.95 - Math.abs(t) * 0.3;
    const m = new THREE.Mesh(puffGeo, cm);
    m.position.set(x, y, z); m.scale.set(r * (1.05 + rng() * 0.18), r * (0.8 + rng() * 0.16), r * (0.9 + rng() * 0.14));
    m.name = `cloud-puff-${i}`; g.add(m);
  }
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(puffGeo, cm);
    const x = -1.4 + i * 0.85 + (rng() - 0.5) * 0.3;
    m.position.set(x, 0.1 + rng() * 0.15, -0.05 - rng() * 0.3);
    m.scale.set(0.95, 0.42, 0.8); m.name = 'cloud-base-puff'; g.add(m);
  }
  const scale = a.scale ?? 1;
  g.scale.set(scale, scale * (a.flat ?? 1), scale);
  const baseRotY = (rng() - 0.5) * 0.25;
  g.rotation.y = baseRotY;

  const update = (dt, time) => {
    g.position.y = Math.sin(time * 0.45) * 0.06 * scale;
    g.rotation.y = baseRotY + Math.sin(time * 0.22) * 0.05;
  };
  return finalizeAsset(g, update, {
    placementOffset: [0, 0, 0], placementRot: 0, worldDriven: true,
    refs: { cloudMat: cm }
  });
}

/* ---------------- 主岛环境道具（绿树 / 灌木 / 花坛 / 礁石 / 木围栏） ---------------- */
export function buildTree(args = {}) {
  const a = { scale: 1, color: '#2fb36c', ...(args || {}) };
  const g = grp(null, 'tree-root');
  const s = a.scale || 1, base = new THREE.Color(a.color || '#2fb36c');
  const trunkMat = mat('#8a5b3c', { roughness: 0.88 });
  const t = cyl(g, 0.11, 0.19, 1.05, 8, trunkMat, 0, 0.52, 0, 'trunk'); t.rotation.z = 0.04;
  cyl(g, 0.06, 0.11, 0.52, 7, trunkMat, 0.22, 0.88, 0.02, 'branch').rotation.z = -0.62;
  cyl(g, 0.055, 0.1, 0.46, 7, trunkMat, -0.19, 0.92, -0.04, 'branch').rotation.z = 0.65;
  const leafGeo = new THREE.IcosahedronGeometry(1, 1);
  const blobs = [[0,1.55,0,.8],[-.55,1.35,.08,.58],[.52,1.4,.04,.6],[.05,1.36,-.46,.6],[-.12,1.92,-.05,.54],[.28,1.72,.38,.5]];
  blobs.forEach((b, i) => {
    const c = base.clone().offsetHSL(0.0, i % 2 ? -0.03 : 0.03, i % 3 === 0 ? 0.07 : (i % 2 ? -0.045 : 0.02));
    const m = new THREE.Mesh(leafGeo, mat(c, { roughness: 0.88, flatShading: true }));
    m.position.set(b[0], b[1], b[2]); m.scale.setScalar(b[3]); m.castShadow = true; m.receiveShadow = true; m.name = 'leaf-cluster'; g.add(m);
  });
  for (let i = 0; i < 4; i++) {
    const ang = i * 1.6 + 0.3;
    sph(g, 0.09, mat('#3da35c', { roughness: 0.9 }), Math.cos(ang) * 0.46, 0.08, Math.sin(ang) * 0.4, 'grass-tuft', 7).scale.set(1.3, 0.7, 1);
    if (i % 2 === 0) sph(g, 0.06, mat(i ? '#ffd45e' : '#ff8a8f'), Math.cos(ang) * 0.5, 0.17, Math.sin(ang) * 0.44, 'tree-flower', 7);
  }
  const norm = normalizeAsset(g, { scale: s });
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

export function buildBush(args = {}) {
  const a = { scale: 1, color: '#3eb565', flowers: '#ff8a8a', ...(args || {}) };
  const g = grp(null, 'bush-root');
  const base = new THREE.Color(a.color || '#3eb565'), s = a.scale || 1, geo = new THREE.IcosahedronGeometry(1, 1);
  const blobs = [[0, .32, 0, .44, .96], [-.34, .24, .05, .31, .92], [.34, .23, .04, .32, .94], [.05, .22, -.28, .30, 1.0]];
  blobs.forEach((b, i) => {
    const m = new THREE.Mesh(geo, mat(base.clone().offsetHSL(0, i % 2 ? 0.02 : 0, i % 2 ? -0.04 : 0.03), { roughness: 0.9, flatShading: true }));
    m.position.set(b[0], b[1], b[2]); m.scale.set(b[3], b[3] * (i ? 0.85 : 1), b[3] * b[4]); m.castShadow = true; m.receiveShadow = true; m.name = 'bush-blob'; g.add(m);
  });
  if (a.flowers) {
    for (let i = 0; i < 6; i++) {
      const ang = i * 1.13 + 0.2, rr = 0.15 + (i % 3) * 0.11;
      sph(g, 0.07, mat(a.flowers, { roughness: 0.6 }), Math.cos(ang) * rr, 0.5 + (i % 2) * 0.1, Math.sin(ang) * rr * 0.8, 'bush-flower', 8);
    }
  }
  const norm = normalizeAsset(g, { scale: s });
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

export function buildPlanter(args = {}) {
  const a = { w: 1, ...(args || {}) };
  const g = grp(null, 'planter-root');
  const w = a.w || 1, stone = mat('#d9ccb8', { roughness: 0.88 }), soil = mat('#654a39', { roughness: 0.95 });
  box(g, w, 0.34, 0.38, stone, 0, 0.17, 0, 'planter-box');
  box(g, w + 0.08, 0.08, 0.46, mat('#c3b39e'), 0, 0.35, 0, 'planter-rim');
  box(g, w - 0.12, 0.05, 0.28, soil, 0, 0.39, 0, 'planter-soil');
  const leaf = mat('#46ad66', { roughness: 0.9, flatShading: true });
  const cols = ['#ffd34e', '#ff7f8a', '#fff3d8', '#ff9d4d'];
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x = -w * 0.34 + i * (w * 0.68 / (n - 1));
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), leaf);
    b.position.set(x, 0.5 + (i % 2) * 0.035, (i % 2 ? 0.04 : -0.03)); b.scale.set(1.15, 0.8, 0.95); mark(b, true, true); b.name = 'planter-shrub'; g.add(b);
    sph(g, 0.065, mat(cols[i % cols.length], { roughness: 0.6 }), x + 0.03, 0.65 + (i % 2) * 0.04, 0.05, 'planter-flower', 8);
  }
  const norm = normalizeAsset(g);
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

export function buildRock(args = {}) {
  const a = { scale: 1, color: '#a99884', ...(args || {}) };
  const g = grp(null, 'rock-root');
  const s = a.scale || 1;
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), mat(a.color || '#a99884', { roughness: 0.96, flatShading: true }));
  m.position.y = 0.3; m.scale.set(1.15, 0.86, 1.0); m.rotation.set(0.25, 0.3, 0.1); mark(m, true, true); m.name = 'rock-body'; g.add(m);
  const m2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), mat(new THREE.Color(a.color || '#a99884').offsetHSL(0, -0.02, 0.05), { roughness: 0.96, flatShading: true }));
  m2.position.set(0.36, 0.16, 0.2); m2.scale.set(1.1, 0.8, 1); m2.rotation.set(0.3, 0.9, 0.2); mark(m2, true, true); m2.name = 'rock-small'; g.add(m2);
  const norm = normalizeAsset(g, { scale: s });
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

export function buildFence(args = {}) {
  const a = { points: [[-1.5, 0, 0], [-0.5, 0, 0], [0.5, 0, 0], [1.5, 0, 0]], color: '#b97a42', ...(args || {}) };
  const g = createFence(null, { points: a.points, color: a.color });
  const norm = normalizeAsset(g);
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}
