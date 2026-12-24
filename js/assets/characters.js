import * as THREE from 'three';
import { mat } from '../palette.js';
import { grp, box, cyl, sph, mark, normalizeAsset, finalizeAsset } from '../helpers.js';

/* ============================================================
 * 角色类资产工厂（原创低多边形小动物镇民）
 * 规范：水平中心 (0,0)，脚底 y=0，默认正面 +Z
 * 返回 { group, update(dt, elapsed), placementOffset, placementRot }
 * ============================================================ */

/* ---------------- 海象船长 ---------------- */
export function buildWalrusCaptain(args = {}) {
  const g = grp(null, 'walrus-captain-root');
  const fur = mat('#b57e4c', { roughness: 0.82 });
  const furLight = mat('#e2bd8c', { roughness: 0.8 });
  const coat = mat('#23456f', { roughness: 0.72 });
  const coatDark = mat('#183252', { roughness: 0.76 });
  const gold = mat('#ffd15e', { roughness: 0.38, metalness: 0.45 });
  const ivory = mat('#fff8e8', { roughness: 0.5 });
  const dark = mat('#1b232e', { roughness: 0.45 });

  // 靴子
  for (const side of [-1, 1]) {
    const boot = sph(g, 0.14, coatDark, side * 0.2, 0.09, 0.14, side < 0 ? 'boot-left' : 'boot-right', 12);
    boot.scale.set(1.05, 0.72, 1.55);
  }
  // 船长外套身体
  const body = grp(g, 'captain-body');
  const torso = sph(body, 0.5, coat, 0, 0.62, 0, 'captain-coat', 20);
  torso.scale.set(1.0, 1.12, 0.88);
  const belly = sph(body, 0.34, furLight, 0, 0.58, 0.26, 'belly', 16);
  belly.scale.set(0.86, 1.05, 0.55);
  // 双排金扣
  for (let i = 0; i < 3; i++) {
    for (const side of [-1, 1]) sph(body, 0.045, gold, side * 0.17, 0.78 - i * 0.17, 0.39 - i * 0.012, 'coat-button', 10);
  }
  // 腰带
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 8, 24), coatDark);
  belt.rotation.x = Math.PI / 2.02; belt.scale.set(1, 0.9, 1); belt.position.y = 0.38; belt.castShadow = true; belt.name = 'belt'; body.add(belt);
  box(body, 0.12, 0.11, 0.05, gold, 0, 0.38, 0.43, 'belt-buckle');
  // 鳍肢
  const armL = grp(body, 'flipper-left'); armL.position.set(-0.48, 0.82, 0.04);
  const armR = grp(body, 'flipper-right'); armR.position.set(0.48, 0.82, 0.04);
  const fL = sph(armL, 0.16, fur, 0, -0.18, 0, 'flipper-shell', 12); fL.scale.set(0.72, 1.35, 0.82);
  const fR = sph(armR, 0.16, fur, 0, -0.18, 0, 'flipper-shell', 12); fR.scale.set(0.72, 1.35, 0.82);
  armL.rotation.z = -0.28; armR.rotation.z = 0.28;
  // 肩章
  for (const side of [-1, 1]) {
    const ep = cyl(body, 0.15, 0.15, 0.05, 12, gold, side * 0.4, 0.99, 0.02, 'epaulette');
    ep.rotation.z = side * 0.3;
  }
  // 头部
  const head = grp(body, 'captain-head'); head.position.set(0, 1.16, 0.04);
  const hd = sph(head, 0.3, fur, 0, 0.06, 0, 'head', 18); hd.scale.set(1.0, 0.95, 0.94);
  const snout = sph(head, 0.19, furLight, 0, -0.02, 0.24, 'snout', 16); snout.scale.set(1.2, 0.78, 0.9);
  sph(head, 0.065, dark, 0, 0.04, 0.42, 'nose', 10);
  for (const side of [-1, 1]) {
    sph(head, 0.045, dark, side * 0.115, 0.14, 0.255, side < 0 ? 'eye-left' : 'eye-right', 10);
    // 胡须
    for (let k = 0; k < 2; k++) {
      const w = box(head, 0.22, 0.014, 0.014, ivory, side * 0.26, -0.02 - k * 0.06, 0.32 - k * 0.02, 'whisker');
      w.rotation.z = side * (k ? -0.22 : 0.12);
    }
  }
  // 象牙
  for (const side of [-1, 1]) {
    const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.32, 10), ivory);
    tusk.position.set(side * 0.12, -0.2, 0.33); tusk.rotation.z = Math.PI + side * 0.1; tusk.castShadow = true;
    tusk.name = side < 0 ? 'tusk-left' : 'tusk-right'; head.add(tusk);
  }
  // 船长帽
  const hat = grp(head, 'captain-hat'); hat.position.set(0, 0.28, 0.0);
  cyl(hat, 0.27, 0.25, 0.2, 18, mat('#f4f1e8', { roughness: 0.6 }), 0, 0.12, 0, 'hat-crown');
  cyl(hat, 0.29, 0.29, 0.06, 18, coat, 0, 0.04, 0, 'hat-band');
  const brim = cyl(hat, 0.35, 0.35, 0.045, 18, coatDark, 0, 0.0, 0.02, 'hat-brim');
  brim.scale.z = 0.82;
  const visor = sph(hat, 0.17, dark, 0, -0.01, 0.26, 'hat-visor', 14); visor.scale.set(1.15, 0.22, 0.85);
  sph(hat, 0.06, gold, 0, 0.13, 0.26, 'hat-badge', 10);
  // 帽檐金穗
  box(hat, 0.42, 0.035, 0.05, gold, 0, 0.1, 0.245, 'hat-braid');

  const norm = normalizeAsset(g);
  const update = (dt, time) => {
    head.rotation.z = Math.sin(time * 1.15) * 0.055;
    head.rotation.x = Math.sin(time * 0.8 + 0.6) * 0.03;
    armL.rotation.z = -0.28 + Math.sin(time * 1.3) * 0.07;
    armR.rotation.z = 0.28 - Math.sin(time * 1.3 + 0.4) * 0.07;
    body.position.y = Math.sin(time * 1.4) * 0.012;
  };
  return finalizeAsset(g, update, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

/* ---------------- 企鹅店员 ---------------- */
export function buildPenguinClerk(args = {}) {
  const g = grp(null, 'penguin-clerk-root');
  const black = mat('#222d3a', { roughness: 0.7 });
  const white = mat('#fffaf0', { roughness: 0.72 });
  const orange = mat('#ff9b3d', { roughness: 0.58 });
  const teal = mat('#2fae9a', { roughness: 0.7 });
  const tealDark = mat('#228a7c', { roughness: 0.7 });
  const red = mat('#e8523f', { roughness: 0.62 });
  const dark = mat('#151b23', { roughness: 0.4 });
  const gold = mat('#ffd15e', { roughness: 0.4, metalness: 0.4 });

  // 脚
  for (const side of [-1, 1]) {
    const foot = sph(g, 0.12, orange, side * 0.15, 0.045, 0.12, side < 0 ? 'foot-left' : 'foot-right', 12);
    foot.scale.set(1.0, 0.42, 1.6);
  }
  const body = grp(g, 'clerk-body');
  const torso = sph(body, 0.42, black, 0, 0.55, 0, 'penguin-body', 20);
  torso.scale.set(0.92, 1.18, 0.85);
  const belly = sph(body, 0.35, white, 0, 0.52, 0.15, 'penguin-belly', 18);
  belly.scale.set(0.84, 1.12, 0.62);
  // 绿色围裙与胸牌
  box(body, 0.36, 0.34, 0.035, teal, 0, 0.48, 0.355, 'apron');
  box(body, 0.22, 0.13, 0.03, tealDark, 0, 0.42, 0.378, 'apron-pocket');
  box(body, 0.14, 0.085, 0.022, white, 0.0, 0.66, 0.382, 'name-tag');
  box(body, 0.12, 0.016, 0.024, tealDark, 0.0, 0.665, 0.386, 'name-tag-line');
  // 领结
  sph(body, 0.05, red, -0.06, 0.83, 0.33, 'bowtie', 10).scale.set(1.5, 0.85, 0.55);
  sph(body, 0.05, red, 0.06, 0.83, 0.33, 'bowtie', 10).scale.set(1.5, 0.85, 0.55);
  sph(body, 0.035, tealDark, 0, 0.83, 0.35, 'bowtie-knot', 8);
  // 翅膀
  const wingL = grp(body, 'wing-left'); wingL.position.set(-0.38, 0.72, 0.02);
  const wingR = grp(body, 'wing-right'); wingR.position.set(0.38, 0.72, 0.02);
  const wl = sph(wingL, 0.15, black, -0.04, -0.2, 0, 'wing-shell', 12); wl.scale.set(0.55, 1.5, 0.82);
  const wr = sph(wingR, 0.15, black, 0.04, -0.2, 0, 'wing-shell', 12); wr.scale.set(0.55, 1.5, 0.82);
  wingL.rotation.z = -0.25; wingR.rotation.z = 0.25;
  // 头
  const head = grp(body, 'clerk-head'); head.position.set(0, 1.0, 0.03);
  sph(head, 0.28, black, 0, 0.1, 0, 'head', 18);
  for (const side of [-1, 1]) {
    const patch = sph(head, 0.13, white, side * 0.095, 0.1, 0.19, 'face-patch', 14);
    patch.scale.set(0.9, 1.15, 0.55);
    sph(head, 0.04, dark, side * 0.095, 0.14, 0.265, side < 0 ? 'eye-left' : 'eye-right', 10);
  }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.24, 12), orange);
  beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.055, 0.36); beak.castShadow = true; beak.name = 'beak'; head.add(beak);
  // 店员帽
  const hat = grp(head, 'clerk-hat'); hat.position.set(0, 0.34, 0.0);
  cyl(hat, 0.23, 0.25, 0.14, 18, teal, 0, 0.06, 0, 'hat-crown');
  cyl(hat, 0.26, 0.26, 0.035, 18, tealDark, 0, 0.0, 0.0, 'hat-band');
  const visor = sph(hat, 0.17, tealDark, 0, -0.005, 0.22, 'hat-visor', 14); visor.scale.set(1.1, 0.2, 0.82);
  sph(hat, 0.045, gold, 0, 0.06, 0.24, 'hat-badge', 10);

  const norm = normalizeAsset(g);
  const update = (dt, time) => {
    head.rotation.z = Math.sin(time * 1.35) * 0.07;
    head.rotation.x = Math.sin(time * 0.9 + 0.4) * 0.035;
    wingL.rotation.z = -0.25 + Math.sin(time * 1.5) * 0.09;
    wingR.rotation.z = 0.25 - Math.sin(time * 1.5 + 0.3) * 0.09;
    body.position.y = Math.sin(time * 1.7) * 0.014;
  };
  return finalizeAsset(g, update, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

/* ---------------- 水獭码头工 ---------------- */
export function buildOtterDockworker(args = {}) {
  const g = grp(null, 'otter-dockworker-root');
  const brown = mat('#9c6a44', { roughness: 0.82 });
  const brownDark = mat('#7b5134', { roughness: 0.84 });
  const cream = mat('#f1d9b4', { roughness: 0.8 });
  const vest = mat('#ff8a3d', { roughness: 0.62 });
  const vestDark = mat('#d96a25', { roughness: 0.66 });
  const helmet = mat('#ffd23f', { roughness: 0.45, metalness: 0.05 });
  const dark = mat('#1b232e', { roughness: 0.45 });
  const rope = mat('#e0bd86', { roughness: 0.9 });

  // 尾巴（从身后伸出）
  const tail = grp(g, 'otter-tail'); tail.position.set(0, 0.26, -0.32);
  const tailMesh = sph(tail, 0.2, brownDark, 0, -0.05, -0.34, 'tail', 14); tailMesh.scale.set(0.72, 0.55, 2.1);
  tail.rotation.x = 0.12;
  // 靴子
  for (const side of [-1, 1]) {
    cyl(g, 0.085, 0.095, 0.22, 12, vestDark, side * 0.17, 0.15, 0.08, 'boot-left', 12).name = side < 0 ? 'boot-left' : 'boot-right';
    const foot = sph(g, 0.105, brownDark, side * 0.17, 0.05, 0.15, 'boot-toe', 12); foot.scale.set(1.0, 0.55, 1.5);
  }
  const body = grp(g, 'otter-body');
  const torso = sph(body, 0.4, brown, 0, 0.56, 0, 'torso', 20); torso.scale.set(0.95, 1.18, 0.86);
  const belly = sph(body, 0.3, cream, 0, 0.53, 0.16, 'belly', 16); belly.scale.set(0.82, 1.08, 0.58);
  // 橙色救生衣：贴合圆润躯干的弧形背心（背/侧用弧形壳，前襟为圆角软垫）
  const vestShell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 22, 14, Math.PI / 2 + 0.42, Math.PI * 2 - 0.84, 0.72, 1.28), vest);
  vestShell.position.set(0, 0.59, 0.01); vestShell.scale.set(0.97, 1.14, 0.9);
  vestShell.name = 'life-vest-shell'; mark(vestShell, true, true); body.add(vestShell);
  for (const side of [-1, 1]) {
    const panel = sph(body, 0.17, vest, side * 0.2, 0.62, 0.28, side < 0 ? 'life-vest-front-left' : 'life-vest-front-right', 14);
    panel.scale.set(0.66, 1.34, 0.34); panel.rotation.y = side * 0.42;
  }
  const waistStrap = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.024, 6, 24), vestDark);
  waistStrap.rotation.x = Math.PI / 2; waistStrap.position.set(0, 0.44, 0); waistStrap.scale.set(0.96, 0.88, 1);
  waistStrap.name = 'vest-strap'; mark(waistStrap, true, true); body.add(waistStrap);
  box(body, 0.085, 0.075, 0.035, vestDark, 0, 0.44, 0.345, 'vest-buckle');
  // 手臂
  const armL = grp(body, 'arm-left'); armL.position.set(-0.4, 0.8, 0.06);
  const armR = grp(body, 'arm-right'); armR.position.set(0.4, 0.8, 0.06);
  const al = sph(armL, 0.13, brown, -0.04, -0.18, 0, 'arm-shell', 12); al.scale.set(0.68, 1.45, 0.8);
  const ar = sph(armR, 0.13, brown, 0.04, -0.18, 0, 'arm-shell', 12); ar.scale.set(0.68, 1.45, 0.8);
  armL.rotation.z = -0.32; armR.rotation.z = 0.32;
  // 手里的缆绳圈（收拢贴合手部）
  const coil = grp(armR, 'dock-rope'); coil.position.set(0.06, -0.39, 0.05); coil.rotation.y = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.13 - i * 0.022, 0.03, 6, 18), rope);
    t.rotation.x = Math.PI / 2; t.position.y = i * 0.038; t.castShadow = true; t.receiveShadow = true; t.name = 'rope-loop'; coil.add(t);
  }
  // 头
  const head = grp(body, 'otter-head'); head.position.set(0, 1.06, 0.04);
  sph(head, 0.28, brown, 0, 0.08, 0, 'head', 18);
  const muzzle = sph(head, 0.17, cream, 0, 0.0, 0.2, 'muzzle', 14); muzzle.scale.set(1.2, 0.8, 0.85);
  sph(head, 0.065, dark, 0, 0.05, 0.35, 'nose', 10);
  for (const side of [-1, 1]) {
    const ear = sph(head, 0.085, brownDark, side * 0.21, 0.27, -0.02, side < 0 ? 'ear-left' : 'ear-right', 10); ear.scale.set(0.9, 0.9, 0.55);
    sph(head, 0.043, dark, side * 0.11, 0.15, 0.245, side < 0 ? 'eye-left' : 'eye-right', 10);
    for (let k = 0; k < 2; k++) {
      const w = box(head, 0.2, 0.013, 0.013, cream, side * 0.24, -0.01 - k * 0.055, 0.3 - k * 0.015, 'whisker');
      w.rotation.z = side * (k ? -0.18 : 0.12);
    }
  }
  // 安全帽
  const hat = grp(head, 'hard-hat'); hat.position.set(0, 0.27, 0.0);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), helmet);
  dome.position.y = 0.03; dome.scale.y = 0.95; dome.castShadow = true; dome.name = 'hat-dome'; hat.add(dome);
  const brim = cyl(hat, 0.32, 0.32, 0.04, 18, helmet, 0, 0.03, 0.03, 'hat-brim'); brim.scale.z = 1.1;
  box(hat, 0.06, 0.05, 0.36, vestDark, 0, 0.28, 0.0, 'hat-ridge');

  const norm = normalizeAsset(g);
  const update = (dt, time) => {
    head.rotation.z = Math.sin(time * 1.2 + 0.3) * 0.06;
    head.rotation.x = Math.sin(time * 0.85) * 0.03;
    tail.rotation.y = Math.sin(time * 1.6) * 0.28;
    armL.rotation.z = -0.32 + Math.sin(time * 1.35) * 0.07;
    armR.rotation.z = 0.32 - Math.sin(time * 1.35 + 0.3) * 0.05;
    body.position.y = Math.sin(time * 1.5) * 0.012;
  };
  return finalizeAsset(g, update, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}

/* ---------------- 鹈鹕邮差 ---------------- */
export function buildPelicanPostman(args = {}) {
  const g = grp(null, 'pelican-postman-root');
  const white = mat('#fffdf6', { roughness: 0.76 });
  const grey = mat('#d6dfe6', { roughness: 0.78 });
  const orange = mat('#ff9b3d', { roughness: 0.58 });
  const pouchMat = mat('#ffb84d', { roughness: 0.62 });
  const blue = mat('#2c6bd1', { roughness: 0.62 });
  const blueDark = mat('#1c4ba3', { roughness: 0.66 });
  const leather = mat('#8f5b34', { roughness: 0.78 });
  const leatherDark = mat('#6b4225', { roughness: 0.8 });
  const paper = mat('#fff7e2', { roughness: 0.68 });
  const dark = mat('#1b232e', { roughness: 0.45 });
  const gold = mat('#ffd15e', { roughness: 0.4, metalness: 0.4 });

  // 脚与腿
  for (const side of [-1, 1]) {
    const foot = sph(g, 0.11, orange, side * 0.16, 0.04, 0.12, side < 0 ? 'foot-left' : 'foot-right', 12); foot.scale.set(1.0, 0.38, 1.65);
    cyl(g, 0.045, 0.055, 0.24, 8, orange, side * 0.16, 0.17, 0.02, 'leg');
  }
  const body = grp(g, 'pelican-body');
  const torso = sph(body, 0.42, white, 0, 0.62, 0, 'pelican-body-mesh', 20); torso.scale.set(0.95, 1.12, 0.9);
  // 尾羽
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 5), grey);
  tail.rotation.x = -Math.PI / 2 - 0.35; tail.position.set(0, 0.56, -0.42); tail.castShadow = true; tail.name = 'tail-feathers'; body.add(tail);
  // 翅膀
  const wingL = grp(body, 'wing-left'); wingL.position.set(-0.42, 0.72, 0.02);
  const wingR = grp(body, 'wing-right'); wingR.position.set(0.42, 0.72, 0.02);
  const wl = sph(wingL, 0.17, grey, -0.04, -0.18, 0.0, 'wing-shell', 12); wl.scale.set(0.55, 1.5, 0.95);
  const wr = sph(wingR, 0.17, grey, 0.04, -0.18, 0.0, 'wing-shell', 12); wr.scale.set(0.55, 1.5, 0.95);
  wingL.rotation.z = -0.22; wingR.rotation.z = 0.22;
  // 邮差挎包与背带
  const bag = grp(body, 'mail-satchel'); bag.position.set(0.4, 0.42, -0.05); bag.rotation.y = 0.25;
  box(bag, 0.32, 0.3, 0.16, leather, 0, 0, 0, 'satchel-body');
  box(bag, 0.34, 0.13, 0.18, leatherDark, 0, 0.11, 0.0, 'satchel-flap');
  sph(bag, 0.035, gold, 0, 0.06, 0.1, 'satchel-buckle', 8);
  const letter = box(bag, 0.2, 0.14, 0.02, paper, -0.02, 0.2, 0.02, 'letter'); letter.rotation.z = 0.2;
  box(bag, 0.05, 0.05, 0.022, mat('#e8523f'), -0.05, 0.2, 0.032, 'letter-seal');
  // 斜挎包带：贴合躯干轮廓的环形体，避免直角硬刺出
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.428, 0.028, 8, 40), leather);
  strap.rotation.x = Math.PI / 2; strap.scale.set(1, 0.89, 1);
  const strapG = grp(body, 'mail-strap-wrap'); strapG.position.set(0, 0.62, 0); strapG.rotation.z = -0.85;
  strap.name = 'mail-strap'; mark(strap, true, true); strapG.add(strap);
  // 头
  const head = grp(body, 'pelican-head'); head.position.set(0, 1.2, 0.04);
  sph(head, 0.25, white, 0, 0.05, 0, 'head', 18);
  for (const side of [-1, 1]) {
    sph(head, 0.042, dark, side * 0.1, 0.12, 0.215, side < 0 ? 'eye-left' : 'eye-right', 10);
    const brow = box(head, 0.12, 0.022, 0.03, grey, side * 0.1, 0.185, 0.2, 'brow'); brow.rotation.z = side * 0.18;
  }
  // 长喙与喉囊
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.62, 12), orange);
  beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.01, 0.4); beak.castShadow = true; beak.name = 'beak-upper'; head.add(beak);
  const pouch = grp(head, 'beak-pouch'); pouch.position.set(0, -0.13, 0.34);
  const pouchMesh = sph(pouch, 0.22, pouchMat, 0, 0, 0, 'pouch', 16); pouchMesh.scale.set(0.78, 0.72, 1.35);
  // 邮差帽
  const hat = grp(head, 'postman-cap'); hat.position.set(0, 0.3, 0.0);
  cyl(hat, 0.22, 0.25, 0.15, 18, blue, 0, 0.07, 0, 'cap-crown');
  cyl(hat, 0.26, 0.26, 0.04, 18, blueDark, 0, 0.0, 0.0, 'cap-band');
  const visor = sph(hat, 0.17, blueDark, 0, -0.005, 0.21, 'cap-visor', 14); visor.scale.set(1.18, 0.2, 0.85);
  sph(hat, 0.05, gold, 0, 0.09, 0.235, 'cap-badge', 10);

  const norm = normalizeAsset(g);
  const update = (dt, time) => {
    head.rotation.z = Math.sin(time * 1.1 + 0.2) * 0.055;
    head.rotation.x = Math.sin(time * 0.95) * 0.045;
    pouch.scale.y = 1 + Math.sin(time * 2.1) * 0.07;
    pouch.scale.z = 1 + Math.sin(time * 2.1 + 0.4) * 0.04;
    wingL.rotation.z = -0.22 + Math.sin(time * 1.4) * 0.07;
    wingR.rotation.z = 0.22 - Math.sin(time * 1.4 + 0.4) * 0.07;
    body.position.y = Math.sin(time * 1.55) * 0.012;
  };
  return finalizeAsset(g, update, { placementOffset: norm.placementOffset, placementRot: norm.placementRot });
}
