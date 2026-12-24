import * as THREE from 'three';

/* ============================================================
 * 三套光照色板 —— 主岛与单品管理台共用
 * ============================================================ */
export const PALETTES = {
  sunset: {
    label: '夕阳',
    skyTop: '#0f48c8', skyMid: '#2f7fe8', skyHorizon: '#ff9e5e', skyBottom: '#ffd6a6',
    sunUv: [0.86, 0.46], sunGlow: '#ffbf78', sunDisc: '#ffe6b8', stars: 0.0,
    sunColor: '#ffc48a', sunIntensity: 3.05, sunDir: [10, 14, 8],
    hemiSky: '#7f9dff', hemiGround: '#8b7cba', hemiIntensity: 1.30, ambient: 0.12,
    fillColor: '#9fb6ff', fillIntensity: 0.78,
    exposure: 0.96, bloomStrength: 0.18, bloomRadius: 0.46, bloomThreshold: 0.85,
    waterDeep: '#074b88', waterShallow: '#10bec4', waterGlint: '#ffe3a0', waterFoam: '#fff8ea', glint: 0.95,
    cloudLight: '#ffe3b8', cloudShadow: '#8a70c4', cloudRim: '#ffc978', cloudRimPower: 1.05,
    windowEmissive: 0.90, lampIntensity: 1.4, beamOpacity: 0.32, bulbIntensity: 2.9,
    fogTint: '#ffc79a'
  },
  day: {
    label: '晴昼',
    skyTop: '#0a58e6', skyMid: '#39b4ff', skyHorizon: '#c9f3ff', skyBottom: '#fffaf0',
    sunUv: [0.88, 0.84], sunGlow: '#fff7dc', sunDisc: '#ffffff', stars: 0.0,
    sunColor: '#fff4dc', sunIntensity: 3.35, sunDir: [8, 17, 8],
    hemiSky: '#a6d6ff', hemiGround: '#86a9b2', hemiIntensity: 1.16, ambient: 0.14,
    fillColor: '#c4e6ff', fillIntensity: 0.40,
    exposure: 0.98, bloomStrength: 0.16, bloomRadius: 0.38, bloomThreshold: 0.90,
    waterDeep: '#0668ad', waterShallow: '#17d6cc', waterGlint: '#ffffff', waterFoam: '#ffffff', glint: 0.9,
    cloudLight: '#ffffff', cloudShadow: '#9fc2ea', cloudRim: '#fff2d2', cloudRimPower: 0.70,
    windowEmissive: 0.06, lampIntensity: 0.16, beamOpacity: 0.07, bulbIntensity: 0.7,
    fogTint: '#d8f2ff'
  },
  night: {
    label: '夜景',
    skyTop: '#030722', skyMid: '#0a1c5a', skyHorizon: '#2c4da6', skyBottom: '#16265a',
    sunUv: [0.88, 0.72], sunGlow: '#8fa8ff', sunDisc: '#eef3ff', stars: 1.0,
    sunColor: '#a8bcff', sunIntensity: 1.45, sunDir: [8, 13, 7],
    hemiSky: '#5468c8', hemiGround: '#2e355f', hemiIntensity: 1.30, ambient: 0.14,
    fillColor: '#7f93e8', fillIntensity: 0.50,
    exposure: 1.06, bloomStrength: 0.22, bloomRadius: 0.50, bloomThreshold: 0.78,
    waterDeep: '#051a45', waterShallow: '#0d5f8c', waterGlint: '#ffe6b0', waterFoam: '#cfe2ff', glint: 0.8,
    cloudLight: '#93a4e6', cloudShadow: '#1d2b62', cloudRim: '#9db8ff', cloudRimPower: 1.15,
    windowEmissive: 3.4, lampIntensity: 6.5, beamOpacity: 0.92, bulbIntensity: 7.0,
    fogTint: '#1c2a58'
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
export const windowMat = new THREE.MeshStandardMaterial({ color: '#ffe4a8', emissive: '#ffc35a', emissiveIntensity: 0.62, roughness: 0.3, metalness: 0.05 });
export const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#ffd27a', emissiveIntensity: 2.2, roughness: 0.25 });
export const lampMat = new THREE.MeshStandardMaterial({ color: '#fff1c4', emissive: '#ffd070', emissiveIntensity: 1.6, roughness: 0.3 });

export function applySharedEmissives(p) {
  windowMat.emissiveIntensity = p.windowEmissive;
  lampMat.emissiveIntensity = Math.max(0.25, p.windowEmissive * 2.4);
  bulbMat.emissiveIntensity = p.bulbIntensity * 0.85;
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
  } else if (role === 'lighthouse-bulb') {
    material.emissiveIntensity = p.bulbIntensity;
  } else if (role === 'lighthouse-glass') {
    material.emissiveIntensity = 1.6 + p.windowEmissive * 0.6;
  } else if (role === 'lighthouse-beam' && material.uniforms) {
    material.uniforms.uOpacity.value = p.beamOpacity;
  } else if (role === 'lighthouse-halo') {
    material.opacity = 0.12 + p.beamOpacity * 0.55;
    material.color.set(p.bulbIntensity > 3 ? '#fff0bd' : '#ffe9b0');
  } else {
    return false;
  }
  return true;
}
