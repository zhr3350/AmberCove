const EVENT_IDS = ['crane_drop', 'gull_steal', 'cart_runaway', 'foghorn_alert'];
const DEFAULT_LIFE = 3.5;

export { EVENT_IDS };

export function createEventDirector(ctx) {
  const { THREE, scene, camera, stage, actors, spawnParticle, getElapsed } = ctx;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const ease = t => { t = clamp01(t); return t * t * (3 - 2 * t); };
  const byType = type => actors.filter(a => a.type === type);
  const findObj = name => (typeof name === 'string' ? scene.getObjectByName(name) : name) || null;
  const findChar = name => {
    const actor = actors.find(a => a.type === 'character' && a.obj && a.obj.name === name);
    return actor ? actor.obj : findObj(name);
  };

  /* ---------- 中文气泡：优先 CSS2DRenderer，失败则屏幕投影 DOM ---------- */
  const bubbles = [];
  const bubbleOffset = new THREE.Vector3();
  let CSS2DObjectClass = null;
  let css2dRenderer = null;
  let fallbackLayer = null;

  function makeFallbackLayer() {
    if (fallbackLayer || !stage) return;
    fallbackLayer = document.createElement('div');
    fallbackLayer.className = 'bubble-layer';
    stage.appendChild(fallbackLayer);
  }

  function mountBubble(b) {
    if (css2dRenderer && CSS2DObjectClass) {
      const obj = new CSS2DObjectClass(b.el);
      obj.center.set(0.5, 1);
      scene.add(obj);
      b.obj = obj;
    } else {
      makeFallbackLayer();
      fallbackLayer.appendChild(b.el);
    }
    updateBubbleAnchor(b);
  }

  async function initBubbles() {
    makeFallbackLayer();
    try {
      const mod = await import('three/addons/renderers/CSS2DRenderer.js');
      CSS2DObjectClass = mod.CSS2DObject;
      css2dRenderer = new mod.CSS2DRenderer();
      const dom = css2dRenderer.domElement;
      dom.className = 'bubble-layer';
      dom.style.pointerEvents = 'none';
      dom.style.zIndex = '8';
      stage.appendChild(dom);
      for (const b of bubbles) {
        if (b.el.parentNode) b.el.parentNode.removeChild(b.el);
        if (b.obj) scene.remove(b.obj);
        const obj = new CSS2DObjectClass(b.el);
        obj.center.set(0.5, 1);
        scene.add(obj);
        b.obj = obj;
      }
      if (fallbackLayer) { fallbackLayer.remove(); fallbackLayer = null; }
      css2dRenderer.setSize(window.innerWidth, window.innerHeight);
    } catch (err) {
      css2dRenderer = null;
      CSS2DObjectClass = null;
      console.warn('[HarborTown] CSS2DRenderer 不可用，气泡使用屏幕投影降级。', err);
    }
  }

  function updateBubbleAnchor(b) {
    if (!b.anchor) return;
    const p = b.anchor.isObject3D ? b.anchor.localToWorld(bubbleOffset.copy(b.offset)) : bubbleOffset.copy(b.offset);
    if (b.obj) {
      b.obj.position.copy(p);
      return;
    }
    if (!b.el || !b.el.parentNode) return;
    const v = p.clone().project(camera);
    b.el.style.transform = `translate3d(${(v.x * 0.5 + 0.5) * window.innerWidth}px, ${(-v.y * 0.5 + 0.5) * window.innerHeight}px, 0)`;
    b.el.style.display = v.z > 1 || v.z < -1 ? 'none' : '';
  }

  function removeBubble(b) {
    if (b.obj) { scene.remove(b.obj); b.obj = null; }
    if (b.el && b.el.parentNode) b.el.parentNode.removeChild(b.el);
    b.dead = true;
  }

  function clearBubbles() {
    while (bubbles.length) removeBubble(bubbles.pop());
  }

  function addBubble({ anchor, text, offset = [0, 1.85, 0], life = DEFAULT_LIFE }) {
    const obj = typeof anchor === 'string' ? findObj(anchor) : anchor;
    if (!obj || !text) return null;
    const el = document.createElement('div');
    el.className = 'bubble-anchor';
    const inner = document.createElement('div');
    inner.className = 'speech-bubble';
    inner.textContent = String(text);
    el.appendChild(inner);
    const b = { anchor: obj, offset: new THREE.Vector3(offset[0], offset[1], offset[2]), el, inner, obj: null, age: 0, life, leaving: false, dead: false };
    bubbles.push(b);
    mountBubble(b);
    requestAnimationFrame(() => requestAnimationFrame(() => inner.classList.add('show')));
    return b;
  }

  function showBubbles(list, opts = {}) {
    clearBubbles();
    const items = list.slice(0, 3).map(item => ({ ...item }));
    if (items.length && opts.bubble) items[0].text = String(opts.bubble);
    if (items.length && opts.actor) items[0].anchor = opts.actor;
    items.forEach(addBubble);
  }

  function updateBubbles(dt) {
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.age += dt;
      updateBubbleAnchor(b);
      if (!b.leaving && b.age >= b.life - 0.45) { b.leaving = true; b.inner.classList.add('out'); }
      if (b.age >= b.life) { removeBubble(b); bubbles.splice(i, 1); }
    }
    if (css2dRenderer) css2dRenderer.render(scene, camera);
  }

  /* ---------- 演员/吊机辅助 ---------- */
  function findCrane() {
    const crane = findObj('crane');
    let pivot = null;
    if (crane) {
      const asset = crane.userData.asset;
      pivot = (asset && asset.refs && (asset.refs.cablePivot || asset.refs.pivot)) || null;
      if (!pivot) {
        crane.traverse(o => { if (!pivot && o.name && /(cable|hook).*(pivot|swing)|(pivot|swing).*(cable|hook)/i.test(o.name)) pivot = o; });
      }
    }
    return { crane, pivot };
  }

  function gullOrbit(ac, t) {
    const A = ac.args;
    const ang = t * A.speed + A.phase;
    return new THREE.Vector3(
      A.center[0] + Math.cos(ang) * A.radius,
      A.center[1] + Math.sin(t * 0.9 + A.phase) * A.bob,
      A.center[2] + Math.sin(ang) * A.radius
    );
  }

  function jumpActor(entry, p) {
    if (!entry || !entry.obj) return;
    const q = clamp01((p - entry.delay) / entry.span);
    const hop = q > 0 && q < 1 ? Math.sin(Math.PI * q) * entry.height : 0;
    entry.obj.position.y = entry.baseY + hop;
  }

  function prepareJumps(defs) {
    return defs.map(d => {
      const obj = findChar(d.name);
      if (!obj) return null;
      return { obj, baseY: obj.position.y, delay: d.delay || 0, span: d.span || 0.45, height: d.height || 0.26 };
    }).filter(Boolean);
  }

  function restoreJumps(list) {
    (list || []).forEach(j => { if (j.obj) j.obj.position.y = j.baseY; });
  }

  /* ---------- 4 个本地小剧场事件 ---------- */
  const EVENTS = {
    crane_drop: {
      duration: 3.6, cooldown: 2.2,
      start(opts) {
        const { pivot } = findCrane();
        const data = {
          pivot, baseZ: pivot ? pivot.rotation.z : 0, baseX: pivot ? pivot.rotation.x : 0,
          jumps: prepareJumps([{ name: 'walrus-captain', delay: 0.08, height: 0.30, span: 0.42 }, { name: 'otter-dockworker', delay: 0.16, height: 0.24, span: 0.42 }])
        };
        showBubbles([
          { anchor: 'walrus-captain', text: '稳住稳住！海鲜箱要晃洒啦！', offset: [0, 1.95, 0] },
          { anchor: 'otter-dockworker', text: '吊机慢点啊啊啊！', offset: [0, 1.8, 0] }
        ], opts);
        return data;
      },
      update(e, time, dt) {
        const { data, def } = e;
        const p = clamp01(e.t / def.duration);
        const env = Math.pow(Math.sin(Math.PI * p), 0.65) * (1 - 0.25 * p);
        if (data.pivot) {
          if (!data.pivot.userData.eventBase) data.pivot.userData.eventBase = { z: data.pivot.rotation.z, x: data.pivot.rotation.x };
          data.pivot.rotation.z = data.pivot.userData.eventBase.z + Math.sin(e.t * 15.5) * 0.44 * env;
          data.pivot.rotation.x = data.pivot.userData.eventBase.x + Math.sin(e.t * 11.5 + 0.9) * 0.14 * env;
        }
        data.jumps.forEach(j => jumpActor(j, p));
      },
      finish(e) {
        const d = e.data;
        if (d.pivot) { d.pivot.rotation.z = d.baseZ; d.pivot.rotation.x = d.baseX; d.pivot.userData.eventBase = null; }
        restoreJumps(d.jumps);
      }
    },

    gull_steal: {
      duration: 4.6, cooldown: 2.4,
      start(opts, now) {
        const gulls = byType('gull');
        let best = null, bestDist = Infinity;
        for (const ac of gulls) {
          if (ac.eventControlled) continue;
          const d = ac.obj.position.distanceToSquared(new THREE.Vector3(-4.4, 3.2, 1.0));
          if (d < bestDist) { bestDist = d; best = ac; }
        }
        const ac = best || gulls[0] || null;
        const data = { ac, curve: null, endPos: null, baseScale: ac ? ac.obj.scale.x : 1 };
        if (ac) {
          ac.eventControlled = true;
          const start = gullOrbit(ac, now);
          const end = gullOrbit(ac, now + this.duration);
          const fish = new THREE.Vector3(-4.55, 3.05, 1.15);
          const pre = start.clone().lerp(fish, 0.5).add(new THREE.Vector3(0, 2.0, 0));
          const swoop = new THREE.Vector3(-2.55, 4.35, 1.7);
          const climb = new THREE.Vector3(1.2, 9.2, 1.6);
          data.curve = new THREE.CatmullRomCurve3([start, pre, fish, swoop, climb, end], false, 'catmullrom', 0.45);
          data.endPos = end;
          ac.obj.position.copy(start);
        }
        showBubbles([{ anchor: 'penguin-clerk', text: '喂！那条小鱼还没付贝壳呢！', offset: [0, 1.85, 0] }], opts);
        return data;
      },
      update(e, time, dt) {
        const { data, def } = e;
        const ac = data.ac;
        if (!ac || !data.curve) return;
        const p = ease(e.t / def.duration);
        const pos = data.curve.getPointAt(clamp01(p));
        const tan = data.curve.getTangentAt(clamp01(p));
        ac.obj.position.copy(pos);
        ac.obj.rotation.y = Math.atan2(tan.x, tan.z);
        const dive = Math.sin(Math.PI * clamp01((p - 0.18) / 0.5));
        const env = Math.sin(Math.PI * p);
        ac.bank.rotation.z = dive * 0.58 + Math.sin(e.t * 4.2) * 0.08 * env;
        ac.bank.rotation.x = -0.28 * dive;
        const flap = Math.sin(e.t * 13.0) * 0.56 + 0.22;
        ac.wingL.rotation.z = flap;
        ac.wingR.rotation.z = -flap;
        ac.obj.scale.setScalar(data.baseScale * (1 + dive * 0.07));
      },
      finish(e) {
        const d = e.data, ac = d.ac;
        if (!ac) return;
        ac.eventControlled = false;
        ac.obj.scale.setScalar(d.baseScale);
        if (d.endPos) ac.obj.position.copy(d.endPos);
      }
    },

    cart_runaway: {
      duration: 3.2, cooldown: 2.2,
      start(opts) {
        const obj = findObj('ice-cream-cart') || findObj('yellow-truck');
        const data = {
          obj,
          basePos: obj ? obj.position.clone() : null,
          baseRotX: obj ? obj.rotation.x : 0, baseRotZ: obj ? obj.rotation.z : 0,
          jumps: prepareJumps([{ name: 'penguin-clerk', delay: 0.05, height: 0.22, span: 0.4 }])
        };
        showBubbles([{ anchor: 'pelican-postman', text: '刹车刹车！石板路太滑啦！', offset: [0, 1.85, 0] }], opts);
        return data;
      },
      update(e, time, dt) {
        const { data, def } = e;
        const p = clamp01(e.t / def.duration);
        const env = Math.pow(Math.sin(Math.PI * p), 0.72);
        const slide = Math.sin(e.t * 12.0) * 0.27 * env;
        if (data.obj && data.basePos) {
          data.obj.position.x = data.basePos.x + slide;
          data.obj.position.y = data.basePos.y + Math.abs(Math.sin(e.t * 15.0)) * 0.04 * env;
          data.obj.rotation.z = data.baseRotZ + slide * 0.24;
          data.obj.rotation.x = data.baseRotX + Math.sin(e.t * 16.0 + 0.6) * 0.035 * env;
        }
        data.jumps.forEach(j => jumpActor(j, p));
      },
      finish(e) {
        const d = e.data;
        if (d.obj && d.basePos) { d.obj.position.copy(d.basePos); d.obj.rotation.x = d.baseRotX; d.obj.rotation.z = d.baseRotZ; }
        restoreJumps(d.jumps);
      }
    },

    foghorn_alert: {
      duration: 4.2, cooldown: 2.6,
      start(opts) {
        const tug = actors.find(a => a.type === 'boat' && a.kind === 'tug') || null;
        const data = {
          tug, gulls: byType('gull'),
          spawnAt: [0.06, 0.32, 0.58, 0.84, 1.10], emitted: 0,
          jumps: prepareJumps([{ name: 'walrus-captain', delay: 0.04, height: 0.2, span: 0.4 }])
        };
        showBubbles([{ anchor: 'walrus-captain', text: '呜——！大拖船出港，海鸥让道！', offset: [0, 1.95, 0] }], opts);
        return data;
      },
      update(e, time, dt) {
        const { data, def } = e;
        while (data.emitted < data.spawnAt.length && e.t >= data.spawnAt[data.emitted]) {
          const idx = data.emitted++;
          const pos = new THREE.Vector3(8.55, 2.7, 5.4);
          if (data.tug && data.tug.obj && data.tug.body) {
            data.tug.obj.updateMatrixWorld(true);
            const local = data.tug.funnelLocal ? data.tug.funnelLocal.clone() : new THREE.Vector3(0, 2.02, -0.42);
            pos.copy(data.tug.body.localToWorld(local));
            pos.y += 0.16;
          }
          spawnParticle('ring', pos, {
            life: 3.5, startSize: 0.46 + idx * 0.07, endSize: 1.55 + idx * 0.10, peak: 0.96,
            vel: new THREE.Vector3((Math.random() - 0.5) * 0.22, 0.5 + idx * 0.045, (Math.random() - 0.5) * 0.22),
            grow: 0.17, spin: (Math.random() - 0.5) * 0.55, drag: 0.08, fadePow: 1.12, rotation: Math.random() * 6.28
          });
        }
        const p = clamp01(e.t / def.duration);
        const env = Math.sin(Math.PI * p);
        data.gulls.forEach((ac, i) => {
          if (!ac || ac.eventControlled || !ac.args) return;
          const A = ac.args;
          ac.obj.position.y += env * (1.55 + i * 0.18);
          const dx = ac.obj.position.x - A.center[0], dz = ac.obj.position.z - A.center[2];
          const len = Math.hypot(dx, dz) || 1;
          const out = env * (0.62 + i * 0.24);
          ac.obj.position.x += (dx / len) * out;
          ac.obj.position.z += (dz / len) * out;
          ac.bank.rotation.z += env * (0.16 + i * 0.04);
        });
        data.jumps.forEach(j => jumpActor(j, p));
      },
      finish(e) {
        restoreJumps(e.data.jumps);
      }
    }
  };

  /* ---------- 事件调度 / 冷却 / 自动剧场 ---------- */
  const active = new Map();
  const readyAt = Object.create(null);
  let autoOn = false, autoTimer = 0, autoNext = 25 + Math.random() * 10;

  function hasEvent(id) { return Object.prototype.hasOwnProperty.call(EVENTS, id); }

  function playEvent(eventId, opts = {}) {
    if (!hasEvent(eventId)) return false;
    const now = getElapsed();
    if (active.has(eventId) || now < (readyAt[eventId] || 0)) return false;
    const o = opts && typeof opts === 'object' ? opts : {};
    const def = EVENTS[eventId];
    let data;
    try {
      data = def.start(o, now);
    } catch (err) {
      console.warn(`[HarborTown] 小剧场 ${eventId} 启动失败:`, err);
      return false;
    }
    active.set(eventId, { id: eventId, def, data, t: 0 });
    readyAt[eventId] = now + def.duration + (def.cooldown || 1);
    return true;
  }

  function availableIds() {
    const now = getElapsed();
    return EVENT_IDS.filter(id => !active.has(id) && now >= (readyAt[id] || 0));
  }

  function randomEvent() {
    const list = availableIds();
    const pool = list.length ? list : EVENT_IDS;
    const id = pool[Math.floor(Math.random() * pool.length)];
    return playEvent(id) ? id : false;
  }

  function setAuto(on) {
    autoOn = !!on;
    autoTimer = 0;
    autoNext = 25 + Math.random() * 10;
    const cb = document.getElementById('theaterAuto');
    if (cb) cb.checked = autoOn;
    return autoOn;
  }

  function update(dt, time) {
    updateBubbles(dt);
    for (const [id, e] of Array.from(active.entries())) {
      e.t += dt;
      const done = e.t >= e.def.duration;
      const et = Math.min(e.t, e.def.duration);
      try {
        e.def.update(e, time, dt, et);
        if (done) { if (e.def.finish) e.def.finish(e); active.delete(id); }
      } catch (err) {
        console.warn(`[HarborTown] 小剧场 ${id} 更新失败:`, err);
        try { if (e.def.finish) e.def.finish(e); } catch (_) {}
        active.delete(id);
        readyAt[id] = getElapsed() + 1;
      }
    }
    if (autoOn && !document.hidden) {
      autoTimer += dt;
      if (autoTimer >= autoNext) {
        const list = availableIds();
        if (list.length && active.size === 0) {
          const id = list[Math.floor(Math.random() * list.length)];
          if (playEvent(id)) { autoTimer = 0; autoNext = 25 + Math.random() * 10; }
        } else if (active.size === 0) {
          autoTimer = autoNext - 2;
        }
      }
    }
  }

  function resize() {
    if (css2dRenderer) css2dRenderer.setSize(window.innerWidth, window.innerHeight);
  }

  return {
    init: initBubbles,
    playEvent, randomEvent, update, resize, setAuto, toggleAuto: () => setAuto(!autoOn), hasEvent,
    getEvents: () => EVENT_IDS.slice(),
    getState: () => ({ active: Array.from(active.keys()), autoOn, autoTimer, autoNext, bubbles: bubbles.length, css2d: !!css2dRenderer })
  };
}
