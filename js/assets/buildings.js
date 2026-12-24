import * as THREE from 'three';
import { mat, TEX, windowMat, lampMat, bulbMat } from '../palette.js';
import {
  grp, box, cyl, sph, mark, gableGeo, createGableRoof, addWindow,
  makeCrate, makeBarrel, addRopeCoil, addBeam, normalizeAsset, finalizeAsset, createSmokeEmitter
} from '../helpers.js';
import { WORLD_CONFIG } from '../world.js';

/* ============================================================
 * 建筑类资产工厂
 * 规范：水平中心 (0,0)，底面 y=0，默认正面 +Z
 * 返回 { group, update?, placementOffset, placementRot, ... }
 * ============================================================ */

/* ---------------- 4 色小屋 ---------------- */
const HOUSE_BASE = {
  w: 2.7, h: 2.0, d: 2.45,
  wall: '#fff0d2', roof: '#e85a3c', shutter: '#35a47e', door: '#2b8a78',
  awning: '#3fa9a1', trim: '#fffaf1', chimney: true, flowers: true
};

function createHouseBuilder(variantDefaults) {
  return function buildHouse(args = {}) {
    const a = { ...HOUSE_BASE, ...variantDefaults, ...(args || {}) };
    // 主岛「看守屋」只传 simple:true，不显式传 flowers —— 保持原始行为：不生成窗台花箱
    if (a.simple && (args == null || args.flowers === undefined)) a.flowers = false;
    const g = grp(null, 'house-root');
    const w = a.w, h = a.h, d = a.d, wall = mat(a.wall, { roughness: 0.86 }), trimColor = a.trim || '#fff8ea';
    const trim = mat(trimColor, { roughness: 0.65 });
    box(g, w + 0.14, 0.22, d + 0.14, mat('#bdae9c', { roughness: 0.92 }), 0, 0.11, 0, 'stone-plinth');
    box(g, w, h, d, wall, 0, 0.2 + h / 2, 0, 'stucco-body');
    const roofBase = 0.2 + h;
    const rise = w * 0.35;
    createGableRoof(g, w, d, rise, a.roof, { over: a.simple ? 0.2 : 0.27, baseY: roofBase });
    const gable = new THREE.Mesh(gableGeo(w * 0.995, rise - 0.04, d * 0.985), wall);
    gable.position.y = roofBase; gable.castShadow = true; gable.receiveShadow = true; gable.name = 'gable-wall'; g.add(gable);
    // 正门
    const doorX = a.simple ? 0 : -w * 0.08;
    const doorMat = mat(a.door || '#2b8a78', { roughness: 0.62 });
    box(g, 0.58, 0.95, 0.09, trim, doorX, 0.76, d / 2 + 0.025, 'door-frame');
    box(g, 0.46, 0.84, 0.1, doorMat, doorX, 0.74, d / 2 + 0.05, 'door');
    sph(g, 0.045, mat('#ffd36a', { roughness: 0.3, metalness: 0.45 }), doorX + 0.14, 0.76, d / 2 + 0.115, 'door-knob', 8);
    // 门廊雨棚
    if (a.awning && !a.simple) {
      const aw = grp(g, 'door-awning'); aw.position.set(doorX, 1.39, d / 2 + 0.04);
      const awnMat = mat(a.awning, { roughness: 0.7, side: THREE.DoubleSide });
      const top = box(aw, 0.98, 0.07, 0.52, awnMat, 0, 0, 0.2, 'awning-top'); top.rotation.x = 0.42;
      for (let i = 0; i < 4; i++) box(aw, 0.22, 0.14, 0.055, i % 2 ? mat('#fff8e8') : awnMat, -0.37 + i * 0.246, -0.13, 0.43, 'awning-valance');
    }
    // 主立面窗
    const wy = 0.2 + h * 0.62;
    const zf = d / 2 + 0.03;
    const wx = w * 0.3;
    addWindow(g, doorX < 0 ? wx : -wx, wy, zf, 0, { shutter: a.shutter, trim: trimColor, flowers: a.flowers, seed: 1, name: 'front-window' });
    if (!a.simple || w > 1.9) addWindow(g, doorX < 0 ? -wx : wx, wy, zf, 0, { shutter: a.shutter, trim: trimColor, flowers: a.flowers, seed: 3, name: 'front-window' });
    if (a.simple) addWindow(g, wx, wy, zf, 0, { shutter: a.shutter, trim: trimColor, w: 0.38, h: 0.46, name: 'front-window' });
    // 阁楼圆窗
    const atticY = roofBase + rise * 0.36, atticR = a.simple ? 0.14 : 0.19;
    const ring = cyl(g, atticR + 0.065, atticR + 0.065, 0.08, 18, trim, 0, atticY, zf + 0.035, 'attic-frame');
    ring.rotation.x = Math.PI / 2;
    const glass = cyl(g, atticR, atticR, 0.09, 18, windowMat, 0, atticY, zf + 0.06, 'attic-glass');
    glass.rotation.x = Math.PI / 2;
    // 侧立面窗
    addWindow(g, w / 2 + 0.03, wy, d * 0.08, Math.PI / 2, { w: 0.4, h: 0.48, shutter: a.shutter, trim: trimColor, flowers: a.flowers, seed: 2, name: 'side-window' });
    // 背面（-Z）立面：内凹后窗 + 小后门 + 爬藤绿植，保证 360° 完整
    const zb = -(d / 2 + 0.03);
    const backWinX = a.simple ? -w * 0.2 : -w * 0.24;
    const backDoorX = a.simple ? w * 0.22 : w * 0.26;
    addWindow(g, backWinX, wy, zb, Math.PI, {
      w: a.simple ? 0.32 : 0.4, h: a.simple ? 0.4 : 0.48,
      shutter: a.shutter, trim: trimColor, flowers: a.flowers, recess: true,
      seed: 4, name: 'back-window'
    });
    if (!a.simple) {
      // 后墙高位小气窗（无百叶，避免与后窗/后门重叠）
      addWindow(g, 0.05, wy + 0.55, zb, Math.PI, {
        w: 0.26, h: 0.24, trim: trimColor, recess: true, name: 'back-high-window'
      });
    }
    const bdW = a.simple ? 0.42 : 0.46, bdH = a.simple ? 0.72 : 0.82, bdBase = 0.24;
    const bdMat = mat(a.door || '#2b8a78', { roughness: 0.66 });
    box(g, bdW + 0.14, bdH + 0.12, 0.09, trim, backDoorX, bdBase + (bdH + 0.12) / 2, zb, 'back-door-frame');
    box(g, bdW, bdH, 0.1, bdMat, backDoorX, bdBase + 0.06 + bdH / 2, zb - 0.025, 'back-door');
    box(g, bdW + 0.26, 0.075, 0.14, trim, backDoorX, bdBase + bdH + 0.16, zb, 'back-door-lintel');
    sph(g, 0.04, mat('#ffd36a', { roughness: 0.3, metalness: 0.45 }), backDoorX - bdW * 0.3, bdBase + 0.06 + bdH * 0.52, zb - 0.085, 'back-door-knob', 8);
    const backLeaf = mat('#3fa463', { roughness: 0.8 });
    const vineCount = a.simple ? 3 : 4;
    for (let i = 0; i < vineCount; i++) {
      const leaf = sph(g, (a.simple ? 0.11 : 0.13) - i * 0.01, backLeaf, -w / 2 + 0.05, 0.46 + i * 0.28, -(d / 2 + 0.07) - (i % 2) * 0.02, 'back-vine-leaf', 8);
      leaf.scale.z = 0.6;
    }
    if (a.flowers) {
      for (let i = 0; i < 2; i++) sph(g, 0.05, mat('#ffd85c', { roughness: 0.6 }), -w / 2 + 0.1, 0.62 + i * 0.46, -(d / 2 + 0.14), 'back-vine-flower', 7);
    }
    // 烟囱
    let anchorOrig = null;
    if (a.chimney) {
      const cx = -w * 0.27, cz = -d * 0.14, cy = roofBase + rise * 0.58;
      box(g, 0.38, 1.02, 0.38, mat('#d98a63', { roughness: 0.88 }), cx, cy, cz, 'chimney');
      box(g, 0.48, 0.12, 0.48, mat('#f3dcc2'), cx, cy + 0.56, cz, 'chimney-cap');
      cyl(g, 0.095, 0.12, 0.16, 10, mat('#c96b4c'), cx, cy + 0.69, cz, 'chimney-pot');
      anchorOrig = new THREE.Vector3(cx, cy + 0.86, cz);
    }
    // 墙角和落水管细节
    box(g, 0.13, h, 0.13, trim, w / 2 - 0.02, 0.2 + h / 2, d / 2 - 0.02, 'corner-trim');
    box(g, 0.09, h * 0.9, 0.09, mat(a.shutter || '#2f8f7a', { roughness: 0.6 }), w / 2 + 0.04, 0.2 + h * 0.48, -d / 2 + 0.18, 'downspout');
    // 爬藤绿植
    if (a.flowers && !a.simple) {
      const leaf = mat('#3fa463', { roughness: 0.8 });
      for (let i = 0; i < 5; i++) sph(g, 0.14 - i * 0.012, leaf, -w / 2 + 0.02, 0.45 + i * 0.27, zf + 0.02 + (i % 2) * 0.05, 'climbing-leaf', 8);
      for (let i = 0; i < 3; i++) sph(g, 0.055, mat('#ffd85c'), -w / 2 + 0.07, 0.55 + i * 0.36, zf + 0.15, 'climbing-flower', 7);
    }

    const norm = normalizeAsset(g);
    let update = null;
    const extra = { placementOffset: norm.placementOffset, placementRot: norm.placementRot, worldDriven: true };
    if (anchorOrig) {
      const localAnchor = new THREE.Vector3(
        anchorOrig.x - norm.placementOffset[0],
        anchorOrig.y - norm.placementOffset[1],
        anchorOrig.z - norm.placementOffset[2]
      );
      g.userData.smokeAnchors = [localAnchor];
      const emitter = createSmokeEmitter(g, localAnchor, { count: 8 });
      update = (dt) => emitter.update(dt);
      extra.smokeAnchors = [localAnchor];
    }
    return finalizeAsset(g, update, extra);
  };
}

export const buildHouseCream = createHouseBuilder({});
export const buildHouseApricot = createHouseBuilder({
  w: 2.55, h: 2.3, d: 2.3, wall: '#ffd06a', roof: '#e85a3c', shutter: '#2f9b78',
  door: '#c95334', awning: '#ff8e63', trim: '#fff8e8', chimney: true, flowers: true
});
export const buildHouseCoral = createHouseBuilder({
  w: 2.45, h: 2.15, d: 2.3, wall: '#f4866c', roof: '#e3543a', shutter: '#fff0d6',
  door: '#2f8f85', awning: '#f8e5c4', trim: '#fff7e8', chimney: true, flowers: true
});
export const buildHousePeach = createHouseBuilder({
  w: 2.35, h: 2.0, d: 2.2, wall: '#ffc089', roof: '#dc5438', shutter: '#338c72',
  door: '#2c8a78', awning: '#ffb562', trim: '#fff6e5', chimney: true, flowers: true
});
export const buildKeeperHouse = createHouseBuilder({
  w: 1.7, h: 1.25, d: 1.55, wall: '#fff3df', roof: '#e85a3c', shutter: '#3b9d7d',
  door: '#2b7e74', trim: '#fffaf0', simple: true, chimney: false, flowers: false, awning: null
});

/* ---------------- 红船屋 ---------------- */
export function buildBoathouse(args = {}) {
  const a = { w: 3.25, h: 1.65, d: 2.4, ...(args || {}) };
  const g = grp(null, 'boathouse-root');
  const w = a.w, h = a.h, d = a.d;
  const red = mat('#d94b3d', { roughness: 0.8 });
  const green = mat('#2f9a72', { roughness: 0.72 });
  const greenLight = mat('#46a97e', { roughness: 0.74 });
  const cream = mat('#fff6e6', { roughness: 0.65 });
  const roofBase = 0.14 + h;
  box(g, w + 0.2, 0.34, d + 0.2, mat('#b9aa96', { roughness: 0.92 }), 0, -0.02, 0, 'stone-foundation');
  box(g, w, h, d, red, 0, 0.14 + h / 2, 0, 'red-boathouse-wall');
  for (let ix = -1; ix <= 1; ix += 2) for (let iz = -1; iz <= 1; iz += 2) {
    box(g, 0.15, h + 0.04, 0.15, cream, ix * (w / 2 - 0.025), 0.14 + h / 2, iz * (d / 2 - 0.025), 'boathouse-corner');
  }
  box(g, w + 0.08, 0.12, d + 0.08, cream, 0, 0.24, 0, 'boathouse-base-trim');
  const rise = w * 0.35;
  createGableRoof(g, w, d, rise, '#2e9c70', { over: 0.32, thick: 0.18, baseY: roofBase });
  const gable = new THREE.Mesh(gableGeo(w * 0.995, rise - 0.04, d * 0.985), red);
  gable.position.y = roofBase; gable.castShadow = true; gable.receiveShadow = true; gable.name = 'gable-wall'; g.add(gable);
  const zf = d / 2 + 0.03;
  box(g, 1.72, 1.24, 0.1, cream, 0, 0.14 + 0.66, zf + 0.01, 'door-frame');
  box(g, 1.58, 1.14, 0.11, mat('#2a1d19', { roughness: 0.95 }), 0, 0.14 + 0.64, zf + 0.035, 'dark-interior');
  makeBarrel(g, -0.35, 0.16, zf - 0.12, 0.7, '#a56f45');
  makeBarrel(g, 0.08, 0.16, zf - 0.16, 0.62, '#b97c4d');
  addRopeCoil(g, 0.48, 0.34, zf - 0.08, 0.19, '#d9b278');
  box(g, 1.58, 0.06, 0.56, mat('#8a5a39'), 0, 0.15, zf + 0.08, 'door-threshold');
  const doorH = 1.12, doorW = 0.76;
  for (let side = -1; side <= 1; side += 2) {
    const hinge = grp(g, `green-door-${side < 0 ? 'left' : 'right'}`);
    hinge.position.set(side * 0.8, 0.14 + 0.62, zf + 0.11);
    hinge.rotation.y = side * 1.34;
    box(hinge, doorW, doorH, 0.085, greenLight, -side * doorW / 2, 0, 0, 'door-panel');
    for (let k = 0; k < 3; k++) box(hinge, doorW * 0.88, 0.075, 0.045, mat('#267c5e'), -side * doorW / 2, -0.36 + k * 0.36, 0.06, 'door-batten');
    const brace = box(hinge, doorW * 1.08, 0.07, 0.045, mat('#267c5e'), -side * doorW / 2, 0, 0.062, 'door-brace');
    brace.rotation.z = side * 0.62;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 6, 12), mat('#ffd36a', { metalness: 0.45, roughness: 0.35 }));
    handle.position.set(-side * doorW * 0.78, 0, 0.09); handle.castShadow = true; handle.receiveShadow = true; handle.name = 'door-handle'; hinge.add(handle);
  }
  const cy = roofBase + rise * 0.38;
  const disc = cyl(g, 0.29, 0.29, 0.08, 20, cream, 0, cy, zf + 0.03, 'gable-disc'); disc.rotation.x = Math.PI / 2;
  const discInner = cyl(g, 0.21, 0.21, 0.09, 20, mat('#2b8b76'), 0, cy, zf + 0.045, 'gable-emblem'); discInner.rotation.x = Math.PI / 2;
  const fishBody = sph(g, 0.085, cream, 0, cy, zf + 0.1, 'emblem-fish', 10); fishBody.scale.set(1.5, 0.7, 0.35);
  const fishTail = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.12, 3), cream);
  fishTail.rotation.z = -Math.PI / 2; fishTail.scale.z = 0.35; fishTail.position.set(-0.16, cy, zf + 0.1); fishTail.name = 'emblem-fish-tail'; mark(fishTail, true, true); g.add(fishTail);
  addWindow(g, w / 2 + 0.03, 1.08, -0.28, Math.PI / 2, { w: 0.42, h: 0.5, trim: '#fff6e6', name: 'side-window' });
  addWindow(g, w / 2 + 0.03, 1.08, 0.56, Math.PI / 2, { w: 0.42, h: 0.5, trim: '#fff6e6', name: 'side-window' });
  box(g, 0.34, 0.62, 0.34, mat('#3d8a71'), -w * 0.24, roofBase + rise * 0.74, -0.3, 'roof-vent');
  box(g, 0.44, 0.12, 0.44, mat('#286b57'), -w * 0.24, roofBase + rise * 0.74 + 0.36, -0.3, 'roof-vent-cap');
  makeCrate(g, 0.62, -2.02, 0.13, 1.38, 0.18, '#cb985d');
  makeCrate(g, 0.45, -1.68, 0.5, 1.62, -0.15, '#d4a46a');
  makeCrate(g, 0.5, -1.42, 0.09, 1.86, 0.3, '#c58f55');
  makeBarrel(g, 1.58, 0.04, 1.42, 1.0, '#b77a46');
  makeBarrel(g, 1.98, 0.04, 1.72, 0.78, '#a96e42');
  addRopeCoil(g, -0.9, 0.12, 1.75, 0.22);
  // 背面（-Z）立面：高位圆形气窗 + 木横梁 + 救生圈 + 晾鱼架，保持 360° 完整
  const zb = -(d / 2 + 0.03);
  const beamWood = mat('#8a5a39', { roughness: 0.84 });
  box(g, w * 0.9, 0.1, 0.08, beamWood, 0, 1.66, zb - 0.035, 'boathouse-back-beam');
  box(g, w * 0.9, 0.09, 0.08, beamWood, 0, 0.42, zb - 0.035, 'boathouse-back-beam');
  for (let side = -1; side <= 1; side += 2) {
    const px = side * 0.85, py = 1.32, pz = -(d / 2 + 0.07);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.055, 8, 22), cream);
    ring.position.set(px, py, pz); ring.name = 'porthole-ring'; mark(ring, true, true); g.add(ring);
    const glass = cyl(g, 0.19, 0.19, 0.05, 20, windowMat, px, py, -(d / 2 + 0.045), 'porthole-glass');
    glass.rotation.x = Math.PI / 2;
    box(g, 0.036, 0.38, 0.045, cream, px, py, -(d / 2 + 0.0825), 'porthole-mullion');
    box(g, 0.38, 0.036, 0.045, cream, px, py, -(d / 2 + 0.0825), 'porthole-mullion');
  }
  // 救生圈（挂在背墙横梁下）
  const ringY = 0.98, ringZ = -(d / 2 + 0.12);
  box(g, 0.035, 0.36, 0.035, mat('#c9b28a', { roughness: 0.9 }), 0, 1.47, ringZ + 0.03, 'life-ring-hanger');
  const life = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 8, 22), mat('#fff5e4', { roughness: 0.62 }));
  life.position.set(0, ringY, ringZ); life.name = 'back-life-ring'; mark(life, true, true); g.add(life);
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.079, 8, 6, 0.55), mat('#e8523f', { roughness: 0.62 }));
    seg.position.set(0, ringY, ringZ); seg.rotation.z = i * Math.PI / 2 + 0.35;
    seg.name = 'back-life-ring-stripe'; mark(seg, true, true); g.add(seg);
  }
  // 晾鱼架（右侧背墙）
  const rackX = 0.86, rackY = 1.0, rackZ = -(d / 2 + 0.1);
  box(g, 0.52, 0.055, 0.075, beamWood, rackX, rackY, rackZ, 'gear-rack');
  const fishCols = ['#9fd6e6', '#ffb36b', '#ffe08a'];
  for (let i = 0; i < 3; i++) {
    const fx = rackX - 0.18 + i * 0.18, fz = rackZ - 0.055;
    box(g, 0.02, 0.16, 0.02, mat('#c9b28a', { roughness: 0.9 }), fx, rackY - 0.095, fz, 'gear-fish-rope');
    const body = sph(g, 0.085, mat(fishCols[i], { roughness: 0.58, metalness: 0.12 }), fx, rackY - 0.24, fz, 'gear-fish', 10);
    body.scale.set(1.0, 1.5, 0.5);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.09, 4), mat(fishCols[i], { roughness: 0.58 }));
    tail.position.set(fx, rackY - 0.135, fz); tail.scale.z = 0.4; tail.name = 'gear-fish-tail'; mark(tail, true, true); g.add(tail);
  }
  const norm = normalizeAsset(g);
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

/* ---------------- 灯塔 ---------------- */
export function buildLighthouse(args = {}) {
  const a = { height: 4.35, ...(args || {}) };
  const g = grp(null, 'lighthouse-root');
  cyl(g, 1.08, 1.28, 0.34, 10, mat('#b4a28c', { roughness: 0.95, flatShading: true }), 0, 0.17, 0, 'lighthouse-rock-pad');
  cyl(g, 0.96, 1.04, 0.3, 18, mat('#d8cbb8', { roughness: 0.9 }), 0, 0.46, 0, 'lighthouse-plinth');
  cyl(g, 0.9, 0.98, 0.14, 18, mat('#bcae9a'), 0, 0.66, 0, 'lighthouse-plinth-cap');
  const stripes = a.height >= 4 ? 6 : 5;
  const totalH = a.height - 0.7;
  const bandH = totalH / stripes;
  const startY = 0.72;
  const red = mat('#e63946', { roughness: 0.62 }), white = mat('#fff9f0', { roughness: 0.68 });
  for (let i = 0; i < stripes; i++) {
    const t0 = i / stripes, t1 = (i + 1) / stripes;
    const rBot = 0.82 - t0 * 0.34, rTop = 0.82 - t1 * 0.34;
    cyl(g, rTop, rBot, bandH + 0.012, 24, i % 2 === 0 ? white : red, 0, startY + bandH * (i + 0.5), 0, `tower-band-${i}`);
  }
  for (let i = 0; i < 3; i++) {
    const y = 1.35 + i * 1.05, ang = 0.24 + i * 0.6;
    const rr = 0.77 - (y - startY) * 0.079;
    const wg = addWindow(g, Math.sin(ang) * rr, y, Math.cos(ang) * rr, ang, { w: 0.22, h: 0.34, trim: '#fff9f0', name: 'lighthouse-window' });
    wg.name = 'lighthouse-window';
  }
  const doorG = grp(g, 'lighthouse-door'); doorG.position.set(0, 0.72, 0.84); doorG.rotation.y = 0;
  const doorMat = mat('#2f7f78', { roughness: 0.58 });
  box(doorG, 0.58, 0.96, 0.14, mat('#fff9f0'), 0, 0.48, 0, 'door-frame');
  box(doorG, 0.44, 0.82, 0.15, doorMat, 0, 0.44, 0.025, 'door-panel');
  box(doorG, 0.52, 0.16, 0.3, mat('#d8cbb8'), 0, 0.02, 0.18, 'door-step');
  const galY = startY + totalH;
  cyl(g, 1.0, 0.84, 0.2, 24, mat('#f6efe2'), 0, galY + 0.06, 0, 'gallery-deck');
  cyl(g, 0.82, 0.82, 0.09, 24, mat('#36506b'), 0, galY + 0.2, 0, 'gallery-trim');
  const railMat = mat('#31445c', { roughness: 0.5, metalness: 0.25 });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    cyl(g, 0.028, 0.028, 0.42, 6, railMat, Math.sin(ang) * 0.94, galY + 0.38, Math.cos(ang) * 0.94, 'gallery-post');
  }
  const rail = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.035, 8, 32), railMat);
  rail.rotation.x = Math.PI / 2; rail.position.y = galY + 0.6; mark(rail, true, false); rail.name = 'gallery-rail'; g.add(rail);
  const lampY = galY + 0.86;
  cyl(g, 0.56, 0.6, 0.16, 16, red, 0, galY + 0.25, 0, 'lamp-base');
  const glassMat = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffd36b', emissiveIntensity: 3.2, roughness: 0.22, transparent: true, opacity: 0.74 });
  glassMat.userData.paletteRole = 'lighthouse-glass';
  cyl(g, 0.5, 0.5, 0.82, 16, glassMat, 0, lampY, 0, 'lamp-room');
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    box(g, 0.045, 0.86, 0.045, red, Math.sin(ang) * 0.51, lampY, Math.cos(ang) * 0.51, 'lamp-mullion');
  }
  const bulbMaterial = new THREE.MeshStandardMaterial({ color: '#fff8dc', emissive: '#ffd36b', emissiveIntensity: 3.2, roughness: 0.18 });
  bulbMaterial.userData.paletteRole = 'lighthouse-bulb';
  const bulb = sph(g, 0.3, bulbMaterial, 0, lampY, 0, 'lighthouse-bulb', 18);
  const haloMat = new THREE.MeshBasicMaterial({ color: '#ffe6a3', transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false });
  haloMat.userData.paletteRole = 'lighthouse-halo';
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), haloMat);
  glow.position.y = lampY; glow.name = 'lighthouse-halo'; g.add(glow);
  cyl(g, 0.68, 0.7, 0.14, 18, red, 0, galY + 1.36, 0, 'lamp-roof-eave');
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), red);
  dome.position.y = galY + 1.42; dome.scale.y = 0.88; mark(dome, true, true); dome.name = 'lighthouse-dome'; g.add(dome);
  cyl(g, 0.035, 0.055, 0.62, 8, railMat, 0, galY + 2.25, 0, 'lightning-rod');
  sph(g, 0.085, bulbMat, 0, galY + 2.6, 0, 'finial-ball', 10);
  // 旋转光束组（锥形 + 点光）
  const beamPivot = grp(g, 'lighthouse-beam-pivot'); beamPivot.position.set(0, lampY, 0);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color('#ffdf98') }, uOpacity: { value: 0.24 } },
    vertexShader: `
      varying float vAlong; varying vec3 vN; varying vec3 vV;
      void main() {
        vAlong = clamp(position.x / 6.4, 0.0, 1.0);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying float vAlong; varying vec3 vN; varying vec3 vV;
      void main() {
        float fade = pow(1.0 - vAlong, 1.75) * 0.92 + 0.03;
        float soft = 0.55 + 0.45 * pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 1.3);
        float coneFade = smoothstep(0.0, 0.035, vAlong);
        gl_FragColor = vec4(uColor, uOpacity * fade * soft * coneFade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  beamMat.userData.paletteRole = 'lighthouse-beam';
  const beamGeo = new THREE.ConeGeometry(0.95, 6.4, 24, 1, true);
  beamGeo.translate(0, -3.2, 0); beamGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 2; i++) {
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.rotation.y = i * Math.PI; beam.position.x = 0.28; beam.name = 'lighthouse-beam'; beam.renderOrder = 5;
    beam.userData.excludeFromBounds = true; // 光锥仅作视觉效果，不计入包围盒 / 镜头适配
    beamPivot.add(beam);
  }
  const light = new THREE.PointLight('#ffd786', 1.2, 13, 2);
  light.position.set(0, lampY, 0); light.name = 'lighthouse-point-light'; g.add(light);

  const norm = normalizeAsset(g);
  const update = (dt, time) => {
    beamPivot.rotation.y = time * 0.5;
    const pulse = 1 + Math.sin(time * 2.2) * 0.08;
    glow.scale.setScalar(pulse);
  };
  return finalizeAsset(g, update, {
    placementOffset: norm.placementOffset,
    placementRot: norm.placementRot,
    refs: { lighthouse: { bulb, bulbMaterial, light, beamMat, halo: glow, haloMat, pivot: beamPivot, glassMat } }
  });
}

/* ---------------- 风车 ---------------- */
export function buildWindmill(args = {}) {
  const a = { moundRadius: 1.38, moundHeight: 0.58, towerH: 2.25, bladeR: 1.58, scale: 1.06, ...(args || {}) };
  const g = grp(null, 'windmill-root');
  const R = a.moundRadius, mh = a.moundHeight;
  const moundMat = mat('#58b765', { roughness: 0.92 });
  const mound = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), moundMat);
  mound.scale.y = mh / R; mark(mound, true, true); mound.name = 'grass-mound'; g.add(mound);
  const moundCap = new THREE.Mesh(new THREE.CircleGeometry(R * 0.985, 28), mat('#69c873', { roughness: 0.9 }));
  moundCap.rotation.x = -Math.PI / 2; moundCap.position.y = mh + 0.006; moundCap.receiveShadow = true; moundCap.castShadow = true; moundCap.name = 'mound-cap'; g.add(moundCap);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.8, 0.06, 6, 28), mat('#c9b18e'));
  ring.rotation.x = Math.PI / 2; ring.position.y = mh * 0.56 + 0.02; ring.scale.z = 0.72; ring.name = 'mound-ring'; mark(ring, true, true); g.add(ring);
  const baseY = mh + 0.03;
  cyl(g, 0.74, 0.92, 0.5, 16, mat('#cfc3b1', { roughness: 0.92 }), 0, baseY + 0.25, 0, 'windmill-stone-base');
  cyl(g, 0.56, 0.75, a.towerH, 14, mat('#d8ad72', { roughness: 0.82 }), 0, baseY + 0.5 + a.towerH / 2, 0, 'windmill-tower');
  for (let i = 0; i < 4; i++) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.62 + i * 0.01, 0.035, 6, 20), mat('#9a6c3f'));
    band.rotation.x = Math.PI / 2; band.position.y = baseY + 0.72 + i * (a.towerH * 0.22); band.name = 'tower-band'; mark(band, true, true); g.add(band);
  }
  const topY = baseY + 0.5 + a.towerH;
  cyl(g, 0.66, 0.66, 0.13, 14, mat('#8e5c38'), 0, topY + 0.05, 0, 'eaves');
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.78, 12), mat('#a94b36', { roughness: 0.8 }));
  cap.position.y = topY + 0.5; mark(cap, true, true); cap.name = 'windmill-cap'; g.add(cap);
  sph(g, 0.09, mat('#ffd36a', { metalness: 0.4, roughness: 0.35 }), 0, topY + 0.92, 0, 'cap-finial', 8);
  box(g, 0.48, 0.72, 0.14, mat('#6f4529'), 0, baseY + 0.52, 0.7, 'windmill-door');
  box(g, 0.56, 0.08, 0.2, mat('#f1d9b5'), 0, baseY + 0.9, 0.72, 'door-lintel');
  addWindow(g, 0, baseY + 1.5, 0.58, 0, { w: 0.26, h: 0.32, trim: '#f5e4c8', name: 'windmill-window' });
  const hub = grp(g, 'windmill-rotor'); hub.position.set(0, topY + 0.38, 0.76);
  const hubCap = cyl(hub, 0.2, 0.24, 0.3, 12, mat('#7b4a2a'), 0, 0, 0.04, 'rotor-hub'); hubCap.rotation.x = Math.PI / 2;
  const sparMat = mat('#8c5c36', { roughness: 0.76 });
  const slatMat = mat('#694128', { roughness: 0.78 });
  const sailMat = mat('#fff0cc', { roughness: 0.72, side: THREE.DoubleSide, emissive: '#ffd49a', emissiveIntensity: 0.16 });
  for (let i = 0; i < 4; i++) {
    const arm = grp(hub, `sail-arm-${i}`); arm.rotation.z = i * Math.PI / 2 + 0.22;
    box(arm, 0.12, a.bladeR, 0.12, sparMat, 0, a.bladeR * 0.5, 0.08, 'sail-spar');
    box(arm, 0.54, a.bladeR * 0.74, 0.05, sailMat, 0.28, a.bladeR * 0.62, 0.125, 'sail-cloth');
    for (let k = 0; k < 5; k++) box(arm, 0.62, 0.055, 0.075, slatMat, 0.28, a.bladeR * (0.275 + k * 0.172), 0.16, 'sail-grid-h');
    for (let k = 0; k < 3; k++) box(arm, 0.05, a.bladeR * 0.74, 0.075, slatMat, 0.08 + k * 0.2, a.bladeR * 0.62, 0.16, 'sail-grid-v');
  }
  for (let i = 0; i < 3; i++) box(g, 0.52, 0.09, 0.34, mat('#cdbfa9'), 0, mh * 0.72 - i * 0.14, 0.84 + i * 0.3, 'mound-step');
  const flowerCols = ['#ffd654', '#ff8a8a', '#fff4dc'];
  for (let i = 0; i < 7; i++) {
    const ang = i * 1.72 + 0.4, rr = R * (0.68 + (i % 3) * 0.08);
    const x = Math.cos(ang) * rr, z = Math.sin(ang) * rr * 0.92;
    const yy = Math.sqrt(Math.max(0, 1 - (rr / R) ** 2)) * mh;
    sph(g, 0.075, mat(flowerCols[i % 3], { roughness: 0.6 }), x, yy + 0.09, z, 'mound-flower', 8);
    sph(g, 0.09, mat('#3da35e'), x + 0.05, yy + 0.03, z + 0.03, 'mound-leaf', 7);
  }
  const norm = normalizeAsset(g, { scale: a.scale });
  const update = (dt, time) => { hub.rotation.z = time * 0.42; };
  return finalizeAsset(g, update, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

/* ---------------- 鱼市棚（蓝白 / 红白） ---------------- */
function createFishStallBuilder(variant) {
  return function buildFishStall(args = {}) {
    const a = { stripeA: '#2b7ce0', stripeB: '#fffaf0', sign: 'fish', w: 1.75, d: 1.15, ...variant, ...(args || {}) };
    const g = grp(null, 'stall-root');
    const w = a.w, d = a.d, wood = mat('#b9804c', { roughness: 0.82 }), woodDark = mat('#8a5a35', { roughness: 0.84 });
    const isBlue = a.stripeA === '#2b7ce0';
    const stripeTex = (isBlue ? TEX.stripesBlue : TEX.stripesRed).clone(); stripeTex.needsUpdate = true;
    const stripeMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.84, side: THREE.DoubleSide });
    const cream = mat('#fff8ea', { roughness: 0.7 });
    const posts = [[-w / 2 + 0.05, -d / 2 + 0.08, 2.24], [w / 2 - 0.05, -d / 2 + 0.08, 2.24], [-w / 2 + 0.05, d / 2 - 0.06, 1.92], [w / 2 - 0.05, d / 2 - 0.06, 1.92]];
    posts.forEach((p, i) => {
      box(g, 0.1, p[2], 0.1, wood, p[0], p[2] / 2, p[1], `stall-post-${i}`);
      box(g, 0.15, 0.09, 0.15, woodDark, p[0], p[2] + 0.04, p[1], 'stall-post-cap');
    });
    const canopy = box(g, w + 0.32, 0.075, 1.52, stripeMat, 0, 2.1, 0.05, 'striped-canopy');
    canopy.rotation.x = 0.2;
    for (let i = 0; i < 8; i++) {
      const c = i % 2 === 0 ? a.stripeA : a.stripeB;
      const v = box(g, (w + 0.32) / 8, 0.22, 0.055, mat(c, { roughness: 0.8, side: THREE.DoubleSide }), -(w + 0.32) / 2 + (i + 0.5) * (w + 0.32) / 8, 1.86, 0.78, 'canopy-scallop');
      const drop = sph(g, 0.105, mat(c, { roughness: 0.8 }), 0, -0.13, 0, 'canopy-drop', 10); drop.scale.set(1.18, 0.8, 0.24); v.add(drop);
    }
    box(g, w, 0.09, 0.09, woodDark, 0, 2.2, -d / 2 + 0.08, 'stall-back-beam');
    sph(g, 0.1, lampMat, 0.1, 1.93, 0.12, 'stall-lamp', 10);
    box(g, 0.025, 0.2, 0.025, woodDark, 0.1, 2.04, 0.12, 'lamp-cord');
    box(g, w + 0.08, 0.13, 0.86, mat('#d8a66f', { roughness: 0.76 }), 0, 0.94, 0.22, 'stall-counter');
    box(g, w, 0.64, 0.075, stripeMat, 0, 0.61, 0.65, 'stall-skirt');
    box(g, w + 0.06, 0.07, 0.1, woodDark, 0, 0.95, 0.66, 'counter-edge');
    box(g, w * 0.88, 0.08, 0.42, mat('#cf9b64'), 0, 1.34, -d / 2 + 0.2, 'back-shelf');
    const trayCols = isBlue ? ['#ff8b4c', '#2bc4c9', '#ffd04a', '#ff6f7d'] : ['#26c2b8', '#ffcf3f', '#ff7d52', '#39b7e8'];
    const goodsCols = isBlue ? ['#ff8a4c', '#ffe2a1', '#7de3e0', '#ffd85e'] : ['#ff6f61', '#fff0c2', '#ffbf47', '#7fe0d0'];
    for (let i = 0; i < 4; i++) {
      const tx = -w * 0.37 + i * (w * 0.74 / 3), ty = 1.03, tz = 0.3 - (i % 2) * 0.1;
      box(g, 0.34, 0.1, 0.46, mat(trayCols[i], { roughness: 0.62 }), tx, ty, tz, 'goods-tray');
      box(g, 0.29, 0.035, 0.41, mat('#f4fbff', { roughness: 0.5 }), tx, ty + 0.058, tz, 'ice-bed');
      for (let k = 0; k < 5; k++) {
        const gm = mat(goodsCols[k % 4], { roughness: 0.48 });
        if (i % 2 === 0) {
          const fish = sph(g, 0.058, gm, tx - 0.1 + k * 0.05, ty + 0.095, tz + (k % 2 ? 0.08 : -0.07), 'fish', 8);
          fish.scale.set(0.9, 0.55, 1.65);
        } else sph(g, 0.068, gm, tx - 0.1 + (k % 3) * 0.1, ty + 0.1 + (k > 2 ? 0.06 : 0), tz + (k > 2 ? 0 : (k - 1) * 0.1), 'produce', 8);
      }
    }
    for (let i = 0; i < 3; i++) {
      const bx = -w * 0.28 + i * w * 0.28;
      cyl(g, 0.17, 0.14, 0.2, 10, mat('#c89158'), bx, 1.49, -d / 2 + 0.22, 'back-basket');
      sph(g, 0.075, mat(i === 0 ? '#ffd34e' : i === 1 ? '#ff7a6b' : '#61c98a'), bx, 1.6, -d / 2 + 0.22, 'basket-goods', 8);
    }
    const sign = grp(g, 'stall-sign'); sign.position.set(0, 2.02, 0.84);
    const disc = cyl(sign, 0.2, 0.2, 0.07, 18, cream, 0, 0, 0, 'sign-disc'); disc.rotation.x = Math.PI / 2;
    const inner = cyl(sign, 0.145, 0.145, 0.075, 18, mat(a.stripeA), 0, 0, 0.008, 'sign-inner'); inner.rotation.x = Math.PI / 2;
    const sf = sph(sign, 0.06, cream, 0.02, 0, 0.06, 'sign-fish', 8); sf.scale.set(1.6, 0.68, 0.35);
    const st = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.1, 3), cream); st.rotation.z = Math.PI / 2; st.position.set(-0.11, 0, 0.06); st.name = 'sign-fish-tail'; mark(st, true, true); sign.add(st);
    makeCrate(g, 0.44, -w / 2 + 0.22, 0.11, 0.56, 0.15, '#c9965d');
    for (let k = 0; k < 4; k++) sph(g, 0.075, mat(k % 2 ? '#ffd34e' : '#ff884d'), -w / 2 + 0.22 + (k - 1.5) * 0.1, 0.36, 0.56 + (k % 2 ? 0.04 : -0.04), 'crate-produce', 8);
    const norm = normalizeAsset(g);
    return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
  };
}

export const buildFishStallBlue = createFishStallBuilder({ stripeA: '#2b7ce0', stripeB: '#fffaf0' });
export const buildFishStallRed = createFishStallBuilder({ stripeA: '#e8523f', stripeB: '#fffaf0' });

/* ---------------- 石坡道 / 石阶 / 码头木栈道 ---------------- */
export function buildRamp(args = {}) {
  const g = grp(null, 'ramp-root');
  const ctrl = [[-7.15,2.69,-1.5],[-8.45,2.53,-1.66],[-9.62,2.22,-1.0],[-9.88,1.82,0.06],[-9.3,1.36,1.12],[-8.24,0.98,1.94],[-7.04,0.8,2.48],[-6.2,0.75,2.78]];
  const curve = new THREE.CatmullRomCurve3(ctrl.map(c => new THREE.Vector3(...c)), false, 'catmullrom', 0.5);
  const N = 18, width = 1.42, len = curve.getLength() / N;
  const slabMat = new THREE.MeshStandardMaterial({ map: TEX.cobble.clone(), color: '#e0d7c7', roughness: 0.86 });
  slabMat.map.repeat.set(1.15, 1.0); slabMat.map.needsUpdate = true;
  const stone = mat('#b6a894', { roughness: 0.92 }), stoneDark = mat('#91a08e', { roughness: 0.92 }), stoneWarm = mat('#c4b6a2', { roughness: 0.9 });
  for (let i = 0; i < N; i++) {
    const p0 = curve.getPointAt(i / N), p1 = curve.getPointAt((i + 1) / N);
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const dir = p1.clone().sub(p0), segLen = dir.length();
    const seg = grp(g, `ramp-segment-${i}`); seg.position.copy(mid); seg.lookAt(mid.clone().add(dir));
    box(seg, width, 0.18, segLen + 0.07, slabMat, 0, -0.09, 0, 'ramp-slab');
    box(seg, 0.25, 0.62, segLen + 0.04, stoneWarm, -width / 2 + 0.095, -0.36, 0, 'ramp-outer-wall');
    box(seg, 0.11, 0.16, segLen + 0.02, stone, width / 2 - 0.035, 0.055, 0, 'ramp-inner-curb');
    if (i % 2 === 0) box(seg, width * 0.88, 0.06, 0.1, stone, 0, 0.025, segLen * 0.49, 'ramp-joint-stone');
  }
  for (let i = 2; i < N; i += 3) {
    const p = curve.getPointAt(i / N), t = curve.getTangentAt(i / N);
    const h = Math.max(0.25, p.y - 0.18);
    const sup = box(g, width * 0.8, h, 0.36, stone, p.x, h / 2, p.z, 'ramp-pier');
    sup.rotation.y = Math.atan2(t.x, t.z);
  }
  const railMat = mat('#d6cbb9', { roughness: 0.86 }), capMat = mat('#f0e5d1', { roughness: 0.8 });
  const postPts = [];
  const postCount = 11;
  for (let i = 0; i <= postCount; i++) {
    const t = Math.min(0.995, Math.max(0.015, i / postCount));
    const p = curve.getPointAt(t), tan = curve.getTangentAt(t);
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    const pp = p.clone().addScaledVector(right, width / 2 - 0.07);
    box(g, 0.14, 0.62, 0.14, railMat, pp.x, pp.y + 0.25, pp.z, 'ramp-baluster').rotation.y = Math.atan2(tan.x, tan.z);
    box(g, 0.2, 0.09, 0.2, capMat, pp.x, pp.y + 0.59, pp.z, 'ramp-baluster-cap').rotation.y = Math.atan2(tan.x, tan.z);
    sph(g, 0.085, capMat, pp.x, pp.y + 0.69, pp.z, 'ramp-finial', 8);
    postPts.push(pp);
  }
  for (let i = 0; i < postPts.length - 1; i++) {
    addBeam(g, postPts[i].clone().add(new THREE.Vector3(0, 0.45, 0)), postPts[i + 1].clone().add(new THREE.Vector3(0, 0.45, 0)), 0.055, railMat, 'ramp-handrail');
    addBeam(g, postPts[i].clone().add(new THREE.Vector3(0, 0.18, 0)), postPts[i + 1].clone().add(new THREE.Vector3(0, 0.18, 0)), 0.04, railMat, 'ramp-midrail');
  }
  const cols = ['#ffd65a', '#ff8d9a', '#fff4dc'];
  for (let i = 0; i < 9; i++) {
    const t = 0.07 + i * 0.1, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    const q = p.clone().addScaledVector(right, -width / 2 - 0.18);
    sph(g, 0.13, mat('#4eb267', { roughness: 0.9 }), q.x, Math.min(p.y - 0.22, 0.22), q.z, 'ramp-moss', 8);
    if (i % 2 === 0) sph(g, 0.055, mat(cols[(i / 2) % 3 | 0]), q.x + 0.03, Math.min(p.y - 0.08, 0.36), q.z + 0.04, 'ramp-flower', 7);
  }
  const norm = normalizeAsset(g);
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

export function buildStairs(args = {}) {
  const a = { steps: 7, rise: 0.2929, run: 0.34, width: 1.42, ...(args || {}) };
  const g = grp(null, 'stairs-root');
  const steps = a.steps, rise = a.rise, run = a.run, w = a.width;
  const tread = mat('#d9cfc0', { roughness: 0.9 }), riser = mat('#c5b8a4', { roughness: 0.92 }), trim = mat('#b4a48f', { roughness: 0.9 });
  for (let i = 0; i < steps; i++) {
    const top = (i + 1) * rise, z = -i * run - run / 2, d = run + 0.035;
    box(g, w + (i % 2 ? 0.04 : 0), top, d, i % 2 ? tread : riser, 0, top / 2, z, `stair-step-${i}`);
    box(g, w + 0.05, 0.07, run + 0.06, i % 2 ? tread : mat('#e1d8ca', { roughness: 0.86 }), 0, top + 0.02, z, `stair-nosing-${i}`);
  }
  const totalRise = steps * rise, totalRun = steps * run, ang = Math.atan2(totalRise, totalRun);
  // 斜梁（侧板）沿坡度精确裁剪：底端落地、顶端收在顶层踏步上方，避免斜梁穿出地面/顶部形成黑柱，也避免拉高整体包围盒
  const stThick = 0.34, stHalf = stThick / 2;
  const stSin = Math.sin(ang), stCos = Math.cos(ang);
  const stepOver = 0.035, stOverFront = 0.08, stOverBack = 0.04;
  const stSpanZ = totalRun + stepOver + stOverFront + stOverBack;
  const stHalfLen = ((stSpanZ / 2) - stHalf * stSin) / stCos;
  const stLen = stHalfLen * 2;
  const stY = stHalfLen * stSin + stHalf * stCos;
  const stZ = -(totalRun + stOverBack - stOverFront) / 2;
  const stringerMat = mat('#cbbda9', { roughness: 0.94, metalness: 0.0 });
  for (let side = -1; side <= 1; side += 2) {
    const cheek = box(g, 0.2, stThick, stLen, stringerMat, side * (w / 2 + 0.12), stY, stZ, side < 0 ? 'stair-stringer-left' : 'stair-stringer-right');
    cheek.rotation.x = ang;
    const railPts = [];
    for (let i = 0; i <= 3; i++) {
      const tt = i / 3, z = -tt * totalRun, y = tt * totalRise;
      const px = side * (w / 2 + 0.12);
      box(g, 0.13, 0.56, 0.13, trim, px, y + 0.32, z, 'stair-newel');
      sph(g, 0.085, mat('#f0e3ce'), px, y + 0.64, z, 'stair-newel-cap', 8);
      railPts.push(new THREE.Vector3(px, y + 0.54, z));
    }
    for (let i = 0; i < railPts.length - 1; i++) addBeam(g, railPts[i], railPts[i + 1], 0.055, mat('#d9ccb7'), 'stair-handrail');
  }
  // 底部石材地基与最底级踢脚板：统一落到 y=0，消除底部悬空一截
  const foundationMat = mat('#bfb19d', { roughness: 0.94, metalness: 0.0 });
  const foundD = totalRun + 0.12;
  box(g, w + 0.5, 0.14, foundD, foundationMat, 0, 0.07, -foundD / 2, 'stairs-foundation');
  box(g, w + 0.1, 0.11, 0.05, mat('#b0a28e', { roughness: 0.93 }), 0, 0.055, 0.045, 'stair-kick-plate');
  const potMat = mat('#d18a5c', { roughness: 0.85 });
  for (let side = -1; side <= 1; side += 2) {
    cyl(g, 0.18, 0.13, 0.28, 10, potMat, side * (w / 2 + 0.34), 0.14, 0.16, 'stair-pot');
    sph(g, 0.2, mat('#44ae67', { roughness: 0.85 }), side * (w / 2 + 0.34), 0.38, 0.16, 'stair-pot-plant', 10);
    sph(g, 0.065, mat(side < 0 ? '#ffd45e' : '#ff8d94'), side * (w / 2 + 0.3), 0.52, 0.2, 'stair-pot-flower', 8);
  }
  const norm = normalizeAsset(g);
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

export function buildWoodDock(args = {}) {
  const g = grp(null, 'dock-root');
  const I = WORLD_CONFIG.island, top = args.topY ?? I.deckY, thick = 0.17;
  const deckMat = (w, d, tint = '#e3bd88', rot = 0) => {
    const m = new THREE.MeshStandardMaterial({ map: TEX.plank.clone(), color: tint, roughness: 0.84 });
    m.map.repeat.set(Math.max(1, w / 2.3), Math.max(1, d / 2.3)); m.map.rotation = rot; m.map.center.set(0.5, 0.5); m.map.needsUpdate = true;
    return m;
  };
  const sections = [
    { x: 0.42, z: 1.15, w: 4.56, d: 5.42, tint: '#d9ad78', rot: 0 },
    { x: -4.42, z: 2.94, w: 5.12, d: 1.84, tint: '#e6c08b', rot: Math.PI / 2 },
    { x: 4.83, z: 1.8, w: 4.26, d: 2.72, tint: '#d6a873', rot: 0 }
  ];
  sections.forEach((s, i) => {
    const m = box(g, s.w, thick, s.d, deckMat(s.w, s.d, s.tint, s.rot), s.x, top - thick / 2, s.z, `dock-deck-${i}`);
    m.receiveShadow = true;
  });
  const beamMat = mat('#7e5638', { roughness: 0.82 });
  box(g, 5.18, 0.22, 0.2, beamMat, -4.42, top - 0.25, 3.8, 'dock-edge-beam-left');
  box(g, 4.32, 0.22, 0.2, beamMat, 4.83, top - 0.25, 3.12, 'dock-edge-beam-right');
  box(g, 0.2, 0.22, 2.72, beamMat, 6.9, top - 0.25, 1.8, 'dock-edge-beam-side');
  const piles = [[-6.72,3.74],[-4.62,3.74],[-2.52,3.74],[-0.45,3.74],[1.6,3.74],[2.6,3.74],[2.95,3.02],[4.84,3.02],[6.74,3.02],[6.74,1.72],[6.74,0.58],[2.95,0.58],[4.8,0.58],[-6.72,2.18],[-1.92,2.25]];
  const pileMat = mat('#9a6b43', { roughness: 0.88 }), capMat = mat('#c58f5d', { roughness: 0.8 });
  piles.forEach(([x, z], i) => {
    cyl(g, 0.125, 0.14, 1.18, 10, pileMat, x, 0.36, z, `dock-pile-${i}`);
    cyl(g, 0.155, 0.155, 0.075, 10, capMat, x, 0.98, z, `dock-pile-cap-${i}`);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.028, 6, 12), mat('#e0ccb0'));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.76, z); ring.name = 'dock-pile-ring'; mark(ring, true, true); g.add(ring);
  });
  addBeam(g, new THREE.Vector3(-6.72,0.36,3.74), new THREE.Vector3(2.6,0.36,3.74), 0.085, pileMat, 'dock-tie-beam');
  addBeam(g, new THREE.Vector3(2.95,0.36,3.02), new THREE.Vector3(6.74,0.36,3.02), 0.085, pileMat, 'dock-tie-beam');
  addBeam(g, new THREE.Vector3(6.74,0.36,0.58), new THREE.Vector3(2.95,0.36,0.58), 0.085, pileMat, 'dock-tie-beam');
  addBeam(g, new THREE.Vector3(-1.92,0.36,2.25), new THREE.Vector3(-6.72,0.36,2.25), 0.08, pileMat, 'dock-tie-beam');
  [[-6.25,3.72],[.3,3.72],[4.45,3.0],[6.72,1.05]].forEach(([x, z]) => {
    cyl(g, 0.085, 0.1, 0.36, 8, mat('#5c4a42', { metalness: 0.25, roughness: 0.6 }), x, top + 0.18, z, 'bollard');
    sph(g, 0.12, mat('#5c4a42', { metalness: 0.25, roughness: 0.6 }), x, top + 0.38, z, 'bollard-cap', 8);
  });
  const rampMat = deckMat(0.8, 1.2, '#d3a26d', Math.PI / 2);
  for (let i = 0; i < 2; i++) {
    const rx = i === 0 ? -1.42 : 1.12;
    const ramp = grp(g, 'dock-gangway'); ramp.position.set(rx, 0.58, 4.18); ramp.rotation.x = 0.36;
    box(ramp, 0.72, 0.085, 1.18, rampMat, 0, 0, 0, 'gangway-plank');
    for (let k = 0; k < 3; k++) box(ramp, 0.70, 0.05, 0.055, beamMat, 0, 0.06, -0.4 + k * 0.4, 'gangway-cleat');
  }
  const life = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.075, 8, 20), mat('#fff5e4', { roughness: 0.6 }));
  life.position.set(1.78, 1.0, 1.12); life.rotation.y = 0.08; life.castShadow = true; life.receiveShadow = true; life.name = 'life-ring'; g.add(life);
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.079, 8, 5, 0.5), mat('#e8523f', { roughness: 0.6 }));
    seg.position.copy(life.position); seg.rotation.y = life.rotation.y; seg.rotation.z = i * Math.PI / 2 + 0.3; seg.name = 'life-ring-stripe'; mark(seg, true, true); g.add(seg);
  }
  const norm = normalizeAsset(g);
  return finalizeAsset(g, null, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}
