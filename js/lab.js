import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  PALETTES, windowMat, lampMat, bulbMat, applySharedEmissives, applyPaletteToMaterial
} from './palette.js';
import {
  ASSET_CATALOG, CATEGORY_ORDER, CATEGORY_META, getCatalogItem
} from './registry.js';

/* ============================================================
 * Amber Cove Lab · 单品管理台
 *  - 与主岛共用 registry.js / assets/*.js 里的同一份 builder
 *  - 真 OrthographicCamera + OrbitControls
 *  - 资产验收状态持久化到 localStorage
 * ============================================================ */

const STORAGE_KEY = 'ambercove-lab-review-v1';
const STATES = ['pending', 'pass', 'tweak'];
const STATE_LABELS = { pending: '待修', pass: '已过检', tweak: '需微调' };
const STATE_TITLES = { pending: '待修（未检查 / 待修改）', pass: '已过检（验收通过）', tweak: '需微调（基本通过，小修）' };

const VIEW_DIRS = {
  front: [0, 0, 1],
  back: [0, 0, -1],
  left: [-1, 0, 0],
  right: [1, 0, 0],
  top: [0, 1, 0.0001],
  iso: [1, 0.85, 1]
};
const VIEW_LABELS = { front: '正', back: '背', left: '左', right: '右', top: '俯', iso: '斜 45°' };
const LIGHT_ORDER = ['day', 'sunset', 'night'];

/* ---------- 全局状态 ---------- */
let review = loadReview();
const collapsed = { buildings: false, vehicles: false, characters: false, props: false };

let renderer, scene, camera, controls, skyMat;
let hemiLight, ambientLight, sunLight;
let pedestal, gridHelper, axesHelper, groundPlane, boxHelper;
const liveBox = new THREE.Box3();

let currentItem = null;
let currentAsset = null;
let currentMaterials = [];
let partEntries = [];
let currentBox = null;
let currentSize = new THREE.Vector3(1, 1, 1);
let currentCenter = new THREE.Vector3();
let currentRadius = 1;
let fitBaseHalf = 2;
let pedestalRadius = 1;

let currentLighting = 'sunset';
let currentView = 'iso';
const currentViewDir = new THREE.Vector3(...VIEW_DIRS.iso).normalize();
let playing = true;
let elapsed = 0;
let lastTime = performance.now();
let statsAcc = 0;

let showHelpers = true, wireframeOn = false, showBox = false, showGround = true;
let toastTimer = 0;

/* ============================================================
 * 1. 初始化
 * ============================================================ */
function init() {
  clearTimeout(window.__labBootTimer);
  window.__labBooted = true;
  const notice = document.getElementById('fileNotice');
  if (notice) notice.style.display = 'none';

  initRenderer();
  initScene();
  initStage();
  initUI();
  renderCatalog();

  const firstId = (getCatalogItem('lighthouse') ? 'lighthouse' : ASSET_CATALOG[0].id);
  selectItem(firstId);
  applyLighting(currentLighting);

  window.addEventListener('resize', onResize);
  lastTime = performance.now();
  requestAnimationFrame(animate);
}

function initRenderer() {
  const stageEl = document.getElementById('stage');
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = PALETTES.sunset.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stageEl.appendChild(renderer.domElement);
}

function initScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#ffd6a3');

  // 固定视锥：单位半高 5，按物品包围盒动态调整 camera.zoom 实现适配
  camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.01, 2000);
  camera.position.set(8, 9, 10);
  camera.updateProjectionMatrix();

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.rotateSpeed = 0.8;
  controls.zoomSpeed = 0.9;
  controls.minZoom = 0.05;
  controls.maxZoom = 40;
  controls.minPolarAngle = 0.00001;
  controls.maxPolarAngle = Math.PI - 0.00001;
  controls.target.set(0, 1, 0);
  controls.update();

  // 渐变天空穹顶（与主岛同一套色板）
  skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: {
      uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uTop, uMid, uHorizon, uBottom;
      varying vec3 vDir;
      void main() {
        float v = normalize(vDir).y * 0.5 + 0.5;
        vec3 col = mix(uBottom, uHorizon, smoothstep(0.0, 0.24, v));
        col = mix(col, uMid, smoothstep(0.24, 0.54, v));
        col = mix(col, uTop, smoothstep(0.54, 0.96, v));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), skyMat);
  sky.name = 'lab-sky-dome';
  sky.frustumCulled = false;
  sky.renderOrder = -100;
  scene.add(sky);

  hemiLight = new THREE.HemisphereLight('#6c8dff', '#5c4ca0', 1.0);
  ambientLight = new THREE.AmbientLight('#9cb8ff', 0.12);
  sunLight = new THREE.DirectionalLight('#ffc48a', 3.0);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 0.1;
  sunLight.shadow.camera.far = 100;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.03;
  sunLight.shadow.radius = 3.2;
  scene.add(hemiLight, ambientLight, sunLight, sunLight.target);
}

function initStage() {
  // 圆形素色展台：顶面严格位于 y = 0
  const pedestalMat = new THREE.MeshStandardMaterial({ color: '#eae3d7', roughness: 0.9, metalness: 0.0 });
  pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.03, 1, 64), pedestalMat);
  pedestal.name = 'lab-pedestal';
  pedestal.receiveShadow = true;
  pedestal.castShadow = true;
  pedestal.position.y = -0.17;
  pedestal.scale.set(1, 0.34, 1);
  scene.add(pedestal);

  // 接地参考面（半透明圆盘，位于 y=0 上方一点点避免与展台顶面 z-fighting）
  const planeMat = new THREE.MeshBasicMaterial({ color: '#63c8ff', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  groundPlane = new THREE.Mesh(new THREE.CircleGeometry(1, 64), planeMat);
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = 0.003;
  groundPlane.renderOrder = 1;
  groundPlane.name = 'ground-reference';
  scene.add(groundPlane);

  // 坐标轴（长度在选中物品后按尺寸缩放）
  axesHelper = new THREE.AxesHelper(1);
  axesHelper.position.y = 0.008;
  axesHelper.name = 'lab-axes';
  scene.add(axesHelper);

  // 包围盒红框
  boxHelper = new THREE.Box3Helper(liveBox, 0xff3b30);
  boxHelper.material.depthTest = false;
  boxHelper.material.transparent = true;
  boxHelper.material.opacity = 0.95;
  boxHelper.renderOrder = 999;
  boxHelper.visible = false;
  boxHelper.name = 'lab-bbox-helper';
  scene.add(boxHelper);
}

/* ============================================================
 * 2. 加载 / 切换物品
 * ============================================================ */
function selectItem(id) {
  const item = getCatalogItem(id);
  if (!item) return;
  currentItem = item;

  if (currentAsset) {
    scene.remove(currentAsset.group);
    disposeAsset(currentAsset.group);
    currentAsset = null;
  }
  partEntries = [];
  elapsed = 0;

  currentAsset = item.builder({}, { name: item.id, pos: [0, 0, 0], rot: 0, args: {} });
  if (!currentAsset || !currentAsset.group) {
    console.error('[Lab] builder 未返回有效资产:', id);
    return;
  }
  const g = currentAsset.group;
  g.position.set(0, 0, 0);
  scene.add(g);
  g.updateMatrixWorld(true);

  // 材质 / 线框状态
  collectMaterials();
  applyWireframe();

  // 完整包围盒（所有部件可见时）用于镜头与展台自适应
  const full = computeVisibleBox(g, true);
  currentBox = full.box;
  full.box.getSize(currentSize);
  full.box.getCenter(currentCenter);
  currentRadius = Math.max(0.18, currentSize.length() / 2);
  fitBaseHalf = currentRadius * 1.2;

  updateOrthoCamera();
  applyCameraPosition();
  updateStageForAsset();
  applyLighting(currentLighting);
  rebuildParts();
  renderInspectorHeader();
  recomputeStats();
  updateActiveRow();

  const list = document.getElementById('catalogList');
  if (list && !list.contains(document.activeElement)) { /* 保持侧栏滚动位置 */ }
}

function disposeAsset(root) {
  root.traverse(o => {
    if (o.geometry && typeof o.geometry.dispose === 'function') o.geometry.dispose();
  });
}

function collectMaterials() {
  currentMaterials = [];
  if (!currentAsset) return;
  const seen = new Set();
  currentAsset.group.traverse(o => {
    if (!o.isMesh && !o.isSprite) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (m && !seen.has(m)) { seen.add(m); currentMaterials.push(m); }
    }
  });
}

function applyWireframe() {
  for (const m of currentMaterials) {
    if (m && 'wireframe' in m) m.wireframe = wireframeOn;
  }
}

/* ============================================================
 * 3. 镜头 / 展台
 * ============================================================ */
function computeFitZoom() {
  const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  // 固定视锥半高 5：zoom = 5 * min(1, aspect) / fitBaseHalf
  return (5 * Math.min(1, aspect)) / Math.max(fitBaseHalf, 0.01);
}

function updateOrthoCamera() {
  const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  camera.left = -5 * aspect;
  camera.right = 5 * aspect;
  camera.top = 5;
  camera.bottom = -5;
  camera.zoom = computeFitZoom();
  camera.updateProjectionMatrix();
}

function applyCameraPosition() {
  const dist = currentRadius * 4 + 3;
  camera.up.set(0, 1, 0);
  camera.position.copy(currentCenter).addScaledVector(currentViewDir, dist);
  controls.target.copy(currentCenter);
  camera.lookAt(currentCenter);
  controls.update();
}

function setViewPreset(name) {
  if (!VIEW_DIRS[name]) return;
  currentView = name;
  currentViewDir.set(...VIEW_DIRS[name]).normalize();
  if (currentAsset) { applyCameraPosition(); }
  updateViewButtons();
}

function setViewDirection(dir, label) {
  currentViewDir.copy(dir).normalize();
  currentView = label;
  if (currentAsset) applyCameraPosition();
  updateViewButtons();
}

function updateViewButtons() {
  document.querySelectorAll('#viewGroup button[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === currentView));
}

function updateStageForAsset() {
  const foot = Math.max(currentSize.x, currentSize.z, 0.35);
  pedestalRadius = Math.max(0.65, foot * 0.7 + 0.32);
  pedestal.scale.set(pedestalRadius, 0.34, pedestalRadius);
  pedestal.position.y = -0.17;

  groundPlane.scale.setScalar(Math.max(pedestalRadius * 1.55, 1.2));
  groundPlane.position.y = 0.003;
  groundPlane.visible = showGround;

  // 重建合适跨度的 GridHelper
  if (gridHelper) {
    scene.remove(gridHelper);
    gridHelper.geometry.dispose();
    if (Array.isArray(gridHelper.material)) gridHelper.material.forEach(m => m.dispose()); else gridHelper.material.dispose();
  }
  const maxDim = Math.max(foot, currentSize.y, 0.8);
  const span = Math.max(2, Math.ceil((maxDim * 1.9 + pedestalRadius) / 2) * 2);
  const divisions = Math.max(8, Math.min(48, Math.round(span / Math.max(0.35, maxDim / 14))));
  gridHelper = new THREE.GridHelper(span, divisions, 0xff7a5c, 0xffffff);
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.48;
  gridHelper.material.depthWrite = false;
  gridHelper.position.y = 0.005;
  gridHelper.name = 'lab-grid';
  gridHelper.visible = showHelpers;
  scene.add(gridHelper);

  const axesLen = Math.max(0.45, Math.min(3.5, Math.max(currentSize.x, currentSize.z) * 0.38 + 0.25));
  axesHelper.scale.setScalar(axesLen);
  axesHelper.position.set(0, 0.009, 0);
  axesHelper.visible = showHelpers;

  updateSunRig();
}

function updateSunRig() {
  const p = PALETTES[currentLighting];
  const dir = new THREE.Vector3(p.sunDir[0], p.sunDir[1], p.sunDir[2]).normalize();
  const dist = currentRadius * 5 + 14;
  sunLight.position.copy(currentCenter).addScaledVector(dir, dist);
  sunLight.target.position.copy(currentCenter);
  sunLight.target.updateMatrixWorld();
  const sc = sunLight.shadow.camera;
  const extent = Math.max(1.2, currentRadius * 1.55 + 0.7);
  sc.left = -extent; sc.right = extent; sc.top = extent; sc.bottom = -extent;
  sc.near = 0.1; sc.far = dist + currentRadius * 4 + 20;
  sc.updateProjectionMatrix();
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  updateOrthoCamera();
}

/* ============================================================
 * 4. 光照色板
 * ============================================================ */
function applyLighting(mode) {
  const p = PALETTES[mode];
  if (!p) return;
  currentLighting = mode;

  skyMat.uniforms.uTop.value.set(p.skyTop);
  skyMat.uniforms.uMid.value.set(p.skyMid);
  skyMat.uniforms.uHorizon.value.set(p.skyHorizon);
  skyMat.uniforms.uBottom.value.set(p.skyBottom);
  scene.background.set(p.skyBottom);

  sunLight.color.set(p.sunColor);
  sunLight.intensity = p.sunIntensity;
  hemiLight.color.set(p.hemiSky);
  hemiLight.groundColor.set(p.hemiGround);
  hemiLight.intensity = p.hemiIntensity;
  ambientLight.color.set('#9cb8ff');
  ambientLight.intensity = p.ambient;
  renderer.toneMappingExposure = p.exposure;

  applySharedEmissives(p);
  if (currentAsset) {
    currentAsset.group.traverse(o => {
      if (!o.isMesh && !o.isSprite) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) applyPaletteToMaterial(m, p);
    });
  }
  updateSunRig();
  document.querySelectorAll('#lightGroup button[data-light]').forEach(b => b.classList.toggle('active', b.dataset.light === mode));
}

/* ============================================================
 * 5. 体检数据：包围盒 / 网格 / 三角面 / 子部件
 * ============================================================ */
function isVisibleChain(obj, root) {
  let o = obj;
  while (o) {
    if (o.visible === false) return false;
    if (o === root) return true;
    o = o.parent;
  }
  return false;
}

function computeVisibleBox(root, includeHidden = false) {
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  let has = false;
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh || !o.geometry) return;
    if (o.userData && o.userData.excludeFromBounds) return;
    if (!includeHidden && !isVisibleChain(o, root)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (!o.geometry.boundingBox) return;
    tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    if (tmp.isEmpty()) return;
    if (!has) { box.copy(tmp); has = true; } else box.union(tmp);
  });
  return { box, has };
}

function computeStats() {
  if (!currentAsset) return { meshCount: 0, tris: 0, box: new THREE.Box3(), has: false };
  const root = currentAsset.group;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const tmp = new THREE.Box3();
  let has = false, meshCount = 0, tris = 0;
  root.traverse(o => {
    if (!o.isMesh || !o.geometry) return;
    if (!isVisibleChain(o, root)) return;
    meshCount++;
    const geo = o.geometry;
    const count = geo.index ? geo.index.count : (geo.attributes.position ? geo.attributes.position.count : 0);
    tris += Math.floor(count / 3);
    if (o.userData && o.userData.excludeFromBounds) return;
    if (!geo.boundingBox) geo.computeBoundingBox();
    if (!geo.boundingBox) return;
    tmp.copy(geo.boundingBox).applyMatrix4(o.matrixWorld);
    if (tmp.isEmpty()) return;
    if (!has) { box.copy(tmp); has = true; } else box.union(tmp);
  });
  return { meshCount, tris, box, has };
}

function recomputeStats() {
  if (!currentAsset) return;
  const stats = computeStats();
  const $ = id => document.getElementById(id);
  if (!stats.has) {
    $('mSize').textContent = '—';
    $('mMinY').textContent = '—';
    $('mMinYWrap').classList.remove('warn');
    $('mMeshes').textContent = '0';
    $('mTris').textContent = '0';
    $('mCenter').textContent = '—';
    liveBox.makeEmpty();
    boxHelper.visible = false;
    return;
  }
  const b = stats.box;
  const size = b.getSize(new THREE.Vector3());
  const center = b.getCenter(new THREE.Vector3());
  $('mSize').textContent = `${size.x.toFixed(2)} × ${size.z.toFixed(2)} × ${size.y.toFixed(2)} m`;
  const minY = b.min.y;
  $('mMinY').textContent = `${minY >= 0 ? '+' : ''}${minY.toFixed(3)} m`;
  $('mMinYWrap').classList.toggle('warn', Math.abs(minY) > 0.02);
  $('mMeshes').textContent = String(stats.meshCount);
  $('mTris').textContent = stats.tris.toLocaleString('zh-CN');
  $('mCenter').textContent = `x ${center.x.toFixed(2)} · z ${center.z.toFixed(2)}`;

  liveBox.copy(b);
  boxHelper.visible = showBox;
  boxHelper.material.opacity = 0.95;
}

function rebuildParts() {
  partEntries = [];
  const list = document.getElementById('partsList');
  list.replaceChildren();
  if (!currentAsset) return;
  const root = currentAsset.group;
  const named = [];
  root.traverse(o => {
    if (o === root) return;
    if (!o.name || o.name === 'asset-frame') return;
    if (!o.isMesh && !o.isGroup) return;
    named.push(o);
  });
  const totals = new Map();
  for (const o of named) totals.set(o.name, (totals.get(o.name) || 0) + 1);
  const seen = new Map();
  for (const obj of named) {
    const name = obj.name;
    const total = totals.get(name) || 1;
    const index = (seen.get(name) || 0) + 1;
    seen.set(name, index);
    const entry = { name, obj, visible: obj.visible !== false };
    partEntries.push(entry);
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'part-row' + (entry.visible ? '' : ' hidden-part');
    row.title = `点击隐藏 / 显示该部件：${name}${total > 1 ? ` #${index}` : ''}`;
    const eye = document.createElement('span'); eye.className = 'peye'; eye.textContent = entry.visible ? '●' : '○';
    const nm = document.createElement('span'); nm.className = 'pname'; nm.textContent = name;
    row.append(eye, nm);
    if (total > 1) { const cnt = document.createElement('span'); cnt.className = 'pcount'; cnt.textContent = `${index}/${total}`; row.append(cnt); }
    row.addEventListener('click', () => {
      entry.visible = !entry.visible;
      obj.visible = entry.visible;
      row.classList.toggle('hidden-part', !entry.visible);
      eye.textContent = entry.visible ? '●' : '○';
      recomputeStats();
    });
    list.append(row);
  }
  const countEl = document.getElementById('partCount');
  if (countEl) countEl.textContent = `${partEntries.length} 个命名部件`;
  if (!partEntries.length) {
    const empty = document.createElement('div'); empty.className = 'part-empty'; empty.textContent = '该物品没有具名子部件';
    list.append(empty);
  }
}

/* ============================================================
 * 6. 右侧信息 / 徽标
 * ============================================================ */
function renderInspectorHeader() {
  if (!currentItem) return;
  document.getElementById('assetTitle').textContent = currentItem.name;
  document.getElementById('assetId').textContent = `${currentItem.id} · ${CATEGORY_META[currentItem.category].label}`;
  document.getElementById('assetNotes').textContent = currentItem.notes || '';
  renderBadges();
}

function renderBadges() {
  if (!currentItem) return;
  const wrap = document.getElementById('assetBadges');
  wrap.replaceChildren();
  const add = (text, cls) => { const s = document.createElement('span'); s.className = 'badge' + (cls ? ' ' + cls : ''); s.textContent = text; wrap.append(s); };
  add(`${currentItem.hasAnimation ? '▶ 动画' : '静态'}`, currentItem.hasAnimation ? 'anim' : '');
  add(`正面 ${currentItem.defaultFacing || '+Z'}`, 'facing');
  const st = getReview(currentItem.id);
  add(STATE_LABELS[st], 'state-badge ' + st);
}

function updateBadgeState() {
  if (!currentItem) return;
  const wrap = document.getElementById('assetBadges');
  wrap.querySelectorAll('.state-badge').forEach(el => el.remove());
  const st = getReview(currentItem.id);
  const s = document.createElement('span');
  s.className = 'badge state-badge ' + st;
  s.textContent = STATE_LABELS[st];
  wrap.append(s);
}

/* ============================================================
 * 7. 验收状态（localStorage）
 * ============================================================ */
function loadReview() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const obj = raw ? JSON.parse(raw) : {};
    if (!obj || typeof obj !== 'object') return {};
    const out = {};
    for (const it of ASSET_CATALOG) {
      if (STATES.includes(obj[it.id])) out[it.id] = obj[it.id];
    }
    return out;
  } catch (e) { return {}; }
}

function saveReview() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(review)); } catch (e) { /* ignore quota / privacy mode */ }
}

function getReview(id) {
  return STATES.includes(review[id]) ? review[id] : 'pending';
}

function cycleReview(id) {
  const cur = getReview(id);
  const next = STATES[(STATES.indexOf(cur) + 1) % STATES.length];
  review[id] = next;
  saveReview();
  const row = document.querySelector(`.asset-row[data-id="${CSS.escape(id)}"] .state-btn`);
  if (row) {
    row.className = 'state-btn ' + next;
    row.textContent = STATE_LABELS[next];
    row.title = STATE_TITLES[next] + '（点击切换）';
  }
  updateProgress();
  if (currentItem && currentItem.id === id) updateBadgeState();
}

function updateProgress() {
  const total = ASSET_CATALOG.length;
  const pass = ASSET_CATALOG.filter(it => getReview(it.id) === 'pass').length;
  const el = document.getElementById('progress');
  if (el) el.textContent = `已过检 ${pass} / ${total}`;
}

/* ============================================================
 * 8. 左侧目录渲染 / 搜索
 * ============================================================ */
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function matchesQuery(item, q) {
  if (!q) return true;
  const hay = `${item.name} ${item.id} ${item.notes || ''} ${CATEGORY_META[item.category].label}`.toLowerCase();
  return q.split(/\s+/).filter(Boolean).every(part => hay.includes(part));
}

function renderCatalog() {
  const list = document.getElementById('catalogList');
  const input = document.getElementById('search');
  const q = (input ? input.value : '').trim().toLowerCase();
  list.replaceChildren();

  let shown = 0;
  for (const cat of CATEGORY_ORDER) {
    const items = ASSET_CATALOG.filter(it => it.category === cat && matchesQuery(it, q));
    if (!items.length) continue;
    shown += items.length;
    const isOpen = q ? true : !collapsed[cat];

    const section = document.createElement('section');
    section.className = 'cat-section';

    const head = document.createElement('button');
    head.type = 'button';
    head.className = 'cat-head' + (isOpen ? '' : ' collapsed');
    head.setAttribute('aria-expanded', String(isOpen));
    head.innerHTML = `<span class="cat-left"><span class="caret">▼</span>${CATEGORY_META[cat].icon} ${CATEGORY_META[cat].label}</span><span class="cat-count">${items.length}</span>`;
    head.addEventListener('click', () => { collapsed[cat] = !collapsed[cat]; renderCatalog(); });
    section.append(head);

    const wrap = document.createElement('div');
    wrap.className = 'cat-items' + (isOpen ? '' : ' collapsed');
    for (const item of items) {
      const row = document.createElement('div');
      row.className = 'asset-row' + (currentItem && currentItem.id === item.id ? ' active' : '');
      row.dataset.id = item.id;

      const main = document.createElement('button');
      main.type = 'button';
      main.className = 'asset-main';
      main.innerHTML = `<span class="aname">${escapeHtml(item.name)}</span><span class="ameta">${escapeHtml(item.id)} · ${item.hasAnimation ? '有动画' : '静态'}</span>`;
      main.addEventListener('click', () => selectItem(item.id));
      main.addEventListener('dblclick', () => { setViewPreset('iso'); });

      const st = getReview(item.id);
      const stateBtn = document.createElement('button');
      stateBtn.type = 'button';
      stateBtn.className = 'state-btn ' + st;
      stateBtn.textContent = STATE_LABELS[st];
      stateBtn.title = STATE_TITLES[st] + '（点击循环切换：待修 → 已过检 → 需微调）';
      stateBtn.addEventListener('click', e => { e.stopPropagation(); cycleReview(item.id); });

      row.append(main, stateBtn);
      wrap.append(row);
    }
    section.append(wrap);
    list.append(section);
  }
  if (!shown) {
    const empty = document.createElement('div');
    empty.className = 'catalog-empty';
    empty.textContent = `没有找到与“${q}”匹配的资产，试试其他关键词。`;
    list.append(empty);
  }
  updateProgress();
}

function updateActiveRow() {
  const list = document.getElementById('catalogList');
  if (!list) return;
  list.querySelectorAll('.asset-row').forEach(r => r.classList.toggle('active', !!currentItem && r.dataset.id === currentItem.id));
}

/* ============================================================
 * 9. UI 绑定 / 截图 / 提示
 * ============================================================ */
function initUI() {
  // 视角按钮
  document.querySelectorAll('#viewGroup button[data-view]').forEach(btn => {
    btn.addEventListener('click', () => setViewPreset(btn.dataset.view));
  });
  // 光照按钮
  document.querySelectorAll('#lightGroup button[data-light]').forEach(btn => {
    btn.addEventListener('click', () => applyLighting(btn.dataset.light));
  });
  // 动画播放 / 暂停
  const playBtn = document.getElementById('playToggle');
  playBtn.addEventListener('click', () => {
    playing = !playing;
    playBtn.textContent = playing ? '⏸ 暂停' : '▶ 播放';
    playBtn.setAttribute('aria-pressed', String(playing));
    playBtn.classList.toggle('paused', !playing);
    if (!playing) recomputeStats();
    toast(playing ? '动画已播放' : '动画已暂停');
  });

  // 搜索
  document.getElementById('search').addEventListener('input', renderCatalog);

  // 辅助开关
  document.getElementById('helpersToggle').addEventListener('change', e => {
    showHelpers = e.target.checked;
    if (gridHelper) gridHelper.visible = showHelpers;
    if (axesHelper) axesHelper.visible = showHelpers;
  });
  document.getElementById('wireToggle').addEventListener('change', e => {
    wireframeOn = e.target.checked;
    applyWireframe();
  });
  document.getElementById('boxToggle').addEventListener('change', e => {
    showBox = e.target.checked;
    if (showBox) recomputeStats();
    boxHelper.visible = showBox && !liveBox.isEmpty();
  });
  document.getElementById('groundToggle').addEventListener('change', e => {
    showGround = e.target.checked;
    groundPlane.visible = showGround;
  });

  // 截图
  document.getElementById('shotBtn').addEventListener('click', saveScreenshot);
}

function saveScreenshot() {
  if (!currentAsset || !currentItem) return;
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');
  const a = document.createElement('a');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  a.href = url;
  a.download = `${currentItem.id}-${currentLighting}-${stamp}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  const btn = document.getElementById('shotBtn');
  btn.classList.add('flash');
  setTimeout(() => btn.classList.remove('flash'), 700);
  toast('已保存当前视角截图 PNG');
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1700);
}

/* ============================================================
 * 10. 主循环
 * ============================================================ */
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  controls.update();

  if (currentAsset && typeof currentAsset.update === 'function' && playing) {
    elapsed += dt;
    currentAsset.update(dt, elapsed);
    statsAcc += dt;
    if (statsAcc > 0.2) { statsAcc = 0; recomputeStats(); }
  } else {
    statsAcc = 0;
  }

  renderer.render(scene, camera);
}

/* ---------- 启动 ---------- */
try {
  init();
} catch (err) {
  console.error('[Lab] 启动失败:', err);
  if (window.__labShowNotice) window.__labShowNotice();
}
