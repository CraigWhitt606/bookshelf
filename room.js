/* 3D reading room for the bookshelf page. Needs THREE (r147) loaded first.
   Units are feet: the room is 10 x 10 with an 8 ft ceiling.
   window.Room = { mount(el, api), update(sections, opts), release(), pause(on) } */
(() => {
const T = window.THREE;
const BD = 0.62;                       // book depth
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => t < .5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
let S = null;

function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}
function rnd(seed) { let s = seed >>> 0; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9 >>> 0) / 4294967296); }

function floorTex() {
  const r = rnd(7);
  const t = tex(512, 512, (g, w, h) => {
    const cols = ['#9a6a3e', '#8c5d35', '#a47244', '#93633a'];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = cols[i % 4]; g.fillRect(0, i * 64, w, 64);
      for (let k = 0; k < 16; k++) {
        const y = i * 64 + 3 + r() * 58;
        g.strokeStyle = `rgba(70,38,14,${.08 + r() * .1})`; g.lineWidth = 1 + r();
        g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + r() * 6 - 3, w * .7, y + r() * 6 - 3, w, y); g.stroke();
      }
      g.fillStyle = 'rgba(40,20,5,.35)'; g.fillRect(0, i * 64, w, 2);
      g.fillRect((i * 197) % w, i * 64, 2, 64);
    }
  });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2.5, 2.5); return t;
}
function rugTex() {
  return tex(512, 340, (g, w, h) => {
    g.fillStyle = '#7e2a33'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#efe3c6'; g.lineWidth = 10; g.strokeRect(22, 22, w - 44, h - 44);
    g.strokeStyle = '#1f4e5f'; g.lineWidth = 6; g.strokeRect(40, 40, w - 80, h - 80);
    g.fillStyle = '#e0bb4f';
    for (let x = 60; x < w - 50; x += 36) for (const y of [56, h - 56]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    g.save(); g.translate(w / 2, h / 2);
    for (const [s, c] of [[118, '#1f4e5f'], [88, '#efe3c6'], [60, '#a8323e'], [30, '#e0bb4f']]) {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, -s * .72); g.lineTo(s * 1.25, 0); g.lineTo(0, s * .72); g.lineTo(-s * 1.25, 0); g.fill();
    }
    g.restore();
  });
}
function skyTex(night) {
  return tex(128, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    if (night) { gr.addColorStop(0, '#0b1430'); gr.addColorStop(1, '#2a3560'); }
    else { gr.addColorStop(0, '#7fb6e6'); gr.addColorStop(1, '#e8f2f7'); }
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (night) {
      const r = rnd(3); g.fillStyle = '#fff';
      for (let i = 0; i < 40; i++) g.fillRect(r() * w, r() * h * .7, 1.3, 1.3);
      g.fillStyle = '#f4ecd0'; g.beginPath(); g.arc(88, 52, 13, 0, 7); g.fill();
    } else {
      g.fillStyle = 'rgba(255,255,255,.85)';
      for (const [x, y, s] of [[34, 70, 14], [50, 64, 18], [68, 72, 13], [92, 130, 10], [106, 126, 13]]) { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
      g.fillStyle = '#5d8f4e'; g.fillRect(0, h - 40, w, 40);
      g.fillStyle = '#4a7a3f'; for (let x = 0; x < w; x += 22) { g.beginPath(); g.arc(x + 8, h - 40, 16, 0, 7); g.fill(); }
    }
  });
}
function plaqueTex(text) {
  return tex(512, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e3c46a'); gr.addColorStop(1, '#b38f3a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(70,45,10,.6)'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#3a2506'; g.font = '700 34px Fraunces, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}
function fit(g, s, max) {
  if (g.measureText(s).width <= max) return s;
  while (s.length > 1 && g.measureText(s + '…').width > max) s = s.slice(0, -1);
  return s.trimEnd() + '…';
}
function spineTex(b, L, sur, w, h) {
  const H = 512, W = clamp(Math.round(H * w / h), 40, 160);
  return tex(W, H, g => {
    g.fillStyle = L.c; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(0, 0, W * .09, H);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(W * .9, 0, W * .1, H);
    g.fillStyle = L.k; g.globalAlpha = .5;
    g.fillRect(W * .12, 16, W * .76, 3); g.fillRect(W * .12, H - 19, W * .76, 3); g.globalAlpha = 1;
    g.save(); g.translate(W / 2, 0); g.rotate(Math.PI / 2); g.textBaseline = 'middle';
    const fs = Math.min(W * .46, 40);
    g.font = `500 ${Math.round(fs * .62)}px Inter, system-ui, sans-serif`;
    const a = sur ? fit(g, sur, H * .3) : '', aw = a ? g.measureText(a).width : 0;
    if (a) { g.globalAlpha = .85; g.fillText(a, H - 30 - aw, 0); g.globalAlpha = 1; }
    g.font = `700 ${Math.round(fs)}px Fraunces, Georgia, serif`;
    g.fillText(fit(g, b.title || '', H - 64 - aw - (a ? 22 : 0)), 34, 0);
    g.restore();
  });
}

function box(parent, w, h, d, x, y, z, mat, shadow = true) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
function cyl(parent, rt, rb, h, x, y, z, mat, seg = 24) {
  const m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

/* A bookcase: W wide, 7.2 tall, n shelves. Returns shelf surfaces, top first. */
function makeCase(W, n, mats) {
  const g = new T.Group(), H = 7.2, D = 1.1, t = .12, plinth = .35;
  box(g, t, H, D, -W / 2 + t / 2, H / 2, 0, mats.wood);
  box(g, t, H, D, W / 2 - t / 2, H / 2, 0, mats.wood);
  box(g, W + .16, .16, D + .1, 0, H - .08, .03, mats.wood);
  box(g, W + .08, .08, D + .04, 0, H - .2, .02, mats.wood);
  box(g, W, plinth, D, 0, plinth / 2, 0, mats.wood);
  box(g, W - 2 * t, H - plinth - .16, .05, 0, (H + plinth - .16) / 2, -D / 2 + .025, mats.back, false);
  const inner = H - plinth - .16, step = inner / n, shelves = [];
  for (let i = 0; i < n; i++) {
    let y = plinth;
    if (i) { y = plinth + i * step; box(g, W - 2 * t, .1, D - .06, 0, y, -.01, mats.wood); y += .05; }
    shelves.push({ y, edge: i ? y - .05 : plinth / 2 + .06 });
  }
  shelves.reverse();
  return { g, shelves, innerW: W - 2 * t - .1, front: D / 2 - .04, D };
}

function build(el, api) {
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(62, 1, .05, 60);
  const M = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .85, ...o });
  const mats = {
    wood: M('#6b3d1f', { roughness: .55 }), back: M('#4e2b14', { roughness: .7 }),
    wall: M('#dba53a', { roughness: .95 }), ceil: M('#f6efe0', { emissive: '#f6efe0', emissiveIntensity: .35 }), trim: M('#f3ead7', { roughness: .6 }),
    pages: M('#efe5cc', { roughness: .9 }), fabric: M('#1f4e5f', { roughness: .95 }), cushion: M('#2a6274', { roughness: .95 }),
    brass: M('#b8923e', { roughness: .35, metalness: .6 }), dark: M('#3a2210', { roughness: .6 }),
    pot: M('#c0582b'), leaf: M('#3f7a45', { roughness: .8 }), mug: M('#e8dfcc', { roughness: .4 })
  };

  // Room shell
  const floor = new T.Mesh(new T.PlaneGeometry(10, 10), M('#ffffff', { map: floorTex(), roughness: .7 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const ceil = new T.Mesh(new T.PlaneGeometry(10, 10), mats.ceil); ceil.rotation.x = Math.PI / 2; ceil.position.y = 8; scene.add(ceil);
  for (const [x, z, ry] of [[0, -5, 0], [-5, 0, Math.PI / 2], [5, 0, -Math.PI / 2], [0, 5, Math.PI]]) {
    const w = new T.Mesh(new T.PlaneGeometry(10, 8), mats.wall); w.position.set(x, 4, z); w.rotation.y = ry; w.receiveShadow = true; scene.add(w);
    const b = box(scene, 10, .45, .06, 0, .225, 0, mats.trim, false); b.position.set(x * .994, .225, z * .994); b.rotation.y = ry;
    const c = box(scene, 10, .25, .12, 0, 7.875, 0, mats.trim, false); c.position.set(x * .988, 7.875, z * .988); c.rotation.y = ry;
  }
  const rug = new T.Mesh(new T.PlaneGeometry(6.4, 4.2), M('#ffffff', { map: rugTex(), roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(.4, .012, -.2); rug.receiveShadow = true; scene.add(rug);

  // Window on the right wall
  const win = new T.Group(); win.position.set(4.97, 4.1, 2.4); win.rotation.y = -Math.PI / 2; scene.add(win);
  const glass = new T.Mesh(new T.PlaneGeometry(2.6, 3.6), new T.MeshBasicMaterial({ map: skyTex(false) })); win.add(glass);
  box(win, 2.9, .16, .2, 0, 1.88, .06, mats.trim); box(win, 2.9, .16, .2, 0, -1.88, .06, mats.trim);
  box(win, .16, 3.9, .2, -1.37, 0, .06, mats.trim); box(win, .16, 3.9, .2, 1.37, 0, .06, mats.trim);
  box(win, .08, 3.6, .1, 0, 0, .03, mats.trim, false); box(win, 2.6, .08, .1, 0, .3, .03, mats.trim, false);
  box(win, 3.2, .12, .5, 0, -2.0, .2, mats.trim);

  // Reading chair, side table, lamp, plant
  const chair = new T.Group(); chair.position.set(2.75, 0, -1.55); chair.rotation.y = 2.35; scene.add(chair);
  for (const x of [-.95, .95]) for (const z of [-.8, .8]) box(chair, .14, .4, .14, x, .2, z, mats.dark);
  box(chair, 2.3, .55, 2.1, 0, .66, 0, mats.fabric);
  box(chair, 1.7, .28, 1.6, 0, 1.06, -.1, mats.cushion);
  box(chair, 2.3, 2.0, .45, 0, 1.75, .85, mats.fabric);
  box(chair, 1.7, 1.3, .25, 0, 1.75, .55, mats.cushion);
  for (const x of [-1.0, 1.0]) box(chair, .32, .75, 2.1, x, 1.18, 0, mats.fabric);
  const table = new T.Group(); table.position.set(3.95, 0, .2); scene.add(table);
  cyl(table, .65, .65, .08, 0, 1.9, 0, mats.wood); cyl(table, .06, .06, 1.86, 0, .95, 0, mats.dark, 12); cyl(table, .4, .45, .06, 0, .03, 0, mats.dark);
  const stack = [['#8c2f39', .14, .95], ['#1f4e5f', .12, .85], ['#e0bb4f', .1, .78]];
  let sy = 1.94; stack.forEach(([c, th, w], i) => { const m = box(table, w, th, w * .7, .05 * (i - 1), sy + th / 2, 0, [M(c), M(c), mats.pages, M(c), M(c), M(c)]); m.rotation.y = i * .35; sy += th; });
  cyl(table, .12, .1, .26, .38, 2.07, .3, mats.mug, 16);
  const lamp = new T.Group(); lamp.position.set(4.4, 0, -3.6); scene.add(lamp);
  cyl(lamp, .45, .5, .08, 0, .04, 0, mats.dark); cyl(lamp, .04, .04, 5.2, 0, 2.66, 0, mats.brass, 10);
  const shadeMat = M('#f3e3bd', { emissive: '#ffcf7a', emissiveIntensity: .45, side: T.DoubleSide });
  const shade = cyl(lamp, .42, .7, .8, 0, 5.35, 0, shadeMat, 28); shade.castShadow = false; shade.geometry = new T.CylinderGeometry(.42, .7, .8, 28, 1, true);
  const plant = new T.Group(); plant.position.set(-4.0, 0, 3.0); scene.add(plant);
  cyl(plant, .55, .4, 1.0, 0, .5, 0, mats.pot); cyl(plant, .5, .5, .06, 0, 1.0, 0, mats.dark);
  const pr = rnd(11);
  for (let i = 0; i < 11; i++) {
    const leaf = new T.Mesh(new T.SphereGeometry(.38, 12, 8), mats.leaf);
    const a = i * 2.39, r = .25 + pr() * .35;
    leaf.scale.set(.55, 1.5, .28); leaf.position.set(Math.cos(a) * r, 1.7 + pr() * 1.3, Math.sin(a) * r);
    leaf.rotation.set(Math.sin(a) * .5, a, Math.cos(a) * .5); leaf.castShadow = true; plant.add(leaf);
  }

  // Bookcases: back wall first, then left wall, then right wall
  const slots = [
    { w: 8, pos: [0, 0, -5 + .58], ry: 0 },
    { w: 7, pos: [-5 + .58, 0, -.9], ry: Math.PI / 2 }
  ];
  const cases = slots.map(s => { const c = makeCase(s.w, 5, mats); c.g.position.set(...s.pos); c.g.rotation.y = s.ry; c.g.visible = false; scene.add(c.g); return c; });
  cases[0].g.visible = true;

  // Lights
  const hemi = new T.HemisphereLight('#fff4dc', '#6b3d1f', .55); scene.add(hemi);
  const amb = new T.AmbientLight('#ffffff', .12); scene.add(amb);
  const sun = new T.DirectionalLight('#fff1d6', .9); sun.position.set(11, 8, 3.5); sun.target.position.set(-1, 0, -1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
  sun.shadow.bias = -.0005; scene.add(sun, sun.target);
  const bulb = new T.PointLight('#ffcf8a', .6, 16, 1.6); bulb.position.set(4.4, 5.25, -3.6); scene.add(bulb);
  const front = new T.PointLight('#fff3dd', .35, 20, 1.5); front.position.set(0, 7.4, 1.5); scene.add(front);

  const view = { x: -.9, y: 4.9, z: 4.45, yaw: -.16, pitch: -.2 };
  const home = { ...view };
  const st = {
    renderer, scene, cam, el, api, mats, cases, glass, hemi, amb, sun, bulb, shadeMat, front,
    view, home, tween: null, books: [], spines: new Map(), covers: new Map(), hover: null, picked: null,
    night: null, paused: false, raf: 0, mouse: null, pointers: new Map(), drag: null, need: true, unplaced: 0
  };
  S = st;
  setupInput(st);
  const ro = new ResizeObserver(() => size(st)); ro.observe(el); st.ro = ro; size(st);
  const loop = now => { st.raf = requestAnimationFrame(loop); frame(st, now); };
  st.raf = requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => { st.paused = document.hidden || st.hiddenView; });
  return st;
}

function size(st) {
  const w = st.el.clientWidth, h = st.el.clientHeight; if (!w || !h) return;
  st.renderer.setSize(w, h, false); st.cam.aspect = w / h; st.cam.updateProjectionMatrix(); st.need = true;
}
function clampView(v) {
  v.x = clamp(v.x, -3.7, 3.7); v.z = clamp(v.z, -3.45, 4.5); v.y = clamp(v.y, 1.2, 7.3);
  v.pitch = clamp(v.pitch, -1.1, 1.0);
}
function applyView(st) {
  const v = st.view, c = Math.cos(v.pitch);
  st.cam.position.set(v.x, v.y, v.z);
  st.cam.lookAt(v.x - Math.sin(v.yaw) * c, v.y + Math.sin(v.pitch), v.z - Math.cos(v.yaw) * c);
}
function walk(st, d) {
  const v = st.view, c = Math.cos(v.pitch);
  v.x -= Math.sin(v.yaw) * c * d; v.z -= Math.cos(v.yaw) * c * d; v.y += Math.sin(v.pitch) * d;
  clampView(v); st.tween = null; st.need = true;
}
function flyTo(st, to, ms, done) {
  const from = { ...st.view };
  let dy = to.yaw - from.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 0;
  st.tween = { from, to: { ...to, yaw: from.yaw + dy }, t0: performance.now(), ms, done };
  st.need = true;
}

function setupInput(st) {
  const c = st.renderer.domElement; c.tabIndex = 0; c.setAttribute('aria-label', 'A 3D room with your bookshelf. Drag to look around, scroll or pinch to walk, click a book to open it.');
  c.style.touchAction = 'none';
  c.addEventListener('pointerdown', e => {
    c.setPointerCapture(e.pointerId); st.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (st.pointers.size === 1) st.drag = { x: e.clientX, y: e.clientY, moved: 0 };
    else { const [a, b] = [...st.pointers.values()]; st.pinch = Math.hypot(a.x - b.x, a.y - b.y); st.drag && (st.drag.moved = 99); }
  });
  c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    st.mouse = { x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1, cx: e.clientX - r.left, cy: e.clientY - r.top, touch: e.pointerType !== 'mouse' };
    const p = st.pointers.get(e.pointerId);
    if (!p) { st.need = true; return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (st.pointers.size === 2) {
      const [a, b] = [...st.pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      walk(st, (d - st.pinch) * .02); st.pinch = d; return;
    }
    if (st.drag) {
      st.drag.moved += Math.abs(dx) + Math.abs(dy);
      if (st.drag.moved > 5) { st.view.yaw += dx * .0045; st.view.pitch += dy * .0035; clampView(st.view); st.tween = null; st.need = true; }
    }
  });
  const end = e => {
    const wasClick = st.drag && st.drag.moved <= 5 && st.pointers.size === 1;
    st.pointers.delete(e.pointerId); if (!st.pointers.size) st.drag = null;
    if (wasClick && e.type === 'pointerup') pick(st);
  };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  c.addEventListener('pointerleave', () => { if (!st.pointers.size) { st.mouse = null; st.need = true; } });
  c.addEventListener('wheel', e => { e.preventDefault(); walk(st, -e.deltaY * .006); }, { passive: false });
  c.addEventListener('keydown', e => {
    const k = e.key, v = st.view;
    if (k === 'ArrowLeft') v.yaw += .08; else if (k === 'ArrowRight') v.yaw -= .08;
    else if (k === 'ArrowUp' || k === 'w') return e.preventDefault(), walk(st, .4);
    else if (k === 'ArrowDown' || k === 's') return e.preventDefault(), walk(st, -.4);
    else if (k === 'PageUp') v.pitch += .08; else if (k === 'PageDown') v.pitch -= .08;
    else return;
    e.preventDefault(); clampView(v); st.tween = null; st.need = true;
  });
}

const ray = new T.Raycaster(), v2 = new T.Vector2();
function hit(st) {
  if (!st.mouse || !st.books.length) return null;
  v2.set(st.mouse.x, st.mouse.y); ray.setFromCamera(v2, st.cam);
  const h = ray.intersectObjects(st.books, false)[0];
  return h && h.distance < 14 ? h.object : null;
}
function pick(st) {
  const m = hit(st); if (!m) return;
  st.picked = m; m.userData.out = .42;
  const p = new T.Vector3(), q = new T.Quaternion(); m.getWorldPosition(p); m.getWorldQuaternion(q);
  const n = new T.Vector3(0, 0, 1).applyQuaternion(q);
  const to = { x: p.x + n.x * 2.6, y: clamp(p.y + .15, 1.2, 7.3), z: p.z + n.z * 2.6, yaw: Math.atan2(n.x, n.z), pitch: -.05 };
  clampView(to);
  flyTo(st, to, 650, () => st.api.onPick(m.userData.book));
}

function frame(st, now) {
  if (st.paused) return;
  if (st.tween) {
    const tw = st.tween, k = tw.ms ? clamp((now - tw.t0) / tw.ms, 0, 1) : 1, e = ease(k);
    for (const key of ['x', 'y', 'z', 'yaw', 'pitch']) st.view[key] = tw.from[key] + (tw.to[key] - tw.from[key]) * e;
    st.need = true;
    if (k >= 1) { st.tween = null; tw.done && tw.done(); }
  }
  // hover
  const h = st.pointers.size ? null : hit(st);
  if (h !== st.hover) {
    if (st.hover && st.hover !== st.picked) st.hover.userData.out = st.hover.userData.rest;
    st.hover = h;
    if (h && h !== st.picked) h.userData.out = Math.max(h.userData.rest + .12, .18);
    st.renderer.domElement.style.cursor = h ? 'pointer' : 'grab';
    st.api.onHover(h ? h.userData.book : null);
  }
  if (h && st.mouse) st.api.onHoverMove(st.mouse.cx, st.mouse.cy);
  let moving = false;
  for (const m of st.books) {
    const u = m.userData, z = u.z0 + u.out;
    if (Math.abs(m.position.z - z) > .002) { m.position.z += (z - m.position.z) * .2; moving = true; }
  }
  if (!st.need && !moving) return;
  st.need = false; applyView(st); st.renderer.render(st.scene, st.cam);
}

function setNight(st, night) {
  if (st.night === night) return; st.night = night;
  st.glass.material.map.dispose(); st.glass.material.map = skyTex(night); st.glass.material.needsUpdate = true;
  st.hemi.intensity = night ? .2 : .55; st.amb.intensity = night ? .06 : .12;
  st.sun.intensity = night ? .12 : .9; st.sun.color.set(night ? '#9fb3ff' : '#fff1d6');
  st.bulb.intensity = night ? 1.5 : .6; st.shadeMat.emissiveIntensity = night ? 1 : .45;
  st.front.intensity = night ? .3 : .35; st.need = true;
}

function clearBooks(st) {
  for (const m of st.books) { m.parent.remove(m); m.geometry.dispose(); }
  for (const p of st.plaques || []) { p.parent.remove(p); p.geometry.dispose(); p.material.map.dispose(); p.material.dispose(); }
  st.books = []; st.plaques = []; st.hover = null; st.picked = null;
}

function update(sections, o) {
  const st = S; if (!st) return { unplaced: 0 };
  setNight(st, !!o.night);
  clearBooks(st);
  const used = new Set();
  let ci = 0, si = 0, x = 0, unplaced = 0;
  const shelf = () => st.cases[ci] && st.cases[ci].shelves[si];
  const nextShelf = () => { si++; x = 0; if (si >= st.cases[ci].shelves.length) { ci++; si = 0; } };
  const cover = c => { if (!st.covers.has(c)) st.covers.set(c, new T.MeshStandardMaterial({ color: c, roughness: .75 })); return st.covers.get(c); };
  for (const sec of sections) {
    if (!sec.books.length) continue;
    if (x > 0) nextShelf();
    let labelled = false;
    for (const b of sec.books) {
      const L = o.look(b), pg = clamp(+b.pages || 300, 60, 1000);
      const h = .7 + (L.h - 176) / 42 * .22, w = .06 + pg / 1000 * .13;
      if (shelf() && x + w > st.cases[ci].innerW) nextShelf();
      const sh = shelf(); if (!sh) { unplaced++; continue; }
      const cs = st.cases[ci]; cs.g.visible = true;
      if (!labelled) {
        const p = new T.Mesh(new T.PlaneGeometry(.95, .12), new T.MeshStandardMaterial({ map: plaqueTex(sec.name), roughness: .4, metalness: .3 }));
        p.position.set(-cs.innerW / 2 + .55, sh.edge, cs.D / 2 - .02 + .004); cs.g.add(p); st.plaques.push(p); labelled = true;
      }
      const sur = o.surname(b), k = `${b.title}|${sur}|${L.c}|${L.k}|${Math.round(w * 100)}|${Math.round(h * 100)}`;
      used.add(k);
      if (!st.spines.has(k)) st.spines.set(k, new T.MeshStandardMaterial({ map: spineTex(b, L, sur, w, h), roughness: .7 }));
      const spine = st.spines.get(k), cv = cover(L.c);
      const m = new T.Mesh(new T.BoxGeometry(w, h, BD), [cv, cv, st.mats.pages, st.mats.pages, spine, cv]);
      const match = !o.q || o.match(b);
      spine.color.setScalar(match ? 1 : .35);
      const z0 = cs.front - BD / 2 - .02;
      m.position.set(-cs.innerW / 2 + x + w / 2, sh.y + h / 2 + .002, z0);
      m.receiveShadow = true;
      m.userData = { book: b, z0, rest: o.q && match ? .32 : 0, out: o.q && match ? .32 : 0 };
      cs.g.add(m); st.books.push(m);
      x += w + .006;
    }
  }
  for (const [k, mat] of st.spines) if (!used.has(k)) { mat.map.dispose(); mat.dispose(); st.spines.delete(k); }
  for (let i = 1; i < st.cases.length; i++) st.cases[i].g.visible = st.books.some(m => m.parent === st.cases[i].g);
  st.need = true;
  return { unplaced };
}

window.Room = {
  mount(el, api) { if (!S) build(el, api); else { S.api = api; } S.hiddenView = false; S.paused = document.hidden; size(S); S.need = true; },
  update,
  pause(on) { if (S) { S.hiddenView = on; S.paused = on || document.hidden; S.need = true; } },
  release() { if (S && S.picked) { S.picked.userData.out = S.picked.userData.rest; S.picked = null; } },
  reset() { if (S) flyTo(S, S.home, 600); }
};
})();
