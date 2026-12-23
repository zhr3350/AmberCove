import * as THREE from 'three';
import { mat, canvasTex, bulbMat, lampMat, TEX } from '../palette.js';
import {
  grp, box, cyl, sph, mark, addBeam, makeCrate, makeBarrel, addRopeCoil,
  makeBentSail, makeHullMesh, normalizeAsset, finalizeAsset
} from '../helpers.js';

/* ============================================================
 * 载具类资产工厂
 * 规范：水平中心 (0,0)，底面 y=0，默认正面 +Z
 * ============================================================ */

/* ---------------- 黄色货卡 ---------------- */
export function buildTruck(args = {}) {
  const a = { color: '#ffcc29', ...(args || {}) };
  const g = grp(null, 'truck-root');
  const yellow = mat(a.color || '#ffcc29', { roughness: 0.5, metalness: 0.08 });
  const yellowDark = mat('#e3ae17', { roughness: 0.56 });
  const tire = mat('#27313a', { roughness: 0.85 }), rim = mat('#fff0cf', { roughness: 0.5, metalness: 0.15 });
  const glass = mat('#254b72', { roughness: 0.2, metalness: 0.3 });
  const chrome = mat('#d7dee6', { roughness: 0.32, metalness: 0.55 });
  const bedWood = mat('#c58f56', { roughness: 0.84 }), bedDark = mat('#96643b', { roughness: 0.86 });
  // 车轮
  [[0.68, 0.46], [0.68, -0.46], [-0.72, 0.46], [-0.72, -0.46]].forEach(([x, z], i) => {
    const wh = cyl(g, 0.28, 0.28, 0.19, 16, tire, x, 0.28, z, `truck-wheel-${i}`); wh.rotation.x = Math.PI / 2;
    const rm = cyl(g, 0.145, 0.145, 0.2, 12, rim, x, 0.28, z, 'truck-rim'); rm.rotation.x = Math.PI / 2;
    const hub = cyl(g, 0.055, 0.055, 0.215, 8, yellowDark, x, 0.28, z, 'truck-hub'); hub.rotation.x = Math.PI / 2;
  });
  for (const z of [-0.47, 0.47]) { box(g, 0.64, 0.13, 0.22, yellowDark, 0.68, 0.58, z, 'truck-fender'); box(g, 0.64, 0.13, 0.22, yellowDark, -0.72, 0.58, z, 'truck-fender'); }
  // 底盘与发动机盖
  box(g, 2.22, 0.16, 0.86, yellowDark, -0.03, 0.48, 0, 'truck-chassis');
  box(g, 0.82, 0.32, 0.92, yellow, 0.73, 0.73, 0, 'truck-engine');
  // 驾驶室
  box(g, 0.96, 0.76, 0.94, yellow, 0.34, 1.02, 0, 'truck-cab');
  box(g, 1.04, 0.11, 1.0, yellowDark, 0.34, 1.43, 0, 'truck-roof');
  const ws = box(g, 0.045, 0.45, 0.76, glass, 0.835, 1.13, 0, 'truck-windshield'); ws.rotation.z = -0.14;
  for (const z of [-0.475, 0.475]) {
    box(g, 0.44, 0.39, 0.045, glass, 0.46, 1.12, z, 'truck-side-window');
    box(g, 0.05, 0.42, 0.045, yellowDark, 0.68, 1.12, z, 'window-pillar');
  }
  box(g, 0.08, 0.5, 0.08, yellowDark, 0.84, 1.1, 0.42, 'mirror-arm');
  box(g, 0.06, 0.17, 0.18, glass, 0.88, 1.28, 0.48, 'truck-mirror');
  // 车头细节
  box(g, 0.08, 0.27, 0.54, mat('#39434c'), 1.145, 0.76, 0, 'truck-grille');
  for (let k = 0; k < 3; k++) box(g, 0.095, 0.035, 0.48, chrome, 1.16, 0.68 + k * 0.075, 0, 'grille-bar');
  for (const z of [-0.31, 0.31]) { const hl = cyl(g, 0.105, 0.105, 0.07, 14, bulbMat, 1.16, 0.78, z, 'truck-headlight'); hl.rotation.z = Math.PI / 2; }
  box(g, 0.13, 0.14, 1.02, chrome, 1.18, 0.52, 0, 'truck-bumper');
  box(g, 0.08, 0.14, 1.0, chrome, -1.2, 0.5, 0, 'truck-rear-bumper');
  // 货斗与木板围栏
  box(g, 1.38, 0.15, 0.98, bedWood, -0.54, 0.65, 0, 'truck-bed-floor');
  for (const z of [-0.49, 0.49]) {
    box(g, 1.38, 0.14, 0.08, bedWood, -0.54, 0.78, z, 'truck-bed-side');
    box(g, 1.38, 0.14, 0.08, bedDark, -0.54, 0.92, z, 'truck-bed-side');
    for (let k = 0; k < 3; k++) box(g, 0.09, 0.36, 0.1, bedDark, -1.1 + k * 0.56, 0.82, z, 'bed-stake');
  }
  box(g, 0.1, 0.38, 1.02, bedWood, -1.24, 0.81, 0, 'truck-tailgate');
  box(g, 0.1, 0.38, 1.02, bedWood, 0.16, 0.81, 0, 'truck-bed-headboard');
  // 货斗里的彩色果蔬箱
  const crateSpots = [[-0.93, 0.9, -0.2], [-0.93, 0.9, 0.2], [-0.52, 0.9, 0], [-0.12, 0.9, -0.2], [-0.12, 0.9, 0.2]];
  const produce = ['#ff8a3d', '#58bf68', '#ffd34e', '#e85a3c', '#8fd35e'];
  crateSpots.forEach((c, i) => {
    makeCrate(g, 0.34, c[0], c[1], c[2], (i % 2 ? -1 : 1) * 0.06, '#d3a066', '#9a693a');
    for (let k = 0; k < 3; k++) sph(g, 0.065, mat(produce[(i + k) % produce.length], { roughness: 0.6 }), c[0] - 0.09 + k * 0.09, c[1] + 0.215, c[2] + (k % 2 ? 0.06 : -0.04), 'truck-produce', 8);
  });
  // 车头原始朝 +X，统一旋转到 +Z 正面
  const norm = normalizeAsset(g, { frontRotateY: -Math.PI / 2 });
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

/* ---------------- GELATO 冰淇淋推车 ---------------- */
export function buildIceCreamCart(args = {}) {
  const g = grp(null, 'ice-cream-root');
  const cream = mat('#fff6e8', { roughness: 0.62 }), coral = mat('#ff7f8f', { roughness: 0.62 });
  const woodDark = mat('#7a5138', { roughness: 0.8 });
  for (let ix = -1; ix <= 1; ix += 2) for (let iz = -1; iz <= 1; iz += 2) {
    const wm = mat('#fff1d9', { roughness: 0.55 });
    const wheel = cyl(g, 0.24, 0.24, 0.09, 16, wm, ix * 0.5, 0.25, iz * 0.26, 'cart-wheel');
    wheel.rotation.z = Math.PI / 2;
    const hub = cyl(g, 0.09, 0.09, 0.11, 12, coral, ix * 0.53, 0.25, iz * 0.26, 'wheel-hub'); hub.rotation.z = Math.PI / 2;
  }
  box(g, 0.94, 0.66, 0.64, cream, 0, 0.82, 0, 'cart-body');
  box(g, 1.0, 0.12, 0.7, coral, 0, 0.48, 0, 'cart-skirt');
  box(g, 1.02, 0.12, 0.72, mat('#e8cfae'), 0, 1.17, 0, 'cart-counter');
  const labelTex = canvasTex(256, 64, (c) => {
    c.fillStyle = '#fff6e8'; c.fillRect(0, 0, 256, 64);
    c.strokeStyle = '#ff7f8f'; c.lineWidth = 6; c.strokeRect(5, 5, 246, 54);
    c.fillStyle = '#e05a6e'; c.font = 'bold 34px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GELATO', 128, 34);
  });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.19), new THREE.MeshBasicMaterial({ map: labelTex }));
  label.position.set(0, 0.86, 0.326); label.name = 'gelato-label'; g.add(label);
  for (let iz = -1; iz <= 1; iz += 2) box(g, 0.52, 0.055, 0.055, woodDark, -0.7, 1.04, iz * 0.22, 'cart-handle');
  box(g, 0.055, 0.055, 0.5, woodDark, -0.95, 1.04, 0, 'cart-handle-bar');
  const scoopCols = ['#ff8fa3', '#ffd45e', '#6fd8c2'];
  for (let i = 0; i < 3; i++) {
    const x = -0.26 + i * 0.26;
    cyl(g, 0.075, 0.022, 0.22, 10, mat('#d99a58', { roughness: 0.82 }), x, 1.33, 0.06, 'waffle-cone');
    sph(g, 0.1, mat(scoopCols[i], { roughness: 0.55 }), x, 1.48, 0.06, 'ice-scoop', 12);
    sph(g, 0.075, mat(i === 1 ? '#ff7f8f' : '#fff2cf', { roughness: 0.55 }), x + 0.01, 1.58, 0.06, 'ice-scoop-top', 10);
  }
  cyl(g, 0.035, 0.045, 1.65, 8, woodDark, 0.28, 1.92, -0.12, 'umbrella-pole');
  const ux = 0.28, uy = 2.62, uz = -0.12;
  for (let i = 0; i < 8; i++) {
    const wedge = new THREE.Mesh(new THREE.ConeGeometry(0.98, 0.38, 1, 1, true, i * Math.PI / 4, Math.PI / 4), mat(i % 2 ? '#fff4e4' : (i % 4 === 0 ? '#ff8a9b' : '#ff6f84'), { roughness: 0.7, side: THREE.DoubleSide }));
    wedge.position.set(ux, uy, uz); wedge.rotation.y = Math.PI / 8; wedge.castShadow = true; wedge.name = 'umbrella-wedge'; g.add(wedge);
  }
  sph(g, 0.075, mat('#ffd45e'), ux, uy + 0.22, uz, 'umbrella-finial', 10);
  for (let i = 0; i < 8; i++) {
    const ang = i * Math.PI / 4 + Math.PI / 8;
    sph(g, 0.075, mat(i % 2 ? '#fff4e4' : '#ff7f8f'), ux + Math.sin(ang) * 0.94, uy - 0.2, uz + Math.cos(ang) * 0.94, 'umbrella-scallop', 8);
  }
  const norm = normalizeAsset(g);
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

/* ---------------- 黄色港口吊机 ---------------- */
export function buildCrane(args = {}) {
  const a = { armYaw: -0.32, armPitch: 0.58, armLen: 4.0, scale: 1.15, ...(args || {}) };
  const g = grp(null, 'crane-root');
  const yellow = mat('#ffcc29', { roughness: 0.5, metalness: 0.12, emissive: '#ffb300', emissiveIntensity: 0.05 });
  const yellowDark = mat('#e2a818', { roughness: 0.56, metalness: 0.12 });
  const steel = mat('#3c4652', { roughness: 0.56, metalness: 0.35 });
  const cableMat = mat('#2f343c', { roughness: 0.55, metalness: 0.3 });
  // 履带底盘
  for (let side = -1; side <= 1; side += 2) {
    box(g, 0.28, 0.24, 1.2, steel, side * 0.43, 0.14, 0, 'crawler-track');
    box(g, 0.3, 0.07, 1.24, mat('#252d36'), side * 0.43, 0.27, 0, 'track-tread');
    for (let k = 0; k < 5; k++) cyl(g, 0.12, 0.12, 0.3, 10, mat('#5c6876', { metalness: 0.35, roughness: 0.45 }), side * 0.43, 0.14, -0.45 + k * 0.225, 'track-wheel').rotation.z = Math.PI / 2;
  }
  box(g, 1.02, 0.2, 1.16, yellowDark, 0, 0.32, 0, 'crane-chassis');
  cyl(g, 0.46, 0.5, 0.2, 16, steel, 0, 0.5, 0, 'turntable');
  const yaw = grp(g, 'crane-yaw'); yaw.rotation.y = a.armYaw;
  // 回转机身与驾驶室
  box(g, 1.06, 0.26, 1.0, yellowDark, -0.08, 0.69, 0, 'crane-carriage');
  box(g, 0.94, 0.78, 0.76, yellow, -0.12, 1.2, 0, 'crane-cab');
  box(g, 0.52, 0.4, 0.05, mat('#bdf1ff', { roughness: 0.2, metalness: 0.2, emissive: '#68d9ff', emissiveIntensity: 0.2 }), 0.06, 1.3, 0.39, 'crane-window');
  box(g, 0.56, 0.08, 0.06, yellowDark, 0.06, 1.53, 0.4, 'crane-window-frame');
  box(g, 0.5, 0.34, 0.62, steel, 0.34, 0.82, 0, 'crane-engine');
  box(g, 0.22, 0.62, 0.72, mat('#4e5967', { roughness: 0.6 }), -0.64, 1.1, 0, 'crane-counterweight');
  // A 形支架
  addBeam(yaw, new THREE.Vector3(-0.25, 1.58, 0), new THREE.Vector3(-0.08, 2.4, 0), 0.07, yellow, 'crane-gantry-a');
  addBeam(yaw, new THREE.Vector3(0.2, 1.58, 0), new THREE.Vector3(-0.08, 2.4, 0), 0.07, yellow, 'crane-gantry-b');
  sph(yaw, 0.13, yellowDark, -0.08, 2.42, 0, 'crane-gantry-joint', 10);
  // 吊臂
  const L = a.armLen, pitch = a.armPitch;
  const boomPivot = grp(yaw, 'crane-boom-pivot'); boomPivot.position.set(0.16, 1.48, 0); boomPivot.rotation.z = pitch;
  box(boomPivot, L, 0.2, 0.24, yellow, L / 2, 0, 0, 'crane-boom-main');
  box(boomPivot, L * 0.9, 0.085, 0.14, yellowDark, L * 0.48, 0.24, 0, 'crane-boom-top');
  for (let k = 0; k < 6; k++) {
    const bx = 0.35 + k * (L - 0.55) / 5;
    const br = box(boomPivot, 0.065, 0.34, 0.16, yellowDark, bx, 0.12, 0, 'boom-lattice');
    br.rotation.z = k % 2 ? 0.72 : -0.72;
  }
  const tip = cyl(boomPivot, 0.16, 0.16, 0.3, 12, steel, L, 0, 0, 'boom-pulley'); tip.rotation.x = Math.PI / 2;
  cyl(boomPivot, 0.18, 0.18, 0.32, 12, steel, 0.12, 0, 0, 'boom-shoulder').rotation.x = Math.PI / 2;
  // 拉索
  addBeam(yaw, new THREE.Vector3(-0.08, 2.4, 0), new THREE.Vector3(0.16 + L * 0.55 * Math.cos(pitch), 1.48 + L * 0.55 * Math.sin(pitch) + 0.26, 0), 0.022, cableMat, 'crane-cable-top');
  addBeam(yaw, new THREE.Vector3(-0.08, 2.4, 0), new THREE.Vector3(0.16 + L * 0.88 * Math.cos(pitch), 1.48 + L * 0.88 * Math.sin(pitch) + 0.26, 0), 0.022, cableMat, 'crane-cable-tip');
  // 吊绳与悬吊木箱
  const tx = 0.16 + L * Math.cos(pitch), ty = 1.48 + L * Math.sin(pitch);
  const hookPivot = grp(yaw, 'crane-hook-pivot'); hookPivot.position.set(tx, ty, 0); hookPivot.rotation.z = -pitch;
  cyl(hookPivot, 0.026, 0.026, 1.15, 6, cableMat, 0, -0.58, 0, 'crane-hook-cable');
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.032, 6, 14, Math.PI * 1.45), steel);
  hook.position.set(0, -1.2, 0); hook.rotation.z = 0.6; hook.castShadow = true; hook.name = 'crane-hook'; hookPivot.add(hook);
  for (let s = -1; s <= 1; s += 2) addBeam(hookPivot, new THREE.Vector3(0, -1.18, 0), new THREE.Vector3(s * 0.28, -1.5, 0), 0.02, cableMat, 'crate-sling');
  addBeam(hookPivot, new THREE.Vector3(0, -1.18, 0), new THREE.Vector3(0, -1.5, 0.28), 0.02, cableMat, 'crate-sling');
  addBeam(hookPivot, new THREE.Vector3(0, -1.18, 0), new THREE.Vector3(0, -1.5, -0.28), 0.02, cableMat, 'crate-sling');
  makeCrate(hookPivot, 0.62, 0, -1.78, 0, 0.28, '#d7a367', '#986739');

  // 原始吊臂朝 +X，统一旋转到 +Z 正面
  const norm = normalizeAsset(g, { frontRotateY: -Math.PI / 2, scale: a.scale });
  const baseZ = -pitch;
  const update = (dt, time) => {
    hookPivot.rotation.z = baseZ + Math.sin(time * 1.05) * 0.055;
    hookPivot.rotation.x = Math.sin(time * 0.82 + 0.8) * 0.045;
  };
  return finalizeAsset(g, update, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

/* ---------------- 小木艇（随波起伏） ---------------- */
export function buildRowboat(args = {}) {
  const a = { color: '#c88a4d', ...(args || {}) };
  const g = grp(null, 'rowboat-root');
  const wood = mat(a.color || '#c88a4d', { roughness: 0.78 }), dark = mat('#7c4c2d', { roughness: 0.84 }), cream = mat('#fff2dc', { roughness: 0.6 });
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.88); shape.quadraticCurveTo(0.26, 0.62, 0.37, 0.05);
  shape.quadraticCurveTo(0.4, -0.42, 0.29, -0.64); shape.lineTo(-0.29, -0.64);
  shape.quadraticCurveTo(-0.4, -0.42, -0.37, 0.05); shape.quadraticCurveTo(-0.26, 0.62, 0, 0.88);
  const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.035, bevelSegments: 2, curveSegments: 8 });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, wood); hull.position.y = 0.12; hull.castShadow = true; hull.receiveShadow = true; hull.name = 'rowboat-hull'; g.add(hull);
  const innerShape = shape.clone();
  const inner = new THREE.Mesh(new THREE.ShapeGeometry(innerShape, 10), mat('#5d3d2b', { roughness: 0.92 }));
  inner.rotation.x = -Math.PI / 2; inner.scale.set(0.76, 0.8, 1); inner.position.set(0, 0.18, -0.05); inner.name = 'rowboat-interior'; g.add(inner);
  const rimMat = mat('#e2b47e', { roughness: 0.72 });
  addBeam(g, new THREE.Vector3(-0.35, 0.2, 0.02), new THREE.Vector3(-0.25, 0.2, 0.6), 0.045, rimMat, 'gunwale');
  addBeam(g, new THREE.Vector3(0.35, 0.2, 0.02), new THREE.Vector3(0.25, 0.2, 0.6), 0.045, rimMat, 'gunwale');
  addBeam(g, new THREE.Vector3(-0.35, 0.2, 0.02), new THREE.Vector3(-0.28, 0.2, -0.62), 0.045, rimMat, 'gunwale');
  addBeam(g, new THREE.Vector3(0.35, 0.2, 0.02), new THREE.Vector3(0.28, 0.2, -0.62), 0.045, rimMat, 'gunwale');
  addBeam(g, new THREE.Vector3(-0.28, 0.2, -0.62), new THREE.Vector3(0.28, 0.2, -0.62), 0.05, rimMat, 'transom');
  box(g, 0.62, 0.065, 0.17, rimMat, 0, 0.15, 0.24, 'rowboat-bench');
  box(g, 0.65, 0.065, 0.17, rimMat, 0, 0.15, -0.26, 'rowboat-bench');
  addBeam(g, new THREE.Vector3(0.2, 0.24, -0.5), new THREE.Vector3(0.43, 0.24, 0.42), 0.028, mat('#d9ad76'), 'oar');
  addBeam(g, new THREE.Vector3(-0.2, 0.24, -0.5), new THREE.Vector3(-0.43, 0.24, 0.42), 0.028, mat('#d9ad76'), 'oar');
  const blade = box(g, 0.17, 0.035, 0.36, mat('#e5be88', { roughness: 0.7 }), 0.46, 0.24, 0.54, 'oar-blade'); blade.rotation.y = 0.2;
  cyl(g, 0.07, 0.09, 0.12, 8, cream, 0, 0.24, 0.48, 'bow-cap');

  const update = (dt, time) => {
    const baseY = g.userData.baseY ?? 0;
    const phase = g.userData.phase ?? 0;
    g.position.y = baseY + Math.sin(time * 1.35 + phase) * 0.024;
    g.rotation.z = Math.sin(time * 1.05 + phase) * 0.035;
    g.rotation.x = Math.cos(time * 0.9 + phase) * 0.023;
  };
  return finalizeAsset(g, update, { placementOffset: [0, 0, 0], placementRot: 0 });
}

/* ---------------- 白帆船 ---------------- */
export function buildSailboat(args = {}) {
  const a = { path: { phase: 0 }, ...(args || {}) };
  const g = grp(null, 'sailboat-root');
  const body = grp(g, 'sailboat-body');
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.5); shape.quadraticCurveTo(0.36, 1.32, 0.56, 0.52);
  shape.quadraticCurveTo(0.64, -0.55, 0.46, -1.25); shape.lineTo(-0.46, -1.25);
  shape.quadraticCurveTo(-0.64, -0.55, -0.56, 0.52); shape.quadraticCurveTo(-0.36, 1.32, 0, 1.5);
  const red = mat('#e8523f', { roughness: 0.55 });
  const hullMat = mat('#fff8ee', { roughness: 0.62 });
  const band = makeHullMesh(shape, 0.2, red, 0.035); band.position.y = 0.085; band.scale.set(1.025, 1, 1.015); band.name = 'hull-red-band'; body.add(band);
  const hull = makeHullMesh(shape, 0.58, hullMat, 0.035); hull.position.y = 0.2; hull.name = 'sailboat-hull'; body.add(hull);
  const deckShape = shape.clone();
  const deck = new THREE.Mesh(new THREE.ShapeGeometry(deckShape, 10), mat('#d9ab70', { roughness: 0.8 }));
  deck.rotation.x = -Math.PI / 2; deck.scale.set(0.83, 0.88, 1); deck.position.set(0, 0.222, -0.08); deck.receiveShadow = true; deck.name = 'sailboat-deck'; body.add(deck);
  box(body, 0.68, 0.42, 0.88, mat('#fff5e2', { roughness: 0.62 }), 0, 0.43, -0.42, 'sailboat-cabin');
  box(body, 0.78, 0.09, 0.98, mat('#e85a3c', { roughness: 0.6 }), 0, 0.68, -0.42, 'sailboat-cabin-roof');
  for (const z of [-0.68, -0.42, -0.16]) for (let side = -1; side <= 1; side += 2) {
    const port = cyl(body, 0.085, 0.085, 0.05, 12, mat('#2f5c84', { roughness: 0.22, metalness: 0.25 }), side * 0.355, 0.46, z, 'porthole');
    port.rotation.z = Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.024, 6, 14), mat('#e5c591'));
    ring.position.set(side * 0.38, 0.46, z); ring.rotation.y = Math.PI / 2; ring.name = 'porthole-ring'; body.add(ring);
  }
  const mastMat = mat('#e7c18c', { roughness: 0.68 });
  cyl(body, 0.04, 0.065, 3.45, 10, mastMat, 0, 1.94, 0.12, 'sailboat-mast');
  const boom = cyl(body, 0.04, 0.04, 1.2, 8, mastMat, 0, 1.08, -0.46, 'sailboat-boom'); boom.rotation.x = Math.PI / 2;
  const sailMat = new THREE.MeshStandardMaterial({ color: '#fff4dd', roughness: 0.72, side: THREE.DoubleSide, emissive: '#ffe4b8', emissiveIntensity: 0.08 });
  const mainSail = makeBentSail([0, 3.38, 0.16], [0, 1.14, 0.08], [0, 1.14, -1.02], 0.34, sailMat); mainSail.name = 'main-sail'; body.add(mainSail);
  const jib = makeBentSail([0, 3.12, 0.26], [0, 0.42, 1.22], [0, 1.02, 0.2], 0.28, sailMat); jib.name = 'jib-sail'; body.add(jib);
  addBeam(body, new THREE.Vector3(0, 3.56, 0.12), new THREE.Vector3(0, 0.35, 1.4), 0.02, mat('#7b5b42'), 'forestay');
  addBeam(body, new THREE.Vector3(0, 3.56, 0.12), new THREE.Vector3(0, 0.3, -1.22), 0.02, mat('#7b5b42'), 'backstay');
  const flagGeo = new THREE.BufferGeometry();
  flagGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.48, -0.13, 0.05, 0, -0.3, 0], 3)); flagGeo.computeVertexNormals();
  const flag = new THREE.Mesh(flagGeo, mat('#e8523f', { side: THREE.DoubleSide, roughness: 0.65 })); flag.position.set(0.02, 3.74, 0.12); flag.name = 'sailboat-pennant'; body.add(flag);
  sph(body, 0.075, mat('#ffd36a', { metalness: 0.35, roughness: 0.4 }), 0, 3.69, 0.12, 'mast-finial', 10);
  const foamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.88, 26), foamMat);
  ring.rotation.x = -Math.PI / 2; ring.scale.set(0.98, 1.78, 1); ring.position.set(0, 0.02, -0.08); ring.renderOrder = 3; ring.name = 'foam-ring'; g.add(ring);
  g.userData.foamRing = ring;
  g.scale.setScalar(1.07);

  const phase = a.path?.phase ?? 0;
  const update = (dt, time) => {
    body.rotation.z = Math.sin(time * 1.35 + phase) * 0.036;
    body.rotation.x = Math.sin(time * 1.05 + phase) * 0.025;
    foamMat.opacity = 0.3 + Math.sin(time * 1.6 + phase) * 0.035;
  };
  return finalizeAsset(g, update, {
    placementOffset: [0, 0, 0], placementRot: 0, worldDriven: true,
    refs: { body, foamRing: ring, funnelLocal: null }
  });
}

/* ---------------- 吐烟圈拖船 ---------------- */
export function buildTugboat(args = {}) {
  const a = { path: { phase: 0 }, ...(args || {}) };
  const g = grp(null, 'tugboat-root');
  const body = grp(g, 'tugboat-body');
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.2); shape.quadraticCurveTo(0.42, 0.98, 0.62, 0.36);
  shape.quadraticCurveTo(0.67, -0.5, 0.48, -0.98); shape.lineTo(-0.48, -0.98);
  shape.quadraticCurveTo(-0.67, -0.5, -0.62, 0.36); shape.quadraticCurveTo(-0.42, 0.98, 0, 1.2);
  const charcoal = mat('#202b36', { roughness: 0.62 }), red = mat('#dc4538', { roughness: 0.58 }), cream = mat('#fff6e6', { roughness: 0.62 });
  const hullBand = makeHullMesh(shape, 0.2, red, 0.035); hullBand.position.y = 0.05; hullBand.scale.set(1.025, 1, 1.012); hullBand.name = 'tug-red-band'; body.add(hullBand);
  const hull = makeHullMesh(shape, 0.55, charcoal, 0.035); hull.position.y = 0.16; hull.name = 'tug-hull'; body.add(hull);
  const deck = new THREE.Mesh(new THREE.ShapeGeometry(shape.clone(), 10), mat('#d7a36a', { roughness: 0.8 }));
  deck.rotation.x = -Math.PI / 2; deck.scale.set(0.84, 0.89, 1); deck.position.set(0, 0.182, -0.02); deck.receiveShadow = true; deck.name = 'tug-deck'; body.add(deck);
  addBeam(body, new THREE.Vector3(-0.58, 0.3, 0.28), new THREE.Vector3(0.58, 0.3, 0.28), 0.045, cream, 'tug-rub-rail');
  addBeam(body, new THREE.Vector3(-0.58, 0.3, -0.4), new THREE.Vector3(0.58, 0.3, -0.4), 0.036, red, 'tug-stripe');
  for (let side = -1; side <= 1; side += 2) {
    for (const z of [-0.55, -0.12, 0.34]) {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.055, 7, 14), mat('#1b242c', { roughness: 0.9 }));
      tire.position.set(side * 0.64, 0.28, z); tire.rotation.y = Math.PI / 2; tire.castShadow = true; tire.name = 'tug-fender-tire'; body.add(tire);
    }
  }
  box(body, 0.84, 0.62, 0.94, cream, 0, 0.5, -0.2, 'tug-cabin');
  box(body, 0.92, 0.09, 1.02, red, 0, 0.85, -0.2, 'tug-cabin-roof');
  box(body, 0.62, 0.38, 0.46, cream, 0, 1.08, 0.08, 'tug-bridge');
  box(body, 0.72, 0.085, 0.56, red, 0, 1.31, 0.08, 'tug-bridge-roof');
  const glass = mat('#274f73', { roughness: 0.2, metalness: 0.28 });
  for (let side = -1; side <= 1; side += 2) {
    box(body, 0.2, 0.2, 0.045, glass, side * 0.155, 1.09, 0.318, 'tug-bridge-window');
    box(body, 0.045, 0.2, 0.27, glass, side * 0.316, 1.09, 0.1, 'tug-side-window');
    box(body, 0.045, 0.24, 0.3, glass, side * 0.426, 0.6, 0.08, 'tug-cabin-window');
  }
  box(body, 0.42, 0.38, 0.05, red, 0, 0.94, -0.675, 'tug-cabin-rear-door');
  cyl(body, 0.065, 0.065, 0.04, 12, cream, 0, 0.94, -0.7, 'tug-door-porthole').rotation.x = Math.PI / 2;
  const funnelMat = mat('#1c2731', { roughness: 0.48, metalness: 0.15 });
  cyl(body, 0.16, 0.19, 0.95, 16, funnelMat, 0, 1.34, -0.42, 'tug-funnel');
  cyl(body, 0.192, 0.192, 0.19, 16, cream, 0, 1.45, -0.42, 'tug-funnel-band');
  cyl(body, 0.185, 0.17, 0.12, 16, funnelMat, 0, 1.85, -0.42, 'tug-funnel-crown');
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 18), funnelMat);
  crownRing.rotation.x = Math.PI / 2; crownRing.position.set(0, 1.92, -0.42); crownRing.castShadow = true; crownRing.name = 'tug-funnel-ring'; body.add(crownRing);
  cyl(body, 0.028, 0.04, 1.05, 8, mat('#b78a58'), 0, 1.7, 0.15, 'tug-mast');
  box(body, 0.62, 0.045, 0.045, mat('#b78a58'), 0, 1.96, 0.15, 'tug-yardarm');
  sph(body, 0.07, lampMat, 0, 2.25, 0.15, 'tug-mast-lamp', 10);
  addBeam(body, new THREE.Vector3(0, 2.18, 0.15), new THREE.Vector3(0, 0.3, 1.08), 0.018, mat('#56483d'), 'tug-forestay');
  addBeam(body, new THREE.Vector3(0, 2.18, 0.15), new THREE.Vector3(0, 0.85, -0.62), 0.018, mat('#56483d'), 'tug-backstay');
  const railMat = mat('#31414f', { roughness: 0.5, metalness: 0.3 });
  for (let i = 0; i < 5; i++) {
    const tt = i / 4, z = 0.62 + tt * 0.5, xr = 0.36 * (1 - tt * 0.72);
    for (let side = -1; side <= 1; side += 2) cyl(body, 0.022, 0.022, 0.34, 6, railMat, side * xr, 0.35, z, 'tug-bow-post');
  }
  for (let side = -1; side <= 1; side += 2) addBeam(body, new THREE.Vector3(side * 0.36, 0.52, 0.62), new THREE.Vector3(side * 0.1, 0.52, 1.12), 0.026, railMat, 'tug-bow-rail');
  const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.06, 8, 18), mat('#fff5e4', { roughness: 0.6 }));
  buoy.position.set(0, 0.95, -0.69); buoy.castShadow = true; buoy.name = 'tug-buoy'; body.add(buoy);
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.064, 8, 5, 0.52), red);
    seg.position.copy(buoy.position); seg.rotation.z = i * Math.PI / 2 + 0.35; seg.name = 'tug-buoy-stripe'; body.add(seg);
  }
  makeBarrel(body, 0.28, 0.18, -0.82, 0.55, '#b57a48');
  addRopeCoil(body, -0.28, 0.19, -0.78, 0.16, '#d8b47b');
  const foamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.36, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.95, 26), foamMat);
  ring.rotation.x = -Math.PI / 2; ring.scale.set(0.98, 1.42, 1); ring.position.set(0, 0.025, 0.02); ring.renderOrder = 3; ring.name = 'foam-ring'; g.add(ring);
  g.scale.setScalar(1.05);

  const funnelLocal = new THREE.Vector3(0, 2.02, -0.42);
  const phase = a.path?.phase ?? 0;
  // 本地烟圈发射器：仅管理台调用 update 时才创建（主岛由世界粒子池负责，观感保持一致）
  let localRings = null, ringAcc = 0;
  function ensureLocalRings() {
    if (localRings) return;
    localRings = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.SpriteMaterial({ map: TEX.ring, color: '#fffdf8', transparent: true, opacity: 0, depthWrite: false });
      const s = new THREE.Sprite(m); s.visible = false; s.renderOrder = 8; s.name = `smoke-ring-${i}`;
      g.add(s);
      localRings.push({ sprite: s, active: false, age: 0, life: 2.3, vel: new THREE.Vector3(), spin: 0 });
    }
  }
  function updateLocalRings(dt) {
    ensureLocalRings();
    ringAcc += dt;
    if (ringAcc > 0.42) {
      ringAcc %= 0.42;
      const r = localRings.find(q => !q.active);
      if (r) {
        r.active = true; r.age = 0; r.life = 2.3 * (0.9 + Math.random() * 0.2);
        r.vel.set((Math.random() - 0.5) * 0.18, 0.62 + Math.random() * 0.12, 0.06);
        r.spin = (Math.random() - 0.5) * 0.9;
        r.sprite.position.copy(funnelLocal);
        r.sprite.visible = true;
        r.sprite.material.rotation = Math.random() * 6.28;
        r.sprite.scale.setScalar(0.24);
        r.sprite.material.opacity = 0.88;
      }
    }
    for (const r of localRings) {
      if (!r.active) continue;
      r.age += dt;
      const t = r.age / r.life;
      if (t >= 1) { r.active = false; r.sprite.visible = false; continue; }
      r.vel.multiplyScalar(Math.max(0, 1 - 0.22 * dt));
      r.sprite.position.addScaledVector(r.vel, dt);
      r.sprite.scale.setScalar(0.24 + (0.92 - 0.24) * Math.pow(t, 0.72));
      r.sprite.material.rotation += r.spin * dt;
      r.sprite.material.opacity = 0.88 * Math.pow(1 - t, 1.1) * Math.min(1, t * 10 + 0.25);
    }
  }
  const update = (dt, time) => {
    body.rotation.z = Math.sin(time * 1.35 + phase) * 0.036;
    body.rotation.x = Math.sin(time * 1.05 + phase) * 0.025;
    foamMat.opacity = 0.36 + Math.sin(time * 1.6 + phase) * 0.035;
    updateLocalRings(dt);
  };
  return finalizeAsset(g, update, {
    placementOffset: [0, 0, 0], placementRot: 0, worldDriven: true,
    refs: { body, foamRing: ring, funnelLocal }
  });
}
