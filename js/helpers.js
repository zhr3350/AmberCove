import * as THREE from 'three';
import { mat, TEX, windowMat } from './palette.js';

/* ============================================================
 * 基础几何 / 层级辅助
 * ============================================================ */
export function mark(o, cast = true, receive = true) {
  o.castShadow = cast; o.receiveShadow = receive;
  return o;
}

export function box(parent, w, h, d, material, x = 0, y = 0, z = 0, name = '', cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); m.name = name; mark(m, cast, true);
  parent.add(m); return m;
}

export function cyl(parent, rTop, rBot, h, seg, material, x = 0, y = 0, z = 0, name = '', cast = true) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), material);
  m.position.set(x, y, z); m.name = name; mark(m, cast, true);
  parent.add(m); return m;
}

export function sph(parent, r, material, x = 0, y = 0, z = 0, name = '', seg = 14) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg - 4)), material);
  m.position.set(x, y, z); m.name = name; mark(m, true, true);
  parent.add(m); return m;
}

export function grp(parent, name = '') {
  const g = new THREE.Group(); g.name = name; if (parent) parent.add(g); return g;
}

export function setShade(root, cast = true, receive = true) {
  root.traverse(o => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
  return root;
}

export function gableGeo(w, h, d) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}

export function roundedRectShape(w, d, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function polyShape(points) {
  const s = new THREE.Shape();
  points.forEach((p, i) => i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1]));
  s.closePath();
  return s;
}

export function mulberry32(seed) {
  let t = seed + 0x6D2B79F5;
  return () => { t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* ============================================================
 * 统一资产尾部处理：
 *  - 所有资产以自身水平中心为 (0,0)，底面尽量对齐 y=0，默认正面 +Z
 *  - normalizeAsset 将现有子节点包进内层 frame，做居中 / 落地 / 朝向校正
 *  - 返回 { placementOffset, placementRot } 供主岛还原原始世界坐标
 * ============================================================ */
export function normalizeAsset(group, { frontRotateY = 0, scale = 1, groundToZero = true, centerXZ = true } = {}) {
  const frame = new THREE.Group();
  frame.name = 'asset-frame';
  const kids = group.children.slice();
  for (const k of kids) { group.remove(k); frame.add(k); }
  frame.rotation.y = frontRotateY;
  if (scale !== 1) frame.scale.setScalar(scale);
  group.add(frame);
  group.position.set(0, 0, 0);
  group.rotation.set(0, 0, 0);
  group.scale.set(1, 1, 1);
  group.updateMatrixWorld(true);

  // 仅用实体网格计算包围盒；带 excludeFromBounds 的特效网格（如灯塔光锥）不参与居中 / 落地
  const box = new THREE.Box3();
  const tmpBox = new THREE.Box3();
  let hasBox = false;
  group.traverse(o => {
    if (!o.isMesh || !o.geometry) return;
    if (o.userData && o.userData.excludeFromBounds) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (!o.geometry.boundingBox) return;
    tmpBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    if (tmpBox.isEmpty()) return;
    if (!hasBox) { box.copy(tmpBox); hasBox = true; } else box.union(tmpBox);
  });
  if (!hasBox) box.setFromObject(group);
  const center = box.getCenter(new THREE.Vector3());
  const cx = centerXZ ? center.x : 0;
  const cz = centerXZ ? center.z : 0;
  const cy = groundToZero ? box.min.y : 0;
  frame.position.set(frame.position.x - cx, frame.position.y - cy, frame.position.z - cz);
  group.updateMatrixWorld(true);
  return { placementOffset: [cx, cy, cz], placementRot: -frontRotateY };
}

export function finalizeAsset(group, update = null, extra = {}) {
  const asset = { group, ...extra };
  if (typeof update === 'function') asset.update = update;
  return asset;
}

/* ============================================================
 * 共用建筑部件
 * ============================================================ */
/** 人字形瓦片屋顶（带屋脊压条），返回屋顶参数 */
export function createGableRoof(parent, w, d, rise, color, opts = {}) {
  const over = opts.over ?? 0.26, thick = opts.thick ?? 0.17;
  // baseY 为墙体山墙起坡点高度（含基座）：屋顶板与屋脊必须以此为基准向上偏移
  const baseY = opts.baseY ?? 0;
  const roofMat = new THREE.MeshStandardMaterial({ map: TEX.roof.clone(), color, roughness: 0.72, metalness: 0.02 });
  roofMat.map.repeat.set(Math.max(1.2, w / 1.05), Math.max(1.1, d / 1.15));
  roofMat.map.needsUpdate = true;
  const half = w / 2 + over, slope = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  const left = box(parent, slope + 0.1, thick, d + over * 2, roofMat, -half / 2, baseY + rise / 2 + 0.02, 0, 'roof-left');
  left.rotation.z = ang;
  const right = box(parent, slope + 0.1, thick, d + over * 2, roofMat, half / 2, baseY + rise / 2 + 0.02, 0, 'roof-right');
  right.rotation.z = -ang;
  const ridgeMat = mat(new THREE.Color(color).multiplyScalar(0.72), { roughness: 0.65 });
  const ridge = cyl(parent, 0.105, 0.105, d + over * 2 + 0.12, 10, ridgeMat, 0, baseY + rise + 0.1, 0, 'ridge-cap');
  ridge.rotation.x = Math.PI / 2;
  return { rise, roofMat, ridgeMat, ang };
}
// 兼容旧称
export const addGableRoof = createGableRoof;

/** 立面窗（含窗框、窗棂、可选百叶窗与花箱） */
export function addWindow(parent, x, y, z, rotY = 0, opts = {}) {
  const w = opts.w ?? 0.44, h = opts.h ?? 0.52;
  const recess = !!opts.recess;
  const g = grp(parent); g.name = opts.name || 'window'; g.position.set(x, y, z); g.rotation.y = rotY;
  const trim = mat(opts.trim || '#fff7e8', { roughness: 0.6 });
  if (recess) {
    // 内凹窗：四边窗框凸出墙面，玻璃后退到窗框内侧，窗棂与窗台形成 2–3 层前后关系
    const ft = 0.085, fz = 0.02, fdz = 0.09;
    box(g, w + 0.12, ft, fdz, trim, 0, h / 2 + ft / 2, fz, 'window-frame');
    box(g, w + 0.12, ft, fdz, trim, 0, -(h / 2 + ft / 2), fz, 'window-frame');
    box(g, ft, h, fdz, trim, -(w / 2 + ft / 2), 0, fz, 'window-frame');
    box(g, ft, h, fdz, trim, w / 2 + ft / 2, 0, fz, 'window-frame');
    box(g, w, h, 0.06, windowMat, 0, 0, -0.015, 'window-glass');
    box(g, 0.045, h, 0.07, trim, 0, 0, 0.012, 'window-mullion');
    box(g, w, 0.045, 0.07, trim, 0, 0, 0.012, 'window-mullion');
    box(g, w + 0.28, 0.065, 0.18, trim, 0, -(h / 2 + ft + 0.03), 0.04, 'window-sill');
  } else {
    box(g, w + 0.16, h + 0.16, 0.07, trim, 0, 0, 0.02, 'window-frame');
    box(g, w, h, 0.075, windowMat, 0, 0, 0.055, 'window-glass');
    box(g, 0.045, h, 0.09, trim, 0, 0, 0.075, 'window-mullion');
    box(g, w, 0.045, 0.09, trim, 0, 0, 0.075, 'window-mullion');
  }
  if (opts.shutter) {
    const sm = mat(opts.shutter, { roughness: 0.68 });
    box(g, 0.16, h + 0.06, 0.07, sm, -(w / 2 + 0.15), 0, 0.035, 'shutter');
    box(g, 0.16, h + 0.06, 0.07, sm, (w / 2 + 0.15), 0, 0.035, 'shutter');
  }
  if (opts.flowers) {
    box(g, w + 0.18, 0.15, 0.18, mat('#3f8f5a'), 0, -(h / 2 + 0.16), 0.13, 'flower-box');
    const cols = ['#ff7a7a', '#ffd34e', '#ff9ec4', '#fff4e0'];
    for (let i = 0; i < 4; i++) sph(g, 0.065, mat(cols[(i + (opts.seed || 0)) % cols.length], { roughness: 0.6 }), -w * .33 + i * w * .22, -(h / 2 + 0.07), 0.17, 'flower', 8);
  }
  return g;
}

/** 可复用木箱（以自身中心为原点，y 为箱体中心高度） */
export function makeCrate(parent, s = 0.48, x = 0, y = 0, z = 0, rot = 0, color = '#cb9a61', trimColor = '#9f6c3d') {
  const g = grp(parent, 'crate'); g.position.set(x, y, z); g.rotation.y = rot;
  const wood = mat(color, { roughness: 0.84 }), trim = mat(trimColor, { roughness: 0.8 });
  box(g, s * 0.86, s * 0.86, s * 0.86, wood, 0, 0, 0, 'crate-body');
  for (let ix = -1; ix <= 1; ix += 2) for (let iz = -1; iz <= 1; iz += 2) {
    box(g, s * 0.09, s, s * 0.09, trim, ix * s * 0.43, 0, iz * s * 0.43, 'crate-post');
  }
  for (let iy = -1; iy <= 1; iy += 2) {
    box(g, s, s * 0.085, s * 0.05, trim, 0, iy * s * 0.42, s * 0.435, 'crate-rail');
    box(g, s, s * 0.085, s * 0.05, trim, 0, iy * s * 0.42, -s * 0.435, 'crate-rail');
    box(g, s * 0.05, s * 0.085, s, trim, s * 0.435, iy * s * 0.42, 0, 'crate-rail');
  }
  const diag = box(g, s * 1.08, s * 0.075, s * 0.045, trim, 0, 0, s * 0.445, 'crate-brace');
  diag.rotation.z = Math.PI / 4;
  return g;
}

/** 可复用木桶（底面在 y=0） */
export function makeBarrel(parent, x, y, z, scale = 1, color = '#b77a46') {
  const g = grp(parent, 'barrel'); g.position.set(x, y, z); g.scale.setScalar(scale);
  cyl(g, 0.24, 0.21, 0.58, 14, mat(color, { roughness: 0.82 }), 0, 0.29, 0, 'barrel-body');
  cyl(g, 0.26, 0.26, 0.055, 14, mat('#6f4a2d'), 0, 0.17, 0, 'barrel-hoop');
  cyl(g, 0.27, 0.27, 0.055, 14, mat('#6f4a2d'), 0, 0.46, 0, 'barrel-hoop');
  cyl(g, 0.20, 0.20, 0.035, 14, mat('#d7a468'), 0, 0.585, 0, 'barrel-lid');
  return g;
}

/** 盘绳 */
export function addRopeCoil(parent, x, y, z, r = 0.24, color = '#e0bd86') {
  const m = mat(color, { roughness: 0.95 });
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r - i * 0.045, 0.055, 7, 20), m);
    t.rotation.x = Math.PI / 2; t.position.set(x, y + i * 0.075, z); t.name = `rope-coil-${i}`; mark(t, true, true); parent.add(t);
  }
}

/** 两点之间的圆梁 / 扶手 */
export function addBeam(parent, p1, p2, radius, material, name = 'rail') {
  const dir = new THREE.Vector3().subVectors(p2, p1), len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 7), material);
  m.position.copy(p1).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mark(m, true, true); m.name = name; parent.add(m); return m;
}

/** 木围栏：沿折线 points（[[x,y,z], ...]）生成立柱与双层横杆 */
export function createFence(parent, { points, color = '#b97a42' } = {}) {
  const g = grp(parent, 'fence-root');
  const pts = points || [[-1.5, 0, 0], [-0.5, 0, 0], [0.5, 0, 0], [1.5, 0, 0]];
  const wood = mat(color, { roughness: 0.86 }), cap = mat(new THREE.Color(color).offsetHSL(0, 0, 0.1), { roughness: 0.82 });
  const chain = [];
  for (let s = 0; s < pts.length - 1; s++) {
    const A = new THREE.Vector3(...pts[s]), B = new THREE.Vector3(...pts[s + 1]);
    const dist = Math.hypot(B.x - A.x, B.z - A.z), n = Math.max(1, Math.round(dist / 0.62));
    for (let k = 0; k < n; k++) chain.push(A.clone().lerp(B, k / n));
  }
  chain.push(new THREE.Vector3(...pts[pts.length - 1]));
  chain.forEach((p, i) => {
    box(g, 0.115, 0.64, 0.115, wood, p.x, p.y + 0.32, p.z, `fence-post-${i}`).rotation.y = i * 0.37;
    box(g, 0.16, 0.055, 0.16, cap, p.x, p.y + 0.66, p.z, 'fence-post-cap').rotation.y = i * 0.37;
  });
  for (let i = 0; i < chain.length - 1; i++) {
    for (const dy of [0.24, 0.48]) addBeam(g, new THREE.Vector3(chain[i].x, chain[i].y + dy, chain[i].z), new THREE.Vector3(chain[i + 1].x, chain[i + 1].y + dy, chain[i + 1].z), 0.038, cap, 'fence-rail');
  }
  return g;
}

/* ============================================================
 * 船体 / 风帆生成
 * ============================================================ */
export function makeBentSail(A, B, C, bulge, material, n = 5) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), c = new THREE.Vector3(...C);
  const verts = [], idx = [], map = new Map();
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
    const w1 = i / n, w2 = j / n, w0 = 1 - w1 - w2;
    const p = a.clone().multiplyScalar(w0).addScaledVector(b, w1).addScaledVector(c, w2);
    p.x += bulge * 27 * w0 * w1 * w2;
    map.set(i * (n + 1) + j, verts.length / 3);
    verts.push(p.x, p.y, p.z);
  }
  const id = (i, j) => map.get(i * (n + 1) + j);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
    if (i + j < n) idx.push(id(i, j), id(i + 1, j), id(i, j + 1));
    if (i + j < n - 1) idx.push(id(i + 1, j), id(i + 1, j + 1), id(i, j + 1));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material); mesh.castShadow = true; mesh.receiveShadow = false; mesh.name = 'sail-cloth';
  return mesh;
}

export function makeHullMesh(shape, depth, matHull, bevel = 0.03) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 8 });
  geo.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(geo, matHull); m.castShadow = true; m.receiveShadow = true;
  return m;
}

/* ============================================================
 * 烟雾工具
 *  1) createSmokeEmitter：挂在资产 group 内部的本地烟团（供管理台单件预览 / 本地动画）
 *  2) spawnWorldSmokePuff：主岛世界粒子池使用的参数模板（保持原主场景观感）
 * ============================================================ */
export function createSmokeEmitter(parent, anchor, opts = {}) {
  const count = opts.count ?? 9, life = opts.life ?? 2.7;
  const startSize = opts.startSize ?? 0.16, endSize = opts.endSize ?? 0.82;
  const peak = opts.peak ?? 0.58, fadePow = opts.fadePow ?? 1.25;
  const anchorV = anchor.isVector3 ? anchor.clone() : new THREE.Vector3(anchor[0], anchor[1], anchor[2]);
  const puffs = [];
  for (let i = 0; i < count; i++) {
    const sm = new THREE.SpriteMaterial({ map: TEX.smoke, color: '#fffaf4', transparent: true, opacity: 0, depthWrite: false });
    const sprite = new THREE.Sprite(sm);
    sprite.visible = false; sprite.renderOrder = 8; sprite.name = `smoke-puff-${i}`;
    parent.add(sprite);
    puffs.push({ sprite, active: false, age: 0, life: 1, vel: new THREE.Vector3(), spin: 0, grow: 0, drag: 0 });
  }
  let acc = Math.random() * 0.45;
  const update = (dt) => {
    acc += dt;
    if (acc > 0.43) {
      acc = 0;
      const p = puffs.find(q => !q.active);
      if (p) {
        p.active = true; p.age = 0; p.life = life * (0.85 + Math.random() * 0.3);
        p.vel.set(0.12 + Math.random() * 0.09, 0.34 + Math.random() * 0.1, 0.06 + Math.random() * 0.06);
        p.grow = 0.1; p.spin = (Math.random() - 0.5) * 0.25; p.drag = 0.12;
        p.sprite.position.copy(anchorV);
        p.sprite.visible = true;
        p.sprite.material.rotation = Math.random() * Math.PI * 2;
        p.sprite.scale.setScalar(startSize);
        p.sprite.material.opacity = peak;
      }
    }
    for (const p of puffs) {
      if (!p.active) continue;
      p.age += dt;
      const t = p.age / p.life;
      if (t >= 1) { p.active = false; p.sprite.visible = false; continue; }
      p.vel.y += p.grow * dt;
      if (p.drag > 0) p.vel.multiplyScalar(Math.max(0, 1 - p.drag * dt));
      p.sprite.position.addScaledVector(p.vel, dt);
      p.sprite.scale.setScalar(startSize + (endSize - startSize) * Math.pow(t, 0.72));
      p.sprite.material.rotation += p.spin * dt;
      p.sprite.material.opacity = peak * Math.pow(1 - t, fadePow) * Math.min(1, t * 10 + 0.25);
    }
  };
  return { update, puffs, anchor: anchorV };
}
