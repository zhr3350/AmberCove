import * as THREE from 'three';

/* ============================================================
 * 三套光照色板 —— 主岛与单品管理台共用
 * ============================================================ */
export const PALETTES = {
  sunset: {
    label: '夕阳',
    skyTop: '#2563c8', skyMid: '#7fb6ff', skyHorizon: '#ffb978', skyBottom: '#ffe0b0', skyStops: [0.80, 0.94, 1.03],
    sunUv: [0.70, 0.64], sunGlow: '#ffb978', sunDisc: '#ffe9c6', stars: 0.0,
    sunColor: '#ffbf74', sunIntensity: 3.15, sunDir: [10, 9.3, 8],
    hemiSky: '#9fe0ff', hemiGround: '#a493e0', hemiIntensity: 1.62, ambient: 0.18,
    fillColor: '#b7c7ff', fillIntensity: 1.02,
    exposure: 1.02, bloomStrength: 0.20, bloomRadius: 0.46, bloomThreshold: 0.82,
    waterDeep: '#13699e', waterShallow: '#18bfc6', waterGlint: '#ffe6a8', waterFoam: '#fff3e2', glint: 0.92,
    cloudLight: '#ffddb5', cloudShadow: '#9a84d8', cloudRim: '#ffba72', cloudRimPower: 2.1, cloudRimStrength: 0.82,
    windowColor: '#ffe0b0', windowEmissiveColor: '#ffad55', windowEmissive: 1.35,
    lampColor: '#ffd9a0', lampEmissiveColor: '#ff9f45', lampEmissive: 1.85,
    bulbColor: '#ffe4b0', bulbEmissiveColor: '#ffad4f', bulbIntensity: 2.4,
    lampIntensity: 1.6, beamOpacity: 0.38, glassEmissive: 1.15, beamColor: '#ffc36b',
    fogTint: '#ffd4bf', fogNear: 24, fogFar: 118
  },
  day: {
    label: '晴昼',
    skyTop: '#2d8cff', skyMid: '#7fd1ff', skyHorizon: '#bfeeff', skyBottom: '#eaf8ff', skyStops: [0.18, 0.44, 0.86],
    sunUv: [0.80, 0.80], sunGlow: '#fff7dc', sunDisc: '#ffffff', stars: 0.0,
    sunColor: '#fff1d6', sunIntensity: 3.35, sunDir: [8, 17, 8],
    hemiSky: '#b5e4ff', hemiGround: '#8ab6bd', hemiIntensity: 1.22, ambient: 0.15,
    fillColor: '#c4e6ff', fillIntensity: 0.45,
    exposure: 0.99, bloomStrength: 0.14, bloomRadius: 0.40, bloomThreshold: 0.90,
    waterDeep: '#0b72b0', waterShallow: '#1fd4cf', waterGlint: '#f2fbff', waterFoam: '#ffffff', glint: 0.9,
    cloudLight: '#ffffff', cloudShadow: '#b3d8ff', cloudRim: '#fff7e8', cloudRimPower: 2.4, cloudRimStrength: 0.25,
    windowColor: '#a9dcff', windowEmissiveColor: '#ffd39a', windowEmissive: 0,
    lampColor: '#bfd6de', lampEmissiveColor: '#ffd18c', lampEmissive: 0,
    bulbColor: '#c4dfec', bulbEmissiveColor: '#ffd18c', bulbIntensity: 0,
    lampIntensity: 0, beamOpacity: 0, glassEmissive: 0, beamColor: '#ffd27a',
    fogTint: '#d8f1ff', fogNear: 28, fogFar: 135
  },
  night: {
    label: '夜景',
    skyTop: '#030722', skyMid: '#0a1c5a', skyHorizon: '#2c4da6', skyBottom: '#16265a', skyStops: [0.22, 0.52, 0.94],
    sunUv: [0.88, 0.72], sunGlow: '#8fa8ff', sunDisc: '#eef3ff', stars: 1.0,
    sunColor: '#a8bcff', sunIntensity: 1.45, sunDir: [8, 13, 7],
    hemiSky: '#5468c8', hemiGround: '#2e355f', hemiIntensity: 1.30, ambient: 0.14,
    fillColor: '#7f93e8', fillIntensity: 0.50,
    exposure: 1.06, bloomStrength: 0.22, bloomRadius: 0.50, bloomThreshold: 0.82,
    waterDeep: '#051a45', waterShallow: '#0d5f8c', waterGlint: '#ffe6b0', waterFoam: '#cfe2ff', glint: 0.8,
    cloudLight: '#5658a8', cloudShadow: '#1a2052', cloudRim: '#d69a7e', cloudRimPower: 2.8, cloudRimStrength: 0.22,
    windowColor: '#ffe5b8', windowEmissiveColor: '#ffc15c', windowEmissive: 3.4,
    lampColor: '#ffe6b5', lampEmissiveColor: '#ffb14e', lampEmissive: 5.4,
    bulbColor: '#ffe9bd', bulbEmissiveColor: '#ffc15c', bulbIntensity: 6.8,
    lampIntensity: 6.5, beamOpacity: 0.92, glassEmissive: 2.8, beamColor: '#ffcf75',
    fogTint: '#1c2a58', fogNear: 24, fogFar: 112
  }
};

export const PALETTE_ORDER = ['day', 'sunset', 'night'];

/* ============================================================
 * 程序化贴图工具（Canvas → CanvasTexture）
 * ============================================================ */
export function canvasTex(w, h, draw, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export const TEX = {
  cobble: canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#c9c2b7'; c.fillRect(0, 0, w, h);
    const cols = 6, rows = 8, cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) for (let k = -1; k <= cols; k++) {
      const x = k * cw + (r % 2 ? cw * 0.5 : 0), y = r * ch;
      const tone = 190 + ((k * 37 + r * 53) % 34);
      c.fillStyle = `rgb(${tone + 12},${tone + 7},${tone})`;
      c.beginPath(); c.roundRect(x + 2, y + 2, cw - 4, ch - 4, 5); c.fill();
      c.strokeStyle = 'rgba(92,78,66,.55)'; c.lineWidth = 2.5; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(x + 5, y + 5); c.lineTo(x + cw - 5, y + 5); c.stroke();
    }
  }, 4, 4),
  plank: canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#c18b58'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) {
      const y = r * 32;
      c.fillStyle = `rgba(${r % 2 ? 255 : 70},${r % 2 ? 226 : 45},${r % 2 ? 180 : 22},.10)`;
      c.fillRect(0, y, w, 32);
      c.strokeStyle = 'rgba(68,40,20,.62)'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(0, y + 1); c.lineTo(w, y + 1); c.stroke();
      c.strokeStyle = 'rgba(255,236,200,.28)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(0, y + 4); c.lineTo(w, y + 4); c.stroke();
      const off = (r * 71) % 128;
      for (let x = off; x < w; x += 128) {
        c.strokeStyle = 'rgba(68,40,20,.42)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 32); c.stroke();
      }
      for (let g = 0; g < 3; g++) {
        c.strokeStyle = 'rgba(84,50,24,.15)'; c.beginPath();
        const gy = y + 8 + g * 8; c.moveTo(0, gy); c.bezierCurveTo(w * .3, gy + 3, w * .6, gy - 3, w, gy + 1); c.stroke();
      }
    }
  }, 3, 3),
  roof: canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#efefef'; c.fillRect(0, 0, w, h);
    const rows = 8, cols = 8, rh = h / rows, cw = w / cols;
    for (let r = 0; r < rows; r++) for (let k = -1; k <= cols; k++) {
      const x = k * cw + (r % 2 ? cw * .5 : 0), y = r * rh;
      const g = c.createLinearGradient(0, y, 0, y + rh);
      g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(.18, 'rgba(255,255,255,.05)');
      g.addColorStop(.82, 'rgba(60,26,18,.10)'); g.addColorStop(1, 'rgba(45,18,12,.42)');
      c.fillStyle = g; c.fillRect(x + 1, y + 1, cw - 2, rh - 2);
      c.strokeStyle = 'rgba(60,26,18,.48)'; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + rh); c.stroke();
      c.beginPath(); c.moveTo(x, y + 1); c.lineTo(x + cw, y + 1); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.42)'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(x + 3, y + 4); c.lineTo(x + cw - 3, y + 4); c.stroke();
    }
  }, 2, 2),
  stripesBlue: canvasTex(256, 64, (c, w, h) => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fffaf0' : '#2b7ce0'; c.fillRect(i * 32, 0, 32, h); }
  }, 1, 1),
  stripesRed: canvasTex(256, 64, (c, w, h) => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fffaf0' : '#e8523f'; c.fillRect(i * 32, 0, 32, h); }
  }, 1, 1),
  softDot: canvasTex(96, 96, (c, w, h) => {
    const g = c.createRadialGradient(48, 48, 2, 48, 48, 46);
    g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }),
  ring: canvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 11;
    c.beginPath(); c.arc(64, 64, 35, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 18;
    c.beginPath(); c.arc(64, 64, 35, 0, Math.PI * 2); c.stroke();
  }),
  smoke: canvasTex(96, 96, (c, w, h) => {
    const g = c.createRadialGradient(48, 48, 4, 48, 48, 45);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.55, 'rgba(250,250,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  })
};
TEX.softDot.wrapS = TEX.softDot.wrapT = THREE.ClampToEdgeWrapping;
TEX.ring.wrapS = TEX.ring.wrapT = THREE.ClampToEdgeWrapping;
TEX.smoke.wrapS = TEX.smoke.wrapT = THREE.ClampToEdgeWrapping;

/* ============================================================
 * 共用自发光材质（由色板驱动）
 * ============================================================ */
export const windowMat = new THREE.MeshStandardMaterial({ color: '#ffe0b0', emissive: '#ffad55', emissiveIntensity: 1.35, roughness: 0.3, metalness: 0.05 });
export const bulbMat = new THREE.MeshStandardMaterial({ color: '#ffe4b0', emissive: '#ffad4f', emissiveIntensity: 2.04, roughness: 0.25 });
export const lampMat = new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ff9f45', emissiveIntensity: 1.85, roughness: 0.3 });

export function applySharedEmissives(p) {
  if (p.windowColor) windowMat.color.set(p.windowColor);
  if (p.windowEmissiveColor) windowMat.emissive.set(p.windowEmissiveColor);
  windowMat.emissiveIntensity = p.windowEmissive ?? 0;
  if (p.lampColor) lampMat.color.set(p.lampColor);
  if (p.lampEmissiveColor) lampMat.emissive.set(p.lampEmissiveColor);
  lampMat.emissiveIntensity = p.lampEmissive ?? 0;
  if (p.bulbColor) bulbMat.color.set(p.bulbColor);
  if (p.bulbEmissiveColor) bulbMat.emissive.set(p.bulbEmissiveColor);
  bulbMat.emissiveIntensity = (p.bulbIntensity ?? 0) * 0.85;
}

/* ============================================================
 * 常用材质工厂
 * ============================================================ */
export function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.02, ...opts });
}
export function basicMat(color, opacity = 1, extra = {}) {
  return new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, ...extra });
}

/**
 * 将色板应用到带 userData.paletteRole 标记的材质上（管理台 / 可选主岛复用）
 * 返回是否处理了该材质。
 */
export function applyPaletteToMaterial(material, p) {
  if (!material || !material.userData) return false;
  const role = material.userData.paletteRole;
  if (!role) return false;
  if (role === 'cloud' && material.uniforms) {
    material.uniforms.uLight.value.set(p.cloudLight);
    material.uniforms.uShadow.value.set(p.cloudShadow);
    material.uniforms.uRim.value.set(p.cloudRim);
    material.uniforms.uRimPower.value = p.cloudRimPower;
    if (material.uniforms.uWarm) material.uniforms.uWarm.value = (p.cloudRimStrength ?? 1) * (material.userData.cloudWarm ?? 1);
  } else if (role === 'lighthouse-bulb') {
    if (p.bulbColor) material.color.set(p.bulbColor);
    if (p.bulbEmissiveColor) material.emissive.set(p.bulbEmissiveColor);
    material.emissiveIntensity = p.bulbIntensity ?? 0;
  } else if (role === 'lighthouse-glass') {
    if (p.windowColor) material.color.set(p.windowColor);
    if (p.beamColor) material.emissive.set(p.beamColor);
    material.emissiveIntensity = p.glassEmissive ?? 0;
  } else if (role === 'lighthouse-beam' && material.uniforms) {
    if (material.uniforms.uColor && p.beamColor) material.uniforms.uColor.value.set(p.beamColor);
    material.uniforms.uOpacity.value = p.beamOpacity;
  } else if (role === 'lighthouse-halo') {
    material.opacity = (p.beamOpacity ?? 0) * 0.55;
    if (p.beamColor) material.color.set(p.beamColor);
  } else {
    return false;
  }
  return true;
}
