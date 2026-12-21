// ===== js/icon.js =====
'use strict';
// ---------- the game's icon: two red eyes in a cave mouth ----------
// Drawn in code, so the same picture is the app icon, the tab icon and the loading screen.
// open: 0..1 how open the eyes are (for blinking on the loading screen)
// glow: 0..1 how bright they burn
function drawIcon(size = 256, open = 1, glow = 1, out) {
  const c = out || document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const S = size / 256;
  g.setTransform(S, 0, 0, S, 0, 0);
  g.clearRect(0, 0, 256, 256);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // rounded tile of rock
  const tile = new Path2D();
  tile.roundRect ? tile.roundRect(0, 0, 256, 256, 56) : tile.rect(0, 0, 256, 256);
  g.save();
  g.clip(tile);
  const rock = g.createLinearGradient(0, 0, 0, 256);
  rock.addColorStop(0, '#4a4038'); rock.addColorStop(0.55, '#2b241f'); rock.addColorStop(1, '#16120f');
  g.fillStyle = rock; g.fillRect(0, 0, 256, 256);
  // grit and pebbles
  for (let i = 0; i < 260; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 0.6 + rnd() * 2.4, l = rnd();
    g.fillStyle = l < 0.5 ? `rgba(10,8,6,${0.25 + rnd() * 0.3})` : `rgba(150,130,110,${0.08 + rnd() * 0.12})`;
    g.beginPath(); g.ellipse(x, y, r * 1.3, r, rnd() * 3, 0, Math.PI * 2); g.fill();
  }
  // cracks
  g.strokeStyle = 'rgba(8,6,5,0.55)'; g.lineWidth = 1.6; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    let x = rnd() * 256, y = rnd() * 90;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 30; y += 8 + rnd() * 14; g.lineTo(x, y); }
    g.stroke();
  }

  // the cave mouth: a ragged arch going down into black
  const mouth = new Path2D();
  mouth.moveTo(30, 256);
  mouth.bezierCurveTo(22, 190, 36, 118, 74, 92);
  mouth.lineTo(84, 96); mouth.lineTo(96, 80); mouth.lineTo(108, 86);
  mouth.bezierCurveTo(122, 70, 140, 70, 152, 84);
  mouth.lineTo(164, 80); mouth.lineTo(176, 94); mouth.lineTo(186, 92);
  mouth.bezierCurveTo(222, 120, 236, 190, 228, 256);
  mouth.closePath();
  // lit rim
  g.save(); g.translate(0, -5);
  g.fillStyle = 'rgba(120,100,82,0.55)'; g.fill(mouth);
  g.restore();
  const dark = g.createRadialGradient(128, 160, 10, 128, 170, 130);
  dark.addColorStop(0, '#000'); dark.addColorStop(0.65, '#050302'); dark.addColorStop(1, '#1a1410');
  g.fillStyle = dark; g.fill(mouth);
  // stalactites hanging into the mouth
  g.fillStyle = '#2a231e';
  for (const [x, w, h] of [[70, 9, 30], [92, 7, 22], [112, 10, 40], [138, 6, 18], [158, 11, 34], [182, 8, 24]]) {
    g.beginPath(); g.moveTo(x - w, 84 + (x % 3) * 3); g.quadraticCurveTo(x - w * 0.2, 84 + h * 0.6, x, 84 + h); g.quadraticCurveTo(x + w * 0.2, 84 + h * 0.6, x + w, 84 + (x % 5) * 2); g.fill();
  }

  // red light spilling onto the cave floor
  const spill = g.createRadialGradient(128, 168, 4, 128, 168, 80);
  spill.addColorStop(0, `rgba(170,10,4,${0.32 * glow})`); spill.addColorStop(1, 'rgba(120,0,0,0)');
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = spill; g.fillRect(0, 60, 256, 196);

  // the eyes: slanted, too far apart, burning
  for (const s of [-1, 1]) {
    const ex = 128 + s * 27, ey = 160;
    const halo = g.createRadialGradient(ex, ey, 0, ex, ey, 46);
    halo.addColorStop(0, `rgba(255,40,10,${0.75 * glow})`); halo.addColorStop(0.35, `rgba(200,0,0,${0.3 * glow})`); halo.addColorStop(1, 'rgba(150,0,0,0)');
    g.fillStyle = halo; g.beginPath(); g.arc(ex, ey, 46, 0, Math.PI * 2); g.fill();
    if (open > 0.02) {
      g.save(); g.translate(ex, ey); g.rotate(s * 0.32); g.scale(1, open);
      g.fillStyle = `rgba(255,30,10,${glow})`;
      g.beginPath(); g.ellipse(0, 0, 15, 7.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = `rgba(255,170,110,${glow})`;
      g.beginPath(); g.ellipse(0, 0, 7, 3.4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,245,220,0.9)';
      g.beginPath(); g.ellipse(s * 1.5, 0, 2.6, 1.6, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  }
  g.globalCompositeOperation = 'source-over';
  // a soft dark edge
  const vig = g.createRadialGradient(128, 128, 90, 128, 128, 190);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = vig; g.fillRect(0, 0, 256, 256);
  g.restore();
  return c;
}
 // the tab and app icon (not in the Arena build)

// ---------- loading screen ----------
const Loader = {
  el: null, bar: null, label: null, pct: null, done: 0, total: 1, t0: performance.now(), raf: 0,
  start(total) {
    this.el = document.getElementById('loader');
    this.bar = document.getElementById('loadFill');
    this.label = document.getElementById('loadText');
    this.pct = document.getElementById('loadPct');
    this.total = total;
    // the tab gets the icon too
    
    const cv = document.getElementById('loadIcon');
    const anim = () => {
      const t = (performance.now() - this.t0) / 1000;
      const blink = (t % 3.4) > 3.25 ? Math.abs(Math.sin(((t % 3.4) - 3.25) / 0.15 * Math.PI)) : 1;
      const k = 1 - blink;
      drawIcon(cv.width, 1 - k * 0.95, 0.75 + Math.sin(t * 2.2) * 0.15 + Math.random() * 0.06, cv);
      this.raf = requestAnimationFrame(anim);
    };
    if (cv) anim();
  },
  // one real step of the work finished
  step(text) {
    this.done++;
    const f = Math.min(1, this.done / this.total);
    if (this.bar) this.bar.style.width = (f * 100).toFixed(1) + '%';
    if (this.pct) this.pct.textContent = Math.round(f * 100) + '%';
    if (this.label && text) this.label.textContent = text;
  },
  // let the browser draw the bar before the next heavy step
  paint() { return new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); },
  finish() {
    if (!this.el) return;
    this.step('');
    this.el.classList.add('gone');
    setTimeout(() => { cancelAnimationFrame(this.raf); this.el.remove(); }, 900);
  },
};

Loader.start(4);

// ===== js/util.js =====
'use strict';
// Recording the IU Arena demo (see js/demo.js): fixed random numbers, so two recordings match.
// While recording, the page starts from a fixed seed (the textures come out the same), and the demo
// draws each frame with demoRandom(), its own sequence that seedRandom(n) starts over, so nothing that
// runs between frames can shift it. Not used in a normal game.
let demoRand = 0, bootRand = 20261221;
function seedRandom(n) { demoRand = n | 0; }
function mulberry(s) { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return [s, ((t ^ (t >>> 14)) >>> 0) / 4294967296]; }
function demoRandom() { const [s, r] = mulberry(demoRand); demoRand = s; return r; }
if (globalThis.IUArenaRecording === true) Math.random = () => { const [s, r] = mulberry(bootRand); bootRand = s; return r; };
// ---------- small math helpers shared by every file ----------
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rr = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const damp = (cur, target, rate, dt) => lerp(cur, target, 1 - Math.exp(-rate * dt));
const easeOut = (t) => 1 - (1 - t) * (1 - t);

function angDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  else if (d < -Math.PI) d += TAU;
  return d;
}

// Seeded PRNG (mulberry32) so a cave can be regenerated from its seed (useful for multiplayer later).
function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Value noise + fractal sum, used by world generation.
function makeNoise(rng) {
  const N = 256, vals = new Float32Array(N * N);
  for (let i = 0; i < vals.length; i++) vals[i] = rng();
  const sm = (t) => t * t * (3 - 2 * t);
  function n(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const x0 = xi & 255, y0 = yi & 255, x1 = (x0 + 1) & 255, y1 = (y0 + 1) & 255;
    const a = vals[y0 * N + x0], b = vals[y0 * N + x1], c = vals[y1 * N + x0], d = vals[y1 * N + x1];
    const u = sm(xf), v = sm(yf);
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  }
  function fbm(x, y, oct = 4) {
    let s = 0, a = 0.5, f = 1, t = 0;
    for (let i = 0; i < oct; i++) { s += n(x * f, y * f) * a; t += a; a *= 0.5; f *= 2; }
    return s / t;
  }
  return { n, fbm };
}

// Noise that wraps every `p` lattice cells, so tile textures repeat without seams.
function periodicNoise(seed) {
  const rng = makeRng(seed), P = 512, v = new Float32Array(P * P);
  for (let i = 0; i < v.length; i++) v[i] = rng();
  function n(x, y, p) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const x0 = ((xi % p) + p) % p, y0 = ((yi % p) + p) % p, x1 = (x0 + 1) % p, y1 = (y0 + 1) % p;
    const a = v[y0 * P + x0], b = v[y0 * P + x1], c = v[y1 * P + x0], d = v[y1 * P + x1];
    const u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  }
  function fbm(x, y, p, oct) {
    let s = 0, amp = 0.5, tot = 0, f = 1;
    for (let o = 0; o < oct; o++) { s += n(x * f, y * f, p * f) * amp; tot += amp; amp *= 0.5; f *= 2; }
    return s / tot;
  }
  return { n, fbm };
}

// roundRect fallback for older browsers
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(typeof r === 'number' ? r : 0, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
}

function mkCan(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h === undefined ? w : h;
  return c;
}

function fmtTime(s) {
  s = Math.floor(s);
  const m = Math.floor(s / 60), r = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}

// ===== js/save.js =====
'use strict';
// ---------- personal progress ----------
// Everything the game remembers between visits lives in one JSON string under 'progress.v1':
// the difficulty you last picked, whether you finished the tutorial, your best time on each
// difficulty, your fastest escape up the rescue ladder on each, and your name for games together
// (two numbers into the word lists NAME_A and NAME_B, never typed text). In IU Arena it is kept by IUArena.storage; anywhere else (GitHub Pages, a
// local file) it goes to localStorage as before, and if even that is blocked, to memory.
const SAVE_KEY = 'progress.v1';
const SAVE_MODES = ['easy', 'medium', 'hard', 'extra', 'party', 'reverse'];

const Save = {
  data: { v: 1, mode: 'medium', tut: false, best: {}, esc: {}, name: null },
  rev: 0, // the last revision IU Arena confirmed
  memory: new Map(),
  ready: null,

  iu() { return globalThis.IUArena || null; },
  read(key) {
    const iu = this.iu();
    if (iu) return iu.storage.getItem(key);
    try { return localStorage.getItem(key); } catch (_) { return this.memory.has(key) ? this.memory.get(key) : null; }
  },
  write(key, value) {
    if (globalThis.IUArenaRecording === true) return; // recording the demo: nothing is saved
    const iu = this.iu();
    if (iu) return iu.storage.setItem(key, value);
    try { localStorage.setItem(key, value); } catch (_) { this.memory.set(key, value); }
  },

  // only keep what has the right version, type and range
  clean(o) {
    const d = { v: 1, mode: 'medium', tut: false, best: {}, esc: {}, name: null };
    if (!o || typeof o !== 'object' || o.v !== 1) return null;
    if (Array.isArray(o.name) && o.name.length === 2 && o.name.every((k) => Number.isInteger(k) && k >= 0 && k < 16)) d.name = [o.name[0], o.name[1]];
    if (SAVE_MODES.includes(o.mode)) d.mode = o.mode;
    d.tut = o.tut === true;
    if (o.best && typeof o.best === 'object') {
      for (const id of SAVE_MODES) {
        const t = o.best[id];
        if (typeof t === 'number' && isFinite(t) && t > 0 && t < 1e7) d.best[id] = Math.round(t * 100) / 100;
      }
    }
    if (o.esc && typeof o.esc === 'object') {
      for (const id of SAVE_MODES) {
        const t = o.esc[id];
        if (typeof t === 'number' && isFinite(t) && t > 0 && t < 1e7) d.esc[id] = Math.round(t * 100) / 100;
      }
    }
    return d;
  },
  // what an older version of the game kept in separate localStorage keys
  legacy() {
    if (this.iu()) return null;
    try {
      const d = { v: 1, mode: 'medium', tut: !!localStorage.getItem('rob_tut_done'), best: {} };
      const m = localStorage.getItem('rob_mode');
      if (SAVE_MODES.includes(m)) d.mode = m;
      for (const id of SAVE_MODES) {
        const t = +localStorage.getItem(id === 'medium' ? 'rob_best' : 'rob_best_' + id);
        if (t > 0) d.best[id] = t;
      }
      return this.clean(d);
    } catch (_) { return null; }
  },

  // read once at start-up; IUArena storage may answer at once or with a promise
  load() {
    const iu = this.iu();
    if (iu && typeof iu.on === 'function') {
      try { iu.on('saved', (e) => { if (e && typeof e.rev === 'number') this.rev = e.rev; }); } catch (_) {}
    }
    const apply = (raw) => {
      let d = null;
      if (typeof raw === 'string') { try { d = this.clean(JSON.parse(raw)); } catch (_) { d = null; } }
      this.data = d || this.legacy() || this.data;
      return this.data;
    };
    let raw = null;
    try { raw = this.read(SAVE_KEY); } catch (_) { raw = null; }
    if (raw && typeof raw.then === 'function') this.ready = raw.then(apply, () => this.data);
    else { apply(raw); this.ready = Promise.resolve(this.data); }
    return this.ready;
  },
  // write the whole progress after something that matters
  commit() {
    try {
      const r = this.write(SAVE_KEY, JSON.stringify(this.data));
      if (r && typeof r.catch === 'function') r.catch(() => {});
      return r;
    } catch (_) { return null; }
  },

  best(id) { return this.data.best[id] || 0; },
  setBest(id, t) { this.data.best[id] = Math.round(t * 100) / 100; this.commit(); },
  escape(id) { return this.data.esc[id] || 0; },
  setEscape(id, t) { this.data.esc[id] = Math.round(t * 100) / 100; this.commit(); },
  setName(n) { this.data.name = n; this.commit(); },
  setMode(id) { if (SAVE_MODES.includes(id) && this.data.mode !== id) { this.data.mode = id; this.commit(); } },
  tutDone() { return this.data.tut; },
  setTutDone() { if (!this.data.tut) { this.data.tut = true; this.commit(); } },
  // a short summary of the progress, for checks
  summary() {
    const d = this.data;
    return `${d.mode}|${d.tut ? 1 : 0}|` + SAVE_MODES.map((id) => (d.best[id] ? Math.round(d.best[id]) : 0)).join(',') + '|' + SAVE_MODES.map((id) => (d.esc[id] ? Math.round(d.esc[id]) : 0)).join(',');
  },
};
Save.load();

// ===== js/data.js =====
'use strict';
// ---------- game data: tiles, items, tools, builds, loot ----------
const TILE = 32;
const CAVE_SIZE = 300; // tiles per side (the first version was 150)
const MONSTER_WAKE = 6; // seconds before the first monster wakes up
const MONSTER_SIZE = 1.55; // how big the monster is drawn
// Playing together online ("Play together" on the menu, js/net.js). It works when the game is
// opened in Claude; set this to false to hide the button again.
const MULTIPLAYER = true;

const T = {
  FLOOR: 0, WATER: 1, RUBBLE: 2,
  DIRT: 3, STONE: 4, GRANITE: 5, IRON: 6, CRYSTAL: 7, BEDROCK: 8, TIMBER: 9, CRATE: 10,
  W_WOOD: 11, W_STONE: 12, W_IRON: 13, W_CRYSTAL: 14,
  COAL: 15, GOLD: 16, OBSIDIAN: 17, W_OBSIDIAN: 18, DOOR: 19,
  COPPER: 20, AMBER: 21, W_AMBER: 22,
};

// hp   = how much punishment the monster needs to break it
// mine = how much pickaxe work the player needs; tier = pickaxe tier needed
// clear = solid but lets light (and sight) through
const TD = [];
TD[T.FLOOR]     = { name: 'Floor', solid: false, map: '#5d5146' };
TD[T.WATER]     = { name: 'Water', solid: false, water: true, map: '#2b5f7a' };
TD[T.RUBBLE]    = { name: 'Rubble', solid: false, map: '#665848' };
TD[T.DIRT]      = { name: 'Packed dirt', solid: true, hp: 260, mine: 40, tier: 0, drop: { stone: [0, 1] }, mat: 'dirt', map: '#3a2b1f' };
TD[T.STONE]     = { name: 'Stone', solid: true, hp: 600, mine: 90, tier: 1, drop: { stone: [1, 2] }, mat: 'stone', map: '#302d2b' };
TD[T.GRANITE]   = { name: 'Granite', solid: true, hp: 1000, mine: 170, tier: 2, drop: { stone: [2, 3] }, mat: 'stone', map: '#28272c' };
TD[T.IRON]      = { name: 'Iron vein', solid: true, hp: 800, mine: 130, tier: 2, drop: { iron: [1, 2], stone: [0, 1] }, mat: 'metal', ore: true, map: '#5c3a24' };
TD[T.CRYSTAL]   = { name: 'Crystal vein', solid: true, hp: 1100, mine: 200, tier: 3, drop: { crystal: [1, 2] }, mat: 'crystal', glow: true, ore: true, map: '#2b7f8c' };
TD[T.COAL]      = { name: 'Coal seam', solid: true, hp: 650, mine: 80, tier: 1, drop: { coal: [1, 2] }, mat: 'stone', ore: true, map: '#1b1a1c' };
TD[T.GOLD]      = { name: 'Gold vein', solid: true, hp: 850, mine: 150, tier: 2, drop: { gold: [1, 1], stone: [0, 1] }, mat: 'metal', ore: true, map: '#9a7a22' };
TD[T.OBSIDIAN]  = { name: 'Obsidian', solid: true, hp: 1400, mine: 230, tier: 3, drop: { obsidian: [1, 2] }, mat: 'crystal', ore: true, map: '#3a2550' };
TD[T.BEDROCK]   = { name: 'Bedrock', solid: true, hp: Infinity, mine: Infinity, tier: 99, mat: 'stone', map: '#0c0b0b' };
TD[T.TIMBER]    = { name: 'Old timber', solid: true, hp: 140, mine: 30, tier: 0, drop: { wood: [2, 3], resin: [0, 1] }, mat: 'wood', map: '#4a3320' };
TD[T.COPPER]    = { name: 'Copper vein', solid: true, hp: 700, mine: 100, tier: 1, drop: { copper: [1, 2], stone: [0, 1] }, mat: 'metal', ore: true, map: '#7a5a36' };
TD[T.AMBER]     = { name: 'Amber vein', solid: true, hp: 900, mine: 160, tier: 2, drop: { amber: [1, 2] }, mat: 'crystal', ore: true, map: '#b07a1c' };
TD[T.CRATE]     = { name: 'Supply crate', solid: true, hp: 40, mine: 18, tier: 0, drop: { wood: [1, 2] }, loot: true, mat: 'wood', onFloor: true, map: '#7a5530' };
TD[T.W_WOOD]    = { name: 'Barricade', solid: true, hp: 130, mine: 25, tier: 0, drop: { wood: [1, 2] }, built: true, mat: 'wood', onFloor: true, clear: true, alpha: 0.8, map: '#9a6e3e' };
TD[T.W_STONE]   = { name: 'Stone wall', solid: true, hp: 300, mine: 50, tier: 0, drop: { stone: [1, 2] }, built: true, mat: 'stone', onFloor: true, clear: true, alpha: 0.5, map: '#9a958e' };
TD[T.W_IRON]    = { name: 'Iron wall', solid: true, hp: 600, mine: 90, tier: 1, drop: { iron: [1, 1] }, built: true, mat: 'metal', onFloor: true, clear: true, alpha: 0.5, map: '#a9b2ba' };
TD[T.W_CRYSTAL] = { name: 'Crystal wall', solid: true, clear: true, hp: 1000, mine: 120, tier: 2, drop: { crystal: [1, 1] }, built: true, mat: 'crystal', glow: true, onFloor: true, map: '#79e6f2' };
TD[T.W_OBSIDIAN] = { name: 'Obsidian wall', solid: true, clear: true, hp: 1700, mine: 150, tier: 2, drop: { obsidian: [1, 1] }, built: true, mat: 'crystal', onFloor: true, alpha: 0.72, map: '#8a6ab0' };
// sticky: when it smashes through, the resin holds it for a moment
TD[T.W_AMBER]   = { name: 'Amber wall', solid: true, clear: true, hp: 820, mine: 110, tier: 2, drop: { amber: [1, 1] }, built: true, mat: 'crystal', onFloor: true, alpha: 0.78, sticky: 2.6, map: '#e0a838' };
// a door: you walk through it, the monster has to smash it
TD[T.DOOR]      = { name: 'Door', solid: true, door: true, clear: true, hp: 420, mine: 40, tier: 0, drop: { wood: [1, 2] }, built: true, mat: 'wood', onFloor: true, alpha: 0.85, map: '#b08050' };

// ---------- items ----------
const ITEMS = {
  // building materials
  wood:    { name: 'Wood', kind: 'mat' },
  stone:   { name: 'Stone', kind: 'mat' },
  iron:    { name: 'Iron', kind: 'mat' },
  crystal: { name: 'Crystal', kind: 'mat' },
  coal:    { name: 'Coal', kind: 'mat' },
  gold:    { name: 'Gold', kind: 'mat' },
  bone:    { name: 'Bone', kind: 'mat' },
  obsidian: { name: 'Obsidian', kind: 'mat' },
  copper:  { name: 'Copper', kind: 'mat' },
  amber:   { name: 'Amber', kind: 'mat' },
  resin:   { name: 'Resin', kind: 'mat' },
  // rare: only for the bed
  silk:    { name: 'Cave silk', kind: 'mat', rare: true, desc: 'Rare. Spun by something in the deep webs. Used to make a bed.' },
  pelt:    { name: 'Old pelt', kind: 'mat', rare: true, desc: 'Rare. A fur left by someone who never got out. Used to make a bed.' },
  // consumables
  flask:   { name: 'Water flask', kind: 'use', thirst: 40, key: 'T' },
  energy:  { name: 'Energy drink', kind: 'use', thirst: 20, stamina: 100, buff: 20, key: 'T' },
  beans:   { name: 'Canned beans', kind: 'use', hunger: 35, thirst: -4, key: 'R' },
  jerky:   { name: 'Jerky', kind: 'use', hunger: 25, thirst: -8, key: 'R' },
  glowcap: { name: 'Glowcap', kind: 'use', hunger: 12, thirst: 5, key: 'R' },
  stew:    { name: 'Mushroom stew', kind: 'use', hunger: 45, thirst: 10, key: 'R' },
  bandage: { name: 'Bandage', kind: 'use', hp: 25, key: 'H' },
  salve:   { name: 'Resin salve', kind: 'use', hp: 40, key: 'H' },
  medkit:  { name: 'Medkit', kind: 'use', hp: 60, key: 'H' },
  flare:   { name: 'Flare', kind: 'use', throw: true, key: 'G' },
  // hammers: hpMult makes your walls tougher, cd is time between builds, stun is the bash stun
  mallet:      { name: 'Wooden mallet', kind: 'hammer', tier: 0, hpMult: 1.0, cd: 0.6, stun: 0.8, desc: 'Builds barricades and stone walls' },
  copperhammer: { name: 'Copper hammer', kind: 'hammer', tier: 1, hpMult: 1.2, cd: 0.32, stun: 1.0, desc: 'Builds very fast, unlocks iron walls' },
  stonehammer: { name: 'Stonebreaker', kind: 'hammer', tier: 1, hpMult: 1.35, cd: 0.48, stun: 1.2, desc: 'Walls 35% tougher, unlocks iron walls' },
  warhammer:   { name: 'Iron warhammer', kind: 'hammer', tier: 2, hpMult: 1.7, cd: 0.38, stun: 1.8, desc: 'Walls 70% tougher, unlocks crystal walls' },
  amberhammer: { name: 'Amber hammer', kind: 'hammer', tier: 2, hpMult: 1.9, cd: 0.34, stun: 2.0, heal: 15, desc: 'Bashing it with this heals you, unlocks crystal and amber walls' },
  bonehammer:  { name: 'Bonecrusher', kind: 'hammer', tier: 1, hpMult: 1.25, cd: 0.45, stun: 3.2, desc: 'Bashes stun it for much longer' },
  obsidianmaul: { name: 'Obsidian maul', kind: 'hammer', tier: 3, hpMult: 2.1, cd: 0.3, stun: 2.4, quiet: true, desc: 'Unlocks obsidian walls, and building with it is quiet' },
  runehammer:  { name: 'Runic hammer', kind: 'hammer', tier: 3, hpMult: 2.4, cd: 0.28, stun: 2.6, desc: 'Walls built with it are nearly unbreakable' },
  titanhammer: { name: "Titan's hammer", kind: 'hammer', tier: 3, hpMult: 3.2, cd: 0.22, stun: 3.6, desc: 'Walls built with it are three times as tough' },
  // pickaxes: tier decides which rock you can dig, power is speed
  rustypick:   { name: 'Rusty pickaxe', kind: 'pick', tier: 1, power: 1.0, desc: 'Digs dirt and stone' },
  copperpick:  { name: 'Copper pickaxe', kind: 'pick', tier: 1, power: 1.6, desc: 'Digs dirt, stone and copper fast' },
  emberpick:   { name: 'Ember pick', kind: 'pick', tier: 3, power: 3.6, glow: true, desc: 'Digs anything but bedrock, and its glowing head lights the way' },
  ironpick:    { name: 'Iron pickaxe', kind: 'pick', tier: 2, power: 1.8, desc: 'Digs granite and iron veins' },
  goldpick:    { name: "Prospector's pick", kind: 'pick', tier: 2, power: 2.2, lucky: true, desc: 'Digs granite, and ore veins give extra ore' },
  crystalpick: { name: 'Crystal pickaxe', kind: 'pick', tier: 3, power: 3.0, desc: 'Digs anything but bedrock' },
  tunnelpick:  { name: "Tunneler's pick", kind: 'pick', tier: 3, power: 3.2, deep: true, desc: 'Digs anything but bedrock, two tiles at a time' },
  wraithpick:  { name: 'Wraithbone pick', kind: 'pick', tier: 3, power: 4.5, silent: true, desc: 'Fast and almost silent' },
  // wrenches: fix your walls with the "Fix wall" build. rep = how much of a wall one turn fixes, rf = how many times it can reinforce a wall
  wrench:       { name: 'Old wrench', kind: 'wrench', rep: 0.4, rf: 0, cd: 0.55, desc: 'Fixes your damaged walls' },
  ironwrench:   { name: 'Iron wrench', kind: 'wrench', rep: 0.7, rf: 2, cd: 0.45, desc: 'Fixes walls fast and reinforces them twice' },
  masterwrench: { name: "Master's wrench", kind: 'wrench', rep: 1, rf: 3, cd: 0.32, desc: 'Fixes a wall in one turn and reinforces it three times' },
  // relics: passive bonuses
  boots:   { name: 'Soft boots', kind: 'relic', desc: 'Running makes half the noise' },
  lamp:    { name: "Miner's lamp", kind: 'relic', desc: 'Your light reaches 40% further' },
  canteen: { name: 'Old canteen', kind: 'relic', desc: 'Thirst drains 35% slower' },
  satchel: { name: "Forager's satchel", kind: 'relic', desc: 'Hunger drains 35% slower' },
  charm:   { name: 'Bone charm', kind: 'relic', desc: 'It spots you from less far away' },
  lung:    { name: 'Bellows charm', kind: 'relic', desc: 'You can run 35% longer before you tire' },
  locket:  { name: 'Silver locket', kind: 'relic', desc: 'Your wounds heal twice as fast' },
  compass: { name: 'Old compass', kind: 'relic', desc: 'Shows nearby crates and lost tools on your map' },
  idol:    { name: "Saint's idol", kind: 'relic', desc: 'Saves you from one deadly blow, then crumbles' },
  luckyclaw: { name: 'Lucky claw', kind: 'relic', desc: 'Crates hold more loot, and tools more often' },
  bandolier: { name: 'Flare bandolier', kind: 'relic', desc: 'Your flares burn twice as long' },
  amberheart: { name: 'Amber heart', kind: 'relic', desc: 'Food and drink heal you a little too' },
  owlfeather: { name: 'Owl feather', kind: 'relic', desc: 'Your beam of light is much wider' },
  hushstone: { name: 'Hush stone', kind: 'relic', desc: 'Digging and building make half the noise' },
  ratskull: { name: 'Rat skull', kind: 'relic', desc: 'Shows food and water near you on your map' },
  // online relics: only found in a game with other players
  rope:     { name: 'Lifeline rope', kind: 'relic', online: true, desc: 'You get teammates back up twice as fast, and with more health' },
  hearth:   { name: 'Hearth stone', kind: 'relic', online: true, desc: 'You and teammates near you heal three times as fast' },
  kinlamp:  { name: 'Kin lantern', kind: 'relic', online: true, desc: 'Your light and the light of teammates near you reach 30% further' },
  soulbond: { name: 'Soul pendant', kind: 'relic', online: true, desc: 'Once, when you fall, you get back up by yourself' },
};
// weakest first: picking up a better one equips it (Z and X, or tapping them, switch between the ones you have)
const HAMMER_ORDER = ['mallet', 'copperhammer', 'stonehammer', 'bonehammer', 'warhammer', 'amberhammer', 'obsidianmaul', 'runehammer', 'titanhammer'];
const PICK_ORDER = ['rustypick', 'copperpick', 'ironpick', 'goldpick', 'crystalpick', 'emberpick', 'tunnelpick', 'wraithpick'];
const WRENCH_ORDER = ['wrench', 'ironwrench', 'masterwrench'];
// every tool and relic you can find, with how deep in the cave it usually lies (0 = start, 1 = the far end)
// (the online relics come last and are only in games with other players)
const UNIQUE_DEPTH = [
  ['wrench', 0.06], ['copperpick', 0.1], ['copperhammer', 0.12], ['stonehammer', 0.14], ['satchel', 0.24], ['ironwrench', 0.43], ['masterwrench', 0.84], ['hushstone', 0.26],
  ['bonehammer', 0.28], ['lung', 0.32], ['ironpick', 0.36], ['ratskull', 0.38], ['boots', 0.4],
  ['canteen', 0.45], ['compass', 0.49], ['owlfeather', 0.51], ['locket', 0.53], ['warhammer', 0.57], ['amberheart', 0.59], ['goldpick', 0.61], ['lamp', 0.64],
  ['bandolier', 0.67], ['amberhammer', 0.69], ['charm', 0.71], ['luckyclaw', 0.74], ['crystalpick', 0.78], ['obsidianmaul', 0.82], ['idol', 0.86], ['emberpick', 0.87],
  ['runehammer', 0.89], ['tunnelpick', 0.92], ['wraithpick', 0.95], ['titanhammer', 0.98],
  ['rope', 0.2], ['hearth', 0.35], ['kinlamp', 0.55], ['soulbond', 0.8],
];
const UNIQUE_ORDER = UNIQUE_DEPTH.map((u) => u[0]);
const CRATE_UNIQUE = 0.4; // chance a crate also holds a tool or relic you don't have
const USE_ORDER = ['flask', 'energy', 'beans', 'jerky', 'glowcap', 'stew', 'bandage', 'salve', 'medkit', 'flare'];

// ---------- what you can build ----------
// req = hammer tier needed. Keys 1-9, 0, -, =, B, V, N, J, K, L and U pick them. once = each player can only have one.
// fix = not a build: aim it at one of your walls to fix it with your wrench, or make a whole wall stronger
const BUILDS = [
  { id: 'b_wood', name: 'Barricade', tile: T.W_WOOD, cost: { wood: 3 }, req: 0 },
  { id: 'b_stone', name: 'Stone wall', tile: T.W_STONE, cost: { stone: 3 }, req: 0 },
  { id: 'b_iron', name: 'Iron wall', tile: T.W_IRON, cost: { iron: 2, stone: 1 }, req: 1 },
  { id: 'b_crystal', name: 'Crystal wall', tile: T.W_CRYSTAL, cost: { crystal: 2 }, req: 2 },
  { id: 'b_obsidian', name: 'Obsidian wall', tile: T.W_OBSIDIAN, cost: { obsidian: 2 }, req: 3 },
  { id: 'b_amber', name: 'Amber wall', tile: T.W_AMBER, cost: { amber: 2, resin: 1 }, req: 2, tip: 'When it smashes through amber, the resin holds it for a moment.' },
  { id: 'b_door', name: 'Door', tile: T.DOOR, cost: { wood: 3, iron: 1 }, req: 0, tip: 'You walk through it. It has to smash it.' },
  { id: 'b_torch', name: 'Torch', place: 'torch', cost: { wood: 1 }, req: 0 },
  { id: 'b_lantern', name: 'Lantern', place: 'lantern', cost: { copper: 2, resin: 1 }, req: 0, tip: 'A bright copper lantern. It slows it down over a wider area than a torch.' },
  { id: 'b_brazier', name: 'Brazier', place: 'brazier', cost: { stone: 2, coal: 2 }, req: 0, tip: 'A big fire. It hates going near it.' },
  { id: 'b_campfire', name: 'Campfire', place: 'campfire', cost: { wood: 4, stone: 2 }, req: 0, tip: 'Rest beside a campfire to heal faster.' },
  { id: 'b_trap', name: 'Spike trap', place: 'trap', cost: { iron: 1, wood: 1 }, req: 0 },
  { id: 'b_tar', name: 'Tar pit', place: 'tar', cost: { resin: 3 }, req: 0, tip: 'Sticky resin: anything that walks through it is slowed right down, you too.' },
  { id: 'b_bell', name: 'Alarm bell', place: 'bell', cost: { gold: 1, wood: 1 }, req: 0, tip: 'Rings when it comes near.' },
  { id: 'b_chime', name: 'Decoy chime', place: 'chime', cost: { copper: 1, bone: 2 }, req: 1, tip: 'It rings now and then and lures it away from you.' },
  { id: 'b_ward', name: 'Bone ward', place: 'ward', cost: { bone: 4, coal: 1 }, req: 1, tip: 'Shatters when it comes close and throws it back.' },
  { id: 'b_basin', name: 'Water basin', place: 'basin', cost: { stone: 4 }, req: 0, tip: 'Slowly fills with water to drink.' },
  { id: 'b_bed', name: 'Bed', place: 'bed', cost: { pelt: 2, silk: 3 }, req: 0, once: true, tip: 'Build with the bed chosen while aiming at your bed to pack it up and move it.' },
  { id: 'b_fix', name: 'Fix wall', fix: true, cost: {}, req: 0 },
];
// what it costs to reinforce a wall once with a good wrench (each time makes it 50% tougher)
const REINFORCE = { [T.W_WOOD]: { wood: 2 }, [T.W_STONE]: { stone: 2 }, [T.W_IRON]: { iron: 1 }, [T.W_CRYSTAL]: { crystal: 1 }, [T.W_OBSIDIAN]: { obsidian: 1 }, [T.W_AMBER]: { amber: 1 }, [T.DOOR]: { iron: 1 } };
// lights you build (and the camp's): how far they shine, how close it has to be before they slow it, and how much
const LIGHTS = {
  torch:    { r: 210, slow: 115, k: 0.6 },
  brazier:  { r: 320, slow: 170, k: 0.45 },
  lantern:  { r: 280, slow: 150, k: 0.55 },
  campfire: { r: 240, slow: 135, k: 0.5 },
};
const LIGHT_KINDS = ['torch', 'brazier', 'lantern', 'campfire'];
// a bed takes this much smashing; a broken bed drops what it was made of
const BED_HP = 260;

// ---------- difficulty ----------
// monsters = how many at the start, max = how many there can ever be, head = seconds before they wake,
// drain = how fast you get hungry and thirsty, mSpeed / mBreak = monster speed and wall smashing,
// pSpeed / pBreak = your speed and digging, critters = spiders and vampire bats, bright = no darkness
const MODES = {
  easy:    { name: 'Easy', monsters: 1, max: 1, head: 60, drain: 0.5, kit: true,
    desc: 'One monster that sleeps for a whole minute. You start with iron tools and iron, and get hungry and thirsty half as fast.' },
  medium:  { name: 'Medium', monsters: 1, max: 4, head: MONSTER_WAKE, drain: 1,
    desc: 'The normal game. One monster wakes up soon, and more come with time.' },
  hard:    { name: 'Hard', monsters: 2, max: 4, head: MONSTER_WAKE, drain: 1.6, critters: true,
    desc: 'Two monsters. Hunger and thirst hit you harder, and spiders and vampire bats lurk in the dark. They are scared of fire.' },
  extra:   { name: 'Extra hard', monsters: 3, max: 5, head: 0, drain: 1, mSpeed: 2, mBreak: 2,
    desc: 'Three monsters, awake from the very start, moving twice as fast and smashing walls twice as fast.' },
  party:   { name: 'Party', monsters: 1, max: 4, head: MONSTER_WAKE, drain: 1, mSpeed: 3, mBreak: 3, pSpeed: 3, pBreak: 3, bright: true,
    desc: 'No darkness. You and the monster move three times as fast and break things three times as fast.' },
  reverse: { name: 'Reverse', reverse: true, monsters: 0, max: 0, head: 0, drain: 0,
    desc: 'You are the monster and see everything. Hunt down the survivor before time runs out: follow it on your map, smash its walls, and get buffs as you hunt.' },
};
const MODE_ORDER = ['easy', 'medium', 'hard', 'extra', 'party', 'reverse'];
// reverse mode: how long you have, and the buffs you get instead of more monsters
const HUNT = { head: 8, limit: 300, every: 35, walk: 150, run: 262, dps: 230, bite: 34 };
const BUFFS = {
  frenzy:  { name: 'Frenzy', dur: 15, desc: 'you run 40% faster' },
  breaker: { name: 'Wall-breaker', dur: 20, desc: 'you smash walls three times as fast' },
  tireless: { name: 'Tireless', dur: 15, desc: 'you never run out of breath' },
  scent:   { name: 'Scent', dur: 20, desc: 'an arrow at your feet points to it' },
};

// ---------- the cave man's camp ----------
// a safe camp lit by fires: it never comes in, but the dry heat makes you hungry and thirsty fast
const CAMP = { r: 4.6, hunger: 2.7, thirst: 2.9, hurt: 3 };
// [item, how many, price in gold, chance it is on offer today]
const SHOP_STOCK = [
  ['flask', 2, 1, 1], ['beans', 2, 1, 1], ['jerky', 2, 1, 0.6], ['bandage', 2, 1, 0.7], ['medkit', 1, 2, 0.6], ['energy', 1, 1, 0.5],
  ['flare', 2, 1, 0.7], ['iron', 3, 1, 0.6], ['coal', 3, 1, 0.4], ['crystal', 2, 2, 0.4], ['obsidian', 2, 3, 0.35], ['silk', 1, 2, 0.6], ['pelt', 1, 2, 0.6],
  ['stew', 1, 1, 0.5], ['salve', 1, 1, 0.5], ['copper', 3, 1, 0.5], ['resin', 3, 1, 0.5], ['amber', 2, 2, 0.35],
];
// what the cave man may want: [item, how many, gold you get]; he asks for 3 of these at a time
const SHOP_BUY = [['bone', 4, 1], ['crystal', 2, 1], ['coal', 5, 1], ['iron', 4, 1], ['stone', 12, 1], ['wood', 10, 1], ['obsidian', 2, 1], ['copper', 5, 1], ['resin', 4, 1], ['amber', 2, 1]];
// every 2 minutes of play he lays out new things to sell and wants different things
const SHOP_EVERY = 120;
const KEEPER_LINES = [
  'Gold. I trade for gold.', 'They all come to my fire. None of them ever leave.', 'It will not come in here. But do not stay long.',
  'Bones? Bring me bones.', 'I found these on the ones who did not make it.', 'The fire eats the air. Go, before it eats you.',
];
const MATS = ['wood', 'stone', 'iron', 'crystal', 'coal', 'gold', 'copper', 'amber', 'resin', 'bone', 'obsidian', 'silk', 'pelt'];
// sleeping in your bed: how long it lasts on screen, and what a night costs you
const SLEEP = { dur: 5, hunger: 30, thirst: 35, need: 30, fast: 5 };
// a day passes every dayLen seconds of play, or with a night's sleep. On day 7 (after 6 days) a rescue
// ladder drops down somewhere in the caves: find it and hold USE on it to climb out
const RESCUE = { day: 7, dayLen: 240, climb: 1.5 };

// ---------- playing together online (see MULTIPLAYER) ----------
const MP_MAX = 6; // players in one game
// what the host can choose before the game starts
const MP_SETTINGS = {
  items: { label: 'When someone falls, their things', opts: [['keep', 'Stay with them'], ['drop', 'Drop on the ground'], ['give', 'Go to a teammate']] },
  revive: { label: 'Getting back up', opts: [['team', 'Teammates help up'], ['bed', 'Teammates or own bed'], ['off', 'No getting up']] },
  pvp: { label: 'Hitting each other', opts: [['off', 'Off'], ['on', 'On']] },
};
// reviving a teammate: hold USE beside them this long; they get up with this much health
const REVIVE = { time: 3, hp: 35, ropeHp: 60, bedAfter: 15, bedHp: 50, selfAfter: 6, selfHp: 40 };
// hitting another player with your hammer
const PVP = { dmg: 10, perTier: 3, cd: 0.8, push: 260 };
// Quick chat: only these lines can be sent, so nobody can type anything unkind.
// Keys 1-9, 0, - and = send them while the chat is open (C or Enter opens it).
const CHAT_LINES = ['Help!', 'Over here!', 'Run!', 'It is coming!', 'Follow me', 'Wait for me', 'I need food', 'I need water', 'I need healing', 'Found the ladder!', 'Thank you!', 'Good job!'];
const CHAT = { gap: 1.5, burst: 6, burstT: 20, show: 4.5 };
// player names are made from these words only (no typing): "Brave Mole", "Quiet Owl"...
const NAME_A = ['Brave', 'Quiet', 'Swift', 'Lucky', 'Sleepy', 'Bold', 'Clever', 'Tiny', 'Mighty', 'Gentle', 'Jolly', 'Sneaky', 'Dusty', 'Calm', 'Happy', 'Shy'];
const NAME_B = ['Mole', 'Bat', 'Badger', 'Fox', 'Owl', 'Newt', 'Beetle', 'Otter', 'Wolf', 'Hare', 'Lynx', 'Moth', 'Toad', 'Wren', 'Vole', 'Gecko'];
const nameOf = (n) => (Array.isArray(n) && NAME_A[n[0]] && NAME_B[n[1]] ? NAME_A[n[0]] + ' ' + NAME_B[n[1]] : 'Player');

// ---------- loot ----------
// [item, weight, count or [min,max]]
const LOOT_GROUND = [
  ['flask', 18, 1], ['beans', 9, 1], ['jerky', 10, 1], ['bandage', 9, 1], ['medkit', 3, 1],
  ['energy', 5, 1], ['flare', 7, 1], ['wood', 15, [2, 3]], ['stone', 8, [2, 3]], ['iron', 5, [1, 2]], ['crystal', 2, [1, 1]],
  ['coal', 6, [1, 2]], ['bone', 7, [1, 3]], ['gold', 5, [1, 2]], ['copper', 6, [1, 2]], ['resin', 6, [1, 2]], ['stew', 3, 1], ['salve', 3, 1],
];
const LOOT_CRATE = [
  ['flask', 16, 1], ['beans', 12, 1], ['jerky', 10, 1], ['bandage', 10, 1], ['medkit', 4, 1],
  ['energy', 6, 1], ['flare', 10, 1], ['wood', 10, [2, 4]], ['iron', 7, [1, 2]], ['crystal', 2, [1, 1]],
  ['coal', 6, [1, 3]], ['gold', 6, [1, 2]], ['bone', 4, [2, 3]], ['obsidian', 1, [1, 1]], ['silk', 2, [1, 1]], ['pelt', 1, [1, 1]],
  ['copper', 6, [1, 3]], ['resin', 6, [1, 3]], ['amber', 2, [1, 1]], ['stew', 5, 1], ['salve', 5, 1],
];
function rollLoot(table, rnd = Math.random) {
  let tot = 0;
  for (const e of table) tot += e[1];
  let r = rnd() * tot;
  for (const e of table) {
    r -= e[1];
    if (r <= 0) {
      const c = Array.isArray(e[2]) ? e[2][0] + Math.floor(rnd() * (e[2][1] - e[2][0] + 1)) : e[2];
      return [e[0], c];
    }
  }
  return ['wood', 1];
}

// Scrawled on the cave floor. Some are hints.
const WRITINGS = [
  'IT HEARS YOU RUN', "DON'T STOP MOVING", 'WALLS ONLY SLOW IT', 'IT HATES THE LIGHT', 'WE DUG TOO DEEP',
  'NO WAY OUT', 'IT LEARNS', 'BEHIND YOU', 'KEEP BUILDING', 'THE WATER IS SAFE TO DRINK', 'DAY 9. STILL HERE',
  'TURN BACK', 'THROW FIRE TO FOOL IT', 'BONES KEEP IT AWAY', 'IT FEARS THE BIG FIRES', 'RING THE BELL', 'IT CAME THROUGH THE WALL', 'HE WAS RIGHT THERE', 'DIG', 'NEVER SLEEP IN THE OPEN', 'IT COMES WHILE YOU SLEEP', 'SILK IN THE WEBS', 'FOLLOW THE FIRELIGHT', 'THE OLD MAN WANTS GOLD', 'DONT STAY BY HIS FIRE', 'MEND YOUR WALLS', 'HOLD ON 7 DAYS', 'THEY WILL SEND A LADDER', 'AMBER HOLDS IT',
];

// ===== js/audio.js =====
'use strict';
// ---------- procedural sound: everything is synthesized, no audio files ----------
const Sound = (() => {
  let ac = null, master, revSend, noiseBuf, brownBuf, tenseGain, ambGain;
  const last = {};

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (e) { ac = null; return; }
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5;
    master = ac.createGain(); master.gain.value = 0.85;
    master.connect(comp); comp.connect(ac.destination);
    // cave reverb
    const rev = ac.createConvolver();
    rev.buffer = impulse(3.2, 2.4);
    revSend = ac.createGain(); revSend.gain.value = 0.5;
    revSend.connect(rev); rev.connect(master);
    noiseBuf = makeNoiseBuf(2, false);
    brownBuf = makeNoiseBuf(4, true);
    ambience();
  }

  function impulse(sec, decay) {
    const len = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }
  function makeNoiseBuf(sec, brown) {
    const len = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
    let l = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w;
    }
    return b;
  }

  // output chain: gain -> pan -> master (+ reverb send)
  function out(vol, pan, wet) {
    const g = ac.createGain(); g.gain.value = vol;
    let node = g;
    if (ac.createStereoPanner) {
      const p = ac.createStereoPanner(); p.pan.value = clamp(pan || 0, -1, 1);
      g.connect(p); node = p;
    }
    node.connect(master);
    if (wet > 0) { const s = ac.createGain(); s.gain.value = wet; node.connect(s); s.connect(revSend); }
    return g;
  }
  function env(g, t, a, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(1, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function noise(o) {
    if (!ac) return;
    const t = ac.currentTime + (o.delay || 0), dur = o.dur || 0.2, a = o.attack || 0.004;
    const src = ac.createBufferSource();
    src.buffer = o.brown ? brownBuf : noiseBuf;
    src.loop = true;
    src.playbackRate.value = o.rate || 1;
    const f = ac.createBiquadFilter();
    f.type = o.type || 'lowpass';
    f.frequency.setValueAtTime(o.freq || 800, t);
    if (o.freqEnd) f.frequency.exponentialRampToValueAtTime(o.freqEnd, t + a + dur);
    f.Q.value = o.Q || 0.8;
    const g = ac.createGain(); env(g, t, a, dur);
    src.connect(f); f.connect(g); g.connect(out(o.vol ?? 0.4, o.pan, o.wet ?? 0.3));
    src.start(t, Math.random() * 1.5);
    src.stop(t + a + dur + 0.05);
  }
  function tone(o) {
    if (!ac) return;
    const t = ac.currentTime + (o.delay || 0), dur = o.dur || 0.2, a = o.attack || 0.004;
    const osc = ac.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq || 440, t);
    if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(o.freqEnd, t + a + dur);
    const g = ac.createGain(); env(g, t, a, dur);
    let node = osc;
    if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); node = f; }
    node.connect(g); g.connect(out(o.vol ?? 0.3, o.pan, o.wet ?? 0.3));
    osc.start(t); osc.stop(t + a + dur + 0.05);
  }
  function can(key, gap) {
    const n = performance.now();
    if (last[key] && n - last[key] < gap * 1000) return false;
    last[key] = n; return true;
  }

  function ambience() {
    ambGain = ac.createGain(); ambGain.gain.value = 0.0001; ambGain.connect(master);
    ambGain.gain.exponentialRampToValueAtTime(1, ac.currentTime + 4);
    // deep rumble
    const r = ac.createBufferSource(); r.buffer = brownBuf; r.loop = true;
    const rf = ac.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 160;
    const rg = ac.createGain(); rg.gain.value = 0.32;
    r.connect(rf); rf.connect(rg); rg.connect(ambGain); r.start();
    // moaning wind through tunnels
    const w = ac.createBufferSource(); w.buffer = noiseBuf; w.loop = true;
    const wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 380; wf.Q.value = 7;
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.06;
    const lg = ac.createGain(); lg.gain.value = 220; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    const wg = ac.createGain(); wg.gain.value = 0.07;
    w.connect(wf); wf.connect(wg); wg.connect(ambGain); wg.connect(revSend); w.start();
    // low drone
    [41.2, 55.2, 61.8].forEach((fr, i) => {
      const o = ac.createOscillator(); o.type = i === 1 ? 'triangle' : 'sine'; o.frequency.value = fr;
      const og = ac.createGain(); og.gain.value = 0.045;
      const l = ac.createOscillator(); l.frequency.value = 0.05 + i * 0.031;
      const lgg = ac.createGain(); lgg.gain.value = 0.035; l.connect(lgg); lgg.connect(og.gain);
      o.connect(og); og.connect(ambGain); o.start(); l.start();
    });
    // dissonant tension layer, faded in when the monster is close
    tenseGain = ac.createGain(); tenseGain.gain.value = 0;
    const tf = ac.createBiquadFilter(); tf.type = 'lowpass'; tf.frequency.value = 1100;
    tenseGain.connect(tf); tf.connect(master); tf.connect(revSend);
    [196, 207.6, 293.7, 311.1].forEach((fr, i) => {
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr;
      const vib = ac.createOscillator(); vib.frequency.value = 4 + i * 1.3;
      const vg = ac.createGain(); vg.gain.value = 2.5; vib.connect(vg); vg.connect(o.frequency);
      const og = ac.createGain(); og.gain.value = 0.018;
      o.connect(og); og.connect(tenseGain); o.start(); vib.start();
    });
  }

  return {
    init,
    get ready() { return !!ac; },
    get state() { return ac ? ac.state : 'off'; },
    setTension(v) { if (ac && tenseGain) tenseGain.gain.setTargetAtTime(v * 0.9, ac.currentTime, 0.4); },
    setMuffled(on) { if (ac && master) master.gain.setTargetAtTime(on ? 0.15 : 0.85, ac.currentTime, 0.2); },

    step(vol, pan, water) {
      if (water) noise({ dur: 0.12, type: 'bandpass', freq: 900, Q: 1.5, vol: vol * 0.9, pan, wet: 0.4 });
      noise({ dur: 0.06, type: 'lowpass', freq: rr(500, 800), vol, pan, wet: 0.25 });
      tone({ freq: 90, freqEnd: 50, dur: 0.06, vol: vol * 0.5, pan, wet: 0.1 });
    },
    drip(vol, pan) {
      tone({ freq: rr(1200, 1900), freqEnd: rr(380, 520), dur: 0.07, vol, pan, wet: 0.9 });
    },
    build(mat) {
      if (mat === 'metal') {
        tone({ freq: 880, type: 'triangle', dur: 0.4, vol: 0.18, wet: 0.5 });
        tone({ freq: 1320, type: 'triangle', dur: 0.3, vol: 0.1, wet: 0.5 });
        noise({ dur: 0.05, type: 'highpass', freq: 3000, vol: 0.25 });
      } else if (mat === 'crystal') {
        [1046, 1568, 2093].forEach((f, i) => tone({ freq: f, dur: 0.6, vol: 0.08, delay: i * 0.04, wet: 0.8 }));
      } else if (mat === 'stone') {
        noise({ dur: 0.12, type: 'bandpass', freq: 1400, Q: 1.2, vol: 0.5 });
        tone({ freq: 130, freqEnd: 70, dur: 0.12, vol: 0.3 });
      } else {
        noise({ dur: 0.08, type: 'bandpass', freq: 700, Q: 1.5, vol: 0.5 });
        tone({ freq: 190, type: 'triangle', freqEnd: 120, dur: 0.1, vol: 0.3 });
      }
    },
    mine(mat) {
      if (!can('mine', 0.08)) return;
      const f = mat === 'dirt' ? 600 : mat === 'wood' ? 900 : 2400;
      noise({ dur: 0.07, type: 'bandpass', freq: f * rr(0.85, 1.15), Q: 2, vol: 0.45, wet: 0.35 });
      if (mat !== 'dirt' && mat !== 'wood') tone({ freq: rr(1700, 2300), type: 'triangle', dur: 0.12, vol: 0.07, wet: 0.5 });
    },
    clink() { tone({ freq: 2600, type: 'triangle', dur: 0.18, vol: 0.1, wet: 0.5 }); noise({ dur: 0.04, type: 'highpass', freq: 4000, vol: 0.2 }); },
    breakTile(mat, vol, pan) {
      noise({ dur: 0.55, type: 'lowpass', freq: mat === 'wood' ? 1400 : 1000, freqEnd: 180, vol: vol, pan, wet: 0.5 });
      tone({ freq: 70, freqEnd: 30, dur: 0.5, vol: vol * 0.7, pan, wet: 0.3 });
      if (mat === 'wood') noise({ dur: 0.2, type: 'bandpass', freq: 500, Q: 3, vol: vol * 0.6, pan, delay: 0.05 });
      if (mat === 'metal') tone({ freq: 420, type: 'square', lp: 1600, freqEnd: 300, dur: 0.6, vol: vol * 0.15, pan, wet: 0.6 });
      if (mat === 'crystal') [1760, 2349, 2637].forEach((f, i) => tone({ freq: f, dur: 0.5, vol: vol * 0.08, pan, delay: i * 0.03, wet: 0.8 }));
    },
    pound(vol, pan) {
      if (!can('pound', 0.18)) return;
      tone({ freq: 60, freqEnd: 32, dur: 0.22, vol: vol, pan, wet: 0.45 });
      noise({ dur: 0.14, type: 'lowpass', freq: 600, vol: vol * 0.7, pan, wet: 0.45 });
    },
    mStep(vol, pan) {
      if (!can('mstep', 0.09)) return;
      tone({ freq: 55, freqEnd: 34, dur: 0.12, vol: vol * 0.7, pan, wet: 0.35 });
      noise({ dur: 0.05, type: 'bandpass', freq: 1800, Q: 2, vol: vol * 0.25, pan, wet: 0.3 }); // claw click
    },
    growl(vol, pan) {
      if (!ac) return;
      const t = ac.currentTime, dur = rr(1.1, 1.8);
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(1, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 3;
      const trem = ac.createGain(); trem.gain.value = 0.6;
      const lfo = ac.createOscillator(); lfo.frequency.value = rr(9, 14);
      const lg = ac.createGain(); lg.gain.value = 0.4; lfo.connect(lg); lg.connect(trem.gain);
      const base = rr(52, 72);
      [base, base * 1.04, base * 1.5].forEach((fr) => {
        const o = ac.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(fr * 1.15, t); o.frequency.exponentialRampToValueAtTime(fr * 0.8, t + dur);
        o.connect(f); o.start(t); o.stop(t + dur + 0.1);
      });
      f.connect(trem); trem.connect(g); g.connect(out(vol, pan, 0.6));
      lfo.start(t); lfo.stop(t + dur + 0.1);
    },
    screech(vol, pan) {
      if (!ac) return;
      const t = ac.currentTime, dur = 1.3;
      const ws = ac.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 6); }
      ws.curve = curve;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(1, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.9;
      [1, 1.06, 0.5].forEach((m) => {
        const o = ac.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(480 * m, t);
        o.frequency.exponentialRampToValueAtTime(1300 * m, t + 0.25);
        o.frequency.exponentialRampToValueAtTime(620 * m, t + dur);
        o.connect(ws); o.start(t); o.stop(t + dur + 0.1);
      });
      ws.connect(bp); bp.connect(g); g.connect(out(vol * 0.35, pan, 0.8));
      noise({ dur: 0.9, type: 'bandpass', freq: 2400, Q: 1, vol: vol * 0.3, pan, wet: 0.8 });
    },
    // wet clicking deep in its throat: you hear it before you see it
    clicks(vol, pan, fast) {
      if (!ac || !can('clicks', 0.4)) return;
      const n = fast ? ri(10, 16) : ri(5, 10);
      let d = 0;
      for (let i = 0; i < n; i++) {
        d += fast ? rr(0.025, 0.05) : rr(0.04, 0.1);
        noise({ dur: 0.016, type: 'bandpass', freq: rr(1300, 2600), Q: 9, vol: vol * rr(0.55, 1), pan, wet: 0.55, delay: d });
      }
      tone({ freq: rr(85, 115), freqEnd: 62, type: 'sawtooth', lp: 320, dur: d + 0.1, vol: vol * 0.16, pan, wet: 0.4, attack: 0.05 });
    },
    // the scream when it stops staring and charges: two throats, a boom, tearing air
    shriek(vol, pan) {
      this.screech(vol, pan);
      tone({ freq: 50, freqEnd: 24, dur: 1.0, vol: vol * 0.9, wet: 0.5 });
      noise({ dur: 0.55, type: 'highpass', freq: 3200, freqEnd: 900, vol: vol * 0.35, pan, wet: 0.6 });
      tone({ freq: 1950, freqEnd: 820, type: 'sawtooth', lp: 3600, dur: 0.85, vol: vol * 0.07, pan, delay: 0.13, wet: 0.8, attack: 0.05 });
    },
    bite(vol, pan) {
      noise({ dur: 0.12, type: 'bandpass', freq: 1200, Q: 1, vol, pan, wet: 0.3 });
      tone({ freq: 140, freqEnd: 60, type: 'sawtooth', lp: 600, dur: 0.2, vol: vol * 0.6, pan });
    },
    heartbeat(vol) {
      tone({ freq: 62, freqEnd: 40, dur: 0.11, vol, wet: 0.05 });
      tone({ freq: 56, freqEnd: 38, dur: 0.13, vol: vol * 0.8, delay: 0.17, wet: 0.05 });
    },
    hurt() {
      noise({ dur: 0.25, type: 'lowpass', freq: 1300, vol: 0.6, wet: 0.2 });
      tone({ freq: 170, freqEnd: 70, type: 'sawtooth', lp: 900, dur: 0.3, vol: 0.3 });
    },
    pickup(gold) {
      if (gold) { [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.5, vol: 0.1, delay: i * 0.08, wet: 0.7 })); return; }
      if (!can('pickup', 0.06)) return;
      tone({ freq: 660, dur: 0.1, vol: 0.12, wet: 0.5 }); tone({ freq: 990, dur: 0.14, vol: 0.1, delay: 0.06, wet: 0.5 });
    },
    eat() { for (let i = 0; i < 3; i++) noise({ dur: 0.06, type: 'bandpass', freq: rr(900, 1500), Q: 1.4, vol: 0.35, delay: i * 0.14, wet: 0.1 }); },
    drink() { for (let i = 0; i < 2; i++) tone({ freq: 280, freqEnd: 480, dur: 0.12, vol: 0.2, delay: i * 0.22, wet: 0.3 }); },
    heal() { noise({ dur: 0.35, type: 'highpass', freq: 2500, vol: 0.18 }); tone({ freq: 520, dur: 0.3, vol: 0.08, delay: 0.1, wet: 0.5 }); },
    flare() { noise({ dur: 1.6, type: 'highpass', freq: 2600, vol: 0.22, wet: 0.4 }); tone({ freq: 300, freqEnd: 120, dur: 0.15, vol: 0.2 }); },
    deny() { if (can('deny', 0.25)) tone({ freq: 150, type: 'square', lp: 700, dur: 0.12, vol: 0.12, wet: 0.1 }); },
    bash() { tone({ freq: 95, freqEnd: 45, dur: 0.25, vol: 0.55 }); noise({ dur: 0.15, type: 'lowpass', freq: 1500, vol: 0.5 }); },
    trap(vol, pan) { noise({ dur: 0.1, type: 'highpass', freq: 3500, vol, pan }); tone({ freq: 1250, type: 'triangle', dur: 0.35, vol: vol * 0.4, pan, wet: 0.5 }); },
    // an alarm bell: a bright strike with long inharmonic overtones
    bell(vol, pan) {
      [[620, 0.35, 2.2], [1712, 0.16, 1.4], [3350, 0.07, 0.8], [626, 0.2, 2.0]].forEach(([f, v, d]) => tone({ freq: f, dur: d, vol: vol * v, pan, wet: 0.75 }));
      noise({ dur: 0.03, type: 'highpass', freq: 5000, vol: vol * 0.3, pan });
    },
    // a bone ward bursting: a crack, a hollow moan and a rattle of bones
    ward(vol, pan) {
      noise({ dur: 0.4, type: 'lowpass', freq: 2400, freqEnd: 300, vol, pan, wet: 0.6 });
      tone({ freq: 220, freqEnd: 70, type: 'sawtooth', lp: 700, dur: 0.9, vol: vol * 0.25, pan, wet: 0.8 });
      for (let i = 0; i < 5; i++) noise({ dur: 0.04, type: 'bandpass', freq: rr(1800, 3200), Q: 3, vol: vol * 0.4, pan, delay: 0.1 + i * rr(0.04, 0.08), wet: 0.5 });
    },
    // the idol saves you: a deep choir-like chord that swells and fades
    saved() {
      [130.8, 196, 261.6, 329.6].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 2.2, attack: 0.25, vol: 0.12, delay: i * 0.05, wet: 0.9 }));
    },
    // falling asleep: a slow low hum; waking: a soft rising chord
    sleep() { [65.4, 98, 130.8].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 4, attack: 1.4, vol: 0.5, delay: i * 0.35, wet: 0.95 })); },
    wake() { [196, 246.9, 293.7, 392].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 1.8, attack: 0.08, vol: 0.09, delay: 0.25 + i * 0.12, wet: 0.85 })); },
    // a wrench: a ratchet click-click and a ring of metal
    wrench() { for (let i = 0; i < 3; i++) noise({ dur: 0.02, type: 'bandpass', freq: 3200, Q: 4, vol: 0.28, delay: i * 0.06, wet: 0.3 }); tone({ freq: 1750, type: 'triangle', dur: 0.3, vol: 0.06, delay: 0.18, wet: 0.6 }); },
    // gold changes hands at the cave man's fire
    coin() { [1318, 1760].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.25, vol: 0.09, delay: i * 0.07, wet: 0.6 })); },
    // vampire bats: thin high chirps; spiders: a dry hiss
    squeak(vol, pan) { if (!can('squeak', 0.35)) return; for (let i = 0; i < 3; i++) tone({ freq: rr(3600, 5200), freqEnd: rr(2400, 3200), dur: 0.05, vol: vol * 0.16, pan, delay: i * rr(0.05, 0.09), wet: 0.6 }); },
    hiss(vol, pan) { if (can('hiss', 0.5)) noise({ dur: 0.5, type: 'highpass', freq: 3800, vol: vol * 0.35, pan, attack: 0.03, wet: 0.4 }); },
    // reverse mode: a buff surges through you
    buff() { [220, 330, 440, 660].forEach((f, i) => tone({ freq: f, type: 'sawtooth', lp: 1400, dur: 0.6, vol: 0.06, delay: i * 0.05, wet: 0.8 })); },
    breath() { if (can('breath', 0.9)) noise({ dur: 0.55, type: 'bandpass', freq: 850, Q: 1, vol: 0.12, wet: 0.1, attack: 0.15 }); },
    rumble(vol, pan) { noise({ dur: 2.2, brown: true, type: 'lowpass', freq: 260, freqEnd: 90, vol, pan, attack: 0.5, wet: 0.6 }); },
    whisper(vol, pan) { noise({ dur: 1.4, type: 'bandpass', freq: rr(2500, 4200), Q: 6, vol, pan, attack: 0.5, wet: 0.9 }); },
  };
})();
// Recording the IU Arena demo (js/demo.js): the frames carry no sound, and sounds here are rationed by
// the clock, so while recording they do nothing (they would use up random numbers at uneven times).
if (globalThis.IUArenaRecording === true) for (const k of Object.keys(Sound)) if (typeof Sound[k] === 'function') Sound[k] = () => {};

// ===== js/textures.js =====
'use strict';
// ---------- procedural textures, decals and item icons (no image files) ----------
const TEX = 64;          // texture pixels per tile
const VARIANTS = 4;
const Tex = { tiles: {}, ov: {}, edge: { N: [], S: [], E: [], W: [] }, cracks: [], decal: {}, icon: {} };

// Big seamless embossed rock surface covering BIG x BIG tiles; tiles sample the part under them,
// so the pattern only repeats every BIG tiles and no grid shows.
const BIG = 8;
function surface(seed, vseed, o, size = TEX) {
  const Z = size, c = mkCan(Z), g = c.getContext('2d'), img = g.createImageData(Z, Z), d = img.data;
  const N = periodicNoise(seed), r = makeRng(vseed);
  const sc = (o.scale || 4) * (Z / TEX), oct = o.oct || 4, H = new Float32Array(Z * Z);
  for (let y = 0; y < Z; y++) for (let x = 0; x < Z; x++) H[y * Z + x] = N.fbm((x / Z) * sc, (y / Z) * sc, sc, oct);
  const [br, bgc, bb] = o.base, con = o.contrast ?? 0.5, emb = o.emboss ?? 800, gr = o.grain ?? 8;
  for (let y = 0; y < Z; y++) for (let x = 0; x < Z; x++) {
    const i = y * Z + x, h = H[i];
    const l = H[y * Z + ((x + Z - 1) % Z)], rt = H[y * Z + ((x + 1) % Z)];
    const u = H[((y + Z - 1) % Z) * Z + x], dn = H[((y + 1) % Z) * Z + x];
    const sh = (l - rt + (u - dn)) * emb;
    const m = 1 + (h - 0.5) * con * 2, n = (r() - 0.5) * gr;
    const k = i * 4;
    d[k] = clamp(br * m + sh + n, 0, 255);
    d[k + 1] = clamp(bgc * m + sh + n, 0, 255);
    d[k + 2] = clamp(bb * m + sh + n, 0, 255);
    d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return { c, g, r };
}

function pebbles(g, r, n, dark, min, max, m = 5) {
  for (let i = 0; i < n; i++) {
    const x = m + r() * (TEX - 2 * m), y = m + r() * (TEX - 2 * m), rad = min + r() * (max - min), rot = r() * Math.PI;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath(); g.ellipse(x + 0.8, y + 1, rad, rad * 0.75, rot, 0, TAU); g.fill();
    g.fillStyle = dark;
    g.beginPath(); g.ellipse(x, y, rad, rad * 0.75, rot, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,240,220,0.10)';
    g.beginPath(); g.ellipse(x - rad * 0.3, y - rad * 0.3, rad * 0.45, rad * 0.3, rot, 0, TAU); g.fill();
  }
}
function cracks(g, r, n, alpha, w, m = 6) {
  for (let i = 0; i < n; i++) {
    let x = m + r() * (TEX - 2 * m), y = m + r() * (TEX - 2 * m), a = r() * TAU;
    const pts = [[x, y]], segs = 3 + Math.floor(r() * 5);
    for (let s = 0; s < segs; s++) {
      a += (r() - 0.5) * 1.3;
      const L = 3 + r() * 7;
      x = clamp(x + Math.cos(a) * L, 2, TEX - 2); y = clamp(y + Math.sin(a) * L, 2, TEX - 2);
      pts.push([x, y]);
    }
    for (const [off, col] of [[0.9, `rgba(255,235,210,${alpha * 0.12})`], [0, `rgba(0,0,0,${alpha})`]]) {
      g.beginPath(); g.moveTo(pts[0][0] + off, pts[0][1] + off);
      for (const p of pts) g.lineTo(p[0] + off, p[1] + off);
      g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke();
    }
  }
}
function specks(g, r, n, cols, m = 1) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[Math.floor(r() * cols.length)];
    const s = 0.7 + r() * 1.6;
    g.fillRect(m + r() * (TEX - 2 * m), m + r() * (TEX - 2 * m), s, s);
  }
}
function dampSpot(g, r) {
  const x = 10 + r() * 44, y = 10 + r() * 44, rad = 8 + r() * 14;
  const gr = g.createRadialGradient(x, y, 0, x, y, rad);
  gr.addColorStop(0, 'rgba(10,14,16,0.35)'); gr.addColorStop(1, 'rgba(10,14,16,0)');
  g.fillStyle = gr; g.fillRect(0, 0, TEX, TEX);
}
function woodPlank(g, x, y, w, h, r, base = [112, 78, 46]) {
  const gr = g.createLinearGradient(x, y, x, y + h);
  const [a, b, c] = base, v = (r() - 0.5) * 18;
  gr.addColorStop(0, `rgb(${a + 18 + v},${b + 14 + v},${c + 8 + v})`);
  gr.addColorStop(1, `rgb(${a - 22 + v},${b - 18 + v},${c - 12 + v})`);
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(30,18,8,0.45)'; g.lineWidth = 0.8;
  const horiz = w > h;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    if (horiz) { const yy = y + 2 + r() * (h - 4); g.moveTo(x, yy); g.bezierCurveTo(x + w * 0.3, yy + (r() - 0.5) * 3, x + w * 0.7, yy + (r() - 0.5) * 3, x + w, yy); }
    else { const xx = x + 2 + r() * (w - 4); g.moveTo(xx, y); g.bezierCurveTo(xx + (r() - 0.5) * 3, y + h * 0.3, xx + (r() - 0.5) * 3, y + h * 0.7, xx, y + h); }
    g.stroke();
  }
  g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1.2; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
function nail(g, x, y) {
  g.fillStyle = '#2a2a2c'; g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill();
  g.fillStyle = 'rgba(220,220,230,0.5)'; g.fillRect(x - 0.8, y - 0.8, 0.9, 0.9);
}

function buildTextures() {
  const SZ = TEX * BIG;
  const big = (seed, o) => surface(seed, seed * 3, o, SZ).c;
  Tex.base = {
    floor: big(11, { base: [42, 38, 35], contrast: 0.5, emboss: 560, grain: 9, scale: 2.5, oct: 5 }),
    water: big(23, { base: [16, 36, 44], contrast: 0.6, emboss: 260, grain: 3, scale: 2, oct: 4 }),
    dirt: big(31, { base: [100, 74, 52], contrast: 0.55, emboss: 1000, grain: 11, scale: 3, oct: 5 }),
    stone: big(41, { base: [96, 90, 84], contrast: 0.7, emboss: 1800, grain: 9, scale: 2.5, oct: 5 }),
    granite: big(51, { base: [82, 79, 88], contrast: 0.6, emboss: 1600, grain: 14, scale: 2.5, oct: 5 }),
    crystal: big(61, { base: [52, 55, 68], contrast: 0.7, emboss: 1500, grain: 8, scale: 2.5, oct: 5 }),
    bedrock: big(71, { base: [26, 24, 26], contrast: 0.6, emboss: 1200, grain: 6, scale: 2.5, oct: 5 }),
    obsidian: big(81, { base: [30, 22, 40], contrast: 0.8, emboss: 2200, grain: 5, scale: 2, oct: 4 }),
  };
  // which big surface each tile type sits on
  Tex.baseOf = [];
  Tex.baseOf[T.FLOOR] = Tex.baseOf[T.RUBBLE] = Tex.baseOf[T.CRATE] = Tex.baseOf[T.W_WOOD] = Tex.baseOf[T.W_CRYSTAL] = 'floor';
  Tex.baseOf[T.WATER] = 'water';
  Tex.baseOf[T.DIRT] = Tex.baseOf[T.TIMBER] = 'dirt';
  Tex.baseOf[T.STONE] = Tex.baseOf[T.IRON] = 'stone';
  Tex.baseOf[T.GRANITE] = 'granite'; Tex.baseOf[T.CRYSTAL] = 'crystal'; Tex.baseOf[T.BEDROCK] = 'bedrock';
  Tex.baseOf[T.W_STONE] = Tex.baseOf[T.W_IRON] = 'floor'; // see-through: the floor shows under the translucent wall
  Tex.baseOf[T.W_OBSIDIAN] = Tex.baseOf[T.DOOR] = 'floor';
  Tex.baseOf[T.COAL] = Tex.baseOf[T.GOLD] = Tex.baseOf[T.COPPER] = 'stone'; Tex.baseOf[T.OBSIDIAN] = 'obsidian';
  Tex.baseOf[T.AMBER] = 'granite'; Tex.baseOf[T.W_AMBER] = 'floor';

  // per-tile detail overlays (transparent), 4 variants each
  const overlay = (seed, fn) => {
    const out = [];
    for (let v = 0; v < VARIANTS; v++) { const c = mkCan(TEX), g = c.getContext('2d'), r = makeRng(seed + v * 17); fn(g, r, v); out.push(c); }
    return out;
  };
  Tex.feat = [];
  Tex.feat[T.FLOOR] = overlay(100, (g, r, v) => {
    if (r() < 0.6) dampSpot(g, r);
    pebbles(g, r, 4 + v * 2, 'rgb(36,32,29)', 1, 2.6);
    if (v % 2) cracks(g, r, 1, 0.3, 1);
  });
  Tex.feat[T.RUBBLE] = overlay(200, (g, r) => {
    pebbles(g, r, 14, 'rgb(58,52,47)', 1.5, 4.6, 3);
    pebbles(g, r, 10, 'rgb(40,36,33)', 1, 2.5, 3);
  });
  const defs = [
    [T.DIRT, (g, r) => { pebbles(g, r, 6, 'rgb(90,80,70)', 1.5, 3); specks(g, r, 30, ['rgba(0,0,0,0.25)', 'rgba(160,120,80,0.2)']); }],
    [T.STONE, (g, r) => { cracks(g, r, 2, 0.5, 1.2); specks(g, r, 20, ['rgba(255,255,255,0.08)', 'rgba(0,0,0,0.25)']); }],
    [T.GRANITE, (g, r) => { specks(g, r, 70, ['rgba(230,220,220,0.35)', 'rgba(200,120,120,0.3)', 'rgba(0,0,0,0.45)']); cracks(g, r, 1, 0.5, 1); }],
    [T.IRON, (g, r) => {
      cracks(g, r, 1, 0.4, 1);
      const n = 4 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const x = 10 + r() * 44, y = 10 + r() * 44, rad = 2.5 + r() * 4;
        g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.arc(x + 1, y + 1.2, rad, 0, TAU); g.fill();
        const gr = g.createRadialGradient(x - rad * 0.3, y - rad * 0.3, 0, x, y, rad);
        gr.addColorStop(0, '#d9a070'); gr.addColorStop(0.5, '#8e4f28'); gr.addColorStop(1, '#4a2815');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,230,200,0.55)'; g.fillRect(x - rad * 0.4, y - rad * 0.5, 1.4, 1.4);
      }
    }],
    [T.CRYSTAL, (g, r) => {
      const n = 2 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const x = 14 + r() * 36, y = 14 + r() * 36, len = 9 + r() * 10, a = r() * TAU, w = 3 + r() * 3;
        const cx = Math.cos(a), cy = Math.sin(a), px = -cy, py = cx;
        g.beginPath();
        g.moveTo(x - cx * len * 0.4 + px * w, y - cy * len * 0.4 + py * w);
        g.lineTo(x + cx * len, y + cy * len);
        g.lineTo(x - cx * len * 0.4 - px * w, y - cy * len * 0.4 - py * w);
        g.lineTo(x - cx * len * 0.6, y - cy * len * 0.6);
        g.closePath();
        const gr = g.createLinearGradient(x - px * w, y - py * w, x + px * w, y + py * w);
        gr.addColorStop(0, '#bff8ff'); gr.addColorStop(0.5, '#3fc4d8'); gr.addColorStop(1, '#0f5a6a');
        g.fillStyle = gr; g.fill();
        g.strokeStyle = 'rgba(220,255,255,0.7)'; g.lineWidth = 0.8; g.stroke();
      }
    }],
    [T.BEDROCK, (g, r) => cracks(g, r, 3, 0.7, 1.4)],
    [T.COAL, (g, r) => {
      cracks(g, r, 1, 0.4, 1);
      // black lumps with a dull shine
      const n = 5 + Math.floor(r() * 4);
      for (let i = 0; i < n; i++) {
        const x = 8 + r() * 48, y = 8 + r() * 48, rad = 3 + r() * 5, rot = r() * 3;
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(x + 1, y + 1.3, rad, rad * 0.75, rot, 0, TAU); g.fill();
        const gr = g.createRadialGradient(x - rad * 0.3, y - rad * 0.3, 0, x, y, rad);
        gr.addColorStop(0, '#4a4850'); gr.addColorStop(0.6, '#1a191c'); gr.addColorStop(1, '#0a0a0c');
        g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rad, rad * 0.75, rot, 0, TAU); g.fill();
        g.fillStyle = 'rgba(200,210,230,0.35)'; g.fillRect(x - rad * 0.35, y - rad * 0.4, 1.3, 1.3);
      }
    }],
    [T.GOLD, (g, r) => {
      cracks(g, r, 1, 0.4, 1);
      // thin glittering veins and nuggets
      for (let k = 0; k < 2; k++) {
        let x = 6 + r() * 52, y = 6 + r() * 52, a = r() * TAU;
        g.beginPath(); g.moveTo(x, y);
        for (let i = 0; i < 6; i++) { a += (r() - 0.5) * 1.2; x = clamp(x + Math.cos(a) * 6, 3, 61); y = clamp(y + Math.sin(a) * 6, 3, 61); g.lineTo(x, y); }
        g.strokeStyle = '#b08a28'; g.lineWidth = 1.6; g.stroke();
        g.strokeStyle = 'rgba(255,236,150,0.6)'; g.lineWidth = 0.6; g.stroke();
      }
      const n = 4 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const x = 10 + r() * 44, y = 10 + r() * 44, rad = 1.8 + r() * 2.8;
        g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.arc(x + 0.8, y + 1, rad, 0, TAU); g.fill();
        const gr = g.createRadialGradient(x - rad * 0.3, y - rad * 0.3, 0, x, y, rad);
        gr.addColorStop(0, '#fff0a0'); gr.addColorStop(0.5, '#d8a830'); gr.addColorStop(1, '#6a4a10');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
      }
    }],
    [T.OBSIDIAN, (g, r) => {
      // glassy shards with sharp purple glints
      const n = 3 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const x = 8 + r() * 48, y = 8 + r() * 48, w = 5 + r() * 9, h = 4 + r() * 8, a = r() * TAU;
        g.save(); g.translate(x, y); g.rotate(a);
        g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w * 0.2, -h); g.lineTo(w, -h * 0.3); g.lineTo(w * 0.4, h * 0.6); g.closePath();
        const gr = g.createLinearGradient(-w, -h, w, h);
        gr.addColorStop(0, 'rgba(150,110,200,0.55)'); gr.addColorStop(0.5, 'rgba(20,12,30,0.4)'); gr.addColorStop(1, 'rgba(0,0,0,0.5)');
        g.fillStyle = gr; g.fill();
        g.strokeStyle = 'rgba(210,180,255,0.4)'; g.lineWidth = 0.7; g.stroke();
        g.restore();
      }
      specks(g, r, 18, ['rgba(220,200,255,0.5)', 'rgba(0,0,0,0.4)']);
    }],
    [T.COPPER, (g, r) => {
      cracks(g, r, 1, 0.4, 1);
      // reddish nuggets, some gone green with age
      const n = 5 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const x = 9 + r() * 46, y = 9 + r() * 46, rad = 2.2 + r() * 3.6, green = r() < 0.35;
        g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.arc(x + 1, y + 1.2, rad, 0, TAU); g.fill();
        const gr = g.createRadialGradient(x - rad * 0.3, y - rad * 0.3, 0, x, y, rad);
        if (green) { gr.addColorStop(0, '#9fe0c0'); gr.addColorStop(0.6, '#3f8a6a'); gr.addColorStop(1, '#1c3a2c'); }
        else { gr.addColorStop(0, '#ffc89a'); gr.addColorStop(0.5, '#c06a38'); gr.addColorStop(1, '#5a2a12'); }
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
      }
    }],
    [T.AMBER, (g, r) => {
      cracks(g, r, 1, 0.4, 1);
      // honey-coloured drops of old resin set in the rock
      const n = 3 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const x = 10 + r() * 44, y = 10 + r() * 44, rx = 3.5 + r() * 5, ry = rx * (0.6 + r() * 0.3), rot = r() * 3;
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(x + 1, y + 1.4, rx, ry, rot, 0, TAU); g.fill();
        const gr = g.createRadialGradient(x - rx * 0.3, y - ry * 0.3, 0, x, y, rx);
        gr.addColorStop(0, '#ffe6a0'); gr.addColorStop(0.5, '#e09a28'); gr.addColorStop(1, '#7a4208');
        g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,250,220,0.7)'; g.beginPath(); g.ellipse(x - rx * 0.35, y - ry * 0.35, rx * 0.25, ry * 0.18, rot, 0, TAU); g.fill();
      }
    }],
    [T.TIMBER, (g, r) => {
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(21, 0, 24, 64);
      woodPlank(g, 22, -1, 20, 66, r, [96, 66, 38]);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(22, 0, 3, 64);
      nail(g, 32, 12); nail(g, 32, 52);
    }],
  ];
  for (const [t, feat] of defs) Tex.feat[t] = overlay(t * 50, feat);

  // ---- things that sit on the floor (drawn over a floor tile, transparent around) ----
  Tex.tiles[T.CRATE] = []; Tex.tiles[T.W_WOOD] = []; Tex.tiles[T.W_STONE] = []; Tex.tiles[T.W_IRON] = []; Tex.tiles[T.W_CRYSTAL] = [];
  Tex.tiles[T.W_OBSIDIAN] = []; Tex.tiles[T.DOOR] = []; Tex.tiles[T.W_AMBER] = [];
  for (let v = 0; v < VARIANTS; v++) {
    const r = makeRng(900 + v);
    // crate
    let c = mkCan(TEX), g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(7, 9, 54, 54);
    for (let i = 0; i < 4; i++) woodPlank(g, 5 + i * 13, 5, 13, 54, r, [118, 84, 48]);
    g.strokeStyle = '#3a2410'; g.lineWidth = 4; g.strokeRect(6, 6, 52, 52);
    woodPlank(g, 5, 5, 54, 8, r, [96, 66, 36]); woodPlank(g, 5, 51, 54, 8, r, [96, 66, 36]);
    g.save(); g.translate(32, 32); g.rotate(v % 2 ? 0.78 : -0.78); woodPlank(g, -34, -4, 68, 8, r, [104, 72, 40]); g.restore();
    [[9, 9], [55, 9], [9, 55], [55, 55]].forEach(([x, y]) => { g.fillStyle = '#4b4a48'; g.fillRect(x - 3, y - 3, 6, 6); nail(g, x, y); });
    Tex.tiles[T.CRATE].push(c);

    // barricade: posts + planks with gaps
    c = mkCan(TEX); g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(2, 4, 62, 60);
    woodPlank(g, 4, 0, 10, 64, r, [80, 56, 32]); woodPlank(g, 50, 0, 10, 64, r, [80, 56, 32]);
    for (let i = 0; i < 3; i++) {
      g.save(); g.translate(32, 12 + i * 20); g.rotate((r() - 0.5) * 0.22);
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(-31, -5, 64, 13);
      woodPlank(g, -32, -7, 64, 13, r, [128, 90, 52]);
      nail(g, -23, 0); nail(g, 23, 0);
      g.restore();
    }
    Tex.tiles[T.W_WOOD].push(c);

    // stone bricks
    c = mkCan(TEX); g = c.getContext('2d');
    g.fillStyle = '#2b2927'; g.fillRect(0, 0, TEX, TEX);
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? -11 : 0;
      for (let col = 0; col < 4; col++) {
        const x = off + col * 22 + 1, y = row * 16 + 1, w = 20, h = 14, sh = 98 + r() * 30;
        g.fillStyle = `rgb(${sh},${sh - 4},${sh - 9})`; g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(255,250,240,0.16)'; g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, h);
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y + h - 2, w, 2); g.fillRect(x + w - 2, y, 2, h);
        specks(g, r, 6, ['rgba(0,0,0,0.25)', 'rgba(255,255,255,0.1)']);
      }
    }
    cracks(g, r, 1, 0.35, 0.8);
    Tex.tiles[T.W_STONE].push(c);

    // iron plate
    c = mkCan(TEX); g = c.getContext('2d');
    let gr = g.createLinearGradient(0, 0, TEX, TEX);
    gr.addColorStop(0, '#9aa3aa'); gr.addColorStop(0.5, '#6d757c'); gr.addColorStop(1, '#4c5358');
    g.fillStyle = gr; g.fillRect(0, 0, TEX, TEX);
    g.strokeStyle = '#2e3236'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 61, 61);
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1; g.strokeRect(4, 4, 56, 56);
    g.beginPath(); g.moveTo(32, 3); g.lineTo(32, 61); g.strokeStyle = '#3a3f44'; g.lineWidth = 2; g.stroke();
    for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 0.6; const x = r() * 64, y = r() * 64; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 16, y + (r() - 0.5) * 6); g.stroke(); }
    for (let i = 0; i < 3; i++) { const x = r() * 56 + 4, y = r() * 56 + 4, rad = 3 + r() * 6; const rg = g.createRadialGradient(x, y, 0, x, y, rad); rg.addColorStop(0, 'rgba(130,60,20,0.55)'); rg.addColorStop(1, 'rgba(130,60,20,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64); }
    [[7, 7], [57, 7], [7, 57], [57, 57], [32, 7], [32, 57], [7, 32], [57, 32]].forEach(([x, y]) => {
      g.fillStyle = '#3c4146'; g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(x - 0.7, y - 0.7, 1, 0, TAU); g.fill();
    });
    Tex.tiles[T.W_IRON].push(c);

    // crystal block (translucent)
    c = mkCan(TEX); g = c.getContext('2d');
    gr = g.createLinearGradient(0, 0, TEX, TEX);
    gr.addColorStop(0, 'rgba(170,250,255,0.75)'); gr.addColorStop(0.5, 'rgba(60,190,215,0.55)'); gr.addColorStop(1, 'rgba(20,90,120,0.7)');
    g.fillStyle = gr; g.fillRect(2, 2, 60, 60);
    for (let i = 0; i < 6; i++) {
      g.beginPath(); g.moveTo(2 + r() * 60, 2); g.lineTo(2 + r() * 60, 62);
      g.strokeStyle = `rgba(230,255,255,${0.15 + r() * 0.25})`; g.lineWidth = 0.8 + r(); g.stroke();
    }
    g.strokeStyle = 'rgba(220,255,255,0.85)'; g.lineWidth = 2; g.strokeRect(3, 3, 58, 58);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(6, 6); g.lineTo(30, 6); g.lineTo(6, 30); g.fill();
    Tex.tiles[T.W_CRYSTAL].push(c);

    // obsidian blocks: black glass with a purple sheen
    c = mkCan(TEX); g = c.getContext('2d');
    gr = g.createLinearGradient(0, 0, TEX, TEX);
    gr.addColorStop(0, '#4a3866'); gr.addColorStop(0.45, '#160f20'); gr.addColorStop(1, '#2a1c3c');
    g.fillStyle = gr; g.fillRect(0, 0, TEX, TEX);
    for (let i = 0; i < 4; i++) {
      const x = r() * 64, y = r() * 64;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 30, 64);
      g.strokeStyle = 'rgba(190,160,240,0.22)'; g.lineWidth = 0.8; g.stroke();
      g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + (r() - 0.5) * 20); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.stroke();
    }
    g.strokeStyle = '#0b0710'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 61, 61);
    g.strokeStyle = 'rgba(200,170,255,0.45)'; g.lineWidth = 1; g.strokeRect(4, 4, 56, 56);
    g.fillStyle = 'rgba(230,210,255,0.3)'; g.beginPath(); g.moveTo(6, 6); g.lineTo(26, 6); g.lineTo(6, 26); g.fill();
    Tex.tiles[T.W_OBSIDIAN].push(c);

    // door: planks in a frame, iron bands and a ring handle
    c = mkCan(TEX); g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(3, 3, 60, 60);
    for (let i = 0; i < 4; i++) woodPlank(g, 6 + i * 13, 4, 13, 56, r, [126, 88, 50]);
    g.strokeStyle = '#3a2410'; g.lineWidth = 4; g.strokeRect(4, 2, 56, 60);
    for (const y of [14, 48]) {
      g.fillStyle = '#4c5056'; g.fillRect(5, y - 3, 54, 6);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(5, y - 3, 54, 1.5);
      nail(g, 10, y); nail(g, 32, y); nail(g, 54, y);
    }
    g.strokeStyle = '#2a2a2c'; g.lineWidth = 2.2; g.beginPath(); g.arc(46, 32, 4, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(220,220,230,0.4)'; g.lineWidth = 0.8; g.beginPath(); g.arc(45.5, 31.5, 4, Math.PI, Math.PI * 1.6); g.stroke();
    Tex.tiles[T.DOOR].push(c);

    // amber block: golden glass with old bubbles and a trapped beetle
    c = mkCan(TEX); g = c.getContext('2d');
    gr = g.createLinearGradient(0, 0, TEX, TEX);
    gr.addColorStop(0, 'rgba(255,214,120,0.85)'); gr.addColorStop(0.5, 'rgba(214,138,30,0.75)'); gr.addColorStop(1, 'rgba(120,64,10,0.85)');
    g.fillStyle = gr; g.beginPath(); g.roundRect(2, 2, 60, 60, 7); g.fill();
    for (let i = 0; i < 7; i++) { const x = 8 + r() * 48, y = 8 + r() * 48, rad = 0.8 + r() * 2.2; g.strokeStyle = 'rgba(255,240,200,0.55)'; g.lineWidth = 0.7; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.stroke(); }
    g.save(); g.translate(30 + r() * 6, 32 + r() * 6); g.rotate(r() * TAU);
    g.fillStyle = 'rgba(60,30,8,0.7)'; g.beginPath(); g.ellipse(0, 0, 4, 2.6, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(60,30,8,0.6)'; g.lineWidth = 0.7;
    for (const s of [-1, 1]) for (const k of [-2, 0, 2]) { g.beginPath(); g.moveTo(k, s * 2); g.lineTo(k + 1.5, s * 4.5); g.stroke(); }
    g.restore();
    g.strokeStyle = 'rgba(255,230,160,0.85)'; g.lineWidth = 2; g.beginPath(); g.roundRect(3, 3, 58, 58, 6); g.stroke();
    g.fillStyle = 'rgba(255,255,240,0.32)'; g.beginPath(); g.moveTo(7, 7); g.lineTo(30, 7); g.lineTo(7, 30); g.fill();
    Tex.tiles[T.W_AMBER].push(c);
  }

  // ---- overlays for depth ----
  const ov = (fn) => { const c = mkCan(TEX), g = c.getContext('2d'); fn(g); return c; };
  const lin = (g, x0, y0, x1, y1, a0, a1, col = '0,0,0') => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, `rgba(${col},${a0})`); gr.addColorStop(1, `rgba(${col},${a1})`);
    return gr;
  };
  Tex.ov.face = ov((g) => { g.fillStyle = lin(g, 0, 30, 0, 64, 0, 0.62); g.fillRect(0, 30, 64, 34); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 61, 64, 3); });
  Tex.ov.rim = ov((g) => { g.fillStyle = lin(g, 0, 0, 0, 6, 0.16, 0, '255,240,220'); g.fillRect(0, 0, 64, 6); });
  Tex.ov.sideL = ov((g) => { g.fillStyle = lin(g, 0, 0, 8, 0, 0.35, 0); g.fillRect(0, 0, 8, 64); });
  Tex.ov.sideR = ov((g) => { g.fillStyle = lin(g, 64, 0, 56, 0, 0.35, 0); g.fillRect(56, 0, 8, 64); });
  Tex.ov.aoN = ov((g) => { g.fillStyle = lin(g, 0, 0, 0, 26, 0.7, 0); g.fillRect(0, 0, 64, 26); });
  Tex.ov.aoS = ov((g) => { g.fillStyle = lin(g, 0, 64, 0, 48, 0.4, 0); g.fillRect(0, 48, 64, 16); });
  Tex.ov.aoW = ov((g) => { g.fillStyle = lin(g, 0, 0, 20, 0, 0.55, 0); g.fillRect(0, 0, 20, 64); });
  Tex.ov.aoE = ov((g) => { g.fillStyle = lin(g, 64, 0, 44, 0, 0.55, 0); g.fillRect(44, 0, 20, 64); });

  // irregular rocks along a wall edge so caves don't look like a grid
  for (let v = 0; v < 3; v++) {
    const r = makeRng(700 + v), base = mkCan(TEX), g = base.getContext('2d');
    const n = 5 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const x = (i + r() * 0.8) * (TEX / n), rad = 4 + r() * 7, y = rad * (0.2 + r() * 0.5);
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(x + 1, y + 2.5, rad, rad * 0.8, 0, 0, TAU); g.fill();
      const gr = g.createRadialGradient(x - 2, y - rad * 0.2, 0, x, y, rad);
      gr.addColorStop(0, 'rgb(70,64,58)'); gr.addColorStop(1, 'rgb(36,33,30)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rad, rad * 0.8, r() * 3, 0, TAU); g.fill();
    }
    for (const [k, rot] of [['N', 0], ['E', Math.PI / 2], ['S', Math.PI], ['W', -Math.PI / 2]]) {
      const c = mkCan(TEX), cg = c.getContext('2d');
      cg.translate(32, 32); cg.rotate(rot); cg.drawImage(base, -32, -32);
      Tex.edge[k].push(c);
    }
  }

  // cracks for damaged / mined tiles
  for (let s = 0; s < 3; s++) {
    const c = mkCan(TEX), g = c.getContext('2d'), r = makeRng(77 + s);
    const n = 2 + s * 3;
    for (let i = 0; i < n; i++) {
      let x = 32 + (r() - 0.5) * 10, y = 32 + (r() - 0.5) * 10, a = r() * TAU;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4 + s; k++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * (4 + r() * 6); y += Math.sin(a) * (4 + r() * 6); g.lineTo(x, y); }
      g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineWidth = 1.2 + s * 0.5; g.lineCap = 'round'; g.stroke();
    }
    Tex.cracks.push(c);
  }

  // water caustics (additive, scrolled over water tiles)
  {
    const S = 128, c = mkCan(S), g = c.getContext('2d'), img = g.createImageData(S, S), N = periodicNoise(5);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const n = N.fbm((x / S) * 6, (y / S) * 6, 6, 2);
      const v = Math.pow(1 - Math.abs(n * 2 - 1), 8) * 255;
      const k = (y * S + x) * 4;
      img.data[k] = v * 0.5; img.data[k + 1] = v * 0.85; img.data[k + 2] = v; img.data[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    Tex.caustic = c;
  }

  // film grain
  {
    const S = 160, c = mkCan(S), g = c.getContext('2d'), img = g.createImageData(S, S);
    for (let i = 0; i < S * S; i++) { const v = Math.random() * 255; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
    Tex.grain = c;
  }

  buildDecals();
  buildIcons();
}

// ---------- floor decals ----------
function buildDecals() {
  const mk = (fn, seed) => { const c = mkCan(TEX), g = c.getContext('2d'); fn(g, makeRng(seed)); return c; };
  const bone = (g, x, y, len, a, w = 2.2) => {
    const cx = Math.cos(a), cy = Math.sin(a);
    g.strokeStyle = '#cfc4ae'; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - cx * len / 2, y - cy * len / 2); g.lineTo(x + cx * len / 2, y + cy * len / 2); g.stroke();
    g.fillStyle = '#ddd2bc';
    for (const s of [-1, 1]) for (const p of [-1, 1]) { g.beginPath(); g.arc(x + cx * len / 2 * s - cy * w * 0.6 * p, y + cy * len / 2 * s + cx * w * 0.6 * p, w * 0.75, 0, TAU); g.fill(); }
  };
  const skull = (g, x, y, s, a) => {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(1.5, 2, s, s * 1.15, 0, 0, TAU); g.fill();
    const gr = g.createRadialGradient(-s * 0.3, -s * 0.4, 0, 0, 0, s * 1.2);
    gr.addColorStop(0, '#e8dfca'); gr.addColorStop(1, '#9c907a');
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, s, s * 1.15, 0, 0, TAU); g.fill();
    g.fillStyle = '#1a1310';
    g.beginPath(); g.ellipse(-s * 0.4, s * 0.35, s * 0.26, s * 0.3, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(s * 0.4, s * 0.35, s * 0.26, s * 0.3, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(0, s * 0.65); g.lineTo(-s * 0.12, s * 0.85); g.lineTo(s * 0.12, s * 0.85); g.fill();
    g.restore();
  };
  Tex.decal.bones = [0, 1, 2].map((v) => mk((g, r) => {
    for (let i = 0; i < 4 + v; i++) bone(g, 14 + r() * 36, 14 + r() * 36, 10 + r() * 12, r() * TAU, 1.6 + r());
  }, 30 + v));
  Tex.decal.skeleton = [0, 1].map((v) => mk((g, r) => {
    skull(g, 32, 14, 6.5, (r() - 0.5) * 0.6);
    g.strokeStyle = '#c8bca5'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(32, 21); g.lineTo(32 + (r() - 0.5) * 4, 44); g.stroke();
    for (let i = 0; i < 4; i++) { g.lineWidth = 1.5; g.beginPath(); g.arc(32, 25 + i * 4.5, 8 - i * 0.6, 0.25, Math.PI - 0.25); g.stroke(); }
    bone(g, 20, 34, 14, 2.2 + r() * 0.4, 1.8); bone(g, 44, 34, 14, 0.9 + r() * 0.4, 1.8);
    bone(g, 27, 54, 16, 1.6 + r() * 0.3, 2); bone(g, 37, 54, 16, 1.5 - r() * 0.3, 2);
  }, 40 + v));
  Tex.decal.skull = [mk((g) => skull(g, 32, 32, 8, 0.3), 50)];
  Tex.decal.pebbles = [0, 1, 2].map((v) => mk((g, r) => pebbles(g, r, 7 + v * 3, 'rgb(60,54,48)', 1.2, 3.5, 8), 60 + v));
  Tex.decal.puddle = [0, 1].map((v) => mk((g, r) => {
    g.beginPath();
    const n = 12, cx = 32, cy = 32;
    for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, rad = 14 + r() * 10; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.7); }
    const gr = g.createRadialGradient(28, 28, 0, 32, 32, 26);
    gr.addColorStop(0, 'rgba(40,60,70,0.75)'); gr.addColorStop(1, 'rgba(10,18,22,0.6)');
    g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(160,200,220,0.18)'; g.lineWidth = 1; g.stroke();
  }, 70 + v));
  Tex.decal.stain = [0, 1, 2].map((v) => mk((g, r) => {
    for (let i = 0; i < 8; i++) {
      const x = 32 + (r() - 0.5) * 30, y = 32 + (r() - 0.5) * 30, rad = 1 + r() * (i === 0 ? 9 : 4);
      g.fillStyle = `rgba(${18 + r() * 10},${15 + r() * 8},${13 + r() * 6},${0.5 + r() * 0.3})`;
      g.beginPath(); g.ellipse(x, y, rad, rad * (0.6 + r() * 0.5), r() * 3, 0, TAU); g.fill();
    }
  }, 80 + v));
  Tex.decal.scorch = [mk((g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 26);
    gr.addColorStop(0, 'rgba(0,0,0,0.65)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  }, 90)];
  // an old web: threads out from the middle, rings between them, and something wrapped in it
  Tex.decal.web = [0, 1].map((v) => mk((g, r) => {
    const n = 8 + v, ends = [];
    g.strokeStyle = 'rgba(225,230,235,0.42)'; g.lineWidth = 0.8;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.3, l = 22 + r() * 9; ends.push(a); g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.cos(a) * l, 32 + Math.sin(a) * l); g.stroke(); }
    g.strokeStyle = 'rgba(225,230,235,0.3)';
    for (let ring = 5; ring < 26; ring += 4 + r() * 2) {
      g.beginPath();
      ends.forEach((a, i) => { const x = 32 + Math.cos(a) * ring, y = 32 + Math.sin(a) * ring; g[i ? 'lineTo' : 'moveTo'](x, y); });
      g.closePath(); g.stroke();
    }
    g.fillStyle = 'rgba(240,240,245,0.35)'; g.beginPath(); g.ellipse(32 + r() * 6, 32 - r() * 6, 3, 4.5, 0.4, 0, TAU); g.fill();
  }, 97 + v));
  Tex.decal.claw = [0, 1].map((v) => mk((g, r) => {
    const a = r() * TAU;
    g.save(); g.translate(32, 32); g.rotate(a);
    for (let i = -1; i <= 1; i++) {
      g.beginPath(); g.moveTo(-18, i * 6); g.quadraticCurveTo(0, i * 7 + 3, 18, i * 6 + 2);
      g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 2.4; g.stroke();
      g.strokeStyle = 'rgba(255,235,210,0.08)'; g.lineWidth = 0.8; g.stroke();
    }
    g.restore();
  }, 95 + v));
}

// ---------- item icons ----------
function buildIcons() {
  const S = 64;
  const draw = (id, fn) => {
    const c = mkCan(S), g = c.getContext('2d');
    g.lineJoin = 'round'; g.lineCap = 'round';
    fn(g);
    Tex.icon[id] = c;
  };
  const shadow = (g) => { g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 4; g.shadowOffsetY = 2; };
  const noShadow = (g) => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
  const grad = (g, x0, y0, x1, y1, a, b) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
  const handle = (g, col = '#7a5230') => {
    g.save(); g.translate(32, 32); g.rotate(-0.78);
    g.fillStyle = grad(g, -3, 0, 3, 0, col, '#3a240f'); g.fillRect(-3, -6, 6, 34);
    g.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 3; i++) g.fillRect(-3, 16 + i * 4, 6, 1.5);
    g.restore();
  };
  const hammer = (head, dark, glow) => (g) => {
    shadow(g); handle(g);
    g.save(); g.translate(32, 32); g.rotate(-0.78);
    g.fillStyle = grad(g, 0, -18, 0, -2, head, dark);
    g.beginPath(); g.roundRect(-15, -19, 30, 15, 3); g.fill();
    noShadow(g);
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(-13, -17, 26, 3);
    if (glow) { g.strokeStyle = glow; g.lineWidth = 1.5; g.shadowColor = glow; g.shadowBlur = 8; g.beginPath(); g.moveTo(-8, -12); g.lineTo(-3, -8); g.lineTo(2, -14); g.lineTo(8, -9); g.stroke(); }
    g.restore();
  };
  const pickaxe = (head, dark, glow) => (g) => {
    shadow(g); handle(g, head === '#e8e0d0' ? '#cfc6b4' : '#7a5230');
    g.save(); g.translate(32, 32); g.rotate(-0.78);
    g.fillStyle = grad(g, 0, -22, 0, -6, head, dark);
    g.beginPath();
    g.moveTo(-24, -4); g.quadraticCurveTo(-12, -20, 0, -18); g.quadraticCurveTo(12, -20, 24, -4);
    g.quadraticCurveTo(12, -13, 0, -11); g.quadraticCurveTo(-12, -13, -24, -4); g.fill();
    g.fillStyle = '#3a3a3a'; g.fillRect(-4, -19, 8, 10);
    noShadow(g);
    if (glow) { g.shadowColor = glow; g.shadowBlur = 10; g.strokeStyle = glow; g.lineWidth = 1; g.beginPath(); g.moveTo(-20, -6); g.quadraticCurveTo(0, -17, 20, -6); g.stroke(); }
    g.restore();
  };
  draw('mallet', (g) => {
    shadow(g); handle(g);
    g.save(); g.translate(32, 32); g.rotate(-0.78);
    g.fillStyle = grad(g, 0, -20, 0, -2, '#b07a44', '#5e3c1c'); g.beginPath(); g.roundRect(-13, -20, 26, 17, 5); g.fill();
    noShadow(g); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.moveTo(-6, -20); g.lineTo(-6, -3); g.moveTo(6, -20); g.lineTo(6, -3); g.stroke();
    g.restore();
  });
  draw('stonehammer', hammer('#9b958c', '#4a4640'));
  draw('warhammer', hammer('#c4ccd4', '#4a5560'));
  draw('runehammer', hammer('#3c3550', '#15111f', '#b48cff'));
  draw('bonehammer', (g) => {
    shadow(g); handle(g, '#d8ccb0');
    g.save(); g.translate(32, 32); g.rotate(-0.78);
    // a jawbone lashed to the shaft, with teeth
    g.fillStyle = grad(g, 0, -22, 0, -2, '#efe4cc', '#8c7e64');
    g.beginPath(); g.moveTo(-16, -6); g.quadraticCurveTo(-14, -22, 0, -21); g.quadraticCurveTo(14, -22, 16, -6); g.lineTo(10, -4); g.quadraticCurveTo(0, -12, -10, -4); g.closePath(); g.fill();
    noShadow(g);
    g.fillStyle = '#f4ecd8'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 5 - 2, -12); g.lineTo(i * 5, -7); g.lineTo(i * 5 + 2, -12); g.fill(); }
    g.strokeStyle = '#5a3a1c'; g.lineWidth = 2; g.beginPath(); g.moveTo(-3, -6); g.lineTo(3, -2); g.moveTo(3, -6); g.lineTo(-3, -2); g.stroke();
    g.restore();
  });
  draw('obsidianmaul', (g) => {
    shadow(g); handle(g, '#3a3036');
    g.save(); g.translate(32, 32); g.rotate(-0.78);
    // a jagged lump of black glass, wider than any other hammer
    g.fillStyle = grad(g, -20, -26, 18, 0, '#6a5490', '#0a0610');
    g.beginPath(); g.moveTo(-21, -10); g.lineTo(-16, -24); g.lineTo(-4, -27); g.lineTo(4, -22); g.lineTo(15, -26); g.lineTo(22, -14); g.lineTo(17, -2); g.lineTo(-14, -1); g.closePath(); g.fill();
    noShadow(g);
    g.fillStyle = 'rgba(225,205,255,0.45)'; g.beginPath(); g.moveTo(-16, -24); g.lineTo(-4, -27); g.lineTo(-8, -14); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(200,170,255,0.55)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-8, -14); g.lineTo(4, -22); g.moveTo(-8, -14); g.lineTo(6, -3); g.moveTo(4, -22); g.lineTo(17, -8); g.stroke();
    g.fillStyle = '#2a2228'; g.fillRect(-4, -3, 8, 5);
    g.restore();
  });
  draw('titanhammer', (g) => {
    shadow(g); handle(g, '#5a5a62');
    g.save(); g.translate(32, 32); g.rotate(-0.78);
    g.fillStyle = grad(g, 0, -24, 0, -2, '#f0d890', '#7a5a18');
    g.beginPath(); g.roundRect(-19, -24, 38, 20, 4); g.fill();
    noShadow(g);
    g.fillStyle = '#3a3a40'; g.fillRect(-19, -16, 38, 4);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-17, -22, 34, 3);
    g.shadowColor = '#ffd870'; g.shadowBlur = 10; g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(0, -14, 2.6, 0, TAU); g.fill();
    g.restore();
  });
  draw('rustypick', pickaxe('#9a6a48', '#4a2e1c'));
  draw('goldpick', pickaxe('#f2d070', '#8a6010', '#ffe9a0'));
  draw('tunnelpick', (g) => {
    pickaxe('#a8b0b8', '#3c444c')(g);
    // a second, longer spike: it bites two tiles deep
    g.save(); g.translate(32, 32); g.rotate(-0.78);
    g.shadowColor = '#ff9a40'; g.shadowBlur = 8;
    g.fillStyle = grad(g, 0, -28, 0, -14, '#ffb060', '#8a3a10');
    g.beginPath(); g.moveTo(-5, -16); g.lineTo(0, -38); g.lineTo(5, -16); g.closePath(); g.fill();
    g.shadowBlur = 0; g.strokeStyle = 'rgba(255,230,190,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -36); g.lineTo(-2, -18); g.stroke();
    g.restore();
  });
  draw('ironpick', pickaxe('#c8d0d8', '#58626c'));
  draw('copperpick', pickaxe('#e09a64', '#7a3e1c'));
  draw('emberpick', pickaxe('#ff9a3c', '#6a1a08', '#ffd070'));
  draw('copperhammer', hammer('#e0965c', '#6e3618'));
  draw('amberhammer', hammer('#ffcc66', '#9a5a10', '#fff0b8'));
  draw('crystalpick', pickaxe('#aef4ff', '#1d7f94', '#7ff0ff'));
  draw('wraithpick', pickaxe('#e8e0d0', '#6e6658', '#ff6b5a'));

  draw('wood', (g) => {
    shadow(g);
    for (const [y, a] of [[40, -0.15], [26, 0.1]]) {
      g.save(); g.translate(32, y); g.rotate(a);
      g.fillStyle = grad(g, 0, -7, 0, 7, '#a77443', '#5a3a1c'); g.fillRect(-24, -7, 48, 14);
      g.fillStyle = '#c99a62'; g.beginPath(); g.ellipse(24, 0, 4, 7, 0, 0, TAU); g.fill();
      g.strokeStyle = '#7a5230'; g.lineWidth = 1; g.beginPath(); g.ellipse(24, 0, 2, 4, 0, 0, TAU); g.stroke();
      g.restore();
    }
  });
  draw('stone', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 14, 14, 50, 50, '#a29b92', '#4c4741');
    g.beginPath(); g.moveTo(14, 38); g.lineTo(20, 18); g.lineTo(38, 12); g.lineTo(52, 26); g.lineTo(48, 46); g.lineTo(28, 52); g.closePath(); g.fill();
    noShadow(g); g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.moveTo(20, 18); g.lineTo(38, 12); g.lineTo(34, 24); g.closePath(); g.fill();
  });
  draw('iron', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 0, 20, 0, 46, '#d2d8de', '#5d666e');
    g.beginPath(); g.moveTo(10, 44); g.lineTo(18, 24); g.lineTo(46, 24); g.lineTo(54, 44); g.closePath(); g.fill();
    noShadow(g); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.moveTo(18, 24); g.lineTo(46, 24); g.lineTo(43, 29); g.lineTo(21, 29); g.fill();
  });
  draw('crystal', (g) => {
    shadow(g);
    const shard = (x, y, h, w, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = grad(g, -w, 0, w, 0, '#d8fcff', '#1d8aa0'); g.beginPath(); g.moveTo(0, -h); g.lineTo(w, -h * 0.6); g.lineTo(w, 0); g.lineTo(-w, 0); g.lineTo(-w, -h * 0.6); g.closePath(); g.fill(); g.restore(); };
    shard(24, 52, 30, 7, -0.35); shard(40, 52, 26, 6, 0.4); shard(32, 54, 40, 8, 0);
  });
  draw('coal', (g) => {
    shadow(g);
    for (const [x, y, rad] of [[24, 38, 12], [40, 36, 10], [32, 24, 9]]) {
      const gr = g.createRadialGradient(x - 3, y - 4, 0, x, y, rad);
      gr.addColorStop(0, '#5a5862'); gr.addColorStop(0.6, '#1c1b20'); gr.addColorStop(1, '#0a0a0c');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - rad, y); g.lineTo(x - rad * 0.4, y - rad); g.lineTo(x + rad * 0.7, y - rad * 0.7); g.lineTo(x + rad, y + rad * 0.3); g.lineTo(x, y + rad * 0.9); g.closePath(); g.fill();
    }
    noShadow(g); g.fillStyle = 'rgba(220,230,255,0.4)'; g.fillRect(20, 30, 2, 2); g.fillRect(36, 30, 2, 2);
  });
  draw('gold', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 14, 18, 50, 48, '#fff2a8', '#9a6a10');
    g.beginPath(); g.moveTo(14, 40); g.quadraticCurveTo(12, 26, 26, 22); g.quadraticCurveTo(36, 14, 46, 24); g.quadraticCurveTo(54, 34, 46, 44); g.quadraticCurveTo(30, 52, 14, 40); g.fill();
    noShadow(g);
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(28, 28, 6, 3, -0.5, 0, TAU); g.fill();
    g.fillStyle = 'rgba(120,80,10,0.5)'; g.beginPath(); g.arc(38, 38, 3, 0, TAU); g.arc(24, 40, 2, 0, TAU); g.fill();
  });
  draw('bone', (g) => {
    shadow(g);
    for (const [a, y] of [[-0.5, 30], [0.4, 36]]) {
      g.save(); g.translate(32, y); g.rotate(a);
      g.fillStyle = grad(g, 0, -4, 0, 4, '#f4ead4', '#a89a80'); g.fillRect(-18, -3, 36, 6);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.beginPath(); g.arc(sx * 19, sy * 3.5, 4.5, 0, TAU); g.fill(); }
      g.restore();
    }
  });
  draw('obsidian', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 14, 12, 50, 52, '#6a5290', '#0c0812');
    g.beginPath(); g.moveTo(16, 44); g.lineTo(22, 16); g.lineTo(40, 10); g.lineTo(50, 30); g.lineTo(42, 52); g.lineTo(24, 54); g.closePath(); g.fill();
    noShadow(g);
    g.fillStyle = 'rgba(230,210,255,0.45)'; g.beginPath(); g.moveTo(22, 16); g.lineTo(40, 10); g.lineTo(30, 30); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(200,170,255,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(30, 30); g.lineTo(42, 52); g.stroke();
  });
  draw('copper', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 12, 18, 50, 48, '#ffb888', '#7a3a18');
    g.beginPath(); g.moveTo(12, 42); g.lineTo(20, 22); g.lineTo(36, 16); g.lineTo(52, 28); g.lineTo(46, 46); g.lineTo(26, 50); g.closePath(); g.fill();
    noShadow(g);
    g.fillStyle = 'rgba(110,200,160,0.75)'; g.beginPath(); g.arc(40, 40, 4, 0, TAU); g.arc(22, 38, 3, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,240,220,0.5)'; g.beginPath(); g.moveTo(20, 22); g.lineTo(36, 16); g.lineTo(31, 26); g.closePath(); g.fill();
  });
  draw('amber', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 14, 14, 50, 50, '#ffe29a', '#9a5408');
    g.beginPath(); g.ellipse(32, 34, 18, 15, -0.4, 0, TAU); g.fill();
    noShadow(g);
    g.fillStyle = 'rgba(70,36,8,0.55)'; g.beginPath(); g.ellipse(34, 36, 4, 2.6, 0.6, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,235,0.65)'; g.beginPath(); g.ellipse(25, 27, 6, 2.6, -0.6, 0, TAU); g.fill();
  });
  draw('resin', (g) => {
    // a sticky dark-gold lump with a drip
    shadow(g);
    g.fillStyle = grad(g, 16, 14, 48, 54, '#d8902a', '#5a2c06');
    g.beginPath(); g.moveTo(16, 40); g.quadraticCurveTo(14, 20, 32, 18); g.quadraticCurveTo(50, 18, 48, 38); g.quadraticCurveTo(46, 48, 38, 48);
    g.quadraticCurveTo(36, 58, 32, 58); g.quadraticCurveTo(28, 58, 29, 48); g.quadraticCurveTo(18, 50, 16, 40); g.fill();
    noShadow(g);
    g.fillStyle = 'rgba(255,230,170,0.55)'; g.beginPath(); g.ellipse(26, 27, 5, 2.4, -0.5, 0, TAU); g.fill();
  });
  draw('silk', (g) => {
    // a pale skein of thread
    shadow(g);
    g.fillStyle = grad(g, 14, 16, 50, 50, '#ffffff', '#a8b4c4'); g.beginPath(); g.ellipse(32, 34, 18, 14, -0.3, 0, TAU); g.fill();
    noShadow(g);
    g.strokeStyle = 'rgba(120,135,160,0.55)'; g.lineWidth = 1.2;
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.ellipse(32, 34, 17 - Math.abs(i) * 2, 13, -0.3 + i * 0.22, 0, Math.PI); g.stroke(); }
    g.strokeStyle = 'rgba(235,240,250,0.85)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(46, 26); g.quadraticCurveTo(56, 16, 50, 8); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(26, 28, 5, 2, -0.5, 0, TAU); g.fill();
  });
  draw('pelt', (g) => {
    // a stretched hide with ragged edges
    shadow(g);
    g.fillStyle = grad(g, 10, 10, 54, 54, '#a07850', '#4a3020');
    g.beginPath();
    const pts = [[32, 8], [40, 14], [52, 12], [50, 24], [56, 34], [48, 42], [50, 54], [38, 50], [32, 58], [26, 50], [14, 54], [16, 42], [8, 34], [14, 24], [12, 12], [24, 14]];
    pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill();
    noShadow(g);
    g.strokeStyle = 'rgba(40,24,12,0.5)'; g.lineWidth = 1;
    for (let i = 0; i < 9; i++) { const x = 20 + (i % 3) * 10, y = 22 + Math.floor(i / 3) * 10; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 5); g.stroke(); }
    g.fillStyle = 'rgba(210,170,120,0.35)'; g.beginPath(); g.ellipse(32, 30, 8, 12, 0, 0, TAU); g.fill();
  });
  draw('flask', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 18, 0, 46, 0, '#6d7a7e', '#2e383c'); g.beginPath(); g.roundRect(18, 20, 28, 36, 8); g.fill();
    noShadow(g);
    g.fillStyle = grad(g, 0, 32, 0, 54, 'rgba(90,180,230,0.95)', 'rgba(30,90,150,0.95)'); g.beginPath(); g.roundRect(21, 32, 22, 21, 5); g.fill();
    g.fillStyle = '#5a4030'; g.fillRect(26, 10, 12, 11); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(22, 24, 3, 26);
  });
  draw('energy', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 20, 0, 44, 0, '#3ad06a', '#0e5a28'); g.beginPath(); g.roundRect(20, 12, 24, 42, 4); g.fill();
    noShadow(g);
    g.fillStyle = '#c0c6ca'; g.fillRect(20, 10, 24, 5); g.fillRect(20, 52, 24, 4);
    g.fillStyle = '#f2f27a'; g.beginPath(); g.moveTo(34, 20); g.lineTo(26, 34); g.lineTo(32, 34); g.lineTo(29, 46); g.lineTo(38, 30); g.lineTo(32, 30); g.closePath(); g.fill();
  });
  draw('beans', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 16, 0, 48, 0, '#c9cdd0', '#6a7074'); g.beginPath(); g.roundRect(16, 16, 32, 38, 4); g.fill();
    noShadow(g);
    g.fillStyle = '#a3352a'; g.fillRect(16, 24, 32, 20);
    g.fillStyle = '#e8c060'; g.beginPath(); g.ellipse(32, 34, 8, 5, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.3)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(16, 18 + i * 1.5); g.lineTo(48, 18 + i * 1.5); g.stroke(); }
  });
  draw('jerky', (g) => {
    shadow(g);
    for (const [x, y, a] of [[26, 34, -0.5], [38, 30, 0.4]]) {
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = grad(g, -6, 0, 6, 0, '#8a3a22', '#4a1a0e');
      g.beginPath(); g.moveTo(-6, -18); g.quadraticCurveTo(3, -10, 6, 0); g.quadraticCurveTo(4, 12, -2, 18); g.quadraticCurveTo(-8, 6, -6, -18); g.fill();
      g.restore();
    }
  });
  draw('glowcap', (g) => {
    g.shadowColor = '#5cf0d0'; g.shadowBlur = 12;
    g.fillStyle = '#d8e6dc'; g.fillRect(29, 32, 6, 20);
    g.fillStyle = grad(g, 0, 14, 0, 36, '#9ffff0', '#1e9c86');
    g.beginPath(); g.ellipse(32, 32, 18, 12, 0, Math.PI, 0); g.fill();
    noShadow(g);
    g.fillStyle = 'rgba(255,255,255,0.75)'; [[25, 26], [34, 23], [39, 28]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 1.8, 0, TAU); g.fill(); });
  });
  draw('stew', (g) => {
    // a dented tin bowl of mushroom stew, steaming
    shadow(g);
    g.fillStyle = grad(g, 0, 30, 0, 56, '#b8bec2', '#4a5054'); g.beginPath(); g.ellipse(32, 40, 22, 14, 0, 0, Math.PI); g.fill();
    g.fillStyle = '#8a9094'; g.beginPath(); g.ellipse(32, 40, 22, 7, 0, 0, TAU); g.fill();
    noShadow(g);
    g.fillStyle = grad(g, 0, 34, 0, 46, '#b07a44', '#6a4020'); g.beginPath(); g.ellipse(32, 40, 18, 5, 0, 0, TAU); g.fill();
    g.fillStyle = '#d8c8a8'; for (const [x, y] of [[26, 39], [36, 41], [31, 38]]) { g.beginPath(); g.ellipse(x, y, 3, 1.6, 0, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(230,230,230,0.45)'; g.lineWidth = 2;
    for (const x of [24, 32, 40]) { g.beginPath(); g.moveTo(x, 30); g.quadraticCurveTo(x - 4, 22, x, 16); g.quadraticCurveTo(x + 4, 10, x, 6); g.stroke(); }
  });
  draw('salve', (g) => {
    // a small round tin of golden ointment
    shadow(g);
    g.fillStyle = grad(g, 0, 26, 0, 52, '#c8ccd0', '#5a6064'); g.beginPath(); g.roundRect(12, 30, 40, 20, 6); g.fill();
    g.fillStyle = '#9aa0a4'; g.beginPath(); g.ellipse(32, 30, 20, 7, 0, 0, TAU); g.fill();
    noShadow(g);
    g.fillStyle = grad(g, 0, 25, 0, 35, '#ffd880', '#b0700c'); g.beginPath(); g.ellipse(32, 30, 16, 5, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,230,0.7)'; g.beginPath(); g.ellipse(26, 29, 4, 1.4, 0, 0, TAU); g.fill();
    g.fillStyle = '#3e8a46'; g.fillRect(28, 38, 8, 8); g.fillRect(24, 40, 16, 4);
  });
  draw('bandage', (g) => {
    shadow(g);
    g.save(); g.translate(32, 32); g.rotate(-0.6);
    g.fillStyle = grad(g, 0, -9, 0, 9, '#f2ece0', '#bdb3a2'); g.beginPath(); g.roundRect(-22, -9, 44, 18, 8); g.fill();
    noShadow(g); g.fillStyle = '#d9cbb3'; g.fillRect(-7, -9, 14, 18);
    g.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.fillRect(-5 + i * 4, -6 + j * 5, 1.5, 1.5);
    g.restore();
  });
  draw('medkit', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 0, 18, 0, 54, '#e9e3d6', '#a9a092'); g.beginPath(); g.roundRect(12, 20, 40, 32, 5); g.fill();
    noShadow(g);
    g.fillStyle = '#5a5248'; g.fillRect(26, 14, 12, 7);
    g.fillStyle = '#c8261c'; g.fillRect(28, 26, 8, 20); g.fillRect(22, 32, 20, 8);
  });
  draw('flare', (g) => {
    shadow(g);
    g.save(); g.translate(32, 32); g.rotate(0.7);
    g.fillStyle = grad(g, -6, 0, 6, 0, '#e8402a', '#8a160c'); g.beginPath(); g.roundRect(-6, -20, 12, 40, 3); g.fill();
    noShadow(g);
    g.fillStyle = '#efe3c8'; g.fillRect(-6, -6, 12, 7);
    g.fillStyle = '#3a2a22'; g.fillRect(-5, -24, 10, 5);
    g.restore();
  });
  // relics
  draw('boots', (g) => {
    shadow(g);
    for (const x of [18, 36]) { g.fillStyle = grad(g, 0, 14, 0, 50, '#6a5444', '#2e231a'); g.beginPath(); g.moveTo(x, 14); g.lineTo(x + 10, 14); g.lineTo(x + 10, 40); g.lineTo(x + 16, 44); g.lineTo(x + 16, 50); g.lineTo(x, 50); g.closePath(); g.fill(); }
    noShadow(g); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(18, 44, 16, 2); g.fillRect(36, 44, 16, 2);
  });
  draw('lamp', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 0, 18, 0, 50, '#e0b040', '#7a5410'); g.beginPath(); g.ellipse(32, 38, 20, 14, 0, Math.PI, 0); g.fill(); g.fillRect(12, 38, 40, 6);
    noShadow(g);
    g.shadowColor = '#fff1b0'; g.shadowBlur = 14; g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(32, 28, 7, 0, TAU); g.fill();
  });
  draw('canteen', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 12, 12, 52, 52, '#7a8a5a', '#353f22'); g.beginPath(); g.arc(32, 36, 18, 0, TAU); g.fill();
    noShadow(g); g.strokeStyle = '#2a2018'; g.lineWidth = 3; g.beginPath(); g.arc(32, 36, 14, 0, TAU); g.stroke();
    g.fillStyle = '#6a5a4a'; g.fillRect(28, 12, 8, 8);
  });
  draw('satchel', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 0, 22, 0, 54, '#9a6a3c', '#4a2e14'); g.beginPath(); g.roundRect(12, 24, 40, 30, 6); g.fill();
    noShadow(g);
    g.strokeStyle = '#5a3a1c'; g.lineWidth = 3; g.beginPath(); g.arc(32, 24, 14, Math.PI, 0); g.stroke();
    g.fillStyle = '#7a5028'; g.beginPath(); g.roundRect(12, 24, 40, 14, 5); g.fill();
    g.fillStyle = '#c8a050'; g.fillRect(29, 34, 6, 6);
  });
  draw('charm', (g) => {
    shadow(g);
    g.strokeStyle = '#6a5a48'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(20, 8); g.lineTo(32, 26); g.lineTo(44, 8); g.stroke();
    g.fillStyle = grad(g, 0, 24, 0, 56, '#efe6d2', '#9c8f78'); g.beginPath(); g.moveTo(32, 24); g.lineTo(44, 36); g.lineTo(32, 56); g.lineTo(20, 36); g.closePath(); g.fill();
    noShadow(g); g.fillStyle = '#2a1a14'; g.beginPath(); g.arc(28, 38, 2.5, 0, TAU); g.arc(36, 38, 2.5, 0, TAU); g.fill();
  });
  draw('lung', (g) => {
    shadow(g);
    // a little leather bellows on a cord
    g.strokeStyle = '#6a5a48'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(32, 6); g.lineTo(32, 16); g.stroke();
    g.fillStyle = grad(g, 0, 16, 0, 54, '#a8704a', '#4a2a14');
    g.beginPath(); g.moveTo(32, 16); g.quadraticCurveTo(52, 24, 46, 46); g.lineTo(32, 56); g.lineTo(18, 46); g.quadraticCurveTo(12, 24, 32, 16); g.fill();
    noShadow(g);
    g.strokeStyle = 'rgba(30,14,6,0.6)'; g.lineWidth = 1.2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(18 + i, 26 + i * 7); g.quadraticCurveTo(32, 30 + i * 7, 46 - i, 26 + i * 7); g.stroke(); }
    g.fillStyle = '#c8a050'; g.fillRect(30, 50, 4, 8);
  });
  draw('locket', (g) => {
    shadow(g);
    g.strokeStyle = '#b8bcc4'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(18, 6); g.quadraticCurveTo(32, 26, 46, 6); g.stroke();
    g.fillStyle = grad(g, 18, 22, 46, 54, '#f2f4f8', '#6a707a'); g.beginPath(); g.ellipse(32, 38, 14, 16, 0, 0, TAU); g.fill();
    noShadow(g);
    g.strokeStyle = 'rgba(60,60,70,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(32, 38, 10, 12, 0, 0, TAU); g.stroke();
    g.fillStyle = '#b02a2a'; g.beginPath(); g.moveTo(32, 46); g.bezierCurveTo(22, 38, 26, 30, 32, 35); g.bezierCurveTo(38, 30, 42, 38, 32, 46); g.fill();
  });
  draw('compass', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 12, 12, 52, 52, '#d8b060', '#6a4a14'); g.beginPath(); g.arc(32, 34, 20, 0, TAU); g.fill();
    noShadow(g);
    g.fillStyle = '#e8e0c8'; g.beginPath(); g.arc(32, 34, 15, 0, TAU); g.fill();
    g.fillStyle = '#c0281c'; g.beginPath(); g.moveTo(32, 21); g.lineTo(36, 34); g.lineTo(28, 34); g.closePath(); g.fill();
    g.fillStyle = '#3a3a40'; g.beginPath(); g.moveTo(32, 47); g.lineTo(36, 34); g.lineTo(28, 34); g.closePath(); g.fill();
    g.fillStyle = '#c8a050'; g.fillRect(29, 10, 6, 5);
  });
  draw('idol', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 0, 8, 0, 56, '#d8d0bc', '#6a6050');
    g.beginPath(); g.arc(32, 18, 8, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(22, 28); g.quadraticCurveTo(32, 24, 42, 28); g.lineTo(46, 56); g.lineTo(18, 56); g.closePath(); g.fill();
    noShadow(g);
    g.fillStyle = 'rgba(40,30,20,0.6)'; g.fillRect(28, 16, 2, 2); g.fillRect(34, 16, 2, 2);
    g.shadowColor = '#ffe9a0'; g.shadowBlur = 10; g.strokeStyle = '#ffe9a0'; g.lineWidth = 1.5; g.beginPath(); g.arc(32, 18, 12, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  });
  draw('luckyclaw', (g) => {
    shadow(g);
    g.strokeStyle = '#6a5a48'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(32, 6); g.lineTo(32, 18); g.stroke();
    // one big hooked talon, bound with a red thread
    g.fillStyle = grad(g, 20, 16, 48, 58, '#f4ecd8', '#6a5c44');
    g.beginPath(); g.moveTo(24, 18); g.quadraticCurveTo(48, 18, 50, 40); g.quadraticCurveTo(50, 52, 40, 58);
    g.quadraticCurveTo(44, 44, 38, 34); g.quadraticCurveTo(33, 27, 24, 28); g.closePath(); g.fill();
    noShadow(g);
    g.fillStyle = '#2a1c14'; g.beginPath(); g.moveTo(44, 50); g.quadraticCurveTo(44, 55, 40, 58); g.quadraticCurveTo(42, 53, 41, 49); g.closePath(); g.fill();
    g.fillStyle = '#a82a1e'; g.fillRect(22, 18, 7, 10);
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(30, 21); g.quadraticCurveTo(44, 22, 46, 38); g.stroke();
  });
  draw('bandolier', (g) => {
    shadow(g);
    g.save(); g.translate(32, 32); g.rotate(-0.6);
    g.fillStyle = grad(g, 0, -6, 0, 6, '#7a5a34', '#3a2410'); g.fillRect(-28, -6, 56, 12);
    noShadow(g);
    for (let i = -2; i <= 2; i++) { g.fillStyle = '#c8301e'; g.fillRect(i * 10 - 3, -14, 6, 16); g.fillStyle = '#3a2a22'; g.fillRect(i * 10 - 3, -16, 6, 3); }
    g.restore();
  });
  draw('amberheart', (g) => {
    shadow(g);
    g.strokeStyle = '#6a5a48'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(22, 6); g.lineTo(32, 18); g.lineTo(42, 6); g.stroke();
    g.fillStyle = grad(g, 14, 18, 50, 56, '#ffd890', '#a05a08');
    g.beginPath(); g.moveTo(32, 56); g.bezierCurveTo(10, 40, 14, 18, 32, 28); g.bezierCurveTo(50, 18, 54, 40, 32, 56); g.fill();
    noShadow(g);
    g.fillStyle = 'rgba(255,250,220,0.6)'; g.beginPath(); g.ellipse(24, 31, 4, 2.4, -0.6, 0, TAU); g.fill();
    g.shadowColor = '#ffcc66'; g.shadowBlur = 10; g.fillStyle = 'rgba(255,210,120,0.6)'; g.beginPath(); g.arc(32, 40, 3, 0, TAU); g.fill();
  });
  draw('owlfeather', (g) => {
    shadow(g);
    g.save(); g.translate(32, 32); g.rotate(0.6);
    g.fillStyle = grad(g, -10, 0, 10, 0, '#e8dcc4', '#7a6448');
    g.beginPath(); g.moveTo(0, -26); g.quadraticCurveTo(13, -8, 4, 20); g.lineTo(-4, 20); g.quadraticCurveTo(-13, -8, 0, -26); g.fill();
    noShadow(g);
    g.strokeStyle = '#5a4630'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -24); g.lineTo(0, 28); g.stroke();
    g.strokeStyle = 'rgba(70,52,34,0.55)'; g.lineWidth = 1.1;
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(-8, i * 6 - 2); g.lineTo(8, i * 6 + 2); g.stroke(); }
    g.restore();
  });
  draw('hushstone', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 14, 16, 50, 52, '#8aa0b0', '#2c3a44'); g.beginPath(); g.ellipse(32, 36, 19, 15, 0.2, 0, TAU); g.fill();
    noShadow(g);
    // a carved finger to the lips
    g.strokeStyle = 'rgba(220,235,245,0.75)'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(32, 26); g.lineTo(32, 46); g.stroke();
    g.beginPath(); g.moveTo(24, 38); g.quadraticCurveTo(32, 43, 40, 38); g.stroke();
  });
  draw('ratskull', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 0, 14, 0, 52, '#f0e6d0', '#8c8068');
    g.beginPath(); g.moveTo(14, 30); g.quadraticCurveTo(16, 16, 34, 18); g.quadraticCurveTo(52, 22, 54, 38); g.lineTo(40, 48); g.quadraticCurveTo(22, 50, 14, 30); g.fill();
    noShadow(g);
    g.fillStyle = '#20160f'; g.beginPath(); g.ellipse(26, 30, 4, 3.2, 0, 0, TAU); g.fill();
    g.fillStyle = '#e8dcc4'; g.beginPath(); g.moveTo(46, 42); g.lineTo(50, 52); g.lineTo(43, 46); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(70,56,40,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(34, 22); g.lineTo(40, 34); g.stroke();
  });
  // online relics
  draw('rope', (g) => {
    shadow(g);
    g.strokeStyle = '#b08a58'; g.lineWidth = 5;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(32, 34, 18 - i * 4, 14 - i * 3, 0.3, 0, TAU); g.stroke(); }
    noShadow(g);
    g.strokeStyle = 'rgba(70,46,20,0.6)'; g.lineWidth = 1;
    for (let a = 0; a < TAU; a += 0.5) { g.beginPath(); g.moveTo(32 + Math.cos(a) * 16, 34 + Math.sin(a) * 12); g.lineTo(32 + Math.cos(a + 0.2) * 20, 34 + Math.sin(a + 0.2) * 15); g.stroke(); }
    g.strokeStyle = '#b08a58'; g.lineWidth = 5; g.beginPath(); g.moveTo(46, 42); g.quadraticCurveTo(56, 52, 50, 60); g.stroke();
  });
  draw('hearth', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 12, 18, 52, 54, '#a09890', '#3c3632'); g.beginPath(); g.ellipse(32, 38, 20, 16, 0, 0, TAU); g.fill();
    noShadow(g);
    g.shadowColor = '#ff9a40'; g.shadowBlur = 14;
    g.fillStyle = '#ff8a30'; g.beginPath(); g.moveTo(32, 22); g.quadraticCurveTo(42, 34, 36, 44); g.lineTo(28, 44); g.quadraticCurveTo(22, 34, 32, 22); g.fill();
    g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(32, 30); g.quadraticCurveTo(36, 38, 34, 43); g.lineTo(30, 43); g.quadraticCurveTo(28, 38, 32, 30); g.fill();
  });
  draw('kinlamp', (g) => {
    shadow(g);
    for (const x of [22, 42]) {
      g.fillStyle = '#3a3634'; g.fillRect(x - 7, 18, 14, 4); g.fillRect(x - 6, 44, 12, 5);
      g.fillStyle = 'rgba(255,220,140,0.85)'; g.fillRect(x - 6, 22, 12, 22);
      g.strokeStyle = '#3a3634'; g.lineWidth = 1.5; g.strokeRect(x - 6, 22, 12, 22);
      g.beginPath(); g.arc(x, 15, 4, Math.PI, 0); g.stroke();
    }
    noShadow(g);
    g.strokeStyle = '#b08a58'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(22, 11); g.quadraticCurveTo(32, 4, 42, 11); g.stroke();
    g.shadowColor = '#ffd070'; g.shadowBlur = 12; g.fillStyle = '#fff2c0'; for (const x of [22, 42]) { g.beginPath(); g.arc(x, 33, 3, 0, TAU); g.fill(); }
  });
  draw('soulbond', (g) => {
    shadow(g);
    g.strokeStyle = '#b8bcc4'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(18, 6); g.quadraticCurveTo(32, 22, 46, 6); g.stroke();
    // two halves of one stone pendant
    g.fillStyle = grad(g, 14, 20, 50, 56, '#c8f0ff', '#3a6a9a');
    g.beginPath(); g.moveTo(31, 22); g.lineTo(31, 56); g.quadraticCurveTo(14, 48, 16, 34); g.quadraticCurveTo(18, 22, 31, 22); g.fill();
    g.beginPath(); g.moveTo(33, 22); g.lineTo(33, 56); g.quadraticCurveTo(50, 48, 48, 34); g.quadraticCurveTo(46, 22, 33, 22); g.fill();
    noShadow(g);
    g.shadowColor = '#bff0ff'; g.shadowBlur = 10; g.fillStyle = 'rgba(230,250,255,0.85)'; g.beginPath(); g.arc(32, 38, 3, 0, TAU); g.fill();
  });
  draw('ladder', (g) => {
    shadow(g);
    g.strokeStyle = '#c89a62'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(20, 58); g.lineTo(24, 6); g.moveTo(44, 58); g.lineTo(40, 6); g.stroke();
    g.lineWidth = 3.4; for (let y = 50; y > 8; y -= 9) { const k = (58 - y) / 52; g.beginPath(); g.moveTo(20 + k * 4, y); g.lineTo(44 - k * 4, y); g.stroke(); }
    noShadow(g);
    g.fillStyle = 'rgba(235,245,255,0.8)'; g.beginPath(); g.arc(32, 6, 5, 0, TAU); g.fill();
  });
  // build pieces
  const block = (t) => (g) => { shadow(g); g.drawImage(Tex.tiles[t][0], 10, 10, 44, 44); };
  draw('b_wood', (g) => { shadow(g); g.drawImage(Tex.tiles[T.W_WOOD][0], 8, 8, 48, 48); });
  draw('b_stone', block(T.W_STONE));
  draw('b_iron', block(T.W_IRON));
  draw('b_crystal', block(T.W_CRYSTAL));
  draw('b_obsidian', block(T.W_OBSIDIAN));
  draw('b_door', block(T.DOOR));
  draw('b_amber', block(T.W_AMBER));
  draw('b_lantern', (g) => {
    shadow(g);
    g.fillStyle = '#4a3a2a'; g.fillRect(29, 34, 6, 26); g.fillRect(20, 56, 24, 4);
    g.fillStyle = grad(g, 20, 0, 44, 0, '#e0965c', '#6e3618'); g.fillRect(21, 10, 22, 5); g.fillRect(22, 32, 20, 4);
    noShadow(g);
    g.shadowColor = '#ffd080'; g.shadowBlur = 16; g.fillStyle = 'rgba(255,226,150,0.95)'; g.fillRect(23, 15, 18, 17);
    noShadow(g); g.strokeStyle = '#6e3618'; g.lineWidth = 2; g.strokeRect(23, 15, 18, 17); g.beginPath(); g.moveTo(32, 15); g.lineTo(32, 32); g.stroke();
    g.beginPath(); g.arc(32, 8, 4, Math.PI, 0); g.stroke();
  });
  draw('b_campfire', (g) => {
    shadow(g);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; g.fillStyle = i % 2 ? '#6e6a64' : '#8a847c'; g.beginPath(); g.ellipse(32 + Math.cos(a) * 18, 42 + Math.sin(a) * 9, 5, 3.6, 0, 0, TAU); g.fill(); }
    g.save(); g.translate(32, 42);
    for (const a of [-0.5, 0.5]) { g.save(); g.rotate(a); g.fillStyle = grad(g, 0, -3, 0, 3, '#8a5a30', '#3a2410'); g.fillRect(-15, -3, 30, 6); g.restore(); }
    g.restore();
    noShadow(g);
    g.shadowColor = '#ffb040'; g.shadowBlur = 16;
    g.fillStyle = '#ff7a20'; g.beginPath(); g.moveTo(32, 12); g.quadraticCurveTo(46, 28, 40, 40); g.lineTo(24, 40); g.quadraticCurveTo(18, 28, 32, 12); g.fill();
    g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(32, 22); g.quadraticCurveTo(38, 32, 35, 39); g.lineTo(29, 39); g.quadraticCurveTo(26, 32, 32, 22); g.fill();
  });
  draw('b_tar', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 10, 18, 54, 50, '#6a3e12', '#1a0e04');
    g.beginPath(); g.moveTo(10, 36); g.quadraticCurveTo(12, 20, 30, 22); g.quadraticCurveTo(52, 16, 54, 34); g.quadraticCurveTo(56, 50, 34, 48); g.quadraticCurveTo(12, 52, 10, 36); g.fill();
    noShadow(g);
    g.fillStyle = 'rgba(255,200,120,0.35)'; g.beginPath(); g.ellipse(26, 30, 8, 2.6, -0.2, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,190,110,0.35)'; g.lineWidth = 1; for (const [x, y, r] of [[40, 36, 3], [22, 40, 2]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
  });
  draw('b_chime', (g) => {
    shadow(g);
    g.fillStyle = '#5a3a1c'; g.fillRect(12, 8, 40, 4);
    noShadow(g);
    for (let i = 0; i < 4; i++) {
      const x = 18 + i * 9, len = 22 + (i % 2) * 8 + i * 2;
      g.strokeStyle = '#8a7a68'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 12); g.lineTo(x, 16); g.stroke();
      g.fillStyle = i % 2 ? grad(g, x - 2, 0, x + 2, 0, '#e8d8bc', '#9a8a70') : grad(g, x - 2, 0, x + 2, 0, '#f0aa78', '#7a3e1c');
      g.beginPath(); g.roundRect(x - 2.4, 16, 4.8, len, 2); g.fill();
    }
    g.fillStyle = '#c8a050'; g.beginPath(); g.arc(32, 52, 3, 0, TAU); g.fill();
  });
  draw('b_brazier', (g) => {
    shadow(g);
    g.fillStyle = '#3a3634'; g.beginPath(); g.moveTo(22, 58); g.lineTo(26, 40); g.lineTo(38, 40); g.lineTo(42, 58); g.closePath(); g.fill();
    g.fillStyle = grad(g, 0, 32, 0, 46, '#8a847c', '#3a3632'); g.beginPath(); g.ellipse(32, 38, 20, 8, 0, 0, Math.PI); g.fill();
    g.fillStyle = '#2a2624'; g.beginPath(); g.ellipse(32, 38, 20, 5, 0, 0, TAU); g.fill();
    noShadow(g);
    g.fillStyle = '#ff6a20'; for (const x of [22, 30, 38]) { g.beginPath(); g.arc(x + 2, 37, 3, 0, TAU); g.fill(); }
    g.shadowColor = '#ffb040'; g.shadowBlur = 18;
    g.fillStyle = '#ff8a20'; g.beginPath(); g.moveTo(32, 6); g.quadraticCurveTo(50, 24, 42, 36); g.lineTo(22, 36); g.quadraticCurveTo(14, 24, 32, 6); g.fill();
    g.fillStyle = '#ffe28a'; g.beginPath(); g.moveTo(32, 16); g.quadraticCurveTo(40, 28, 36, 35); g.lineTo(28, 35); g.quadraticCurveTo(24, 28, 32, 16); g.fill();
  });
  draw('b_bell', (g) => {
    shadow(g);
    g.fillStyle = '#5a3a1c'; g.fillRect(14, 8, 36, 5); g.fillRect(16, 8, 4, 48); g.fillRect(44, 8, 4, 48);
    g.fillStyle = grad(g, 22, 0, 42, 0, '#f2d070', '#8a6010');
    g.beginPath(); g.moveTo(32, 14); g.quadraticCurveTo(22, 16, 22, 30); g.quadraticCurveTo(22, 40, 18, 44); g.lineTo(46, 44); g.quadraticCurveTo(42, 40, 42, 30); g.quadraticCurveTo(42, 16, 32, 14); g.fill();
    noShadow(g);
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(25, 20, 3, 18);
    g.fillStyle = '#6a4a10'; g.beginPath(); g.arc(32, 47, 3.5, 0, TAU); g.fill();
  });
  draw('b_ward', (g) => {
    shadow(g);
    // bones lashed into a sign, with a skull on top
    g.strokeStyle = '#d8ccb0'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(32, 58); g.lineTo(32, 22); g.moveTo(16, 44); g.lineTo(48, 26); g.moveTo(16, 26); g.lineTo(48, 44); g.stroke();
    noShadow(g);
    g.fillStyle = grad(g, 0, 6, 0, 28, '#f0e6d0', '#9c907a'); g.beginPath(); g.ellipse(32, 17, 9, 10, 0, 0, TAU); g.fill();
    g.fillStyle = '#1a1310'; g.beginPath(); g.ellipse(28.5, 17, 2.4, 3, 0, 0, TAU); g.ellipse(35.5, 17, 2.4, 3, 0, 0, TAU); g.fill();
    g.shadowColor = '#b08cff'; g.shadowBlur = 10; g.fillStyle = '#c8a8ff'; g.beginPath(); g.arc(28.5, 17, 1, 0, TAU); g.arc(35.5, 17, 1, 0, TAU); g.fill();
    g.strokeStyle = '#5a3a1c'; g.lineWidth = 2; noShadow(g); g.beginPath(); g.arc(32, 35, 4, 0, TAU); g.stroke();
  });
  draw('b_basin', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 0, 18, 0, 54, '#a29b92', '#4c4741'); g.beginPath(); g.ellipse(32, 36, 24, 18, 0, 0, TAU); g.fill();
    noShadow(g);
    g.fillStyle = '#2a2826'; g.beginPath(); g.ellipse(32, 34, 18, 12, 0, 0, TAU); g.fill();
    g.fillStyle = grad(g, 0, 26, 0, 44, 'rgba(110,190,230,0.95)', 'rgba(30,90,150,0.95)'); g.beginPath(); g.ellipse(32, 35, 15, 9, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(27, 32, 5, 1.6, -0.2, 0, TAU); g.fill();
  });
  draw('b_bed', (g) => {
    // seen from above: a wooden frame, a silk pillow and a pelt blanket
    shadow(g);
    g.fillStyle = grad(g, 12, 0, 52, 0, '#7a5230', '#4a2e14'); g.beginPath(); g.roundRect(13, 6, 38, 54, 4); g.fill();
    noShadow(g);
    g.fillStyle = '#d8d2c4'; g.beginPath(); g.roundRect(17, 10, 30, 46, 3); g.fill();
    g.fillStyle = grad(g, 0, 12, 0, 22, '#ffffff', '#b4bccc'); g.beginPath(); g.roundRect(20, 12, 24, 11, 5); g.fill();
    g.fillStyle = grad(g, 0, 26, 0, 56, '#a07850', '#5a3a22'); g.beginPath(); g.moveTo(16, 28); g.lineTo(48, 28); g.lineTo(49, 56); g.lineTo(15, 56); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(40,24,12,0.45)'; g.lineWidth = 1;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(20 + i * 5, 33 + (i % 2) * 6); g.lineTo(22 + i * 5, 38 + (i % 2) * 6); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(16, 28, 32, 2);
  });
  // an open-ended wrench lying across the icon: jaw at the top right, a ring at the bottom left
  const wrench = (a, b, glow) => (g) => {
    shadow(g);
    g.save(); g.translate(32, 32); g.rotate(-0.78);
    g.fillStyle = grad(g, -4, 0, 4, 0, a, b);
    g.beginPath(); g.roundRect(-3.5, -14, 7, 30, 2.5); g.fill();
    g.beginPath(); g.arc(0, 19, 7.5, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(-10, -26); g.quadraticCurveTo(-12, -14, 0, -12); g.quadraticCurveTo(12, -14, 10, -26); g.lineTo(5, -26); g.lineTo(4, -19); g.lineTo(-4, -19); g.lineTo(-5, -26); g.closePath(); g.fill();
    noShadow(g);
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(0, 19, 3.4, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(-2.5, -12, 1.6, 26);
    if (glow) { g.shadowColor = glow; g.shadowBlur = 10; g.strokeStyle = glow; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 12); g.stroke(); }
    g.restore();
  };
  draw('wrench', wrench('#9a8670', '#4a3a2c'));
  draw('ironwrench', wrench('#d0d8e0', '#56606c'));
  draw('masterwrench', wrench('#f4dc90', '#8a6420', '#fff0b0'));
  draw('b_fix', (g) => {
    // a cracked wall with a wrench across it
    shadow(g);
    g.fillStyle = grad(g, 0, 10, 0, 54, '#9a958e', '#55514c'); g.beginPath(); g.roundRect(8, 12, 48, 40, 3); g.fill();
    noShadow(g);
    g.strokeStyle = 'rgba(30,28,26,0.7)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(8, 25); g.lineTo(56, 25); g.moveTo(8, 38); g.lineTo(56, 38); g.moveTo(24, 12); g.lineTo(24, 25); g.moveTo(40, 25); g.lineTo(40, 38); g.moveTo(26, 38); g.lineTo(26, 52); g.stroke();
    g.strokeStyle = '#1a1816'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(44, 14); g.lineTo(38, 22); g.lineTo(42, 28); g.lineTo(36, 35); g.stroke();
    g.save(); g.translate(-4, 2); g.scale(1, 1); wrench('#d0d8e0', '#56606c')(g); g.restore();
  });
  draw('b_torch', (g) => {
    shadow(g);
    g.fillStyle = grad(g, 28, 0, 36, 0, '#8a5a30', '#4a2e14'); g.fillRect(29, 26, 6, 30);
    g.fillStyle = '#3a3a3a'; g.fillRect(27, 24, 10, 6);
    noShadow(g);
    g.shadowColor = '#ffb040'; g.shadowBlur = 16;
    g.fillStyle = '#ff8a20'; g.beginPath(); g.moveTo(32, 6); g.quadraticCurveTo(42, 18, 36, 25); g.lineTo(28, 25); g.quadraticCurveTo(22, 18, 32, 6); g.fill();
    g.fillStyle = '#ffe28a'; g.beginPath(); g.moveTo(32, 13); g.quadraticCurveTo(37, 20, 34, 24); g.lineTo(30, 24); g.quadraticCurveTo(27, 20, 32, 13); g.fill();
  });
  draw('b_trap', (g) => {
    shadow(g);
    g.strokeStyle = '#5a6068'; g.lineWidth = 3; g.beginPath(); g.arc(32, 34, 17, 0, TAU); g.stroke();
    noShadow(g);
    g.fillStyle = '#b8c0c8';
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; g.beginPath(); g.moveTo(32 + Math.cos(a) * 17, 34 + Math.sin(a) * 17); g.lineTo(32 + Math.cos(a + 0.2) * 9, 34 + Math.sin(a + 0.2) * 9); g.lineTo(32 + Math.cos(a + 0.35) * 17, 34 + Math.sin(a + 0.35) * 17); g.fill(); }
    g.fillStyle = '#6a3a20'; g.beginPath(); g.arc(32, 34, 5, 0, TAU); g.fill();
  });
}

// An item picture for the HTML panels: a small canvas that the game paints with its own icon drawing,
// so the panels need no image file and no image address. Tex.paint(root) paints every one inside root.
Tex.ico = (id, label = '') => `<canvas class="ico" width="64" height="64" data-ic="${id}"${label ? ` role="img" aria-label="${label}"` : ''}></canvas>`;
Tex.paint = (root) => {
  for (const c of root.querySelectorAll('canvas.ico[data-ic]')) {
    if (c.dataset.done === c.dataset.ic) continue;
    const g = c.getContext('2d'), pic = Tex.icon[c.dataset.ic];
    g.clearRect(0, 0, c.width, c.height);
    if (pic) g.drawImage(pic, 0, 0, c.width, c.height);
    c.dataset.done = c.dataset.ic;
  }
};

// ===== js/world.js =====
'use strict';
// ---------- the cave: tiles, generation, raycasting, collision, pathfinding ----------
class World {
  constructor(w, h) {
    this.w = w; this.h = h;
    const N = w * h;
    this.t = new Uint8Array(N);
    this.hp = new Float32Array(N);
    this.maxhp = new Float32Array(N);
    this.v = new Uint8Array(N);          // texture variant
    this.explored = new Uint8Array(N);
    this.rf = new Uint8Array(N);         // how many times a wall was reinforced with a wrench
    this.version = 0;                    // bumps on any tile change (lights re-cast)
    this.onChange = null;
    for (let i = 0; i < N; i++) this.v[i] = (Math.random() * VARIANTS) | 0;
  }
  inb(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.t[y * this.w + x] : T.BEDROCK; }
  solid(x, y) { return TD[this.get(x, y)].solid; }
  opaque(x, y) { const d = TD[this.get(x, y)]; return d.solid && !d.clear; }
  setTile(x, y, t, hpMult = 1) {
    if (!this.inb(x, y)) return;
    const i = y * this.w + x;
    this.t[i] = t;
    this.hp[i] = this.maxhp[i] = (TD[t].hp || 0) * hpMult;
    this.rf[i] = 0;
    this.version++;
    if (this.onChange) this.onChange(x, y, i);
  }
  tileAt(px, py) { return this.get(Math.floor(px / TILE), Math.floor(py / TILE)); }

  // Grid DDA ray. Returns distance to the first opaque tile (or, with solidStops, the first solid one) or maxD.
  castRay(x, y, dx, dy, maxD, mark, solidStops = false) {
    let mx = Math.floor(x / TILE), my = Math.floor(y / TILE);
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
    const tdx = dx !== 0 ? Math.abs(TILE / dx) : Infinity, tdy = dy !== 0 ? Math.abs(TILE / dy) : Infinity;
    let tmx = dx > 0 ? ((mx + 1) * TILE - x) / dx : dx < 0 ? (x - mx * TILE) / -dx : Infinity;
    let tmy = dy > 0 ? ((my + 1) * TILE - y) / dy : dy < 0 ? (y - my * TILE) / -dy : Infinity;
    if (mark) mark(mx, my);
    let t = 0;
    for (let guard = 0; guard < 200; guard++) {
      if (tmx < tmy) { mx += sx; t = tmx; tmx += tdx; } else { my += sy; t = tmy; tmy += tdy; }
      if (t >= maxD) return maxD;
      if (mark) mark(mx, my);
      if (solidStops ? this.solid(mx, my) : this.opaque(mx, my)) return t;
    }
    return maxD;
  }
  los(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay);
    if (d < 1) return true;
    return this.castRay(ax, ay, (bx - ax) / d, (by - ay) / d, d) >= d - 0.5;
  }
  // like los, but see-through walls block it too: "could something walk this line?"
  passable(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay);
    if (d < 1) return true;
    return this.castRay(ax, ay, (bx - ax) / d, (by - ay) / d, d, null, true) >= d - 0.5;
  }

  // Circle vs tile grid. Pushes the circle out of solid tiles; slides around corners.
  // Something with passDoors (the player) walks through doors.
  moveCircle(e, dx, dy) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (e.r * 0.7)));
    let hit = false;
    for (let s = 0; s < steps; s++) {
      e.x += dx / steps; e.y += dy / steps;
      if (this.resolve(e)) hit = true;
    }
    return hit;
  }
  resolve(e) {
    const r = e.r;
    let hit = false;
    for (let it = 0; it < 3; it++) {
      let moved = false;
      const x0 = Math.floor((e.x - r) / TILE), x1 = Math.floor((e.x + r) / TILE);
      const y0 = Math.floor((e.y - r) / TILE), y1 = Math.floor((e.y + r) / TILE);
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        const td = TD[this.get(tx, ty)];
        if (!td.solid || (td.door && e.passDoors)) continue;
        const rx = tx * TILE, ry = ty * TILE;
        const cx = clamp(e.x, rx, rx + TILE), cy = clamp(e.y, ry, ry + TILE);
        let ddx = e.x - cx, ddy = e.y - cy;
        const d2 = ddx * ddx + ddy * ddy;
        if (d2 >= r * r) continue;
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2), push = r - d;
          e.x += (ddx / d) * push; e.y += (ddy / d) * push;
        } else {
          // centre inside the tile: push out the shortest way
          const l = e.x - rx, rt = rx + TILE - e.x, u = e.y - ry, dn = ry + TILE - e.y;
          const m = Math.min(l, rt, u, dn);
          if (m === l) e.x = rx - r; else if (m === rt) e.x = rx + TILE + r; else if (m === u) e.y = ry - r; else e.y = ry + TILE + r;
        }
        moved = hit = true;
      }
      if (!moved) break;
    }
    return hit;
  }
  circleHitsTile(cx, cy, r, tx, ty) {
    const rx = tx * TILE, ry = ty * TILE;
    const px = clamp(cx, rx, rx + TILE), py = clamp(cy, ry, ry + TILE);
    return (cx - px) ** 2 + (cy - py) ** 2 < r * r;
  }
}

// Pathfinder: a "flow field" of the cost to reach a target from each tile. Walls cost the time it takes to smash them,
// so the monster weighs tunnelling straight through rock against walking round by the corridors.
// Given a seeker tile (stopAt) it runs as A*, searching from the target toward the seeker, and stops soon after
// reaching it, so only the tiles around the best route are settled.
class FlowField {
  constructor(world) {
    this.world = world;
    const N = world.w * world.h;
    this.cost = new Float64Array(N);
    this.done = new Uint8Array(N);
    this.hi = new Int32Array(N * 8);
    this.hc = new Float64Array(N * 8);
    this.target = -1;
  }
  // maxCost: stop once everything that close is settled (further tiles stay Infinity)
  compute(tx, ty, tileCost, stopAt = -1, maxCost = Infinity) {
    const w = this.world, W = w.w, H = w.h, cost = this.cost, hi = this.hi, hc = this.hc;
    cost.fill(Infinity);
    const done = this.done; done.fill(0);
    let n = 0;
    const push = (i, c) => {
      let k = n++;
      while (k > 0) { const p = (k - 1) >> 1; if (hc[p] <= c) break; hi[k] = hi[p]; hc[k] = hc[p]; k = p; }
      hi[k] = i; hc[k] = c;
    };
    const pop = () => {
      const top = hi[0];
      n--;
      if (n > 0) {
        const li = hi[n], lc = hc[n];
        let k = 0;
        for (;;) {
          let c = 2 * k + 1;
          if (c >= n) break;
          if (c + 1 < n && hc[c + 1] < hc[c]) c++;
          if (hc[c] >= lc) break;
          hi[k] = hi[c]; hc[k] = hc[c]; k = c;
        }
        hi[k] = li; hc[k] = lc;
      }
      return top;
    };
    tx = clamp(tx, 0, W - 1); ty = clamp(ty, 0, H - 1);
    const start = ty * W + tx;
    this.target = start;
    // octile distance to the seeker: never more than the true cost, since every step costs at least 1 per tile
    const gx = stopAt >= 0 ? stopAt % W : 0, gy = stopAt >= 0 ? (stopAt / W) | 0 : 0;
    const h = stopAt < 0 ? () => 0 : (i) => {
      const ax = Math.abs(i % W - gx), ay = Math.abs(((i / W) | 0) - gy);
      return ax > ay ? ax + 0.4142 * ay : ay + 0.4142 * ax;
    };
    cost[start] = 0; push(start, h(start));
    const tt = w.t;
    let limit = Infinity;
    this.settled = 0;
    while (n > 0) {
      const f0 = hc[0];
      if (f0 > limit || f0 > maxCost) break;
      const i = pop();
      if (done[i]) continue;
      const c0 = cost[i];
      if (f0 > c0 + h(i) + 1e-9) continue; // stale heap entry
      done[i] = 1; this.settled++;
      if (i === stopAt) limit = f0 + 30; // settle the seeker's neighbours too
      const step = tileCost(i);           // cost of stepping INTO tile i
      if (step === Infinity) continue;
      const x = i % W, y = (i / W) | 0;
      const iSolid = TD[tt[i]].solid;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        let m = 1;
        if (dx && dy) {
          if (iSolid || TD[tt[j]].solid || TD[tt[y * W + nx]].solid || TD[tt[ny * W + x]].solid) continue;
          m = 1.4142;
        }
        const nc = c0 + step * m;
        if (nc < cost[j]) { cost[j] = nc; if (n < hi.length) push(j, nc + h(j)); }
      }
    }
  }
}

// ---------- cave generation ----------
function generateCave(seed, size = CAVE_SIZE) {
  const rng = makeRng(seed), nz = makeNoise(rng);
  const W = size, H = size, w = new World(W, H);
  const AREA = (W * H) / (150 * 150); // counts below were tuned for a 150x150 cave
  w.t.fill(T.STONE);
  const M = 4;
  const setF = (x, y) => { if (x >= M && y >= M && x < W - M && y < H - M) w.t[y * W + x] = T.FLOOR; };
  const isF = (x, y) => w.t[y * W + x] === T.FLOOR;

  // caverns
  const rooms = [];
  for (let tries = 0; rooms.length < Math.round(30 * AREA) && tries < 6000 * AREA; tries++) {
    const r = rng() < 0.16 ? 6 + rng() * 4 : 2.8 + rng() * 3.4;
    const x = 9 + r + rng() * (W - 18 - 2 * r), y = 9 + r + rng() * (H - 18 - 2 * r);
    if (rooms.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 10)) continue;
    rooms.push({ x, y, r });
  }
  for (const rm of rooms) {
    const R = Math.ceil(rm.r * 1.6) + 1;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const gx = Math.round(rm.x + dx), gy = Math.round(rm.y + dy);
      const n = nz.fbm(gx * 0.17, gy * 0.17, 3);
      if (Math.hypot(dx, dy) < rm.r * (0.6 + 0.8 * n)) setF(gx, gy);
    }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) setF(Math.round(rm.x) + dx, Math.round(rm.y) + dy);
  }
  // ragged cavern edges and the odd rock pillar to hide behind
  for (const rm of rooms) {
    const R = Math.ceil(rm.r * 1.5) + 2;
    for (let pass = 0; pass < 2; pass++) {
      const add = [];
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const gx = Math.round(rm.x + dx), gy = Math.round(rm.y + dy);
        if (gx < M + 1 || gy < M + 1 || gx >= W - M - 1 || gy >= H - M - 1 || isF(gx, gy)) continue;
        let c = 0;
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (isF(gx + ox, gy + oy)) c++;
        if (c >= 4 && rng() < 0.5) add.push([gx, gy]);
      }
      for (const [gx, gy] of add) setF(gx, gy);
    }
    if (rm.r > 3.5) for (let k = 0; k < Math.floor(rm.r / 1.6); k++) {
      const a = rng() * TAU, d = 1.8 + rng() * rm.r * 0.8;
      const gx = Math.round(rm.x + Math.cos(a) * d), gy = Math.round(rm.y + Math.sin(a) * d);
      let open = true;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (!isF(gx + ox, gy + oy)) open = false;
      if (open) w.t[gy * W + gx] = T.STONE;
    }
  }

  // long winding corridors: minimum spanning tree + extra loops
  const edges = [], inTree = new Set([0]);
  while (inTree.size < rooms.length) {
    let best = null, bd = Infinity;
    for (const a of inTree) for (let b = 0; b < rooms.length; b++) {
      if (inTree.has(b)) continue;
      const d = Math.hypot(rooms[a].x - rooms[b].x, rooms[a].y - rooms[b].y);
      if (d < bd) { bd = d; best = [a, b]; }
    }
    edges.push(best); inTree.add(best[1]);
  }
  for (let a = 0; a < rooms.length; a++) {
    if (rng() > 0.45) continue;
    const near = rooms.map((r, i) => [i, Math.hypot(r.x - rooms[a].x, r.y - rooms[a].y)]).filter((e) => e[0] !== a).sort((p, q) => p[1] - q[1]).slice(0, 4);
    const b = near[Math.floor(rng() * near.length)][0];
    if (!edges.some((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a))) edges.push([a, b]);
  }
  const walk = (p, q, wide) => {
    let x = Math.round(p.x), y = Math.round(p.y);
    const tx = Math.round(q.x), ty = Math.round(q.y);
    let run = 0, axisX = true;
    for (let s = 0; s < 3000 && (x !== tx || y !== ty); s++) {
      const dx = tx - x, dy = ty - y;
      if (run <= 0 || (axisX && dx === 0) || (!axisX && dy === 0)) {
        axisX = dx === 0 ? false : dy === 0 ? true : rng() < Math.abs(dx) / (Math.abs(dx) + Math.abs(dy));
        run = 2 + Math.floor(rng() * 8);
      }
      if (rng() < 0.06) { // small jog sideways
        const j = rng() < 0.5 ? 1 : -1, len = 1 + Math.floor(rng() * 2);
        for (let k = 0; k < len; k++) { if (axisX) y = clamp(y + j, M, H - M - 1); else x = clamp(x + j, M, W - M - 1); setF(x, y); if (wide) setF(x + 1, y + 1); }
      }
      if (axisX) x += Math.sign(dx); else y += Math.sign(dy);
      run--;
      setF(x, y);
      if (wide) { setF(x + 1, y); setF(x, y + 1); setF(x + 1, y + 1); }
    }
  };
  for (const [a, b] of edges) {
    const A = rooms[a], B = rooms[b], len = Math.hypot(B.x - A.x, B.y - A.y);
    const pts = [A];
    const nWay = len > 22 ? 2 : 1;
    for (let k = 1; k <= nWay; k++) {
      const t = k / (nWay + 1), off = (rng() - 0.5) * len * 0.7;
      pts.push({ x: clamp(A.x + (B.x - A.x) * t + (-(B.y - A.y) / len) * off, M + 2, W - M - 3), y: clamp(A.y + (B.y - A.y) * t + ((B.x - A.x) / len) * off, M + 2, H - M - 3) });
    }
    pts.push(B);
    const wide = rng() < 0.22;
    for (let k = 0; k < pts.length - 1; k++) walk(pts[k], pts[k + 1], wide);
  }

  // dead-end side tunnels
  const deadEnds = [];
  const floors = () => { const f = []; for (let y = M; y < H - M; y++) for (let x = M; x < W - M; x++) if (isF(x, y)) f.push([x, y]); return f; };
  let fl = floors();
  for (let k = 0; k < Math.round(28 * AREA); k++) {
    let [x, y] = fl[Math.floor(rng() * fl.length)];
    let dir = Math.floor(rng() * 4);
    const len = 8 + Math.floor(rng() * 20);
    let carved = 0;
    for (let s = 0; s < len; s++) {
      if (rng() < 0.18) dir = (dir + (rng() < 0.5 ? 1 : 3)) % 4;
      const nx = x + [1, 0, -1, 0][dir], ny = y + [0, 1, 0, -1][dir];
      if (nx < M + 1 || ny < M + 1 || nx >= W - M - 1 || ny >= H - M - 1) break;
      x = nx; y = ny;
      if (!isF(x, y)) carved++;
      setF(x, y);
    }
    if (carved > 5) {
      deadEnds.push({ x, y });
      if (rng() < 0.4) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (rng() < 0.75) setF(x + dx, y + dy);
    }
  }

  // spawn = room nearest the centre
  rooms.sort((a, b) => Math.hypot(a.x - W / 2, a.y - H / 2) - Math.hypot(b.x - W / 2, b.y - H / 2));
  const sp = rooms[0];
  const spx = Math.round(sp.x), spy = Math.round(sp.y);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) setF(spx + dx, spy + dy);

  // rock types
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) { w.t[i] = T.BEDROCK; continue; }
    if (w.t[i] === T.FLOOR) continue;
    const n = nz.fbm(x * 0.06 + 100, y * 0.06, 3);
    let t = n < 0.4 ? T.DIRT : n > 0.6 ? T.GRANITE : T.STONE;
    const dSp = Math.hypot(x - spx, y - spy);
    if (dSp > 8 && nz.fbm(x * 0.15 + 900, y * 0.15 + 200, 2) > 0.72 && rng() < 0.65) t = T.COAL;
    if (dSp > 10 && nz.fbm(x * 0.17 + 2100, y * 0.17 + 1300, 2) > 0.72 && rng() < 0.6) t = T.COPPER;
    if (dSp > 12 && nz.fbm(x * 0.16 + 300, y * 0.16 + 300, 2) > 0.7 && rng() < 0.6) t = T.IRON;
    if (dSp > 45 && nz.fbm(x * 0.19 + 2700, y * 0.19 + 400, 2) > 0.75 && rng() < 0.55) t = T.AMBER;
    if (dSp > 38 && nz.fbm(x * 0.2 + 1200, y * 0.2 + 700, 2) > 0.74 && rng() < 0.55) t = T.GOLD;
    if (dSp > 30 && nz.fbm(x * 0.13 + 600, y * 0.13 + 50, 2) > 0.7 && rng() < 0.7) t = T.CRYSTAL;
    if (dSp > 65 && n > 0.52 && nz.fbm(x * 0.11 + 1500, y * 0.11 + 900, 2) > 0.66 && rng() < 0.75) t = T.OBSIDIAN;
    w.t[i] = t;
  }

  // shallow pools
  for (const rm of rooms) {
    if (rm === sp || rm.r < 3.8 || rng() > 0.45) continue;
    const cx = rm.x + (rng() - 0.5) * rm.r * 0.6, cy = rm.y + (rng() - 0.5) * rm.r * 0.6, pr = rm.r * (0.35 + rng() * 0.2);
    for (let dy = -Math.ceil(pr) - 1; dy <= pr + 1; dy++) for (let dx = -Math.ceil(pr) - 1; dx <= pr + 1; dx++) {
      const gx = Math.round(cx + dx), gy = Math.round(cy + dy);
      if (Math.hypot(dx, dy) < pr * (0.8 + 0.4 * nz.n(gx * 0.5, gy * 0.5)) && w.t[gy * W + gx] === T.FLOOR) w.t[gy * W + gx] = T.WATER;
    }
  }
  // old mine timber along corridors
  const natural = (x, y) => { const t = w.get(x, y); return t === T.DIRT || t === T.STONE || t === T.GRANITE; };
  for (let y = M; y < H - M; y++) for (let x = M; x < W - M; x++) {
    if (!isF(x, y) || rng() > 0.05) continue;
    if (isF(x - 1, y) && isF(x + 1, y) && natural(x, y - 1) && natural(x, y + 1)) { w.t[(y - 1) * W + x] = T.TIMBER; w.t[(y + 1) * W + x] = T.TIMBER; }
    else if (isF(x, y - 1) && isF(x, y + 1) && natural(x - 1, y) && natural(x + 1, y)) { w.t[y * W + x - 1] = T.TIMBER; w.t[y * W + x + 1] = T.TIMBER; }
  }
  // crates in caverns and dead ends (never in corridors, so they never block the way)
  const openAround = (x, y) => { let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (w.t[(y + dy) * W + x + dx] === T.FLOOR) c++; return c; };
  for (const rm of rooms) {
    if (rm === sp) continue;
    const n = Math.floor(rng() * 3);
    for (let k = 0, tries = 0; k < n && tries < 30; tries++) {
      const a = rng() * TAU, d = rng() * rm.r;
      const x = Math.round(rm.x + Math.cos(a) * d), y = Math.round(rm.y + Math.sin(a) * d);
      if (w.t[y * W + x] === T.FLOOR && openAround(x, y) === 9) { w.t[y * W + x] = T.CRATE; k++; }
    }
  }

  // finalize hp
  for (let i = 0; i < W * H; i++) w.hp[i] = w.maxhp[i] = TD[w.t[i]].hp || 0;

  // walking distance from spawn, used to place better loot further away
  const bfs = new Int32Array(W * H).fill(-1);
  const q = [spy * W + spx]; bfs[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const j = (y + dy) * W + x + dx;
      if (bfs[j] < 0 && !TD[w.t[j]].solid) { bfs[j] = bfs[i] + 1; q.push(j); }
    }
  }
  const nearestOpen = (x, y) => {
    x = Math.round(x); y = Math.round(y);
    for (let r = 0; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const j = (y + dy) * W + x + dx;
      if (w.inb(x + dx, y + dy) && w.t[j] === T.FLOOR && bfs[j] >= 0) return { x: x + dx, y: y + dy, d: bfs[j] };
    }
    return null;
  };
  const roomInfo = rooms.map((r) => { const o = nearestOpen(r.x, r.y); return o ? { ...r, cx: o.x, cy: o.y, d: o.d } : null; }).filter(Boolean);
  roomInfo.sort((a, b) => a.d - b.d);
  const dead = deadEnds.map((e) => { const j = e.y * W + e.x; return bfs[j] >= 0 ? { ...e, d: bfs[j] } : null; }).filter(Boolean);
  const open = [];
  for (let i = 0; i < W * H; i++) if (bfs[i] >= 0 && w.t[i] === T.FLOOR) open.push(i);

  // the cave man's camp: a cavern about a minute's walk from the start, cleared into a round open space
  let camp = null, cbest = Infinity;
  for (const r of roomInfo) {
    if (r.d < 30 || r.cx < 14 || r.cy < 14 || r.cx > W - 14 || r.cy > H - 14) continue;
    const s = Math.abs(r.d - 55) - r.r * 2;
    if (s < cbest) { cbest = s; camp = r; }
  }
  if (camp) {
    camp.camp = true;
    const R = CAMP.r + 0.6;
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
      const x = camp.cx + dx, y = camp.cy + dy, j = y * W + x;
      if (Math.hypot(dx, dy) >= R || x < M || y < M || x >= W - M || y >= H - M) continue;
      w.t[j] = T.FLOOR; w.hp[j] = w.maxhp[j] = 0;
      if (bfs[j] < 0) bfs[j] = camp.d + Math.round(Math.hypot(dx, dy));
    }
    camp = { x: camp.cx, y: camp.cy, d: camp.d };
  }
  return { world: w, spawn: { x: spx, y: spy }, rooms: roomInfo, deadEnds: dead, bfs, open, rng, camp };
}

// ===== js/fx.js =====
'use strict';
// ---------- particles, floating text and dynamic lighting ----------
class Particles {
  constructor() { this.a = []; this.max = 1500; }
  add(o) {
    if (this.a.length >= this.max) return;
    this.a.push({
      x: o.x, y: o.y, z: o.z || 0, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0,
      g: o.g || 0, drag: o.drag ?? 2, life: o.life || 1, t: 0,
      size: o.size || 2, size2: o.size2 ?? o.size ?? 2, col: o.col || '#888',
      glow: !!o.glow, shape: o.shape || 'c', bounce: o.bounce || 0, alpha: o.alpha ?? 1,
      fadeIn: o.fadeIn || 0, decal: o.decal || null, rot: o.rot || 0, vr: o.vr || 0, solidKill: !!o.solidKill,
    });
  }
  burst(n, f) { for (let i = 0; i < n; i++) this.add(f(i)); }
  update(dt, world, game) {
    const a = this.a;
    for (let i = a.length - 1; i >= 0; i--) {
      const p = a[i];
      p.t += dt;
      if (p.t >= p.life) {
        if (p.decal) game.addDecal(p.decal, p.x, p.y, p.size * 2.2, Math.random() * TAU, 0.8);
        a[i] = a[a.length - 1]; a.pop(); continue;
      }
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy *= k;
      const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
      if ((p.vx || p.vy) && world.solid(Math.floor(nx / TILE), Math.floor(ny / TILE))) {
        if (p.solidKill) { p.t = p.life; continue; }
        if (world.solid(Math.floor(nx / TILE), Math.floor(p.y / TILE))) p.vx *= -0.35; else p.x = nx;
        if (world.solid(Math.floor(p.x / TILE), Math.floor(ny / TILE))) p.vy *= -0.35; else p.y = ny;
      } else { p.x = nx; p.y = ny; }
      if (p.g) {
        p.vz -= p.g * dt; p.z += p.vz * dt;
        if (p.z < 0) {
          p.z = 0;
          if (p.bounce && Math.abs(p.vz) > 25) { p.vz = -p.vz * p.bounce; p.vx *= 0.55; p.vy *= 0.55; }
          else { p.vz = 0; p.vx *= 0.3; p.vy *= 0.3; }
        }
      }
      p.rot += p.vr * dt;
    }
  }
  draw(ctx, glow, view) {
    const a = this.a;
    if (glow) ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < a.length; i++) {
      const p = a[i];
      if (p.glow !== glow) continue;
      if (p.x < view.x0 || p.x > view.x1 || p.y < view.y0 || p.y > view.y1) continue;
      const k = p.t / p.life;
      let al = p.alpha * (1 - k);
      if (p.fadeIn && p.t < p.fadeIn) al *= p.t / p.fadeIn;
      if (al <= 0.01) continue;
      const s = p.size + (p.size2 - p.size) * k;
      const y = p.y - p.z;
      if (p.z > 2 && !glow) { ctx.globalAlpha = al * 0.35; ctx.fillStyle = '#000'; ctx.fillRect(p.x - s / 2, p.y - s / 4, s, s / 2); }
      ctx.globalAlpha = al;
      ctx.fillStyle = p.col;
      switch (p.shape) {
        case 's': ctx.save(); ctx.translate(p.x, y); ctx.rotate(p.rot); ctx.fillRect(-s / 2, -s / 2, s, s * 0.75); ctx.restore(); break;
        case 'l': {
          const sp = Math.hypot(p.vx, p.vy) || 1, L = Math.min(10, sp * 0.03 + 1);
          ctx.strokeStyle = p.col; ctx.lineWidth = s;
          ctx.beginPath(); ctx.moveTo(p.x, y); ctx.lineTo(p.x - (p.vx / sp) * L, y - (p.vy / sp) * L); ctx.stroke();
          break;
        }
        case 'r': ctx.strokeStyle = p.col; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, y, s, 0, TAU); ctx.stroke(); break;
        default:
          if (s < 2.2) ctx.fillRect(p.x - s / 2, y - s / 2, s, s);
          else { ctx.beginPath(); ctx.arc(p.x, y, s / 2, 0, TAU); ctx.fill(); }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}

// Visibility polygon for a light: rays against the tile grid, pushed slightly into walls so wall faces get lit.
function lightPath(world, L, mark) {
  const pts = [];
  const pen = L.pen ?? 12;
  if (L.cone) {
    pts.push(L.x, L.y);
    const a0 = L.dir - L.spread, a1 = L.dir + L.spread, n = L.rays;
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, dx = Math.cos(a), dy = Math.sin(a);
      let d = world.castRay(L.x, L.y, dx, dy, L.r, mark);
      if (d < L.r) d = Math.min(L.r, d + pen);
      pts.push(L.x + dx * d, L.y + dy * d);
    }
  } else {
    const n = L.rays;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, dx = Math.cos(a), dy = Math.sin(a);
      let d = world.castRay(L.x, L.y, dx, dy, L.r, mark);
      if (d < L.r) d = Math.min(L.r, d + pen);
      pts.push(L.x + dx * d, L.y + dy * d);
    }
  }
  const p = new Path2D();
  p.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]);
  p.closePath();
  return p;
}

class Lighting {
  constructor() { this.c = mkCan(2, 2); this.g = this.c.getContext('2d'); this.res = 0.5; }
  resize(W, H) {
    this.res = Math.min(0.5, 760 / Math.max(W, H));
    this.c.width = Math.max(2, Math.ceil(W * this.res));
    this.c.height = Math.max(2, Math.ceil(H * this.res));
  }
  // lights: {x,y,r,i (0..1 strength), path (Path2D or null), col:[r,g,b], ci (colour strength)}
  render(ctx, W, H, cam, lights, dark) {
    const g = this.g, s = this.res, z = cam.z;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = dark;
    g.fillRect(0, 0, this.c.width, this.c.height);
    g.setTransform(z * s, 0, 0, z * s, (W / 2 - cam.x * z) * s, (H / 2 - cam.y * z) * s);
    g.globalCompositeOperation = 'destination-out';
    for (const L of lights) {
      const gr = g.createRadialGradient(L.x, L.y, L.r * (L.inner || 0), L.x, L.y, L.r);
      gr.addColorStop(0, `rgba(0,0,0,${L.i})`);
      gr.addColorStop(0.45, `rgba(0,0,0,${L.i * 0.7})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      if (L.path) g.fill(L.path);
      else { g.beginPath(); g.arc(L.x, L.y, L.r, 0, TAU); g.fill(); }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.c, 0, 0, W, H);
    // coloured bounce light
    ctx.setTransform(z, 0, 0, z, W / 2 - cam.x * z, H / 2 - cam.y * z);
    ctx.globalCompositeOperation = 'lighter';
    for (const L of lights) {
      if (!L.col || !L.ci) continue;
      const [r, gg, b] = L.col;
      const gr = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r * 0.9);
      gr.addColorStop(0, `rgba(${r},${gg},${b},${L.ci})`);
      gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
      ctx.fillStyle = gr;
      if (L.path) ctx.fill(L.path);
      else { ctx.beginPath(); ctx.arc(L.x, L.y, L.r, 0, TAU); ctx.fill(); }
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}

class FloatTexts {
  constructor() { this.a = []; }
  add(x, y, text, col = '#e8dccb') { this.a.push({ x, y, text, col, t: 0, life: 1.4 }); }
  update(dt) { for (let i = this.a.length - 1; i >= 0; i--) { const f = this.a[i]; f.t += dt; f.y -= 18 * dt; if (f.t > f.life) this.a.splice(i, 1); } }
  draw(ctx) {
    ctx.font = 'bold 9px "Trebuchet MS",sans-serif';
    ctx.textAlign = 'center';
    for (const f of this.a) {
      const al = 1 - f.t / f.life;
      ctx.globalAlpha = al;
      ctx.fillStyle = '#000'; ctx.fillText(f.text, f.x + 0.6, f.y + 0.6);
      ctx.fillStyle = f.col; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}

// ===== js/entities.js =====
'use strict';
// ---------- player and monster ----------
// `G` (the game) is defined in main.js. Entities read input through an `input` object so a
// networked player can later be driven by the same code with remote input.

class Player {
  constructor(x, y) {
    this.id = 'p1';
    this.x = x; this.y = y; this.r = 9.5; this.passDoors = true;
    this.vx = 0; this.vy = 0; this.kx = 0; this.ky = 0;
    this.face = -Math.PI / 2;
    this.hp = 100; this.hunger = 100; this.thirst = 100; this.stam = 100;
    this.exhausted = false; this.sprinting = false;
    this.inv = { wood: 6, stone: 3, flask: 1, flare: 1 };
    this.hammers = new Set(['mallet']); this.picks = new Set(['rustypick']); this.relics = new Set();
    this.hammer = 'mallet'; this.pick = 'rustypick';
    this.wrenches = new Set(); this.wrench = null; // the best wrench you own (none at first)
    this.stunT = 0; this.biteCd = 0; this.smashT = 0; // reverse mode: when you are the monster
    this.sel = 0;
    this.buildCd = 0; this.useCd = 0; this.bashCd = 0; this.drinkCd = 0; this.failCd = 0;
    this.mineIdx = -1; this.mineProg = 0;
    this.swing = 0; this.swingTool = 'hammer';
    this.walk = 0; this.stepD = 0; this.invuln = 0; this.hurtT = 0; this.lastHurt = -99;
    this.buff = 0; this.alive = true; this.cause = '';
    // online: reviving a teammate, hitting one, being down; and climbing the rescue ladder
    this.reviveT = 0; this.hitCd = 0; this.downT = 0; this.selfRev = 0; this.killer = '';
    this.escaped = false; this.climbT = 0;
    this.warned = {};
    this.stats = { built: 0, mined: 0, found: 0 };
  }
  get H() { return ITEMS[this.hammer]; }
  get P() { return ITEMS[this.pick]; }
  get W() { return this.wrench ? ITEMS[this.wrench] : null; }
  count(id) { return this.inv[id] || 0; }
  canAfford(cost) { for (const k in cost) if (this.count(k) < cost[k]) return false; return true; }
  spend(cost) { for (const k in cost) this.inv[k] -= cost[k]; G.ui.dirty = true; }
  owns(id) { return this.hammers.has(id) || this.picks.has(id) || this.relics.has(id) || this.wrenches.has(id); }
  give(id, n = 1) {
    const it = ITEMS[id];
    if (it.kind === 'hammer') {
      this.hammers.add(id);
      if (HAMMER_ORDER.indexOf(id) > HAMMER_ORDER.indexOf(this.hammer)) this.hammer = id;
    } else if (it.kind === 'pick') {
      this.picks.add(id);
      if (PICK_ORDER.indexOf(id) > PICK_ORDER.indexOf(this.pick)) this.pick = id;
    } else if (it.kind === 'wrench') {
      this.wrenches.add(id);
      if (WRENCH_ORDER.indexOf(id) > WRENCH_ORDER.indexOf(this.wrench)) this.wrench = id;
    } else if (it.kind === 'relic') this.relics.add(id);
    else this.inv[id] = this.count(id) + n;
    G.ui.dirty = true;
  }
  // switch to the next hammer or pickaxe you own
  cycleTool(kind) {
    const order = kind === 'hammer' ? HAMMER_ORDER : PICK_ORDER, have = kind === 'hammer' ? this.hammers : this.picks;
    const list = order.filter((id) => have.has(id));
    if (list.length < 2) { G.toast(kind === 'hammer' ? 'You only have one hammer' : 'You only have one pickaxe', ''); return; }
    const next = list[(list.indexOf(this[kind]) + 1) % list.length];
    this[kind] = next;
    G.toast(`${ITEMS[next].name}: ${ITEMS[next].desc.charAt(0).toLowerCase() + ITEMS[next].desc.slice(1)}`, '');
    Sound.clink();
    G.ui.dirty = true;
  }

  update(dt, inp) {
    const w = G.world, M = G.mode;
    if (this.hunter) return this.huntUpdate(dt, inp);
    const ptx = Math.floor(this.x / TILE), pty = Math.floor(this.y / TILE);
    const onWater = w.get(ptx, pty) === T.WATER;
    let mx = inp.move.x, my = inp.move.y;
    let mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; mag = 1; }

    // ---- stamina / sprint ----
    if (this.exhausted && this.stam > 35) this.exhausted = false;
    this.sprinting = inp.sprint && mag > 0.2 && !this.exhausted && this.stam > 0;
    const starving = this.hunger <= 0 || this.thirst <= 0;
    let sp = this.sprinting ? 275 : 98;
    if (onWater) sp *= 0.62;
    if (G.inTar(this.x, this.y)) sp *= 0.5;
    if (starving) sp *= 0.85;
    if (this.hp < 25) sp *= 0.92;
    sp *= M.pSpeed || 1;

    const rate = mag > 0.05 ? 14 : 11;
    this.vx = damp(this.vx, mx * sp, rate, dt);
    this.vy = damp(this.vy, my * sp, rate, dt);
    this.kx = damp(this.kx, 0, 7, dt); this.ky = damp(this.ky, 0, 7, dt);
    w.moveCircle(this, (this.vx + this.kx) * dt, (this.vy + this.ky) * dt);

    // facing follows movement; when aiming with the mouse while acting, face the target
    let want = null;
    if (mag > 0.08) want = Math.atan2(my, mx);
    else if (inp.aim != null) want = inp.aim;
    if (G.target && G.target.mouse && (inp.buildHeld || inp.useHeld)) want = Math.atan2(G.target.cy - this.y, G.target.cx - this.x);
    if (want !== null) this.face += angDiff(this.face, want) * Math.min(1, dt * 16);

    const speed = Math.hypot(this.vx, this.vy);
    if (this.sprinting && speed > 40) {
      this.stam -= 15 * dt * (this.buff > 0 ? 0.55 : 1) * (this.relics.has('lung') ? 0.65 : 1);
      if (this.stam <= 0) { this.stam = 0; this.exhausted = true; G.toast('You are out of breath', 'warn'); }
    } else {
      this.stam = Math.min(100, this.stam + (speed < 20 ? 20 : 11) * dt * (this.buff > 0 ? 2 : 1));
    }
    if (this.exhausted) Sound.breath();
    if (this.buff > 0) this.buff -= dt;

    // ---- needs ----
    const sprintMul = (this.sprinting ? 1.7 : 1) * M.drain;
    this.hunger = Math.max(0, this.hunger - 0.38 * dt * sprintMul * (this.relics.has('satchel') ? 0.65 : 1));
    this.thirst = Math.max(0, this.thirst - 0.48 * dt * sprintMul * (this.relics.has('canteen') ? 0.65 : 1));
    // by the cave man's fire: safe from it, but you dry out fast (from full to dead in about a minute)
    const camp = G.inCamp(this.x, this.y);
    if (camp) {
      this.hunger = Math.max(0, this.hunger - CAMP.hunger * dt);
      this.thirst = Math.max(0, this.thirst - CAMP.thirst * dt);
      if (this.hunger <= 0 || this.thirst <= 0) this.hp -= CAMP.hurt * dt;
    }
    if (camp !== !!this.inCamp) {
      this.inCamp = camp;
      if (camp && G.time - (this.campMsgT || -99) > 20) {
        this.campMsgT = G.time;
        G.toast('The cave man\'s camp. It can\'t come in here, but the dry heat makes you hungry and thirsty fast.', 'gold');
      } else if (!camp) G.toast('You leave the firelight.', '');
      G.ui.dirty = true;
    }
    if (this.hunger <= 0) { this.hp -= 1.2 * dt; if (this.hp <= 0) this.die(camp ? 'camp' : 'starved'); }
    if (this.thirst <= 0) { this.hp -= 1.5 * dt; if (this.hp <= 0) this.die(camp ? 'camp' : 'thirst'); }
    if (camp && this.hp <= 0) this.die('camp');
    if (this.hunger > 50 && this.thirst > 50 && G.time - this.lastHurt > 5) this.hp = Math.min(100, this.hp + 0.6 * dt * (this.relics.has('locket') ? 2 : 1) * (G.hearthNear(this) ? 3 : 1));
    // resting by a campfire you built heals you faster, as long as you are not starving
    if (this.hunger > 25 && this.thirst > 25 && G.time - this.lastHurt > 2 && G.nearFire(this.x, this.y)) this.hp = Math.min(100, this.hp + 2.2 * dt);
    this.warn('hunger', this.hunger < 25, 'Your stomach is cramping. Eat something.');
    this.warn('thirst', this.thirst < 25, 'Your throat is dry. Find water.');
    this.warn('hp', this.hp < 30, 'You are badly hurt.');
    this.warn('campdry', camp && (this.hunger < 35 || this.thirst < 35), 'You are drying out by the fire. Leave the camp!');

    // ---- footsteps ----
    if (speed > 25) {
      this.walk += speed * dt * 0.075;
      this.stepD -= speed * dt;
      if (this.stepD <= 0) {
        this.stepD = this.sprinting ? 40 : 34;
        Sound.step(this.sprinting ? 0.3 : 0.13, 0, onWater);
        const back = this.face + Math.PI;
        G.fx.burst(this.sprinting ? 4 : 2, () => ({
          x: this.x + Math.cos(back) * 5 + rr(-3, 3), y: this.y + Math.sin(back) * 5 + rr(-3, 3),
          vx: Math.cos(back) * rr(5, 25) + rr(-10, 10), vy: Math.sin(back) * rr(5, 25) + rr(-10, 10),
          life: rr(0.5, 1.1), size: rr(2, 3.5), size2: rr(5, 8), col: onWater ? '#7fa8b8' : '#6a5e52', alpha: onWater ? 0.5 : 0.35, drag: 3,
        }));
        if (onWater) G.fx.add({ x: this.x, y: this.y, shape: 'r', size: 3, size2: 14, life: 0.9, col: '#9fd0e0', alpha: 0.5, drag: 0 });
        const loud = this.sprinting ? (this.relics.has('boots') ? 6 : 12) : 3.5 * mag;
        G.noise(this.x, this.y, loud);
      }
    } else this.walk = lerp(this.walk, Math.round(this.walk / Math.PI) * Math.PI, dt * 6);

    // ---- timers ----
    this.buildCd -= dt; this.useCd -= dt; this.bashCd -= dt; this.drinkCd -= dt; this.failCd -= dt; this.hitCd -= dt;
    this.invuln -= dt; this.hurtT -= dt;
    this.swing = Math.max(0, this.swing - dt * 3.6);

    // ---- actions ----
    const tg = G.target;
    if (inp.buildHeld && this.buildCd <= 0 && tg) this.tryBuild(tg, inp.buildPressed);
    if (inp.useHeld && tg) this.use(dt, tg);
    else { this.mineIdx = -1; this.mineProg = Math.max(0, this.mineProg - dt * 60); this.reviveT = 0; this.climbT = 0; this.reviving = null; }
  }

  // reverse mode: you are the monster, hunting the survivor (G.bot)
  huntUpdate(dt, inp) {
    const w = G.world, bot = G.bot, B = G.buffs;
    this.stunT -= dt; this.biteCd -= dt; this.failCd -= dt; this.smashT -= dt;
    let mx = inp.move.x, my = inp.move.y, mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; mag = 1; }
    if (this.stunT > 0) { mx = my = 0; mag = 0; }
    if (this.exhausted && this.stam > 35) this.exhausted = false;
    this.sprinting = inp.sprint && mag > 0.2 && !this.exhausted && this.stam > 0;
    let sp = this.sprinting ? HUNT.run : HUNT.walk;
    if (B.frenzy > 0) sp *= 1.4;
    if (w.tileAt(this.x, this.y) === T.WATER) sp *= 0.75;
    this.vx = damp(this.vx, mx * sp, 12, dt); this.vy = damp(this.vy, my * sp, 12, dt);
    this.kx = damp(this.kx, 0, 7, dt); this.ky = damp(this.ky, 0, 7, dt);
    w.moveCircle(this, (this.vx + this.kx) * dt, (this.vy + this.ky) * dt);
    let want = mag > 0.08 ? Math.atan2(my, mx) : inp.aim;
    if (G.target && G.target.mouse && inp.useHeld) want = Math.atan2(G.target.cy - this.y, G.target.cx - this.x);
    if (want != null) this.face += angDiff(this.face, want) * Math.min(1, dt * 14);
    const speed = Math.hypot(this.vx, this.vy);
    if (this.sprinting && speed > 40 && !(B.tireless > 0)) {
      this.stam -= 15 * dt;
      if (this.stam <= 0) { this.stam = 0; this.exhausted = true; }
    } else this.stam = Math.min(100, this.stam + (speed < 20 ? 22 : 13) * dt);
    // the body: legs, arms, jaw
    const body = G.hunterBody;
    body.x = this.x; body.y = this.y; body.face = this.face; body.vx = this.vx; body.vy = this.vy; body.prey = bot;
    body.state = this.sprinting ? 'hunt' : 'roam';
    body.stunT = this.stunT;
    body.mouth = Math.max(0, body.mouth - dt * 2.5);
    body.updateLegs(dt);
    // its spike traps catch you
    for (const tr of G.traps) if (tr.armed && dist(tr.x, tr.y, this.x, this.y) < 15) {
      tr.armed = false; this.stunT = 2.4;
      Sound.trap(0.6, 0); Sound.growl(0.5, 0); G.shake = Math.max(G.shake, 6);
      G.fx.burst(14, () => ({ x: tr.x, y: tr.y, vx: rr(-140, 140), vy: rr(-140, 140), life: rr(0.2, 0.5), size: 1.3, col: '#ffd27a', glow: true, shape: 'l', drag: 4 }));
      G.toast('A spike trap! You are stuck for a moment.', 'warn');
    }
    // bite it when you reach it
    if (bot && bot.alive && this.stunT <= 0 && this.biteCd <= 0 && dist(this.x, this.y, bot.x, bot.y) < this.r + bot.r + 8) {
      this.biteCd = 0.9; body.mouth = 1; body.swipe = Math.random() < 0.5 ? 0 : 1;
      Sound.bite(0.7, 0); G.shake = Math.max(G.shake, 6);
      bot.hurt(HUNT.bite, this.x, this.y);
      this.stats.bites = (this.stats.bites || 0) + 1;
    }
    // smash its walls: hold USE (F / right click / SMASH) at a wall it built
    if (inp.useHeld && G.target && this.stunT <= 0) {
      const { tx, ty } = G.target, t = w.get(tx, ty), d = TD[t], i = ty * w.w + tx;
      if (d.built || t === T.CRATE) {
        w.hp[i] -= HUNT.dps * (B.breaker > 0 ? 3 : 1) * dt;
        this.face = Math.atan2(ty * TILE + 16 - this.y, tx * TILE + 16 - this.x);
        body.breaking = i; body.lunge = Math.max(0, Math.sin(G.time * 11)) * 4;
        if (this.smashT <= 0) {
          this.smashT = 0.32; Sound.pound(0.5, 0); G.shake = Math.max(G.shake, 2);
          const cx = tx * TILE + 16, cy = ty * TILE + 16, a = Math.atan2(this.y - cy, this.x - cx);
          G.fx.burst(6, () => ({ x: cx + Math.cos(a) * 16, y: cy + Math.sin(a) * 16, vx: Math.cos(a) * rr(40, 140) + rr(-60, 60), vy: Math.sin(a) * rr(40, 140) + rr(-60, 60), vz: rr(40, 100), g: 300, bounce: 0.3, life: rr(0.6, 1.2), size: rr(2, 4), col: d.map, shape: 's', vr: rr(-8, 8), drag: 1.5 }));
        }
        if (w.hp[i] <= 0) { G.breakTile(tx, ty, 'hunter'); this.stats.smashed = (this.stats.smashed || 0) + 1; }
      } else {
        body.breaking = -1;
        if (d.solid && this.failCd <= 0) { this.failCd = 1.5; G.toast('Solid rock. You can only smash what it builds.', 'warn'); }
      }
    } else { body.breaking = -1; body.lunge = damp(body.lunge, 0, 10, dt); }
  }

  warn(key, cond, text) {
    if (cond && !this.warned[key]) { this.warned[key] = true; G.toast(text, 'warn'); }
    else if (!cond) this.warned[key] = false;
  }

  fail(msg, fresh) {
    if (fresh || this.failCd <= 0) { G.toast(msg, 'warn'); Sound.deny(); this.failCd = 1.2; }
    this.buildCd = 0.25;
  }

  tryBuild(tg, fresh) {
    const b = BUILDS[this.sel], w = G.world;
    const { tx, ty } = tg;
    if (b.fix) return this.tryFix(tg, fresh);
    if (G.campMask && G.campMask[ty * w.w + tx]) return this.fail('The cave man won\'t let you build in his camp', fresh);
    if (b.place === 'bed' && G.bed) {
      // aim at your own bed with the bed chosen: pack it up to build it somewhere else
      if (Math.floor(G.bed.x / TILE) === tx && Math.floor(G.bed.y / TILE) === ty) { if (fresh) G.packBed(); else this.buildCd = 0.3; return; }
      return this.fail('You already have a bed (it is on your map). Aim at it with the bed chosen to pack it up.', fresh);
    }
    if (this.H.tier < b.req) return this.fail(`${b.name} needs a stronger hammer`, fresh);
    if (!this.canAfford(b.cost)) return this.fail(`Not enough materials for a ${b.name.toLowerCase()}`, fresh);
    const t = w.get(tx, ty);
    if (TD[t].solid) return this.fail("Can't build there", fresh);
    if (G.objectAt(tx, ty)) return this.fail('Something is already there', fresh);
    const cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2;
    if (b.tile !== undefined) {
      if (t === T.WATER) return this.fail("Can't build in water", fresh);
      if (w.circleHitsTile(this.x, this.y, this.r + 1, tx, ty)) return this.fail('Step back first', fresh);
      for (const m of G.monsters) if (m.state !== 'dormant' && w.circleHitsTile(m.x, m.y, m.r, tx, ty)) return this.fail('It is in the way!', fresh);
      w.setTile(tx, ty, b.tile, this.H.hpMult);
      for (const pk of G.pickups) if (Math.floor(pk.x / TILE) === tx && Math.floor(pk.y / TILE) === ty) { pk.x = this.x; pk.y = this.y; }
      const mat = TD[b.tile].mat;
      Sound.build(mat);
      G.fx.burst(10, () => ({ x: cx + rr(-14, 14), y: cy + rr(-14, 14), vx: rr(-30, 30), vy: rr(-30, 30), life: rr(0.6, 1.2), size: rr(3, 5), size2: rr(8, 12), col: '#7a6e62', alpha: 0.35, drag: 2.5 }));
      if (mat === 'metal' || mat === 'crystal') G.fx.burst(12, () => ({ x: cx + rr(-10, 10), y: cy + rr(-10, 10), vx: rr(-120, 120), vy: rr(-120, 120), life: rr(0.2, 0.5), size: 1.3, col: mat === 'metal' ? '#ffd27a' : '#9ff4ff', glow: true, shape: 'l', drag: 4 }));
    } else if (b.place === 'torch' || b.place === 'lantern') {
      G.addTorch(cx, cy, b.place);
      Sound.build(b.place === 'lantern' ? 'metal' : 'wood');
      if (b.tip && !this.warned['tip_' + b.id]) { this.warned['tip_' + b.id] = true; G.toast(b.tip, ''); }
    } else {
      if (t === T.WATER) return this.fail(`Can't put a ${b.name.toLowerCase()} in water`, fresh);
      if (b.place === 'brazier' || b.place === 'campfire') { G.addTorch(cx, cy, b.place); Sound.build('stone'); Sound.flare(); }
      else if (b.place === 'trap') { G.traps.push({ x: cx, y: cy, armed: true }); Net.edit('p', cx, cy); Sound.build('metal'); }
      else if (b.place === 'bed') {
        G.placeBed(cx, cy);
        Sound.build('wood');
        G.toast(Input.isTouch ? 'Your bed is built and on your map. Tap it, or press USE beside it, to sleep.' : 'Your bed is built and on your map. Press F beside it to sleep.', 'gold');
      } else {
        G.addProp(b.place, cx, cy);
        Sound.build(b.place === 'bell' || b.place === 'chime' ? 'metal' : b.place === 'ward' ? 'wood' : b.place === 'tar' ? 'dirt' : 'stone');
        if (b.place === 'bell') Sound.bell(0.25, 0);
      }
      if (b.tip && !this.warned['tip_' + b.id]) { this.warned['tip_' + b.id] = true; G.toast(b.tip, ''); }
    }
    this.spend(b.cost);
    this.buildCd = this.H.cd;
    this.swing = 1; this.swingTool = 'hammer';
    this.stats.built++;
    G.shake = Math.max(G.shake, 1.5);
    G.noise(cx, cy, (this.H.quiet ? 4 : 12) * (this.relics.has('hushstone') ? 0.5 : 1));
    this.face = Math.atan2(cy - this.y, cx - this.x);
  }

  // the wrench: fix one of your walls, or when it is whole, make it tougher
  tryFix(tg, fresh) {
    const w = G.world, W = this.W, { tx, ty } = tg;
    if (!W) return this.fail('You need a wrench to fix walls. Look for one in the caves.', fresh);
    const t = w.get(tx, ty), d = TD[t], i = ty * w.w + tx;
    if (!d.built) return this.fail('Aim the wrench at one of your walls', fresh);
    const cx = tx * TILE + 16, cy = ty * TILE + 16;
    const turn = () => {
      this.buildCd = W.cd; this.swing = 1; this.swingTool = 'wrench';
      this.face = Math.atan2(cy - this.y, cx - this.x);
      Sound.wrench(); G.noise(cx, cy, 5);
      G.fx.burst(8, () => ({ x: cx + rr(-10, 10), y: cy + rr(-10, 10), vx: rr(-90, 90), vy: rr(-90, 90), life: rr(0.2, 0.45), size: 1.2, col: '#ffe0a0', glow: true, shape: 'l', drag: 4 }));
    };
    if (w.hp[i] < w.maxhp[i] - 0.5) {
      const was = w.hp[i];
      w.hp[i] = Math.min(w.maxhp[i], w.hp[i] + w.maxhp[i] * W.rep);
      turn();
      G.floats.add(cx, cy - 10, w.hp[i] >= w.maxhp[i] ? 'fixed' : `+${Math.round(((w.hp[i] - was) / w.maxhp[i]) * 100)}%`, '#bfe2ff');
      return;
    }
    if (!W.rf) return this.fail('This wall is fine. A better wrench could make it stronger.', fresh);
    if (w.rf[i] >= W.rf) return this.fail(w.rf[i] >= 3 ? 'This wall is as strong as it gets' : 'Your wrench can\'t make this wall any stronger', fresh);
    const cost = REINFORCE[t] || { stone: 2 };
    if (!this.canAfford(cost)) return this.fail(`Reinforcing it needs ${Object.entries(cost).map(([k, v]) => `${v} ${ITEMS[k].name.toLowerCase()}`).join(' + ')}`, fresh);
    this.spend(cost);
    w.rf[i]++; w.maxhp[i] *= 1.5; w.hp[i] = w.maxhp[i]; w.version++;
    turn(); Sound.build(d.mat);
    G.floats.add(cx, cy - 10, `reinforced ${'+'.repeat(w.rf[i])}`, '#ffd890');
    if (!this.warned.tip_rf) { this.warned.tip_rf = true; G.toast('Reinforced: the wall is 50% tougher. A good wrench can do it again.', ''); }
  }

  use(dt, tg) {
    const w = G.world;
    // online: hold USE beside a teammate who is down to get them back up
    const down = G.downFriendNear(this.x, this.y);
    if (down) {
      if (this.reviving !== down) { this.reviving = down; this.reviveT = 0; }
      this.reviveT += dt * (this.relics.has('rope') ? 2 : 1);
      this.face = Math.atan2(down.player.y - this.y, down.player.x - this.x);
      if (this.reviveT >= REVIVE.time) { this.reviveT = 0; this.reviving = null; G.reviveFriend(down); }
      return;
    }
    // the rescue ladder: hold USE on it to climb out
    const L = G.ladder;
    if (L && dist(L.x, L.y, this.x, this.y) < 30) {
      this.climbT += dt; this.face = -Math.PI / 2;
      if (this.climbT >= RESCUE.climb) G.escape();
      return;
    }
    // 0) squash a spider or bat that is on you
    for (const c of G.critters) {
      if (!c.dead && this.bashCd <= 0 && dist(this.x, this.y, c.x, c.y) < 40) { c.kill(); this.bashCd = 0.5; this.swing = 1; this.swingTool = 'hammer'; return; }
    }
    // 1) bash the monster with your hammer if it is right on you
    const m = G.nearestMonster(this.x, this.y);
    if (m && m.state !== 'dormant' && m.stunT <= 0 && this.bashCd <= 0 && dist(this.x, this.y, m.x, m.y) < 48) {
      m.stun(this.H.stun);
      if (this.H.heal) { this.hp = Math.min(100, this.hp + this.H.heal); G.floats.add(this.x, this.y - 16, `+${this.H.heal} health`, '#ffd890'); }
      const a = Math.atan2(m.y - this.y, m.x - this.x);
      m.vx += Math.cos(a) * 240; m.vy += Math.sin(a) * 240;
      if (Net.role === 'guest') Net.edit('z', G.monsters.indexOf(m), this.H.stun, Math.round(Math.cos(a) * 240), Math.round(Math.sin(a) * 240));
      this.bashCd = 4; this.swing = 1; this.swingTool = 'hammer';
      Sound.bash(); G.shake = Math.max(G.shake, 7);
      G.fx.burst(14, () => ({ x: m.x, y: m.y, vx: rr(-150, 150), vy: rr(-150, 150), life: rr(0.2, 0.5), size: 1.4, col: '#ffd27a', glow: true, shape: 'l', drag: 4 }));
      G.toast(`You smash it with the ${this.H.name.toLowerCase()}!`, '');
      G.noise(this.x, this.y, 10);
      return;
    }
    // online, with hitting switched on: bonk a teammate in front of you with your hammer
    if (this.hitCd <= 0 && Net.settings.pvp === 'on' && G.online()) {
      const f = G.friendInFront(this);
      if (f) { this.hitCd = PVP.cd; this.swing = 1; this.swingTool = 'hammer'; G.hitFriend(f); return; }
    }
    const { tx, ty } = tg;
    const t = w.get(tx, ty), d = TD[t];
    // 2) trade with the cave man, sleep in your bed
    if (G.nearKeeper()) { if (Input.usePressed) G.openShop(); return; }
    if (G.nearBed(tg)) { if (Input.usePressed) G.trySleep(); return; }
    // 3) drink
    if (t === T.WATER || w.tileAt(this.x, this.y) === T.WATER) {
      if (this.drinkCd <= 0) {
        this.thirst = Math.min(100, this.thirst + 12);
        this.drinkCd = 0.7;
        Sound.drink();
        G.floats.add(this.x, this.y - 14, '+12 thirst', '#7cc4ec');
        const sx = t === T.WATER ? tx * TILE + 16 : this.x, sy = t === T.WATER ? ty * TILE + 16 : this.y;
        G.fx.add({ x: sx, y: sy, shape: 'r', size: 2, size2: 16, life: 0.9, col: '#9fd0e0', alpha: 0.6, drag: 0 });
      }
      return;
    }
    if (!d.solid) { this.mineIdx = -1; return; }
    if (d.mine === Infinity) {
      if (this.useCd <= 0) { G.toast('Bedrock. Nothing can break it.', 'warn'); Sound.clink(); this.useCd = 0.8; this.swing = 1; this.swingTool = 'pick'; }
      return;
    }
    const P = this.P;
    const cx = tx * TILE + 16, cy = ty * TILE + 16;
    const toward = Math.atan2(this.y - cy, this.x - cx);
    const ex = cx + Math.cos(toward) * 15, ey = cy + Math.sin(toward) * 15;
    if (P.tier < d.tier) {
      if (this.useCd <= 0) {
        G.toast(`${d.name} is too hard for your ${P.name.toLowerCase()}`, 'warn');
        Sound.clink(); this.useCd = 0.7; this.swing = 1; this.swingTool = 'pick';
        G.fx.burst(8, () => ({ x: ex, y: ey, vx: rr(-110, 110), vy: rr(-110, 110), life: rr(0.15, 0.35), size: 1.2, col: '#ffe0a0', glow: true, shape: 'l', drag: 4 }));
      }
      return;
    }
    const idx = ty * w.w + tx;
    if (this.mineIdx !== idx) { this.mineIdx = idx; this.mineProg = 0; }
    this.mineProg += 50 * P.power * dt * (G.mode.pBreak || 1);
    if (this.useCd <= 0) {
      this.useCd = 0.3; this.swing = 1; this.swingTool = 'pick';
      Sound.mine(d.mat);
      const col = TD[t].map;
      G.fx.burst(5, () => ({ x: ex, y: ey, vx: Math.cos(toward) * rr(30, 110) + rr(-50, 50), vy: Math.sin(toward) * rr(30, 110) + rr(-50, 50), vz: rr(30, 90), g: 300, bounce: 0.3, life: rr(0.6, 1.2), size: rr(1.5, 3), col: col, shape: 's', vr: rr(-8, 8), drag: 1.5 }));
      G.fx.burst(3, () => ({ x: ex, y: ey, vx: rr(-20, 20), vy: rr(-20, 20), life: rr(0.6, 1.2), size: 3, size2: 10, col: '#776b5e', alpha: 0.3, drag: 2 }));
      if (d.mat === 'stone' || d.mat === 'metal' || d.mat === 'crystal') G.fx.burst(3, () => ({ x: ex, y: ey, vx: rr(-120, 120), vy: rr(-120, 120), life: rr(0.1, 0.3), size: 1, col: '#ffe9b0', glow: true, shape: 'l', drag: 4 }));
      G.noise(cx, cy, (P.silent ? 3 : 9) * (this.relics.has('hushstone') ? 0.5 : 1));
      G.shake = Math.max(G.shake, 0.8);
    }
    this.face = Math.atan2(cy - this.y, cx - this.x);
    if (this.mineProg >= d.mine) {
      G.breakTile(tx, ty, 'player');
      this.mineIdx = -1; this.mineProg = 0;
      this.stats.mined++;
      // the tunneler's pick goes on into the rock behind
      if (P.deep) {
        const ptx = Math.floor(this.x / TILE), pty = Math.floor(this.y / TILE);
        let sx = Math.sign(tx - ptx), sy = Math.sign(ty - pty);
        if (sx && sy) { if (Math.abs(Math.cos(this.face)) > Math.abs(Math.sin(this.face))) sy = 0; else sx = 0; }
        const nx = tx + sx, ny = ty + sy, d2 = TD[w.get(nx, ny)];
        if ((sx || sy) && d2.solid && d2.mine !== Infinity && d2.tier <= P.tier && !d2.loot) { G.breakTile(nx, ny, 'player'); this.stats.mined++; }
      }
    }
  }

  consume(id) {
    if (!this.alive || this.count(id) <= 0) return;
    const it = ITEMS[id];
    if (it.throw) { G.throwFlare(this); this.inv[id]--; G.ui.dirty = true; return; }
    if (it.hp && !it.hunger && this.hp >= 99) { G.toast('You are not hurt', ''); return; }
    if (it.hunger && !it.hp && this.hunger >= 99) { G.toast('You are not hungry', ''); return; }
    if (it.thirst > 0 && !it.hunger && !it.stamina && this.thirst >= 99) { G.toast('You are not thirsty', ''); return; }
    this.inv[id]--;
    const parts = [];
    if (it.hp) { this.hp = Math.min(100, this.hp + it.hp); parts.push(`+${it.hp} health`); Sound.heal(); }
    if (it.hunger) { this.hunger = clamp(this.hunger + it.hunger, 0, 100); parts.push(`+${it.hunger} food`); Sound.eat(); }
    if (it.thirst) { this.thirst = clamp(this.thirst + it.thirst, 0, 100); if (it.thirst > 0) { parts.push(`+${it.thirst} water`); Sound.drink(); } }
    if (it.stamina) { this.stam = 100; this.exhausted = false; this.buff = it.buff; parts.push('energy surge'); }
    if ((it.hunger > 0 || it.thirst > 0) && this.relics.has('amberheart') && this.hp < 100) { this.hp = Math.min(100, this.hp + 6); parts.push('+6 health'); }
    G.floats.add(this.x, this.y - 16, parts.join(', '), '#e8dccb');
    G.ui.dirty = true;
  }
  quickUse(kind) {
    const heal = this.hp < 40 ? ['medkit', 'salve', 'bandage'] : this.hp < 65 ? ['salve', 'bandage', 'medkit'] : ['bandage', 'salve', 'medkit'];
    const lists = { eat: ['glowcap', 'jerky', 'beans', 'stew'], drink: ['flask', 'energy'], heal, flare: ['flare'] };
    for (const id of lists[kind]) if (this.count(id) > 0) return this.consume(id);
    G.toast({ eat: 'No food', drink: 'Nothing to drink', heal: 'No bandages, salve or medkits', flare: 'No flares' }[kind], 'warn');
    Sound.deny();
  }

  hurt(dmg, sx, sy, cause, by) {
    if (!this.alive || this.invuln > 0) return;
    this.killer = by || '';
    if (G.sleep) G.wake(cause === 'monster' ? 'attack' : 'bite'); // woken by it
    // the saint's idol takes the killing blow instead of you, once
    if (this.hp - dmg <= 0 && this.relics.has('idol')) {
      this.relics.delete('idol');
      this.hp = 35; this.invuln = 2; this.lastHurt = G.time;
      const a = Math.atan2(this.y - sy, this.x - sx);
      this.kx += Math.cos(a) * 380; this.ky += Math.sin(a) * 380;
      for (const m of G.monsters) if (m.state !== 'dormant' && dist(m.x, m.y, this.x, this.y) < 5 * TILE) {
        m.stun(3); const b = Math.atan2(m.y - this.y, m.x - this.x); m.vx += Math.cos(b) * 420; m.vy += Math.sin(b) * 420;
      }
      Sound.saved(); Sound.bash();
      G.flash = 0.3; G.shake = Math.max(G.shake, 10);
      G.toast("The saint's idol crumbles to dust. You live.", 'gold');
      G.fx.burst(40, () => { const k = Math.random() * TAU, v = rr(60, 220); return { x: this.x, y: this.y, vx: Math.cos(k) * v, vy: Math.sin(k) * v, life: rr(0.6, 1.4), size: rr(1.4, 2.4), col: '#ffe9a0', glow: true, drag: 2.2 }; });
      G.ui.dirty = true;
      return;
    }
    this.hp -= dmg;
    this.lastHurt = G.time; this.invuln = 0.5; this.hurtT = 0.35;
    const a = Math.atan2(this.y - sy, this.x - sx);
    this.kx += Math.cos(a) * 300; this.ky += Math.sin(a) * 300;
    G.flash = 1; G.shake = Math.max(G.shake, 11);
    Sound.hurt();
    G.fx.burst(16, () => ({ x: this.x, y: this.y, vx: Math.cos(a) * rr(40, 170) + rr(-60, 60), vy: Math.sin(a) * rr(40, 170) + rr(-60, 60), vz: rr(20, 80), g: 260, life: rr(0.4, 0.8), size: rr(1.5, 3), col: '#2e2824', drag: 2, decal: Math.random() < 0.4 ? 'stain' : null }));
    if (this.hp <= 0) this.die(cause);
  }
  die(cause) {
    if (!this.alive) return;
    this.alive = false; this.hp = 0; this.cause = cause; this.vx = this.vy = 0; this.downT = 0;
    G.addDecal('stain', this.x, this.y, 40, Math.random() * TAU, 1);
    // together online you are only down: teammates can get you back up
    if (G.online()) G.fall(); else G.gameOver();
  }
  // everything but your tools and relics: what falls out of your pack when you go down
  takeLoot() {
    const out = {};
    for (const k in this.inv) if (this.inv[k] > 0) { out[k] = this.inv[k]; this.inv[k] = 0; }
    G.ui.dirty = true;
    return out;
  }

  // a player who is down: lying on their side, the lamp out
  drawDown(ctx) {
    const suit = this.suit || ['#4d5a3e', '#2c3424', '#3b4630'];
    ctx.save(); ctx.translate(this.x, this.y);
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(1.5, 3, 13, 7, 0, 0, TAU); ctx.fill();
    ctx.rotate(this.face + Math.PI / 2);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = suit[2]; ctx.beginPath(); ctx.ellipse(-6, 6, 4, 2.6, 0.6, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(6, -5, 4, 2.6, -0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = suit[1]; ctx.beginPath(); ctx.ellipse(0, 0, 9, 6.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a7a4a'; ctx.beginPath(); ctx.arc(10, 1, 4.6, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
    // a slow pulse so teammates can find them
    const a = 0.35 + Math.sin(G.time * 4) * 0.2;
    ctx.strokeStyle = `rgba(160,210,255,${a})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(this.x, this.y, 18 + Math.sin(G.time * 4) * 2, 0, TAU); ctx.stroke();
  }

  draw(ctx) {
    if (this.hunter) { G.hunterBody.draw(ctx); return; }
    const t = G.time;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(1.5, 3, 11, 9, 0, 0, TAU); ctx.fill();
    ctx.rotate(this.face);
    const moving = Math.hypot(this.vx, this.vy) > 25;
    const sw = moving ? Math.sin(this.walk) * (this.sprinting ? 5 : 3.5) : 0;
    const bob = moving ? Math.abs(Math.cos(this.walk)) * 0.6 : Math.sin(t * 2) * 0.25;
    // feet
    if (moving) {
      ctx.fillStyle = '#1c1714';
      ctx.beginPath(); ctx.ellipse(sw * 0.9, -4, 3.4, 2.2, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-sw * 0.9, 4, 3.4, 2.2, 0, 0, TAU); ctx.fill();
    }
    // backpack
    ctx.fillStyle = '#3f3122';
    ctx.beginPath(); ctx.roundRect(-11.5, -6, 7, 12, 2.5); ctx.fill();
    ctx.fillStyle = '#5a4630'; ctx.fillRect(-10.5, -4.5, 2, 9);
    // arms
    const swingA = this.swing > 0 ? Math.sin((1 - this.swing) * Math.PI) : 0;
    ctx.fillStyle = this.suit ? this.suit[2] : '#3b4630';
    ctx.beginPath(); ctx.ellipse(2 + sw, -7.5, 4, 2.8, 0, 0, TAU); ctx.fill();
    const rArmX = 2 - sw + swingA * 5, rArmY = 7.5 - swingA * 3;
    ctx.beginPath(); ctx.ellipse(rArmX, rArmY, 4, 2.8, 0, 0, TAU); ctx.fill();
    // tool during a swing
    if (this.swing > 0) {
      const ang = lerp(1.3, -0.5, easeOut(1 - this.swing));
      ctx.save(); ctx.translate(rArmX + 2, rArmY); ctx.rotate(ang);
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(14, 0); ctx.stroke();
      if (this.swingTool === 'wrench') {
        ctx.strokeStyle = { wrench: '#8a7a68', ironwrench: '#c0c8d0', masterwrench: '#e8c860' }[this.wrench] || '#c0c8d0'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(14, 0); ctx.stroke();
        ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(16, 0, 3.2, 0.7, TAU - 0.7); ctx.stroke();
      } else if (this.swingTool === 'hammer') {
        const hc = { mallet: '#9a6a3a', stonehammer: '#8f8a82', bonehammer: '#e4d8bc', warhammer: '#b8c0c8', obsidianmaul: '#2a1e3a', runehammer: '#4a3f66', titanhammer: '#d8b860' }[this.hammer] || '#8f8a82';
        ctx.fillStyle = hc; ctx.fillRect(12, -4.5, 5, 9);
        if (this.hammer === 'runehammer' || this.hammer === 'obsidianmaul') { ctx.fillStyle = '#c8a0ff'; ctx.fillRect(13.5, -2, 2, 4); }
        if (this.hammer === 'titanhammer') { ctx.fillStyle = '#fff2b0'; ctx.fillRect(13.5, -1.5, 2, 3); }
      } else {
        const pc = { rustypick: '#8a5a3a', ironpick: '#c0c8d0', goldpick: '#f2d070', crystalpick: '#8ff0ff', tunnelpick: '#ffa050', wraithpick: '#e8e0d0' }[this.pick] || '#c0c8d0';
        ctx.strokeStyle = pc; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(10, 0, 6.5, -1.1, 1.1); ctx.stroke();
      }
      ctx.restore();
    }
    // torso
    const gr = ctx.createLinearGradient(-6, -8, 6, 8);
    const suit = this.suit || ['#4d5a3e', '#2c3424', '#3b4630'];
    gr.addColorStop(0, suit[0]); gr.addColorStop(1, suit[1]);
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.ellipse(0, 0, 6.5 + bob * 0.3, 9, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 0.8; ctx.stroke();
    // head + helmet with lamp
    ctx.fillStyle = '#c9a24a';
    ctx.beginPath(); ctx.arc(1, 0, 5.3, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(0, -1.8, 2.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a6a2a'; ctx.fillRect(-4.5, -0.6, 9.5, 1.2);
    ctx.fillStyle = '#fff4c8'; ctx.beginPath(); ctx.arc(5.6, 0, 1.6, 0, TAU); ctx.fill();
    if (this.hurtT > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = `rgba(255,30,20,${this.hurtT * 1.6})`; ctx.fillRect(-14, -12, 28, 24);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
  }
}

class Monster {
  constructor(x, y, id, wakeAt) {
    this.id = id;
    this.x = x; this.y = y; this.r = 14; this.size = MONSTER_SIZE; // drawing scale; the hitbox still fits 1-tile tunnels
    this.vx = 0; this.vy = 0; this.face = Math.random() * TAU;
    this.state = 'dormant'; this.wakeAt = wakeAt;
    this.target = { x, y };
    this.flow = new FlowField(G.world); this.flowT = 0; this.flowVer = -1;
    this.lastSeen = -99; this.sees = false; this.attackCd = 0; this.stunT = 0;
    this.rage = 0; this.screechCd = 0; this.growlT = rr(3, 6); this.senseT = rr(8, 14); this.speedNow = 0;
    this.stateT = 0; this.mouth = 0; this.breakT = 0; this.lunge = 0; this.directBlock = 0; this.stuckT = 0;
    // humanoid body: walk cycle, how far the arms reach out for you, head twitches, which arm swipes
    this.gait = 0; this.gaitAmp = 0; this.reach = 0; this.twitchT = 0; this.twitchA = 0; this.swipe = 0;
    // scares: it stops and stares before it charges, drops onto all fours to run you down, clicks in its throat
    this.crawl = 0; this.jaw = 0; this.stareLen = 1; this.tiltDir = 1; this.clickT = rr(2, 5);
    // cost of a tile = time to get through it, in "tiles walked" (one tile takes about 0.28 s at hunting speed).
    // The cave's own rock stops it: it can only smash what you built (and crates).
    this.costFn = (i) => {
      const t = G.world.t[i], d = TD[t];
      if (G.campMask && G.campMask[i]) return Infinity; // it never sets foot in the cave man's camp
      if (!d.solid) return t === T.WATER ? 1.4 : 1;
      if (!this.canBreak(t)) return Infinity;
      return 1 + (G.world.hp[i] / this.dps()) * 3.6;
    };
  }
  minutes() { return Math.max(0, G.time - 25) / 60; }
  dps() { return (30 + this.minutes() * 5) * (G.mode.mBreak || 1); }
  canBreak(t) { return !!(TD[t].built || t === T.CRATE); }
  // never aim inside solid rock: move the target to the nearest open floor
  snapTarget() {
    // a target in the camp moves to just outside it, on the side it is coming from: it prowls at the edge of the firelight
    if (G.inCamp(this.target.x, this.target.y, TILE)) { const o = G.campEdge(this.x, this.y); this.target.x = o.x; this.target.y = o.y; }
    const w = G.world, tx = Math.floor(this.target.x / TILE), ty = Math.floor(this.target.y / TILE);
    if (!w.solid(tx, ty) || this.canBreak(w.get(tx, ty))) return;
    for (let r = 1; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || w.solid(tx + dx, ty + dy)) continue;
      this.target.x = (tx + dx) * TILE + 16; this.target.y = (ty + dy) * TILE + 16;
      return;
    }
    const p = this.prey || G.player;
    this.target.x = p.x; this.target.y = p.y;
  }
  stun(s) { this.stunT = Math.max(this.stunT, s); this.mouth = 0; }
  setState(s) { if (this.state !== s) { this.state = s; this.stateT = 0; } }

  // in a game together it goes for whichever player is closest (and sticks with them a little)
  pickPrey() {
    const lp = G.player;
    let best = lp, bd = lp.alive ? dist(this.x, this.y, lp.x, lp.y) * (this.prey === lp ? 0.8 : 1) : Infinity;
    if (Net.role === 'host') for (const q of Net.preys()) {
      if (!q.alive) continue;
      const d = dist(this.x, this.y, q.x, q.y) * (this.prey === q ? 0.8 : 1);
      if (d < bd) { bd = d; best = q; }
    }
    return (this.prey = best);
  }

  update(dt) {
    const w = G.world, p = this.pickPrey();
    if (this.state === 'dormant') {
      if (G.time >= this.wakeAt) {
        this.setState('roam');
        const v = this.audio();
        Sound.growl(Math.max(0.35, v.vol), v.pan);
        Sound.rumble(0.5, v.pan);
        G.shake = Math.max(G.shake, 4);
        G.toast(G.monsters.length > 1 ? 'Another one has woken up.' : 'Something woke up in the deep.', 'dread');
      }
      return;
    }
    this.stateT += dt; this.attackCd -= dt; this.screechCd -= dt; this.rage -= dt; this.directBlock -= dt;
    this.mouth = Math.max(0, this.mouth - dt * 2.5);
    if (this.stunT > 0) {
      this.stunT -= dt;
      this.vx = damp(this.vx, 0, 5, dt); this.vy = damp(this.vy, 0, 5, dt);
      w.moveCircle(this, this.vx * dt, this.vy * dt);
      this.updateLegs(dt);
      return;
    }

    // ---- perception ----
    const pd = dist(this.x, this.y, p.x, p.y);
    const sight = 11 * TILE * (p.relics.has('charm') ? 0.65 : 1);
    this.sees = p.alive && pd < sight && w.los(this.x, this.y, p.x, p.y);
    if (this.sees) {
      if (this.state !== 'hunt' && this.state !== 'stare' && this.screechCd <= 0) {
        // it freezes and stares at you first... unless you are already right there
        if (pd > 4 * TILE) { this.setState('stare'); this.stareLen = rr(0.9, 1.5); this.tiltDir = Math.random() < 0.5 ? -1 : 1; this.clickT = 0; }
        else this.charge(pd);
      }
      if (this.state !== 'stare') this.setState('hunt');
      this.target.x = p.x; this.target.y = p.y;
      this.lastSeen = G.time;
    }
    // flares pull it away unless you are right in its face
    const fl = G.flares.find((f) => f.t < f.life && dist(f.x, f.y, this.x, this.y) < 26 * TILE);
    if (fl && !(this.sees && pd < 4 * TILE)) {
      this.setState('distracted');
      this.target.x = fl.x; this.target.y = fl.y;
    } else if (this.state === 'distracted') {
      this.setState('search');
    }
    if (this.state === 'stare') {
      // stock still, head slowly tilting, jaw slowly dropping... then it comes
      this.vx = damp(this.vx, 0, 10, dt); this.vy = damp(this.vy, 0, 10, dt);
      w.moveCircle(this, this.vx * dt, this.vy * dt);
      this.face += angDiff(this.face, Math.atan2(p.y - this.y, p.x - this.x)) * Math.min(1, dt * 5);
      this.jaw = Math.min(1, this.stateT / this.stareLen) * 0.85;
      this.clickT -= dt;
      if (this.clickT <= 0) { this.clickT = 0.45; const v = this.audio(); Sound.clicks(Math.max(0.25, v.vol) * 0.7, v.pan, true); }
      if (this.stateT > this.stareLen || pd < 3.5 * TILE || (!this.sees && this.stateT > 0.35)) this.charge(pd);
      else { this.updateLegs(dt); return; }
    }
    const atTarget = dist(this.x, this.y, this.target.x, this.target.y) < TILE * 0.8;
    if (this.state === 'hunt' && !this.sees) {
      if (G.time - this.lastSeen > 7 || (atTarget && G.time - this.lastSeen > 1.5)) {
        this.setState('search');
        this.target.x += rr(-1, 1) * TILE; this.target.y += rr(-1, 1) * TILE;
      }
    }
    if (this.state === 'search' && (this.stateT > 9 || atTarget)) this.setState('roam');
    // now and then it simply knows roughly where you are
    this.senseT -= dt;
    if (this.state === 'roam' && this.senseT <= 0) {
      this.senseT = rr(16, 28);
      if (p.alive && pd < 30 * TILE) { this.setState('search'); this.target.x = p.x + rr(-1, 1) * TILE; this.target.y = p.y + rr(-1, 1) * TILE; }
    }
    if (this.state === 'roam' && (this.stateT > (pd > 22 * TILE ? 3 : 14) || atTarget || this.stateT < dt * 1.5)) {
      this.pickRoam();
      this.stateT = dt * 2;
    }

    // ---- speed ----
    let sp = { roam: 90, search: 104, hunt: 122, distracted: 112 }[this.state] || 80;
    sp += Math.min(42, this.minutes() * 5);
    if (this.rage > 0) sp *= 1.2;
    sp *= 1 + this.crawl * 0.1; // scuttling on all fours
    sp *= G.mode.mSpeed || 1;
    if (w.tileAt(this.x, this.y) === T.WATER) sp *= 0.75;
    for (const tc of G.torches) { const L = LIGHTS[tc.kind] || LIGHTS.torch; if (dist(tc.x, tc.y, this.x, this.y) < L.slow) { sp *= L.k; break; } }
    if (G.inTar(this.x, this.y)) sp *= 0.35;
    this.speedNow = sp;

    // ---- steering ----
    let dx = 0, dy = 0;
    this.breaking = -1;
    const direct = this.state === 'hunt' && this.sees && pd < 8 * TILE && this.directBlock <= 0 && !G.inCamp(p.x, p.y, TILE) && this.clearPath(p.x, p.y);
    if (direct) { dx = p.x - this.x; dy = p.y - this.y; }
    else {
      this.snapTarget();
      const ttx = clamp(Math.floor(this.target.x / TILE), 0, w.w - 1), tty = clamp(Math.floor(this.target.y / TILE), 0, w.h - 1);
      const ti = tty * w.w + ttx;
      this.flowT -= dt;
      if (this.flowT <= 0 && (ti !== this.flow.target || w.version !== this.flowVer)) {
        const mi = Math.floor(this.y / TILE) * w.w + Math.floor(this.x / TILE);
        this.flow.compute(ttx, tty, this.costFn, mi);
        this.flowVer = w.version;
        // re-plan often when close; a distant monster only needs a fresh route about once a second
        const farOff = Math.hypot(ttx * TILE - this.x, tty * TILE - this.y) > 60 * TILE;
        this.flowT = (farOff ? 0.9 : 0.3) + Math.random() * 0.1;
      }
      const mx = Math.floor(this.x / TILE), my = Math.floor(this.y / TILE), W = w.w, c = this.flow.cost;
      const i = my * W + mx;
      // no open way there (a sealed pocket): give up on that spot and head back toward you
      if (!(c[i] < Infinity) && this.flowT > 0.2) {
        const pi = Math.floor(p.y / TILE) * W + Math.floor(p.x / TILE);
        if (this.flow.target !== pi) { this.flowT = 0; this.target.x = p.x; this.target.y = p.y; }
        else this.flowT = 1.5; // even you are out of reach: wait a moment before trying again
      }
      let best = -1, bc = c[i] < Infinity ? c[i] : -1;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        if (!ox && !oy) continue;
        const nx = mx + ox, ny = my + oy;
        if (!w.inb(nx, ny)) continue;
        const j = ny * W + nx;
        let mul = 1;
        if (ox && oy) {
          if (w.solid(nx, ny) || w.solid(mx + ox, my) || w.solid(mx, my + oy)) continue;
          mul = 1.4142;
        }
        const sc = c[j] + this.costFn(j) * mul;
        // the next tile on the best route ties exactly with this one; any tile it picks is still at least 1 closer
        if (sc <= bc + 1e-6) { bc = sc; best = j; }
      }
      if (best < 0) { dx = this.target.x - this.x; dy = this.target.y - this.y; if (Math.hypot(dx, dy) < 4) { dx = dy = 0; } }
      else {
        const bx = best % W, by = (best / W) | 0;
        if (TD[w.t[best]].solid) {
          if (w.circleHitsTile(this.x, this.y, this.r + 5, bx, by)) this.breaking = best;
        }
        // aim at the centre of the next tile, with a bit of lookahead for smoother turns
        dx = bx * TILE + 16 - this.x; dy = by * TILE + 16 - this.y;
      }
    }
    const dl = Math.hypot(dx, dy);
    let tvx = 0, tvy = 0;
    if (dl > 0.5 && this.breaking < 0) { tvx = (dx / dl) * sp; tvy = (dy / dl) * sp; }
    this.vx = damp(this.vx, tvx, 7, dt); this.vy = damp(this.vy, tvy, 7, dt);
    const ox = this.x, oy = this.y;
    w.moveCircle(this, this.vx * dt, this.vy * dt);
    if (G.inCamp(this.x, this.y, this.r)) { this.x = ox; this.y = oy; this.vx *= 0.3; this.vy *= 0.3; } // the firelight stops it dead
    const moved = Math.hypot(this.x - ox, this.y - oy);
    if (direct && moved < sp * dt * 0.25) { this.stuckT += dt; if (this.stuckT > 0.4) { this.directBlock = 1.5; this.stuckT = 0; } } else this.stuckT = 0;
    if (dl > 0.5) this.face += angDiff(this.face, Math.atan2(dy, dx)) * Math.min(1, dt * 7);

    // ---- smashing walls ----
    if (this.breaking >= 0) {
      const bx = this.breaking % w.w, by = (this.breaking / w.w) | 0;
      w.hp[this.breaking] -= this.dps() * (this.rage > 0 ? 1.3 : 1) * dt;
      this.breakT -= dt;
      this.lunge = Math.max(0, Math.sin(G.time * 11)) * 4;
      if (this.breakT <= 0) {
        this.breakT = 0.42;
        const v = this.audio();
        Sound.pound(Math.max(0.12, v.vol), v.pan);
        const cx = bx * TILE + 16, cy = by * TILE + 16, a = Math.atan2(this.y - cy, this.x - cx);
        const col = TD[w.t[this.breaking]].map;
        G.fx.burst(6, () => ({ x: cx + Math.cos(a) * 16, y: cy + Math.sin(a) * 16, vx: Math.cos(a) * rr(40, 140) + rr(-60, 60), vy: Math.sin(a) * rr(40, 140) + rr(-60, 60), vz: rr(40, 100), g: 300, bounce: 0.3, life: rr(0.6, 1.2), size: rr(2, 4), col, shape: 's', vr: rr(-8, 8), drag: 1.5 }));
        // the player hears a wall being battered from the other side
        G.shake = Math.max(G.shake, v.vol * 4);
        G.fx.burst(4, () => ({ x: cx + rr(-16, 16), y: cy + rr(-16, 16), vx: rr(-15, 15), vy: rr(-15, 15), life: 1.2, size: 4, size2: 12, col: '#6e6458', alpha: 0.3, drag: 2 }));
      }
      if (w.hp[this.breaking] <= 0) G.breakTile(bx, by, 'monster', this);
      // smashing through does not count as giving up
      this.stateT -= dt; this.lastSeen += dt;
    } else this.lunge = damp(this.lunge, 0, 10, dt);

    // ---- attack ----
    if (p.alive && pd < this.r + p.r + 5 && !G.inCamp(p.x, p.y)) {
      if (this.attackCd <= 0) {
        this.attackCd = 1.0; this.mouth = 1; this.swipe = Math.random() < 0.5 ? 0 : 1;
        const v = this.audio();
        Sound.bite(p === G.player ? 0.7 : 0.7 * v.vol, v.pan);
        p.hurt(20 + this.minutes() * 2.5, this.x, this.y, 'monster');
      }
      if (pd < this.r + p.r) { // don't overlap
        const a = Math.atan2(this.y - p.y, this.x - p.x), push = this.r + p.r - pd;
        this.x += Math.cos(a) * push; this.y += Math.sin(a) * push; w.resolve(this);
      }
    }
    // traps
    for (const tr of G.traps) {
      if (tr.armed && dist(tr.x, tr.y, this.x, this.y) < 15) {
        tr.armed = false; this.stun(3.2);
        Net.edit('q', tr.x, tr.y);
        const v = this.audio();
        Sound.trap(Math.max(0.3, v.vol), v.pan); Sound.growl(Math.max(0.3, v.vol), v.pan);
        G.fx.burst(14, () => ({ x: tr.x, y: tr.y, vx: rr(-140, 140), vy: rr(-140, 140), life: rr(0.2, 0.5), size: 1.3, col: '#ffd27a', glow: true, shape: 'l', drag: 4 }));
        G.fx.burst(10, () => ({ x: tr.x, y: tr.y, vx: rr(-80, 80), vy: rr(-80, 80), vz: rr(20, 60), g: 260, life: rr(0.5, 0.9), size: rr(1.5, 3), col: '#1a0c08', decal: Math.random() < 0.3 ? 'stain' : null }));
        if (pd < 18 * TILE) G.toast('The trap bites into it!', '');
      }
    }

    // bone wards burst when it comes close
    for (let i = G.props.length - 1; i >= 0; i--) {
      const pr = G.props[i];
      if (pr.kind === 'ward' && dist(pr.x, pr.y, this.x, this.y) < 2.6 * TILE) G.burstWard(i, this);
    }
    // it wrecks any bed it comes across
    for (const b of G.beds) {
      if (dist(b.x, b.y, this.x, this.y) > this.r + 20) continue;
      b.hp -= this.dps() * dt; b.hitT = 0.25;
      if (b.hp <= 0) { G.breakBed(b, 'monster'); break; }
    }

    // ---- sounds ----
    // close by, out of sight, you hear it clicking
    this.clickT -= dt;
    if (this.clickT <= 0) {
      this.clickT = rr(2.5, 6);
      const v = this.audio();
      if (!this.sees && pd < 12 * TILE && v.vol > 0.05) Sound.clicks(v.vol * 0.8, v.pan, false);
    }
    this.growlT -= dt;
    if (this.growlT <= 0) {
      this.growlT = this.state === 'hunt' ? rr(2.5, 5) : rr(6, 13);
      const v = this.audio();
      if (v.vol > 0.03) Sound.growl(v.vol * 0.9, v.pan);
    }
    this.updateLegs(dt);
  }

  // in a friend's game the host runs the monster: this copy follows what the host says, with the sounds
  puppet(dt) {
    const s = this.net;
    if (!s) return;
    const prev = this.state;
    if (prev !== s.state) {
      this.state = s.state; this.stateT = 0;
      const v = this.audio();
      if (prev === 'dormant') { Sound.growl(Math.max(0.35, v.vol), v.pan); Sound.rumble(0.5, v.pan); G.toast('Something woke up in the deep.', 'dread'); }
      else if (s.state === 'stare') { this.stareLen = 1.2; this.tiltDir = s.tilt || 1; this.clickT = 0; }
      else if (s.state === 'hunt') {
        if (prev === 'stare') this.charge(dist(this.x, this.y, G.player.x, G.player.y));
        else if (v.vol > 0.05) Sound.screech(Math.max(0.3, v.vol), v.pan);
      }
    } else this.stateT += dt;
    if (this.state === 'dormant') { this.x = s.x; this.y = s.y; return; }
    const ox = this.x, oy = this.y;
    if (Math.hypot(s.x - this.x, s.y - this.y) > 160) { this.x = s.x; this.y = s.y; }
    const k = Math.min(1, dt * 10);
    this.x += (s.x - this.x) * k; this.y += (s.y - this.y) * k;
    this.vx = (this.x - ox) / Math.max(dt, 1e-3); this.vy = (this.y - oy) / Math.max(dt, 1e-3);
    this.face += angDiff(this.face, s.face) * k;
    if (s.mouth > this.mouth + 0.3) this.swipe = s.swipe;
    this.mouth = s.mouth; this.breaking = s.brk ? 1 : -1; this.stunT = s.stun ? 0.1 : 0; this.lunge = s.lunge;
    if (this.state === 'stare') {
      this.jaw = Math.min(1, this.stateT / this.stareLen) * 0.85;
      this.clickT -= dt;
      if (this.clickT <= 0) { this.clickT = 0.45; const v = this.audio(); Sound.clicks(Math.max(0.25, v.vol) * 0.7, v.pan, true); }
    }
    if (s.brk) {
      this.breakT -= dt;
      if (this.breakT <= 0) { this.breakT = 0.42; const v = this.audio(); Sound.pound(Math.max(0.12, v.vol), v.pan); G.shake = Math.max(G.shake, v.vol * 4); }
    }
    this.growlT -= dt;
    if (this.growlT <= 0) { this.growlT = this.state === 'hunt' ? rr(2.5, 5) : rr(6, 13); const v = this.audio(); if (v.vol > 0.03) Sound.growl(v.vol * 0.9, v.pan); }
    this.updateLegs(dt);
  }

  // the scream, the screen tears, and it runs at you
  charge(pd) {
    this.setState('hunt');
    this.rage = 3.5; this.screechCd = 16; this.jaw = 1;
    const v = this.audio();
    Sound.shriek(Math.max(0.45, v.vol), v.pan);
    const seen = dist(this.x, this.y, G.player.x, G.player.y) < 16 * TILE && G.world.los(this.x, this.y, G.player.x, G.player.y);
    G.shake = Math.max(G.shake, seen ? 12 : 6);
    if (seen) { G.scare = Math.max(G.scare || 0, 1); G.punch = 1; G.flash = Math.max(G.flash, 0.55); }
  }
  pickRoam() {
    // a quiet "director": it wanders, but drifts toward where you are
    const w = G.world, p = this.prey || G.player;
    const ptx = Math.floor(p.x / TILE), pty = Math.floor(p.y / TILE);
    // far away, it simply heads for you (it can smell the lamp oil); close by, it circles and searches
    if (Math.hypot(p.x - this.x, p.y - this.y) > 22 * TILE) { this.target.x = p.x + rr(-3, 3) * TILE; this.target.y = p.y + rr(-3, 3) * TILE; return; }
    const rad = 10 + Math.min(10, G.time / 30);
    for (let k = 0; k < 40; k++) {
      const tx = ptx + ri(-rad, rad), ty = pty + ri(-rad, rad);
      if (!w.inb(tx, ty) || TD[w.get(tx, ty)].solid || (G.campMask && G.campMask[ty * w.w + tx])) continue;
      if (Math.hypot(tx - ptx, ty - pty) < 4) continue;
      this.target.x = tx * TILE + 16; this.target.y = ty * TILE + 16;
      return;
    }
    this.target.x = p.x; this.target.y = p.y;
  }
  clearPath(x, y) {
    const w = G.world, a = Math.atan2(y - this.y, x - this.x), px = -Math.sin(a) * (this.r - 2), py = Math.cos(a) * (this.r - 2);
    return w.passable(this.x, this.y, x, y) && w.passable(this.x + px, this.y + py, x + px, y + py) && w.passable(this.x - px, this.y - py, x - px, y - py);
  }
  hear(x, y) {
    if (this.state === 'dormant') return;
    if (this.state === 'hunt') { if (!this.sees) { this.target.x = x; this.target.y = y; this.lastSeen = Math.max(this.lastSeen, G.time - 3); } return; }
    if (this.state === 'distracted' || this.state === 'stare') return;
    this.setState('search');
    this.target.x = x + rr(-1, 1) * TILE; this.target.y = y + rr(-1, 1) * TILE;
  }
  audio() {
    const p = G.player, d = dist(this.x, this.y, p.x, p.y);
    let vol = Math.pow(clamp(1 - d / (30 * TILE), 0, 1), 1.6);
    if (!G.world.los(this.x, this.y, p.x, p.y)) vol *= 0.6;
    return { vol, pan: clamp((this.x - p.x) / (9 * TILE), -1, 1), d };
  }

  updateLegs(dt) {
    // walk cycle: one footstep every half turn of the gait phase
    const p = this.prey || G.player, sp = Math.hypot(this.vx, this.vy);
    const before = Math.floor(this.gait / Math.PI);
    // hunting at a run, it drops onto all fours
    const wantCrawl = this.state === 'hunt' && this.breaking < 0 && this.mouth <= 0 && sp > 70 && dist(this.x, this.y, p.x, p.y) > 4.5 * TILE ? 1 : 0;
    this.crawl = damp(this.crawl, wantCrawl, 5, dt);
    this.gait += (sp * dt) / lerp(13, 9.5, this.crawl);
    if (this.state !== 'stare') this.jaw = damp(this.jaw, this.state === 'hunt' ? 0.3 + Math.sin(G.time * 5) * 0.1 : 0, 3, dt);
    this.gaitAmp = damp(this.gaitAmp, clamp(sp / 70, 0, 1), 8, dt);
    if (Math.floor(this.gait / Math.PI) !== before && sp > 8) {
      const v = this.audio();
      if (v.vol > 0.02) Sound.mStep(v.vol * 0.6, v.pan);
    }
    // arms stretch out toward you when it is close and hunting
    const want = (this.state === 'hunt' && dist(this.x, this.y, p.x, p.y) < 5 * TILE) || this.mouth > 0 ? 1 : 0;
    this.reach = damp(this.reach, want, 6, dt);
    // black ooze drips from its claws while it hunts
    if (this.state === 'hunt' && Math.random() < dt * 5) {
      const P = this.pose(), [hx, hy] = P.hand[Math.random() < 0.5 ? 0 : 1], c = Math.cos(this.face), s = Math.sin(this.face), z = this.size;
      G.fx.add({ x: this.x + (c * hx - s * hy) * z, y: this.y + (s * hx + c * hy) * z, vx: rr(-8, 8), vy: rr(-8, 8), z: rr(6, 12), vz: 0, g: 240, life: 1.2, size: rr(1.2, 2), col: '#15110f', decal: Math.random() < 0.5 ? 'stain' : null });
    }
    // the head jerks now and then
    this.twitchT -= dt;
    if (this.twitchT <= -0.2 && Math.random() < dt * (this.state === 'hunt' ? 0.5 : 1.2)) { this.twitchT = rr(0.12, 0.4); this.twitchA = rr(-0.7, 0.7); }
  }

  // limb positions in the monster's own frame (x = forward, y = to its right)
  pose() {
    const t = G.time, amp = this.gaitAmp, sw = Math.sin(this.gait);
    const cr = this.crawl;
    const foot = [lerp(-2, -6, cr) + sw * 9 * amp, lerp(-2, -6, cr) - sw * 9 * amp];
    const hand = [];
    for (let k = 0; k < 2; k++) {
      const s = k ? 1 : -1;
      // long arms hang forward and swing against the leg on the same side
      let x = 11 + (k ? sw : -sw) * 6 * amp + Math.sin(t * 2.1 + k) * 1.2, y = s * 14.5;
      let ext = this.reach;
      // on all fours: hands slap down far ahead, each moving with the opposite foot
      if (cr > 0.01) { x = lerp(x, 19 + (k ? sw : -sw) * 9 * amp, cr); y = lerp(y, s * 12.5, cr); ext = lerp(ext, 0.92, cr); }
      x = lerp(x, 25, this.reach); y = lerp(y, s * 8.5, this.reach); ext = Math.max(ext, this.reach); // seen from above, a hanging arm looks short; it stretches out when it reaches or strikes
      if (this.breaking >= 0) { const hit = Math.max(0, Math.sin(t * 11 + k * Math.PI)); x = 12 + hit * 15; y = s * (12 - hit * 5); ext = hit; }
      if (this.mouth > 0 && this.swipe === k) {
        const e = Math.min(1, (1 - this.mouth) * 1.8), wgt = Math.min(1, this.mouth * 3);
        x = lerp(x, lerp(5, 27, e), wgt); y = lerp(y, lerp(s * 21, -s * 4, e), wgt); ext = lerp(ext, 1, wgt);
      }
      hand.push([x, y, ext]);
    }
    const hx = 10 + this.reach * 2.5 + cr * 4 + Math.sin(t * 3.2) * 0.4;
    let ha = this.twitchT > 0 ? this.twitchA : Math.sin(t * 0.9 + this.id) * 0.08;
    // staring: the head cocks slowly over to one side, trembling
    if (this.state === 'stare') ha = this.tiltDir * Math.min(1, this.stateT * 1.1) * 1.05 + Math.sin(t * 37) * 0.04;
    return { foot, hand, hx, ha };
  }

  draw(ctx) {
    if (this.state === 'dormant') return;
    const t = G.time, f = this.face, cf = Math.cos(f), sf = Math.sin(f);
    const bx = this.x + cf * this.lunge, by = this.y + sf * this.lunge;
    const P = this.pose();
    ctx.save();
    const Z = this.size;
    // the light seems to die around it
    const aura = ctx.createRadialGradient(bx, by, 6 * Z, bx, by, 34 * Z);
    aura.addColorStop(0, `rgba(0,0,0,${0.55 + Math.sin(t * 2.3 + this.id) * 0.08})`); aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(bx, by, 34 * Z, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(bx + 3, by + 5, 13 * Z, 17 * Z, f, 0, TAU); ctx.fill();
    ctx.translate(bx, by); ctx.rotate(f); ctx.scale(Z, Z);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // legs and bare clawed feet
    for (let k = 0; k < 2; k++) {
      const s = k ? 1 : -1, fx = P.foot[k], fy = s * 7.5;
      ctx.strokeStyle = '#15110f'; ctx.lineWidth = 5.4;
      ctx.beginPath(); ctx.moveTo(-5, s * 5); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.strokeStyle = '#5b554e'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(-5, s * 5); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.fillStyle = '#3d3833'; ctx.beginPath(); ctx.ellipse(fx + 1.5, fy, 4.4, 2.5, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#d9d0c0'; ctx.lineWidth = 0.8;
      for (let c = -1; c <= 1; c++) { ctx.beginPath(); ctx.moveTo(fx + 5, fy + c * 1.3); ctx.lineTo(fx + 8, fy + c * 1.9); ctx.stroke(); }
    }

    // hunched, starved torso seen from above
    const heave = Math.sin(t * 3.2) * 0.5;
    const gr = ctx.createRadialGradient(-1, -2, 1, -2, 0, 17);
    gr.addColorStop(0, '#a29b90'); gr.addColorStop(0.55, '#66605a'); gr.addColorStop(1, '#25211e');
    ctx.fillStyle = gr; ctx.strokeStyle = '#120f0d'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.bezierCurveTo(-11, -9, -6, -12.5 - heave, 0, -13.5 - heave);
    ctx.bezierCurveTo(4.5, -14, 6, -9, 5, -4);
    ctx.quadraticCurveTo(6.5, 0, 5, 4);
    ctx.bezierCurveTo(6, 9, 4.5, 14, 0, 13.5 + heave);
    ctx.bezierCurveTo(-6, 12.5 + heave, -11, 9, -11, 0);
    ctx.fill(); ctx.stroke();
    // dark blotches down its back and dark veins under grey skin
    ctx.fillStyle = 'rgba(30,26,24,0.5)';
    for (const [sx2, sy2, r2] of [[2, -7, 3.2], [-4, 9, 2.4], [-8, -4, 1.8], [3, 6, 1.5]]) { ctx.beginPath(); ctx.ellipse(sx2, sy2, r2 * 1.3, r2, 0.6, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = 'rgba(30,22,40,0.45)'; ctx.lineWidth = 0.6;
    for (const s2 of [-1, 1]) { ctx.beginPath(); ctx.moveTo(3, s2 * 11); ctx.quadraticCurveTo(-1, s2 * 9, -2, s2 * 12); ctx.quadraticCurveTo(-5, s2 * 10, -9, s2 * 8); ctx.stroke(); }
    // shoulder blades, ribs and the knobs of the spine
    ctx.strokeStyle = 'rgba(25,20,18,0.55)'; ctx.lineWidth = 1.1;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(1, s * 3); ctx.quadraticCurveTo(-3, s * 8.5, -7, s * 5); ctx.stroke();
      for (let r = 0; r < 3; r++) { ctx.beginPath(); ctx.moveTo(-6 - r * 1.6, s * 2); ctx.quadraticCurveTo(-7 - r * 1.6, s * 6, -5.5 - r * 1.8, s * (8.5 - r)); ctx.stroke(); }
    }
    for (let i = 0; i < 6; i++) {
      const vx = 3 - i * 2.6;
      ctx.fillStyle = 'rgba(20,16,14,0.6)'; ctx.beginPath(); ctx.ellipse(vx - 0.4, 0.4, 1.4, 1.1, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#c4bcae'; ctx.beginPath(); ctx.ellipse(vx, 0, 1.2, 0.9, 0, 0, TAU); ctx.fill();
    }

    // long arms: two bones, elbows bending outward, hooked claws
    for (let k = 0; k < 2; k++) {
      const s = k ? 1 : -1, sx = 1.5, sy = s * 11.5;
      const [hx, hy, ext] = P.hand[k];
      const sc = lerp(0.62, 1, ext), L1 = 12.5 * sc, L2 = 13.5 * sc;
      let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 1;
      const dd = Math.min(d, L1 + L2 - 0.5), ux = dx / d, uy = dy / d;
      const ex0 = sx + ux * dd, ey0 = sy + uy * dd; // where the hand can actually reach
      const a = (L1 * L1 - L2 * L2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      let nx = -uy, ny = ux;
      if (ny * s < 0) { nx = -nx; ny = -ny; }
      const elx = sx + ux * a + nx * h, ely = sy + uy * a + ny * h;
      ctx.strokeStyle = '#15110f'; ctx.lineWidth = 5.6;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(elx, ely); ctx.lineTo(ex0, ey0); ctx.stroke();
      ctx.strokeStyle = '#7a736a'; ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(elx, ely); ctx.stroke();
      ctx.lineWidth = 2.8; ctx.beginPath(); ctx.moveTo(elx, ely); ctx.lineTo(ex0, ey0); ctx.stroke();
      ctx.fillStyle = '#8a8378'; ctx.beginPath(); ctx.arc(elx, ely, 1.7, 0, TAU); ctx.fill();
      // hand and claws, pointing along the forearm
      const fa = Math.atan2(ey0 - ely, ex0 - elx);
      ctx.fillStyle = '#4a443e'; ctx.beginPath(); ctx.ellipse(ex0, ey0, 3.2, 2.6, fa, 0, TAU); ctx.fill();
      for (let c = 0; c < 4; c++) {
        const ca = fa + (c - 1.5) * 0.3, cl = 9.5 + (c === 1 || c === 2 ? 2 : 0);
        const tx = ex0 + Math.cos(ca) * cl, ty = ey0 + Math.sin(ca) * cl;
        ctx.strokeStyle = '#1a1512'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(ex0, ey0); ctx.quadraticCurveTo(ex0 + Math.cos(ca) * cl * 0.6, ey0 + Math.sin(ca) * cl * 0.6 + s * 1.2, tx, ty); ctx.stroke();
        ctx.strokeStyle = '#e4dccb'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(ex0 + Math.cos(ca) * cl * 0.45, ey0 + Math.sin(ca) * cl * 0.45); ctx.lineTo(ex0 + Math.cos(ca) * cl * 0.8, ey0 + Math.sin(ca) * cl * 0.8); ctx.stroke();
        ctx.strokeStyle = '#231d19'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(ex0 + Math.cos(ca) * cl * 0.78, ey0 + Math.sin(ca) * cl * 0.78); ctx.lineTo(tx, ty); ctx.stroke();
      }
    }

    // head: lank black hair hanging back over the shoulders, a pale face just showing in front
    ctx.save(); ctx.translate(P.hx, 0); ctx.rotate(P.ha);
    // a matted clump of hair hanging down the back of the neck, a few loose strands
    const hs = Math.sin(t * 2.4) * 0.8;
    ctx.fillStyle = '#0c0a09';
    ctx.beginPath(); ctx.moveTo(1, -5.2);
    ctx.quadraticCurveTo(-6, -6.5, -9.5 + hs, -3); ctx.lineTo(-8 + hs, -1.2); ctx.lineTo(-10.5 + hs, 0.4);
    ctx.lineTo(-8.2 + hs, 1.8); ctx.quadraticCurveTo(-6, 6.5, 1, 5.2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#0c0a09'; ctx.lineWidth = 0.9;
    for (let i = 0; i < 4; i++) {
      const y0 = (i - 1.5) * 2.6, sway = Math.sin(t * 2.4 + i * 1.7) * 1.5;
      ctx.beginPath(); ctx.moveTo(-6, y0); ctx.quadraticCurveTo(-9, y0 * 1.3 + sway, -12.5 - (i % 2) * 1.5, y0 * 1.5 + sway * 1.4); ctx.stroke();
    }
    const hg = ctx.createRadialGradient(3, 0, 0.5, 1, 0, 7);
    hg.addColorStop(0, '#c9c1b2'); hg.addColorStop(0.6, '#8a8276'); hg.addColorStop(1, '#3a3530');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(1, 0, 6.5, 5.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(12,10,9,0.94)';
    ctx.beginPath(); ctx.ellipse(-0.8, 0, 5.4, 5.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(34,28,25,0.85)';
    ctx.beginPath(); ctx.ellipse(6.2, 0.4, 1.4, 2.6, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5, -1.8, 0.8, 1.2, 0.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0a0706';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(4.4, s * 2.3, 1.7, 1.3, 0, 0, TAU); ctx.fill(); }
    if (this.mouth > 0 || this.breaking >= 0 || this.jaw > 0.05) {
      // the jaw drops far too wide
      const o = Math.max(this.mouth, this.jaw, this.breaking >= 0 ? 0.4 + Math.sin(t * 20) * 0.25 : 0);
      ctx.fillStyle = '#3a0605'; ctx.beginPath(); ctx.ellipse(7 + o * 1.5, 0, 1.6 + o * 2.4, 2 + o * 1.8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#d8cfc0';
      for (let i = 0; i < 5; i++) {
        const yy = (i - 2) * (0.9 + o * 0.7);
        ctx.beginPath(); ctx.moveTo(6 + o * 1.5, yy - 0.5); ctx.lineTo(8.3 + o * 2.6, yy); ctx.lineTo(6 + o * 1.5, yy + 0.5); ctx.fill();
      }
    }
    ctx.fillStyle = '#6a0a06';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(4.6, s * 2.3, 0.9, 0, TAU); ctx.fill(); }
    ctx.restore();
    ctx.restore();
  }

  // eye positions in the monster's frame, following the head as it turns and twitches
  eyeLocal() {
    const P = this.pose(), c = Math.cos(P.ha), s = Math.sin(P.ha);
    return [-1, 1].map((k) => [(P.hx + 4.6 * c - k * 2.3 * s) * this.size, (4.6 * s + k * 2.3 * c) * this.size]);
  }
  drawEyes(ctx) {
    if (this.state === 'dormant') return;
    const f = this.face, cf = Math.cos(f), sf = Math.sin(f);
    const bx = this.x + cf * this.lunge, by = this.y + sf * this.lunge;
    const blink = (Math.sin(G.time * 0.7 + this.id * 3) > 0.985) ? 0.1 : 1;
    const hot = this.state === 'stare' ? 1.6 + Math.random() * 0.3 : this.state === 'hunt' ? 1 + Math.sin(G.time * 9) * 0.15 : 0.7, R = 11 * this.size * (this.state === 'stare' ? 1.35 : 1);
    ctx.globalCompositeOperation = 'lighter';
    for (const [lx, ly] of this.eyeLocal()) {
      const ex = bx + cf * lx - sf * ly, ey = by + sf * lx + cf * ly;
      const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, R);
      g.addColorStop(0, `rgba(255,50,25,${0.65 * hot * blink})`); g.addColorStop(0.35, `rgba(200,10,5,${0.25 * hot * blink})`); g.addColorStop(1, 'rgba(255,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, R, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(255,${this.stunT > 0 ? 220 : 120},90,${blink})`;
      ctx.beginPath(); ctx.arc(ex, ey, 1.2 * this.size, 0, TAU); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------- hard mode: spiders in old webs and vampire bats, both scared of fire ----------
class Critter {
  constructor(kind, x, y) {
    this.kind = kind; this.x = this.hx = x; this.y = this.hy = y;
    this.r = kind === 'bat' ? 5 : 6; this.vx = 0; this.vy = 0; this.face = Math.random() * TAU;
    this.state = 'home'; this.t = 0; this.cd = 0; this.seed = Math.random() * 100; this.dead = false; this.flap = 0; this.walk = 0;
  }
  // a torch, brazier, flare or the camp close by: they won't stay near fire
  fire(x, y) {
    for (const tc of G.torches) if (dist(tc.x, tc.y, x, y) < (LIGHTS[tc.kind] || LIGHTS.torch).slow + 28) return tc;
    for (const f of G.flares) if (f.t < f.life && dist(f.x, f.y, x, y) < 220) return f;
    return null;
  }
  update(dt) {
    const p = G.player, w = G.world, bat = this.kind === 'bat';
    this.t += dt; this.cd -= dt; this.flap += dt * (bat && this.state !== 'home' ? 24 : 3);
    const pd = dist(this.x, this.y, p.x, p.y);
    if (this.state === 'home' && pd > 24 * TILE) return; // far from you, it waits
    const pan = clamp((this.x - p.x) / (9 * TILE), -1, 1), vol = clamp(1 - pd / (14 * TILE), 0, 1);
    const fire = this.fire(this.x, this.y);
    if (fire && this.state !== 'flee') {
      this.state = 'flee'; this.t = 0; this.fx = fire.x; this.fy = fire.y;
      if (vol > 0.05) (bat ? Sound.squeak : Sound.hiss)(vol, pan);
    }
    let tx = this.x, ty = this.y, sp = 0;
    if (this.state === 'home') {
      const range = (bat ? 5.5 : 4) * TILE;
      if (p.alive && pd < range && !this.fire(p.x, p.y) && !G.inCamp(p.x, p.y) && w.los(this.x, this.y, p.x, p.y)) {
        this.state = 'attack'; this.t = 0;
        (bat ? Sound.squeak : Sound.hiss)(Math.max(0.4, vol), pan);
        if (!p.warned['crit_' + this.kind]) { p.warned['crit_' + this.kind] = true; G.toast(bat ? 'Vampire bats! Get near a fire or swat them (F).' : 'A spider! Swat it (F), or get near a fire.', 'warn'); }
      } else if (bat) { tx = this.hx + Math.cos(this.t * 0.7 + this.seed) * 3; ty = this.hy + Math.sin(this.t * 0.9 + this.seed) * 3; sp = 10; }
    }
    if (this.state === 'attack') {
      if (!p.alive || pd > 10 * TILE || this.t > (bat ? 7 : 14) || this.fire(p.x, p.y) || G.inCamp(p.x, p.y)) { this.state = 'back'; this.t = 0; }
      else {
        if (bat) { const a = this.t * 5 + this.seed; tx = p.x + Math.cos(a) * 20; ty = p.y + Math.sin(a * 1.3) * 20; sp = 205; if (Math.random() < dt * 2) Sound.squeak(vol * 0.7, pan); }
        else { tx = p.x; ty = p.y; sp = 150; }
        if (pd < this.r + p.r + 5 && this.cd <= 0) {
          this.cd = bat ? 1.3 : 1.1;
          p.hurt(bat ? 4 : 7, this.x, this.y, 'bite');
          if (bat) p.thirst = Math.max(0, p.thirst - 3); // it drinks from you
        }
      }
    }
    if (this.state === 'flee') {
      tx = this.x + (this.x - this.fx); ty = this.y + (this.y - this.fy); sp = bat ? 220 : 170;
      if (this.t > 1.6) { this.state = 'back'; this.t = 0; }
    }
    if (this.state === 'back') {
      tx = this.hx; ty = this.hy; sp = bat ? 150 : 90;
      if (dist(this.x, this.y, this.hx, this.hy) < 6 || this.t > 18) { if (this.t > 18) { this.x = this.hx; this.y = this.hy; } this.state = 'home'; this.vx = this.vy = 0; }
    }
    let dx = tx - this.x, dy = ty - this.y;
    const dl = Math.hypot(dx, dy);
    if (bat && sp > 20) { dx += Math.sin(this.t * 13 + this.seed) * dl * 0.4; dy += Math.cos(this.t * 11 + this.seed) * dl * 0.4; }
    const dn = Math.hypot(dx, dy);
    const vx = dn > 2 ? (dx / dn) * sp : 0, vy = dn > 2 ? (dy / dn) * sp : 0;
    this.vx = damp(this.vx, vx, bat ? 5 : 9, dt); this.vy = damp(this.vy, vy, bat ? 5 : 9, dt);
    const ox = this.x, oy = this.y;
    w.moveCircle(this, this.vx * dt, this.vy * dt);
    if (G.inCamp(this.x, this.y)) { this.x = ox; this.y = oy; }
    const s = Math.hypot(this.vx, this.vy);
    if (s > 15) this.face += angDiff(this.face, Math.atan2(this.vy, this.vx)) * Math.min(1, dt * 10);
    this.walk += s * dt * 0.4;
  }
  kill() {
    if (this.dead) return;
    this.dead = true;
    const bat = this.kind === 'bat';
    Sound.bash(); (bat ? Sound.squeak : Sound.hiss)(0.6, 0);
    G.fx.burst(14, () => ({ x: this.x, y: this.y, vx: rr(-90, 90), vy: rr(-90, 90), vz: rr(20, 70), g: 260, life: rr(0.4, 0.9), size: rr(1.2, 2.4), col: bat ? '#3a2a30' : '#2a3a1a', drag: 2, decal: Math.random() < 0.3 ? 'stain' : null }));
    G.floats.add(this.x, this.y - 10, bat ? 'swatted' : 'squashed', '#e8dccb');
    if (!bat && Math.random() < 0.35) G.spawnPickup('silk', 1, this.x, this.y, true);
  }
  draw(ctx) {
    const bat = this.kind === 'bat';
    ctx.save(); ctx.translate(this.x, this.y); ctx.scale(1.35, 1.35);
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(1, bat ? 7 : 2, bat ? 5 : 7, bat ? 2 : 5, 0, 0, TAU); ctx.fill();
    ctx.rotate(this.face);
    if (bat) {
      const open = this.state === 'home' ? 0.25 : Math.abs(Math.sin(this.flap)), span = 3 + open * 10;
      ctx.fillStyle = '#231a20';
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(1, s * 1.5); ctx.lineTo(-1, s * span); ctx.lineTo(-4, s * (span - 2)); ctx.lineTo(-5, s * (span * 0.55)); ctx.lineTo(-6, s * 2); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#3a2a32'; ctx.beginPath(); ctx.ellipse(-1, 0, 4, 2.6, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(2.5, -1.8); ctx.lineTo(4, -3); ctx.lineTo(3.6, -0.6); ctx.moveTo(2.5, 1.8); ctx.lineTo(4, 3); ctx.lineTo(3.6, 0.6); ctx.fill();
    } else {
      ctx.strokeStyle = '#141010'; ctx.lineWidth = 1.1;
      for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
        const wig = Math.sin(this.walk * 2 + k * 1.7 + (s > 0 ? Math.PI : 0)) * 1.8, bx = 2 - k * 1.6;
        ctx.beginPath(); ctx.moveTo(bx, s * 1.5); ctx.lineTo(bx + 3 - k * 1.4 + wig, s * 6); ctx.lineTo(bx + 4.5 - k * 2.6 + wig, s * 9.5); ctx.stroke();
      }
      ctx.fillStyle = '#231c18'; ctx.beginPath(); ctx.ellipse(-4, 0, 5, 4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7a1510'; ctx.beginPath(); ctx.moveTo(-6, -1.6); ctx.lineTo(-2.5, 0); ctx.lineTo(-6, 1.6); ctx.lineTo(-4.4, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2e2622'; ctx.beginPath(); ctx.ellipse(2, 0, 3, 2.6, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  // tiny red eyes catch the light
  drawEyes(ctx) {
    const c = Math.cos(this.face), s = Math.sin(this.face), f = this.kind === 'bat' ? 3 : 4;
    ctx.fillStyle = this.state === 'home' ? 'rgba(255,60,40,0.45)' : 'rgba(255,70,50,0.95)';
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(this.x + c * f - s * k * 1.1, this.y + s * f + c * k * 1.1, 0.7, 0, TAU); ctx.fill(); }
  }
}

// ---------- reverse mode: the survivor you hunt ----------
// It plans where to go by comparing how fast it and you can reach each cavern, runs, walls off corridors
// behind itself, leaves spike traps, and hits you with its hammer when you get too close.
class Bot {
  constructor(x, y) {
    this.x = x; this.y = y; this.r = 9.5; this.passDoors = true;
    this.vx = 0; this.vy = 0; this.kx = 0; this.ky = 0; this.face = -Math.PI / 2;
    this.hp = 100; this.stam = 100; this.exhausted = false; this.sprinting = false; this.alive = true;
    this.walk = 0; this.stepD = 0; this.swing = 0; this.swingTool = 'hammer'; this.hammer = 'stonehammer'; this.pick = 'rustypick'; this.hurtT = 0;
    this.suit = ['#3d5a6e', '#203240', '#30485a'];
    this.goal = null; this.goalRoom = null; this.think = 0; this.pathVer = -1;
    this.path = new FlowField(G.world); this.ff = new FlowField(G.world);
    this.buildCd = 2; this.trapCd = 6; this.bashCd = 3; this.seenT = -99; this.supplyT = 0;
    this.walls = 12; this.traps = 3;
    // how many other caverns lie close to each cavern: dead ends get cornered, hubs have ways out
    for (const r of G.gen.rooms) {
      if (r.hub !== undefined) continue;
      this.ff.compute(r.cx, r.cy, (i) => this.passCost(i), -1, 30);
      r.hub = G.gen.rooms.filter((o) => o !== r && this.ff.cost[o.cy * G.world.w + o.cx] < Infinity).length;
    }
  }
  passCost(i) { const d = TD[G.world.t[i]]; return d.solid ? (d.door ? 1 : Infinity) : G.world.t[i] === T.WATER ? 1.5 : 1; }
  plan() {
    const w = G.world, W = w.w, h = G.player, rooms = G.gen.rooms;
    const bi = Math.floor(this.y / TILE) * W + Math.floor(this.x / TILE);
    // how long you would take to reach each cavern (its walls only slow you down)...
    const hcost = (i) => { const d = TD[w.t[i]]; if (!d.solid) return 1; if (d.built || w.t[i] === T.CRATE) return 1 + w.hp[i] / 41; return Infinity; };
    this.ff.compute(Math.floor(h.x / TILE), Math.floor(h.y / TILE), hcost, -1, 180);
    const hC = rooms.map((r) => Math.min(this.ff.cost[r.cy * W + r.cx], 180));
    this.hDist = Math.min(this.ff.cost[bi], 180); // how far you are from it, walking
    // ...against how long it takes itself
    this.ff.compute(Math.floor(this.x / TILE), Math.floor(this.y / TILE), (i) => this.passCost(i), -1, 150);
    let best = null, bs = -Infinity, alt = null, as = -Infinity;
    for (let k = 0; k < rooms.length; k++) {
      // cornered: nowhere it gets to first, so at least the place that keeps it furthest ahead of you
      const bc0 = this.ff.cost[rooms[k].cy * W + rooms[k].cx];
      if (bc0 < Infinity && bc0 > 1.5 && hC[k] - bc0 > as) { as = hC[k] - bc0; alt = rooms[k]; }
      const r = rooms[k], bc = this.ff.cost[r.cy * W + r.cx];
      // only places it reaches well before you do; of those, the one furthest from you, without running needlessly far
      if (!(bc < Infinity) || (hC[k] - bc < 8 && bc > 1.5)) continue;
      const s = hC[k] - bc * 0.35 + Math.min(r.hub, 5) * 12 - (r.hub <= 1 ? 25 : 0) + (r === this.goalRoom ? 6 : 0) + Math.random() * 2;
      if (s > bs) { bs = s; best = r; }
    }
    if (!best || (this.hDist < 12 && best === this.goalRoom && dist(this.x, this.y, best.cx * TILE + 16, best.cy * TILE + 16) < 2 * TILE && alt)) best = alt || best;
    if (best && best !== this.goalRoom) { this.goalRoom = best; this.goal = { x: best.cx, y: best.cy }; this.pathVer = -1; }
    void bi;
  }
  hurt(dmg, sx, sy) {
    if (!this.alive) return;
    this.hp -= dmg; this.hurtT = 0.35; this.think = 0;
    const a = Math.atan2(this.y - sy, this.x - sx);
    this.kx += Math.cos(a) * 380; this.ky += Math.sin(a) * 380;
    this.stam = Math.max(this.stam, 60); this.exhausted = false;
    Sound.hurt(); G.flash = Math.max(G.flash, 0.25);
    G.fx.burst(18, () => ({ x: this.x, y: this.y, vx: Math.cos(a) * rr(40, 170) + rr(-60, 60), vy: Math.sin(a) * rr(40, 170) + rr(-60, 60), vz: rr(20, 80), g: 260, life: rr(0.4, 0.8), size: rr(1.5, 3), col: '#2e2824', drag: 2, decal: Math.random() < 0.4 ? 'stain' : null }));
    if (this.hp <= 0) { this.hp = 0; this.alive = false; G.addDecal('stain', this.x, this.y, 40, Math.random() * TAU, 1); G.huntEnd(true); }
    else G.toast(this.hp > 50 ? 'You got it! It is bleeding.' : 'It is badly hurt. Finish it!', 'gold');
  }
  update(dt) {
    if (!this.alive) return;
    const w = G.world, W = w.w, h = G.player;
    const hd = dist(this.x, this.y, h.x, h.y);
    const sees = hd < 13 * TILE && w.los(this.x, this.y, h.x, h.y);
    // it hears you coming long before it sees you
    if (sees || (this.hDist || 999) < 30) this.seenT = G.time;
    const chased = G.time - this.seenT < 3;
    this.think -= dt; this.buildCd -= dt; this.trapCd -= dt; this.bashCd -= dt; this.hurtT -= dt; this.supplyT += dt;
    this.swing = Math.max(0, this.swing - dt * 3.6);
    if (this.supplyT > 12) { this.supplyT = 0; this.walls = Math.min(12, this.walls + 1); if (this.traps < 3 && Math.random() < 0.4) this.traps++; }
    if (this.think <= 0) { this.think = chased ? 0.8 : 1.4; this.plan(); }
    // a route to its goal, redone when the cave changes
    if (this.goal && (this.pathVer !== w.version || this.path.target !== this.goal.y * W + this.goal.x)) {
      this.path.compute(this.goal.x, this.goal.y, (i) => this.passCost(i), Math.floor(this.y / TILE) * W + Math.floor(this.x / TILE));
      this.pathVer = w.version;
    }
    // follow the route downhill
    let dx = 0, dy = 0;
    const mx = Math.floor(this.x / TILE), my = Math.floor(this.y / TILE), c = this.path.cost, i = my * W + mx;
    if (this.goal && !(mx === this.goal.x && my === this.goal.y)) {
      let best = -1, bc = c[i] < Infinity ? c[i] : Infinity;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        if (!ox && !oy) continue;
        const nx = mx + ox, ny = my + oy;
        if (!w.inb(nx, ny)) continue;
        const j = ny * W + nx;
        if (!(c[j] < Infinity) || this.passCost(j) === Infinity) continue;
        let mul = 1;
        if (ox && oy) { if (w.solid(mx + ox, my) || w.solid(mx, my + oy)) continue; mul = 1.4142; }
        const sc = c[j] + this.passCost(j) * mul;
        if (sc <= bc + 1e-6 || bc === Infinity) { bc = sc; best = j; }
      }
      if (best >= 0) { dx = (best % W) * TILE + 16 - this.x; dy = ((best / W) | 0) * TILE + 16 - this.y; }
      else { dx = this.goal.x * TILE + 16 - this.x; dy = this.goal.y * TILE + 16 - this.y; }
    }
    // run when it is being chased
    if (this.exhausted && this.stam > 40) this.exhausted = false;
    const dl = Math.hypot(dx, dy);
    this.sprinting = chased && dl > 1 && !this.exhausted && this.stam > 0;
    const sp = this.sprinting ? 255 : 120;
    if (this.sprinting) { this.stam -= 12 * dt; if (this.stam <= 0) { this.stam = 0; this.exhausted = true; } }
    else this.stam = Math.min(100, this.stam + 12 * dt);
    const tvx = dl > 1 ? (dx / dl) * sp : 0, tvy = dl > 1 ? (dy / dl) * sp : 0;
    this.vx = damp(this.vx, tvx, 12, dt); this.vy = damp(this.vy, tvy, 12, dt);
    this.kx = damp(this.kx, 0, 7, dt); this.ky = damp(this.ky, 0, 7, dt);
    w.moveCircle(this, (this.vx + this.kx) * dt, (this.vy + this.ky) * dt);
    const face = sees && hd < 4 * TILE ? Math.atan2(h.y - this.y, h.x - this.x) : dl > 1 ? Math.atan2(dy, dx) : null;
    if (face !== null) this.face += angDiff(this.face, face) * Math.min(1, dt * 12);
    if (!chased && G.time - this.seenT > 5) this.hp = Math.min(100, this.hp + 2.5 * dt);
    // footsteps you can hear
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > 25) {
      this.walk += speed * dt * 0.075; this.stepD -= speed * dt;
      if (this.stepD <= 0) {
        this.stepD = this.sprinting ? 40 : 34;
        const v = Math.pow(clamp(1 - hd / (16 * TILE), 0, 1), 1.5);
        if (v > 0.02) Sound.step(v * (this.sprinting ? 0.35 : 0.18), clamp((this.x - h.x) / (9 * TILE), -1, 1), w.tileAt(this.x, this.y) === T.WATER);
      }
    }
    // in a corridor = rock on both sides across the way it is going
    const across = Math.abs(dx) > Math.abs(dy) ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
    const corridor = across.every(([ax, ay]) => w.solid(mx + ax, my + ay));
    // wall off the corridor behind it
    if ((sees || this.hDist < 9) && hd < 10 * TILE && hd > 1.6 * TILE && this.buildCd <= 0 && this.walls > 0) {
      const a = Math.atan2(h.y - this.y, h.x - this.x);
      const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].sort((p, q) => -(p[0] * Math.cos(a) + p[1] * Math.sin(a)) + (q[0] * Math.cos(a) + q[1] * Math.sin(a)));
      for (const [ox, oy] of opts.slice(0, 2)) {
        const tx = mx + ox, ty = my + oy;
        const side = ox ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
        if (w.get(tx, ty) !== T.FLOOR || G.objectAt(tx, ty) || !side.every(([sx, sy]) => w.solid(tx + sx, ty + sy))) continue;
        if (w.circleHitsTile(this.x, this.y, this.r + 1, tx, ty) || w.circleHitsTile(h.x, h.y, h.r + 2, tx, ty)) continue;
        w.setTile(tx, ty, Math.random() < 0.6 ? T.W_STONE : T.W_WOOD, 1.35);
        this.walls--; this.buildCd = 2.4; this.swing = 1; this.swingTool = 'hammer';
        Sound.build('stone');
        G.fx.burst(10, () => ({ x: tx * TILE + 16 + rr(-14, 14), y: ty * TILE + 16 + rr(-14, 14), vx: rr(-30, 30), vy: rr(-30, 30), life: rr(0.6, 1.2), size: rr(3, 5), size2: rr(8, 12), col: '#7a6e62', alpha: 0.35, drag: 2.5 }));
        break;
      }
      if (this.buildCd <= 0) this.buildCd = 0.3;
    }
    // a spike trap in a narrow spot
    if (chased && corridor && this.trapCd <= 0 && this.traps > 0 && hd > 2.5 * TILE && !G.objectAt(mx, my)) {
      G.traps.push({ x: mx * TILE + 16, y: my * TILE + 16, armed: true });
      this.traps--; this.trapCd = 9; Sound.build('metal');
    }
    // too close: it swings its hammer at you
    if (hd < 46 && this.bashCd <= 0 && h.stunT <= 0) {
      const a = Math.atan2(h.y - this.y, h.x - this.x);
      h.stunT = 1.2; h.kx += Math.cos(a) * 320; h.ky += Math.sin(a) * 320;
      this.bashCd = 6.5; this.swing = 1; this.swingTool = 'hammer';
      Sound.bash(); G.shake = Math.max(G.shake, 8);
      G.fx.burst(14, () => ({ x: h.x, y: h.y, vx: rr(-150, 150), vy: rr(-150, 150), life: rr(0.2, 0.5), size: 1.4, col: '#ffd27a', glow: true, shape: 'l', drag: 4 }));
      G.toast('It smashed you with its hammer!', 'warn');
    }
  }
  draw(ctx) { Player.prototype.draw.call(this, ctx); }
}

// ===== js/input.js =====
'use strict';
// ---------- input: keyboard, mouse, touch joystick + buttons ----------
// Produces one plain object per frame ({move, sprint, buildHeld, buildPressed, useHeld}),
// which is exactly what a remote player would send over the network later.
const Input = {
  keys: new Set(),
  move: { x: 0, y: 0 },
  sprint: false, buildHeld: false, buildPressed: false, useHeld: false,
  mouse: { x: 0, y: 0, moved: -1e9, l: false, r: false, inside: false },
  joy: { id: null, bx: 0, by: 0, vx: 0, vy: 0 },
  touch: { sprint: false, build: false, use: false, sprintToggle: false },
  btnPtr: {}, btnEl: {},
  actions: [],
  isTouch: false,
  _buildPrev: false,

  init(canvas) {
    const K = this.keys;
    addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
      if (e.repeat) { K.add(e.code); return; }
      K.add(e.code);
      const map = { KeyQ: 'prev', KeyE: 'next', KeyR: 'eat', KeyT: 'drink', KeyH: 'heal', KeyG: 'flare', KeyM: 'map', Escape: 'pause', KeyP: 'pause', KeyZ: 'toolH', KeyX: 'toolP', Digit0: 'sel9', Minus: 'sel10', Equal: 'sel11', KeyB: 'sel12', KeyV: 'sel13', KeyN: 'sel14', KeyJ: 'sel15', KeyK: 'sel16', KeyL: 'sel17', KeyU: 'sel18', Tab: 'builds', KeyC: 'chat', Enter: 'chat' };
      if (map[e.code]) this.actions.push(map[e.code]);
      const d = /^Digit([1-9])$/.exec(e.code);
      if (d) this.actions.push('sel' + (d[1] - 1));
    });
    addEventListener('keyup', (e) => K.delete(e.code));
    addEventListener('blur', () => { K.clear(); this.mouse.l = this.mouse.r = false; this.releaseAll(); this.actions.push('blur'); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.releaseAll(); });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.actions.push(e.deltaY > 0 ? 'next' : 'prev'); }, { passive: false });

    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') {
        this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.moved = performance.now();
        if (e.button === 0) this.mouse.l = true;
        if (e.button === 2) this.mouse.r = true;
        return;
      }
      this.setTouch(true);
      e.preventDefault();
      // a quick tap anywhere builds on the spot you tapped (a drag on the left is the joystick)
      this.tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
      // left side = joystick
      if (e.clientX < innerWidth * 0.55 && e.pointerId !== this.joy.id) {
        this.joy.id = e.pointerId;
        this.joy.bx = e.clientX; this.joy.by = e.clientY;
        this.joy.vx = this.joy.vy = 0;
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        this.drawJoy(true);
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.moved = performance.now(); this.mouse.inside = true;
        this.setTouch(false);
        return;
      }
    });
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' || e.pointerId !== this.joy.id) return;
      const R = 52;
      let dx = e.clientX - this.joy.bx, dy = e.clientY - this.joy.by;
      const d = Math.hypot(dx, dy);
      if (d > R) { // base follows the finger so you never run out of stick
        this.joy.bx += (dx / d) * (d - R); this.joy.by += (dy / d) * (d - R);
        dx = e.clientX - this.joy.bx; dy = e.clientY - this.joy.by;
      }
      let vx = dx / R, vy = dy / R;
      const m = Math.hypot(vx, vy), dz = 0.1;
      if (m < dz) { vx = vy = 0; this.joy.aim = m > 0.03 ? Math.atan2(dy, dx) : null; }
      else { const k = Math.min(1, (m - dz) / (1 - dz)) / m; vx *= k; vy *= k; this.joy.aim = null; }
      this.joy.vx = vx; this.joy.vy = vy;
      this.drawJoy(true, dx, dy);
    });
    const end = (e) => {
      if (e.pointerType === 'mouse') {
        if (e.button === 0) this.mouse.l = false;
        if (e.button === 2) this.mouse.r = false;
        return;
      }
      if (e.pointerId === this.joy.id) this.releaseJoy();
      const tp = this.tap;
      if (tp && tp.id === e.pointerId) {
        this.tap = null;
        if (Math.hypot(e.clientX - tp.x, e.clientY - tp.y) < 12 && performance.now() - tp.t < 300) { this.tapAt = { x: tp.x, y: tp.y }; this.actions.push('tap'); }
      }
      for (const k in this.btnPtr) if (this.btnPtr[k] === e.pointerId) this.releaseBtn(k);
    };
    // a finger lifted anywhere on the page lets go, not only over the game itself
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    addEventListener('pointerup', end, true);
    addEventListener('pointercancel', end, true);
    canvas.addEventListener('lostpointercapture', (e) => { if (e.pointerId === this.joy.id && e.pointerType !== 'mouse') this.releaseJoy(); });
    // safety net: when no finger is left on the screen, nothing can still be held
    const allUp = (e) => { if (e.touches.length === 0) this.releaseAll(); };
    addEventListener('touchend', allUp, true);
    addEventListener('touchcancel', allUp, true);
    canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.mouse.inside = false; });

    // touch buttons
    const hold = (id, key) => {
      const el = document.getElementById(id);
      this.btnEl[key] = el;
      const on = (e) => { e.preventDefault(); e.stopPropagation(); this.touch[key] = true; this.btnPtr[key] = e.pointerId; el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (_) {} };
      const off = (e) => { e.preventDefault(); this.releaseBtn(key); };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointercancel', off);
      el.addEventListener('lostpointercapture', off);
    };
    hold('tSprint', 'sprint'); hold('tBuild', 'build'); hold('tUse', 'use');

    if (matchMedia('(pointer: coarse)').matches) this.setTouch(true);
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    this.drawJoy(false);
    addEventListener('resize', () => this.drawJoy(this.joy.id !== null));
  },

  releaseJoy() {
    this.joy.id = null; this.joy.vx = this.joy.vy = 0; this.joy.aim = null;
    this.drawJoy(false);
  },
  releaseBtn(key) {
    this.touch[key] = false; this.btnPtr[key] = null;
    if (this.btnEl[key]) this.btnEl[key].classList.remove('on');
  },
  // let go of the stick and every touch button (lost focus, paused, all fingers lifted)
  releaseAll() {
    if (this.joy.id !== null) this.releaseJoy();
    for (const k in this.btnEl) this.releaseBtn(k);
  },

  setTouch(on) {
    if (this.isTouch === on) return;
    this.isTouch = on;
    document.body.classList.toggle('touch', on);
  },

  drawJoy(active, dx = 0, dy = 0) {
    const base = document.getElementById('joy'), knob = document.getElementById('joyKnob');
    if (!base) return;
    if (!active) { // resting spot so players know where it is
      this.joy.restX = 96 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safeL')) || 0);
      this.joy.restY = innerHeight - 110;
    }
    const x = active ? this.joy.bx : this.joy.restX, y = active ? this.joy.by : this.joy.restY;
    base.style.transform = `translate(${x}px,${y}px)`;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    base.classList.toggle('on', active);
  },

  // Called once per frame by the game.
  poll() {
    const K = this.keys;
    let x = 0, y = 0;
    if (K.has('KeyA') || K.has('ArrowLeft')) x -= 1;
    if (K.has('KeyD') || K.has('ArrowRight')) x += 1;
    if (K.has('KeyW') || K.has('ArrowUp')) y -= 1;
    if (K.has('KeyS') || K.has('ArrowDown')) y += 1;
    if (x || y) { const m = Math.hypot(x, y); x /= m; y /= m; }
    if (this.joy.id !== null) { x += this.joy.vx; y += this.joy.vy; }
    this.move.x = x; this.move.y = y;
    this.aim = this.joy.id !== null ? this.joy.aim : null; // tiny stick nudge = turn without walking
    this.sprint = K.has('ShiftLeft') || K.has('ShiftRight') || this.touch.sprint;
    const build = K.has('Space') || this.mouse.l || this.touch.build;
    this.buildPressed = build && !this._buildPrev;
    this._buildPrev = build;
    this.buildHeld = build;
    const use = K.has('KeyF') || this.mouse.r || this.touch.use;
    this.usePressed = use && !this._usePrev;
    this._usePrev = use;
    this.useHeld = use;
  },
  mouseActive() { return !this.isTouch && this.mouse.inside && performance.now() - this.mouse.moved < 2500; },
};

// ===== js/ui.js =====
'use strict';
// ---------- HUD (DOM) ----------
const UI = {
  dirty: true,
  showMap: true,
  els: {},
  init() {
    const $ = (id) => document.getElementById(id);
    this.els = {
      hud: $('hud'), hp: $('barHp'), food: $('barFood'), water: $('barWater'), stam: $('barStam'),
      gear: $('gear'), clock: $('clock'), toasts: $('toasts'), consum: $('consum'), hotbar: $('hotbar'),
      map: $('minimap'), tUse: $('tUse'), keyHint: $('keyHint'),
    };
    this.fills = {};
    for (const k of ['hp', 'food', 'water', 'stam']) this.fills[k] = this.els[k].querySelector('.fill');
    this.mapCtx = this.els.map.getContext('2d');

    // hotbar: folded up it is one small button showing what you build; tap it (or Tab) to open every build
    const keyName = (i) => (i < 9 ? String(i + 1) : ['0', '-', '=', 'B', 'V', 'N', 'J', 'K', 'L', 'U'][i - 9] || '');
    this.els.hotbar.innerHTML = '<button class="cur" aria-label="Choose what to build" aria-expanded="false"><canvas class="ico" width="64" height="64"></canvas><span class="ct"><b></b><span class="c"></span></span><span class="car">&#9650;</span></button>' +
      '<div class="pick hidden"><div class="slots">' + BUILDS.map((b, i) =>
      `<button class="hs" data-i="${i}" aria-label="${b.name}"><span class="k">${keyName(i)}</span>${Tex.ico(b.id)}<span class="c"></span></button>`).join('') + '</div>' +
      '<button class="hbArrow l hidden" aria-label="Scroll builds left">&#8249;</button><button class="hbArrow r hidden" aria-label="Scroll builds right">&#8250;</button></div>';
    Tex.paint(this.els.hotbar);
    this.cur = this.els.hotbar.querySelector('.cur');
    this.pickEl = this.els.hotbar.querySelector('.pick');
    this.cur.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.toggleBuilds(); });
    // touching the game itself folds the builds away again
    document.getElementById('game').addEventListener('pointerdown', () => { if (this.buildsOpen) { this.toggleBuilds(false); Input.tap = null; } });
    this.slotRow = this.els.hotbar.querySelector('.slots');
    this.slots = [...this.els.hotbar.querySelectorAll('.hs')];
    this.lastSel = -1;
    this.initHotbarScroll();
    // tap your hammer or pickaxe to switch to another one you own
    this.els.gear.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('[data-tool]');
      if (!el || G.state !== 'play') return;
      e.preventDefault(); e.stopPropagation();
      G.player.cycleTool(el.dataset.tool);
    });
    this.crates = []; this.crateT = 0;

    // consumables
    this.els.consum.innerHTML = USE_ORDER.map((id) =>
      `<button class="cs hidden" data-id="${id}" aria-label="${ITEMS[id].name}" title="${ITEMS[id].name}"><span class="k">${ITEMS[id].key}</span>${Tex.ico(id)}<span class="n"></span></button>`).join('');
    Tex.paint(this.els.consum);
    this.cs = [...this.els.consum.querySelectorAll('.cs')];
    this.cs.forEach((c) => c.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (G.state === 'play') G.player.consume(c.dataset.id); }));

    $('btnMap').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.toggleMap(); });
    $('btnPause').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); G.pause(true); });

    // the cave man's shop
    $('shopList').addEventListener('click', (e) => { const b = e.target.closest('[data-buy]'); if (b) G.buy(+b.dataset.buy); });
    $('shopSell').addEventListener('click', (e) => { const b = e.target.closest('[data-sell]'); if (b) G.sell(+b.dataset.sell); });
    $('shopClose').addEventListener('click', () => this.closeShop());
    Tex.paint($('shop'));
    this.initChat();
    setTimeout(() => this.els.keyHint.style.opacity = '0', 25000);
  },
  // The row scrolls itself rather than relying on the browser, because the game turns off
  // touch panning everywhere so swipes steer the player instead of moving the page.
  initHotbarScroll() {
    const row = this.slotRow, arrows = this.els.hotbar.querySelectorAll('.hbArrow');
    let drag = null, fling = 0, flingRaf = 0;
    const stopFling = () => { if (flingRaf) cancelAnimationFrame(flingRaf); flingRaf = 0; };
    const glide = () => {
      fling *= 0.92;
      if (Math.abs(fling) < 0.3) { flingRaf = 0; return; }
      row.scrollLeft -= fling;
      flingRaf = requestAnimationFrame(glide);
    };
    const pick = (x, y) => { const el = document.elementFromPoint(x, y); const s = el && el.closest('.hs'); if (s) { G.select(+s.dataset.i); this.toggleBuilds(false); } };
    row.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      // with a mouse, don't let a button take focus (Space builds, and must not press it again)
      if (e.pointerType === 'mouse') { e.preventDefault(); if (e.button !== 0) return; }
      stopFling();
      drag = { id: e.pointerId, x0: e.clientX, sl: row.scrollLeft, moved: false, lx: e.clientX, t: performance.now(), v: 0 };
      try { row.setPointerCapture(e.pointerId); } catch (_) {}
    });
    row.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0;
      if (!drag.moved && Math.abs(dx) > 8) drag.moved = true;
      if (!drag.moved) return;
      row.scrollLeft = drag.sl - dx;
      const now = performance.now(), dt = Math.max(1, now - drag.t);
      drag.v = drag.v * 0.6 + ((e.clientX - drag.lx) / dt) * 16 * 0.4; // pixels per frame
      drag.lx = e.clientX; drag.t = now;
    });
    const up = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      if (!d.moved) pick(e.clientX, e.clientY);
      else if (performance.now() - d.t < 80 && Math.abs(d.v) > 1) { fling = d.v; flingRaf = requestAnimationFrame(glide); }
    };
    row.addEventListener('pointerup', up);
    row.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) drag = null; });
    row.addEventListener('lostpointercapture', (e) => { if (drag && e.pointerId === drag.id && !drag.moved) drag = null; });
    // the mouse wheel over the row scrolls it sideways
    row.addEventListener('wheel', (e) => { e.preventDefault(); stopFling(); row.scrollLeft += e.deltaY + e.deltaX; }, { passive: false });
    arrows.forEach((a) => {
      a.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation(); stopFling();
        const dir = a.classList.contains('l') ? -1 : 1;
        row.scrollTo({ left: row.scrollLeft + dir * row.clientWidth * 0.7, behavior: 'smooth' });
      });
    });
    // arrows show only where more builds are hidden
    const showArrows = () => {
      const max = row.scrollWidth - row.clientWidth;
      arrows[0].classList.toggle('hidden', row.scrollLeft <= 2);
      arrows[1].classList.toggle('hidden', row.scrollLeft >= max - 2);
    };
    this.showArrows = showArrows;
    row.addEventListener('scroll', showArrows, { passive: true });
    addEventListener('resize', showArrows);
  },
  // ---------- quick chat (online): a grid of set lines, nothing can be typed ----------
  initChat() {
    const $ = (id) => document.getElementById(id), keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];
    const pick = $('chatPick'), btn = $('btnChat');
    if (!pick || !btn) return;
    pick.innerHTML = CHAT_LINES.map((t, i) => `<button data-chat="${i}"><span class="k">${keys[i]}</span>${t}</button>`).join('');
    pick.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-chat]');
      e.preventDefault(); e.stopPropagation();
      if (b) G.chatSend(+b.dataset.chat);
    });
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.toggleChat(); });
    const hide = $('btnChatHide');
    if (hide) hide.addEventListener('click', () => {
      this.chatHidden = !this.chatHidden;
      hide.textContent = this.chatHidden ? 'Show chat' : 'Hide chat';
      $('chatLog').classList.toggle('hidden', this.chatHidden);
      if (this.chatHidden) G.bubbles = G.bubbles.filter((b) => b.who === G.player);
    });
  },
  toggleChat(on = !this.chatOpen) {
    const pick = document.getElementById('chatPick');
    if (!pick) return;
    if (!G.online()) on = false;
    this.chatOpen = on;
    pick.classList.toggle('hidden', !on);
    document.body.classList.toggle('chatting', on); // on phones the open panel sits where the log is
    if (on) Input.releaseAll();
  },
  // the last few lines, newest at the bottom; they fade after a while
  chatLine(name, text, mine) {
    const log = document.getElementById('chatLog');
    if (!log) return;
    const el = document.createElement('div');
    el.className = 'cl' + (mine ? ' me' : '');
    const b = document.createElement('b'); b.textContent = name + ': ';
    el.appendChild(b); el.appendChild(document.createTextNode(text));
    log.appendChild(el);
    while (log.children.length > 5) log.firstChild.remove();
    setTimeout(() => el.classList.add('out'), 9000);
    setTimeout(() => el.remove(), 9800);
  },
  toggleBuilds(on = !this.buildsOpen) {
    if (G.player && G.player.hunter) on = false;
    this.buildsOpen = on;
    this.pickEl.classList.toggle('hidden', !on);
    this.els.hotbar.classList.toggle('open', on);
    this.cur.setAttribute('aria-expanded', String(on));
    if (on) { this.lastSel = -1; this.dirty = true; }
  },

  // ---------- the cave man's shop ----------
  openShop() {
    if (this.shopOpen) return;
    this.shopOpen = true;
    Input.releaseAll();
    document.getElementById('shopSay').textContent = '"' + KEEPER_LINES[Math.floor(Math.random() * KEEPER_LINES.length)] + '"';
    document.getElementById('shop').classList.remove('hidden');
    this.shopDirty = true;
    this.renderShop();
  },
  closeShop() {
    if (!this.shopOpen) return;
    this.shopOpen = false;
    document.getElementById('shop').classList.add('hidden');
  },
  renderShop() {
    this.shopDirty = false;
    const c = G.camp, p = G.player;
    if (!c) return;
    document.getElementById('shopGold').textContent = p.count('gold');
    const row = (attr, icon, name, sub, price, ok) => `<button class="srow${ok ? '' : ' no'}" ${attr}>${Tex.ico(icon)}<span class="sn"><b>${name}</b>${sub ? `<i>${sub}</i>` : ''}</span><span class="sp">${price}</span></button>`;
    const goldTag = (n) => `${Tex.ico('gold', 'gold')}${n}`;
    document.getElementById('shopList').innerHTML = c.stock.length ? c.stock.map((s, k) => {
      const it = ITEMS[s.id], have = s.unique && p.owns(s.id);
      return row(`data-buy="${k}"`, s.id, `${it.name}${s.n > 1 ? ' ×' + s.n : ''}`, s.unique ? (have ? 'you have one' : it.desc) : it.desc || '', goldTag(s.price), !have && p.count('gold') >= s.price);
    }).join('') : '<p class="dim">Nothing left. He will find more soon.</p>';
    document.getElementById('shopSell').innerHTML = (c.buys || []).map(([id, n, g, deal], k) =>
      row(`data-sell="${k}"`, id, `${n} ${ITEMS[id].name.toLowerCase()}`, `you have ${p.count(id)}${deal ? ' · good price' : ''}`, '+' + goldTag(g), p.count(id) >= n)).join('');
    Tex.paint(document.getElementById('shop'));
    this.shopNext = '';
  },

  // ---------- difficulty picker on the menu ----------
  initModes() {
    const box = document.getElementById('modes'), desc = document.getElementById('modeDesc'), best = document.getElementById('best'), start = document.getElementById('btnStart');
    box.innerHTML = MODE_ORDER.map((id) => `<button class="mode m-${id}" data-mode="${id}" role="radio">${MODES[id].name}</button>`).join('');
    const show = () => {
      for (const b of box.children) { const on = b.dataset.mode === G.modeId; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }
      desc.textContent = G.mode.desc;
      start.textContent = G.mode.reverse ? 'Start the hunt' : 'Enter the caves';
      const b = Save.best(G.modeId);
      best.textContent = b ? (G.mode.reverse ? `Fastest catch: ${fmtTime(b)}` : `Your best on ${G.mode.name.toLowerCase()}: ${fmtTime(b)}`) : '';
    };
    box.addEventListener('click', (e) => {
      const b = e.target.closest('.mode');
      if (!b || b.dataset.mode === G.modeId) return;
      G.setMode(b.dataset.mode);
      show();
      newGame((Math.random() * 1e9) | 0); // the cave behind the menu, ready for this difficulty
    });
    show();
  },
  toggleMap() { this.showMap = !this.showMap; this.els.map.classList.toggle('hidden', !this.showMap); },

  toast(text, kind = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.textContent = text;
    const box = this.els.toasts;
    // drop duplicates that are still on screen
    for (const c of box.children) if (c.textContent === text && !c.classList.contains('out')) { c.remove(); break; }
    box.appendChild(el);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => el.classList.add('out'), kind === 'gold' ? 4200 : 2600);
    setTimeout(() => el.remove(), kind === 'gold' ? 4900 : 3300);
  },

  update() {
    const p = G.player;
    const set = (k, v, low) => {
      const pct = clamp(v, 0, 100);
      const w = pct.toFixed(1) + '%';
      if (this.fills[k].style.width !== w) this.fills[k].style.width = w;
      this.els[k].classList.toggle('low', low);
    };
    const bot = G.bot;
    if (bot) set('hp', bot.hp, bot.hp < 30); // reverse: the heart is its health
    else set('hp', p.hp, p.hp < 30);
    set('food', p.hunger, p.hunger < 25);
    set('water', p.thirst, p.thirst < 25);
    this.els.food.classList.toggle('dry', !!p.inCamp); this.els.water.classList.toggle('dry', !!p.inCamp);
    set('stam', p.stam, false);
    this.els.stam.classList.toggle('exh', p.exhausted);
    // the clock: time survived and the day; while it sleeps, how long until it wakes; reverse: time left to catch it
    let ct = fmtTime(G.time), sub = G.ladder ? 'Find the ladder' : `Day ${G.day} / ${RESCUE.day}`;
    if (bot) { ct = fmtTime(Math.max(0, HUNT.limit - G.time)); sub = p.stunT > 0 && G.time < HUNT.head ? `You wake in ${Math.ceil(p.stunT)}` : 'Catch it'; }
    else {
      let wake = Infinity;
      for (const m of G.monsters) if (m.state === 'dormant') wake = Math.min(wake, m.wakeAt - G.time);
      if (Tut.on && wake > 0) sub = 'It sleeps';
      else if (wake > 0 && wake < 3600 && !G.sleep) sub = `Wakes in ${Math.ceil(wake)}`;
      if (p.inCamp) sub = 'Safe camp';
      if (G.sleep && G.sleep.wait) sub = 'In bed';
    }
    if (this.clockT !== ct || this.clockD !== sub) {
      this.clockT = ct; this.clockD = sub;
      this.els.clock.innerHTML = `${ct}<span class="day${sub.startsWith('It') || sub.startsWith('Wakes') ? ' wake' : p.inCamp ? ' camp' : G.ladder ? ' sky' : ''}">${sub}</span>`;
    }
    // reverse: your buffs, counting down
    if (bot) {
      const bs = Object.entries(G.buffs).map(([k, v]) => `${BUFFS[k].name} ${Math.ceil(v)}`).join('|');
      if (bs !== this.buffStr) { this.buffStr = bs; this.els.gear.innerHTML = Object.entries(G.buffs).map(([k, v]) => `<div class="buff">${BUFFS[k].name} <b>${Math.ceil(v)}</b></div>`).join(''); }
    }

    // contextual label on the mobile USE button
    if (Input.isTouch) {
      let label = 'MINE';
      const tg = G.target;
      const m = G.nearestMonster(p.x, p.y);
      if (p.hunter) label = 'SMASH';
      else if (G.downFriendNear(p.x, p.y)) label = 'REVIVE';
      else if (G.ladder && dist(G.ladder.x, G.ladder.y, p.x, p.y) < 30) label = 'CLIMB';
      else if ((m && m.state !== 'dormant' && p.bashCd <= 0 && dist(p.x, p.y, m.x, m.y) < 48) || G.critters.some((c) => dist(c.x, c.y, p.x, p.y) < 40)) label = 'BASH';
      else if (Net.settings.pvp === 'on' && G.online() && G.friendInFront(p)) label = 'HIT';
      else if (G.nearKeeper()) label = 'TRADE';
      else if (G.nearBed(tg)) label = 'SLEEP';
      else if (tg) {
        const t = G.world.get(tg.tx, tg.ty);
        if (t === T.WATER || G.world.tileAt(p.x, p.y) === T.WATER) label = 'DRINK';
        else if (t === T.CRATE) label = 'OPEN';
        else if (TD[t].built) label = 'TAKE';
      }
      if (this.els.tUse.textContent !== label) this.els.tUse.textContent = label;
    }

    if (this.dirty) { this.dirty = false; this.refresh(); }
    if (this.shopOpen && this.shopDirty) this.renderShop();
    // the countdown to his next trades
    if (this.shopOpen && G.camp && G.camp.nextStock != null) {
      const s = Math.max(0, Math.ceil(G.camp.nextStock - G.time)), t = `New trades in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      if (t !== this.shopNext) { this.shopNext = t; document.getElementById('shopNext').textContent = t; }
    }
    if (this.showMap) this.drawMap();
  },

  refresh() {
    const p = G.player;
    document.body.classList.toggle('reverse', !!p.hunter);
    this.shopDirty = true;
    const costHTML = (b) => {
      if (b.fix) return p.W ? '<i class="ok">fix · reinforce</i>' : '<i class="no">needs a wrench</i>';
      if (b.once && G.bed) return '<i class="ok">pack up</i>';
      return Object.entries(b.cost).map(([k, v]) => `<i class="${p.count(k) < v ? 'no' : ''}">${Tex.ico(k)}${v}</i>`).join('');
    };
    this.slots.forEach((s, i) => {
      const b = BUILDS[i];
      s.classList.toggle('sel', i === p.sel);
      s.classList.toggle('lock', !!(p.H.tier < b.req || (b.fix && !p.W)));
      const cost = Object.entries(b.cost).map(([k, v]) => `${v} ${ITEMS[k].name.toLowerCase()}`).join(' + ');
      const done = b.once && !!G.bed;
      s.classList.toggle('done', done);
      s.querySelector('.c').innerHTML = b.fix ? (p.W ? '<i class="ok">fix</i>' : '') : costHTML(b);
      Tex.paint(s);
      s.title = b.fix ? (p.W ? `Fix wall: aim at one of your walls to fix it${p.W.rf ? ', or make a whole one stronger' : ''}` : 'Fix wall: find a wrench first') : done ? `${b.name}: you have one (it is on your map). Aim at it and build to pack it up.` : `${b.name}: ${cost}`;
    });
    // the folded bar: the chosen build, its cost, and whether you can make it
    const b = BUILDS[p.sel];
    this.cur.querySelector('.ico').dataset.ic = b.id;
    this.cur.querySelector('b').textContent = b.name;
    this.cur.querySelector('.c').innerHTML = costHTML(b);
    Tex.paint(this.cur);
    this.cur.classList.toggle('lock', !!(p.H.tier < b.req || (b.fix && !p.W)));
    this.cur.title = Input.isTouch ? 'Tap to choose what to build' : 'Click or press Tab to choose what to build (Q / E, 1-9, 0, -, =, B, V, N, J, K, L, U, wheel)';
    // when you pick another build (keys, wheel), bring it into view; otherwise leave the row where you scrolled it
    const selEl = this.slots[p.sel], row = this.slotRow;
    if (selEl && p.sel !== this.lastSel && row.scrollWidth > row.clientWidth + 2) {
      const l = selEl.offsetLeft - row.offsetLeft, r = l + selEl.offsetWidth;
      if (l < row.scrollLeft + 30) row.scrollTo({ left: l - 36, behavior: 'smooth' });
      else if (r > row.scrollLeft + row.clientWidth - 30) row.scrollTo({ left: r - row.clientWidth + 36, behavior: 'smooth' });
    }
    this.lastSel = p.sel;
    this.showArrows();
    let any = false;
    this.cs.forEach((c) => {
      const n = p.count(c.dataset.id);
      c.classList.toggle('hidden', n <= 0);
      if (n > 0) any = true;
      c.querySelector('.n').textContent = n;
    });
    this.els.consum.classList.toggle('hidden', !any);
    // gear: current hammer, pickaxe, relics, materials
    if (p.hunter) return; // the gear row shows your buffs instead
    const html = [
      `<div class="g${p.hammers.size > 1 ? ' sw' : ''}" data-tool="hammer" title="${p.H.name}: ${p.H.desc}${p.hammers.size > 1 ? ' (Z or tap to switch)' : ''}">${Tex.ico(p.hammer, p.H.name)}${p.hammers.size > 1 ? `<i>${p.hammers.size}</i>` : ''}</div>`,
      `<div class="g${p.picks.size > 1 ? ' sw' : ''}" data-tool="pick" title="${p.P.name}: ${p.P.desc}${p.picks.size > 1 ? ' (X or tap to switch)' : ''}">${Tex.ico(p.pick, p.P.name)}${p.picks.size > 1 ? `<i>${p.picks.size}</i>` : ''}</div>`,
      ...(p.wrench ? [`<div class="g" title="${p.W.name}: ${p.W.desc} (use Fix wall)">${Tex.ico(p.wrench, p.W.name)}</div>`] : []),
      ...[...p.relics].map((r) => `<div class="g relic" title="${ITEMS[r].name}: ${ITEMS[r].desc}">${Tex.ico(r, ITEMS[r].name)}</div>`),
    ].join('');
    this.els.gear.innerHTML = html + '<div class="brk"></div>' +
      MATS.filter((k, i) => i < 4 || p.count(k) > 0).map((k) => `<div class="mat" title="${ITEMS[k].name}">${Tex.ico(k, ITEMS[k].name)}<b>${p.count(k)}</b></div>`).join('');
    Tex.paint(this.els.gear);
  },

  // your bed: a bed picture in a soft ring; far away it sits on the edge with an arrow toward it
  drawBedMark(g, S, z, px, py, b = G.bed, icon = Tex.icon.b_bed, col = '#bfe2ff', fill = 'rgba(16,30,44,0.92)') {
    const e = S / 2 - 11;
    let bx = (b.x / TILE - px) * z, by = (b.y / TILE - py) * z;
    const off = Math.max(Math.abs(bx), Math.abs(by)) > e;
    if (off) { const k = e / Math.max(Math.abs(bx), Math.abs(by)); bx *= k; by *= k; }
    const x = S / 2 + bx, y = S / 2 + by, r = 8.5;
    g.save();
    g.shadowColor = col; g.shadowBlur = 8;
    g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.shadowBlur = 0; g.lineWidth = 1.5; g.strokeStyle = col; g.stroke();
    g.drawImage(icon, x - 7, y - 7, 14, 14);
    if (off) {
      const a = Math.atan2(by, bx);
      g.translate(x + Math.cos(a) * (r + 1), y + Math.sin(a) * (r + 1)); g.rotate(a);
      g.fillStyle = col; g.beginPath(); g.moveTo(5, 0); g.lineTo(-1, -4); g.lineTo(-1, 4); g.closePath(); g.fill();
    }
    g.restore();
  },

  drawMap() {
    const g = this.mapCtx, c = this.els.map, S = c.width, p = G.player;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = 'rgba(0,0,0,0.9)'; g.fillRect(0, 0, S, S);
    const z = 2.2;
    const px = p.x / TILE, py = p.y / TILE;
    g.imageSmoothingEnabled = false;
    g.setTransform(z, 0, 0, z, S / 2 - px * z, S / 2 - py * z);
    g.drawImage(G.mapCan, 0, 0);
    g.fillStyle = '#ffae40';
    for (const t of G.torches) if (G.world.explored[Math.floor(t.y / TILE) * G.world.w + Math.floor(t.x / TILE)]) { const k = t.kind === 'torch' ? 0.6 : 1; g.fillRect(t.x / TILE - k, t.y / TILE - k, k * 2, k * 2); }
    // your bells (flashing while they ring) and wards
    for (const pr of G.props) {
      if (pr.kind === 'basin' || pr.kind === 'bed' || pr.kind === 'tar') continue;
      g.fillStyle = pr.kind === 'ward' ? '#c8a8ff' : pr.kind === 'chime' ? '#e09a64' : pr.ring > 0 && Math.sin(performance.now() / 70) > 0 ? '#fff2b0' : '#d8a830';
      const k = pr.kind === 'bell' && pr.ring > 0 ? 1.6 : 0.8;
      g.fillRect(pr.x / TILE - k, pr.y / TILE - k, k * 2, k * 2);
    }
    // the old compass points out crates and lost tools nearby, even where you haven't been
    if (p.relics.has('compass')) {
      const w = G.world, R = 34;
      this.crateT -= 1;
      if (this.crateT <= 0) {
        this.crateT = 30; this.crates.length = 0;
        const cx = Math.floor(px), cy = Math.floor(py);
        for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) if (w.get(x, y) === T.CRATE) this.crates.push(x, y);
      }
      g.fillStyle = '#c89a5a';
      for (let i = 0; i < this.crates.length; i += 2) g.fillRect(this.crates[i] + 0.1, this.crates[i + 1] + 0.1, 0.8, 0.8);
      g.fillStyle = '#ffd860';
      for (const pk of G.pickups) {
        if (!pk.unique || Math.abs(pk.x / TILE - px) > R || Math.abs(pk.y / TILE - py) > R) continue;
        g.save(); g.translate(pk.x / TILE, pk.y / TILE); g.rotate(Math.PI / 4); g.fillRect(-1, -1, 2, 2); g.restore();
      }
    }
    // the rat skull sniffs out food and water lying near you
    if (p.relics.has('ratskull')) {
      const R = 30;
      for (const pk of G.pickups) {
        const it = ITEMS[pk.id];
        if (it.kind !== 'use' || !(it.hunger > 0 || it.thirst > 0) || Math.abs(pk.x / TILE - px) > R || Math.abs(pk.y / TILE - py) > R) continue;
        g.fillStyle = it.thirst > 0 && !(it.hunger > 0) ? '#7cc4ec' : '#9ad870';
        g.fillRect(pk.x / TILE - 0.7, pk.y / TILE - 0.7, 1.4, 1.4);
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (G.ladder) this.drawBedMark(g, S, z, px, py, G.ladder, Tex.icon.ladder, '#e8f2ff', 'rgba(26,34,52,0.92)');
    if (G.camp) this.drawBedMark(g, S, z, px, py, G.camp, Tex.icon.b_torch, '#ffc060', 'rgba(44,26,8,0.92)');
    if (G.bed) this.drawBedMark(g, S, z, px, py);
    // reverse: you always know where the survivor is
    const bot = G.bot;
    if (bot && bot.alive) {
      let bx = (bot.x / TILE - px) * z, by = (bot.y / TILE - py) * z;
      const e2 = S / 2 - 7, off = Math.max(Math.abs(bx), Math.abs(by)) > e2;
      if (off) { const k = e2 / Math.max(Math.abs(bx), Math.abs(by)); bx *= k; by *= k; }
      const pu = 1 + Math.sin(performance.now() / 150) * 0.25;
      g.save(); g.shadowColor = '#7cc8ff'; g.shadowBlur = 10;
      g.fillStyle = '#7cc8ff'; g.beginPath(); g.arc(S / 2 + bx, S / 2 + by, (off ? 4 : 5) * pu, 0, TAU); g.fill();
      g.shadowBlur = 0; g.lineWidth = 1.5; g.strokeStyle = '#e8f6ff'; g.stroke(); g.restore();
    }
    // monsters: a big pulsing red circle; one off the edge of the map is pinned to the edge, pointing the way
    const pulse = 0.75 + 0.25 * Math.sin(performance.now() / 160), R = S * 0.085, edge = S / 2 - R - 2;
    for (const m of G.monsters) {
      let mx = (m.x / TILE - px) * z, my = (m.y / TILE - py) * z;
      const off = Math.max(Math.abs(mx), Math.abs(my)) > edge;
      if (off) { const k = edge / Math.max(Math.abs(mx), Math.abs(my)); mx *= k; my *= k; }
      const r = (off ? R * 0.7 : R) * (m.state === 'dormant' ? 0.85 : pulse);
      g.save(); g.translate(S / 2 + mx, S / 2 + my);
      g.shadowColor = '#ff1a10'; g.shadowBlur = R * 1.6;
      g.fillStyle = m.state === 'dormant' ? 'rgba(170,20,14,0.75)' : 'rgba(235,28,18,0.95)';
      g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
      g.shadowBlur = 0; g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,150,130,0.9)'; g.stroke();
      g.restore();
    }
    // teammates: blue dots (grey while they are down), pinned to the edge when they are far away
    for (const f of Net.friendList()) {
      if (!f.inGame || f.player.escaped) continue;
      let fx = (f.player.x / TILE - px) * z, fy = (f.player.y / TILE - py) * z;
      const e2 = S / 2 - 6, off = Math.max(Math.abs(fx), Math.abs(fy)) > e2;
      if (off) { const k = e2 / Math.max(Math.abs(fx), Math.abs(fy)); fx *= k; fy *= k; }
      g.fillStyle = f.player.alive ? '#7cc8ff' : '#6a7884';
      g.beginPath(); g.arc(S / 2 + fx, S / 2 + fy, off ? 3.5 : 4.5, 0, TAU); g.fill();
      g.lineWidth = 1.5; g.strokeStyle = '#e8f6ff'; g.stroke();
    }
    g.translate(S / 2, S / 2); g.rotate(p.face);
    g.fillStyle = p.hunter ? '#ff5a40' : '#fff1d0';
    g.beginPath(); g.moveTo(5, 0); g.lineTo(-3.5, -3.5); g.lineTo(-1.5, 0); g.lineTo(-3.5, 3.5); g.closePath(); g.fill();
    g.setTransform(1, 0, 0, 1, 0, 0);
  },
};

// ---------- tutorial: a few short steps on your first game; each one moves on when you do it ----------
// The monster stays asleep until it is over. "How to play" on the menu plays it again.
const Tut = {
  on: false, i: 0, t: 0,
  steps: [
    { pc: 'Move with <b>WASD</b> or the <b>arrow keys</b>.', touch: 'Drag on the <b>left side</b> of the screen to move.', done: (s, p) => dist(p.x, p.y, s.x0, s.y0) > 3 * TILE },
    { pc: 'Hold <b>Shift</b> to run. Running is loud: it can hear you.', touch: 'Hold <b>RUN</b> while you move to sprint. Running is loud: it can hear you.', done: (s, p) => (s.run = (s.run || 0) + (p.sprinting ? 1 / 60 : 0)) > 0.6 },
    { pc: 'Press <b>Space</b> or <b>left click</b> to build a barricade in front of you.', touch: 'Tap <b>BUILD</b>, or tap a spot near you, to build a barricade.', done: (s, p) => p.stats.built > s.built0 },
    { pc: 'Press <b>Tab</b> or click the build button at the bottom to see everything you can build.', touch: 'Tap the <b>build button</b> at the bottom to see everything you can build, then tap one.', done: () => UI.buildsOpen },
    { pc: 'Hold <b>F</b> or <b>right click</b> on rock to dig. Rock gives you stone, iron, coal and gold.', touch: 'Face a wall and hold <b>MINE</b> to dig. Rock gives you stone, iron, coal and gold.', done: (s, p) => p.stats.mined > s.mined0 },
    { pc: 'Keep your <b>health, food and water</b> up (top left). <b>R</b> eats, <b>T</b> drinks, <b>H</b> heals. Water in pools is safe to drink with <b>F</b>.', touch: 'Keep your <b>health, food and water</b> up (top left). Tap your items to eat, drink and heal. Hold MINE in a pool to drink.', ok: true },
    { pc: 'On your map, the <b>red circle</b> is the monster. The <b>fire</b> is the cave man\'s camp: it is safe there, but his fire dries you out fast.', touch: 'On your map, the <b>red circle</b> is the monster. The <b>fire</b> is the cave man\'s camp: it is safe there, but his fire dries you out fast.', ok: true },
    { pc: 'It can smash anything you build, but walls slow it down. Hold on until <b>day 7</b>: a rescue ladder drops down. Find it and climb out. <b>Don\'t let it catch you</b>.', touch: 'It can smash anything you build, but walls slow it down. Hold on until <b>day 7</b>: a rescue ladder drops down. Find it and climb out. <b>Don\'t let it catch you</b>.', ok: true, last: true },
  ],
  init() {
    this.el = document.getElementById('tut');
    this.el.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      if (b.dataset.act === 'skip') this.end();
      else this.next();
    });
  },
  start() {
    const p = G.player;
    if (!p || p.hunter) return;
    this.on = true; this.i = -1; this.s = {};
    this.next();
  },
  next() {
    const p = G.player;
    this.i++;
    if (this.i >= this.steps.length) return this.end();
    this.s = { x0: p.x, y0: p.y, built0: p.stats.built, mined0: p.stats.mined };
    this.t = 0;
    const st = this.steps[this.i];
    this.el.innerHTML = `<div class="tn">How to play · ${this.i + 1} / ${this.steps.length}</div><p>${Input.isTouch ? st.touch : st.pc}</p>` +
      `<div class="tb">${st.ok ? `<button data-act="next" class="tok">${st.last ? 'Start' : 'Got it'}</button>` : ''}<button data-act="skip" class="tskip">Skip tutorial</button></div>`;
    this.el.classList.remove('hidden', 'good');
    if (this.i > 0) Sound.pickup(false);
  },
  end() {
    this.on = false;
    this.el.classList.add('hidden');
    Save.setTutDone();
    // the monster wakes up a little after you are done
    for (const m of G.monsters) if (m.state === 'dormant') m.wakeAt = G.time + Math.max(G.mode.head, 4);
  },
  update(dt) {
    if (!this.on) return;
    // it keeps sleeping while you learn
    for (const m of G.monsters) if (m.state === 'dormant') m.wakeAt = Math.max(m.wakeAt, G.time + 1);
    const st = this.steps[this.i];
    if (st.ok || this.t < 0) { if (this.t < 0 && (this.t += dt) >= 0) this.next(); return; }
    if (st.done(this.s, G.player)) { this.t = -0.9; this.el.classList.add('good'); Sound.pickup(false); }
  },
};

// ===== js/net.js =====
'use strict';
// ---------- multiplayer: play together ----------
// Two kinds of room carry the game, and everything above the room is the same for both:
//  - in IU Arena, Arena's own room (IUArena.join / send / on, see IURoom below): everyone in it
//    is in one lobby, and the player with the smallest id hosts unless someone already does;
//  - opened in Claude, the page's "room": a code puts up to MP_MAX players in their own room.
// Players can be anywhere, they only need to be online. Each player shares their state as their "presence", about 15 times a
// second: where they are, and everything they changed in the cave. The host's game runs the
// monsters and the days, and the others' games show them. If the host leaves, the player with
// the smallest id takes over.
// Nothing a player types ever reaches the others: names are made from the word lists in
// data.js and chat is the set lines in CHAT_LINES, sent as numbers.
const MONSTER_STATES = ['dormant', 'roam', 'search', 'hunt', 'distracted', 'stare'];
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const SUITS = [['#3e4f5a', '#232d33', '#304049'], ['#5a3e4c', '#33232b', '#4a3040'], ['#5a553e', '#333023', '#4a4630'], ['#3e5a48', '#23332a', '#304a3a'], ['#5a4a3e', '#332a23', '#4a3c30'], ['#4a3e5a', '#2a2333', '#3c304a']];
const SETTING_KEYS = Object.keys(MP_SETTINGS);

// ---------- IU Arena's room ----------
// Joined once, the first time a player opens "Play together" in Arena.
function enterRoom(onRoom, onAction, onOffline) {
  const iu = globalThis.IUArena;
  if (!iu) return false;
  iu.on('room', onRoom);
  iu.on('message', onAction);
  iu.on('offline', onOffline);
  try { Promise.resolve(iu.join()).catch(() => onOffline()); } catch (_) { onOffline(); }
  return true;
}
// Gives Arena's room the shape the game uses (presence, onPeers, leave). Each player's presence
// goes out as one message, at most 10 a second and under 4 KiB. A message is used only when it
// comes from someone else in the room, has the right kind and shape, and carries a newer number
// than the last one from that player's page: repeats and late ones are dropped, so nothing is
// done twice. A player who leaves the room (or the lobby) is gone; coming back starts afresh.
const IURoom = {
  entered: false, self: null, ids: [], peers: new Map(), // id -> { key, seq, pres }
  cb: null, err: null, on: false,
  key: Math.random().toString(36).slice(2, 10), seq: 0, out: null, lastOut: 0, timer: 0,
  usable(iu) { return !!iu && typeof iu.join === 'function' && typeof iu.send === 'function' && typeof iu.on === 'function'; },
  connect(iu) {
    if (!this.entered) {
      this.entered = true;
      enterRoom((r) => this.onRoom(r), (m) => this.onMessage(m), () => this.offline());
    }
    return new Promise((res) => {
      const t0 = performance.now();
      const check = () => {
        if (this.self !== null) res(this);
        else if (performance.now() - t0 > 10000) res(null);
        else setTimeout(check, 100);
      };
      check();
    });
  },
  idOf(p) { const id = p && typeof p === 'object' ? p.id : p; return (typeof id === 'string' || typeof id === 'number') && String(id).length < 100 ? String(id) : null; },
  onRoom(r) {
    if (!r || typeof r !== 'object') return;
    const self = this.idOf(r.self);
    if (self !== null) this.self = self;
    this.ids = (Array.isArray(r.players) ? r.players : []).map((p) => this.idOf(p)).filter((id) => id !== null);
    const left = [];
    for (const id of [...this.peers.keys()]) if (!this.ids.includes(id)) { this.peers.delete(id); left.push(id); }
    this.emit(left);
  },
  onMessage(m) {
    if (!m || typeof m !== 'object') return;
    const from = this.idOf(m.from), d = m.data;
    if (from === null || from === this.self || !this.ids.includes(from)) return; // only others in this room
    if (!d || typeof d !== 'object' || typeof d.k !== 'string' || d.k.length > 12) return;
    if (d.kind === 'bye') { if (this.peers.delete(from)) this.emit([from]); return; }
    if (d.kind !== 'p' || !Number.isInteger(d.s) || d.s < 1 || !d.o || typeof d.o !== 'object' || d.o.g !== 1) return;
    let q = this.peers.get(from);
    if (q && q.key === d.k && d.s <= q.seq) return; // a repeat or an old one
    try { if (JSON.stringify(d).length > 4096) return; } catch (_) { return; }
    // the same player on a new page (they reloaded): the old one left, a new one starts its count afresh
    if (q && q.key !== d.k) { this.peers.delete(from); this.emit([from]); q = null; }
    if (!q) { q = { key: d.k, seq: 0, pres: null }; this.peers.set(from, q); }
    q.seq = d.s; q.pres = d.o;
    this.emit([]);
  },
  offline() { if (this.err) this.err(new Error('offline')); },
  emit(left) {
    if (!this.cb || !this.on) return;
    const peers = [{ peer: this.self, sameTab: true, kind: 'viewer', presence: null }];
    for (const [id, q] of this.peers) if (q.pres) peers.push({ peer: id, sameTab: false, kind: 'viewer', presence: q.pres });
    this.cb({ peers, left: left.map((id) => ({ peer: id })) });
  },
  post(d) { try { Promise.resolve(globalThis.IUArena.send(d)).catch(() => {}); } catch (_) {} },
  flush() {
    this.timer = 0;
    if (!this.on || !this.out) return;
    this.lastOut = performance.now();
    this.post({ kind: 'p', k: this.key, s: ++this.seq, o: this.out });
    this.out = null;
  },
  // the game's room calls (Net.open joins 'arena': the whole Arena room is the lobby)
  join() {
    this.on = true;
    const room = {
      presence: (o) => {
        this.out = o;
        const wait = 100 - (performance.now() - this.lastOut);
        if (wait <= 0) this.flush();
        else if (!this.timer) this.timer = setTimeout(() => this.flush(), wait);
        return Promise.resolve();
      },
      onPeers: (cb, err) => { this.cb = cb; this.err = err; setTimeout(() => this.emit([]), 0); return () => { if (this.cb === cb) { this.cb = null; this.err = null; } }; },
      leave: () => { this.on = false; this.out = null; this.post({ kind: 'bye', k: this.key }); return Promise.resolve(); },
    };
    return Promise.resolve(room);
  },
};

const Net = {
  role: null, // null when playing alone, 'host' or 'guest'
  api: null, apiTried: false, room: null, code: '', me: null,
  phase: 'off', // 'lobby' while waiting, 'play' in a game
  friends: new Map(), // peer -> { player, pres, lastSeq, lastNoise, alive, colour }
  edits: [], seq: 0, applying: false,
  noiseSeq: 0, noise: null,
  sendT: 0, unsub: [],
  settings: { items: 'drop', revive: 'team', pvp: 'off' }, // the host's choices (see MP_SETTINGS)
  pl: null, // the host: who is in the game it started
  chat: null, chatSeq: 0, // my last chat line: [number, line]
  got: 0, // what I took from the others: started games, chat lines and changes (IUArenaTest.received)
  arena() { return IURoom.usable(globalThis.IUArena); },
  // my name, as two numbers into NAME_A and NAME_B
  nm() { const n = Save.data.name; return Array.isArray(n) ? n : [0, 0]; },
  name() { return nameOf(this.nm()); },
  say(i) { this.chat = [++this.chatSeq, i]; this.send(); },
  // only take choices that exist
  adopt(st) {
    if (!st || typeof st !== 'object') return;
    let changed = false;
    for (const k of SETTING_KEYS) if (MP_SETTINGS[k].opts.some((o) => o[0] === st[k]) && this.settings[k] !== st[k]) { this.settings[k] = st[k]; changed = true; }
    if (changed) MP.refresh();
  },

  // ---- connecting ----
  async connect() {
    if (this.api) return this.api;
    if (this.arena()) { this.api = await IURoom.connect(globalThis.IUArena); return this.api; }
    if (!window.claude || !window.claude.use) return null;
    try { this.api = await window.claude.use('room'); } catch (_) { this.api = null; }
    return this.api;
  },
  newCode() { let s = ''; for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]; return s; },
  async open(code, role) {
    const api = await this.connect();
    if (!api) throw new Error('unavailable');
    await this.leave(true);
    const room = await api.join('rob-' + code.toLowerCase());
    this.room = room; this.code = api === IURoom ? '' : code; this.role = role; this.phase = 'lobby';
    this.friends.clear(); this.edits = []; this.pl = null; this.full = false;
    this.unsub.push(room.onPeers((c) => this.onPeers(c), (e) => this.lost(e)));
    this.send(true);
    return room;
  },
  host() { return this.open(this.newCode(), 'host'); },
  // Arena: everyone in Arena's room is in the lobby; who hosts is worked out in pickHost()
  openArena() { return this.open('arena', 'guest'); },
  // the host is whoever already hosts (the smallest id if two do at once), else the smallest id
  pickHost() {
    if (this.api !== IURoom || this.phase !== 'lobby' || !this.me) return;
    const others = [...this.friends.values()];
    if (others.some((f) => f.pres && f.pres.r === 'host' && f.pres.ph === 'play')) { this.role = 'guest'; return; } // a game is on: wait for its answer
    const claim = others.filter((f) => f.pres && f.pres.r === 'host').map((f) => f.peer);
    if (this.role === 'host') claim.push(this.me);
    const all = claim.length ? claim : [this.me, ...others.map((f) => f.peer)];
    const role = all.sort()[0] === this.me ? 'host' : 'guest';
    if (role !== this.role) { this.role = role; this.send(); }
  },
  join(code) { return this.open(code, 'guest'); },
  async leave(quiet) {
    for (const u of this.unsub) { try { u(); } catch (_) {} }
    this.unsub = [];
    const room = this.room;
    this.room = null; this.role = null; this.phase = 'off'; this.code = ''; this.pl = null;
    this.friends.clear();
    document.body.classList.remove('online');
    if (UI.chatOpen) UI.toggleChat(false);
    if (room) { try { await room.leave(); } catch (_) {} }
    if (!quiet) UI.dirty = true;
  },
  lost() {
    if (!this.role) return;
    const wasGuest = this.role === 'guest';
    this.leave(true);
    G.toast(wasGuest ? 'Lost the connection. You are on your own now.' : 'Lost the connection to the others.', 'warn');
    MP.refresh();
  },
  friendList() { return [...this.friends.values()].filter((f) => f.player); },
  hostFriend() { for (const f of this.friends.values()) if (f.pres && f.pres.r === 'host') return f; return null; },
  // remote players the monsters can hunt (host only)
  preys() { const out = []; for (const f of this.friends.values()) if (f.player && f.inGame && f.player.alive) out.push(f.player); return out; },

  // ---- things I did, shared with the others ----
  edit(...e) { if (!this.role || this.applying || this.phase !== 'play') return; this.edits.push([++this.seq, ...e]); if (this.edits.length > 70) this.edits.shift(); },
  tile(i) { this.edit('w', i); },
  sendNoise(x, y, r) { this.noise = [++this.noiseSeq, Math.round(x), Math.round(y), +r.toFixed(1)]; },

  // ---- my presence ----
  send(now) {
    if (!this.room) return;
    const p = G.player, o = { g: 1, r: this.role, ph: this.phase, sd: G.seed, nm: this.nm() };
    if (this.role === 'host') { o.st = this.settings; if (this.pl) o.pl = this.pl; }
    if (this.chat) o.ch = this.chat;
    if (this.phase === 'play' && p && G.world) {
      // 1 standing, 2 running, 4 digging, 8 just hurt, 32 in bed, 64 climbed out
      const flags = (p.alive ? 1 : 0) | (p.sprinting ? 2 : 0) | (p.swingTool === 'pick' ? 4 : 0) | (p.hurtT > 0 ? 8 : 0) | (G.sleep ? 32 : 0) | (p.escaped ? 64 : 0);
      o.p = [Math.round(p.x), Math.round(p.y), Math.round(p.face * 100) / 100, Math.round(p.vx), Math.round(p.vy), flags,
        Math.round(p.swing * 100) / 100, HAMMER_ORDER.indexOf(p.hammer), PICK_ORDER.indexOf(p.pick)];
      // the relics that matter to the others: bone charm (the host's monsters), hearth stone and kin lantern (teammates near you)
      o.rl = (p.relics.has('charm') ? 1 : 0) | (p.relics.has('hearth') ? 2 : 0) | (p.relics.has('kinlamp') ? 4 : 0);
      if (this.role === 'host') o.dy = G.day;
      const w = G.world;
      o.e = this.edits.map((e) => (e[1] === 'w' ? [e[0], 'w', e[2], w.t[e[2]], Math.round(w.maxhp[e[2]])] : e));
      if (this.noise) o.n = this.noise;
      if (this.role === 'host') {
        o.m = G.monsters.map((m) => [Math.round(m.x), Math.round(m.y), Math.round(m.face * 100) / 100, MONSTER_STATES.indexOf(m.state),
          Math.round(m.mouth * 100) / 100, m.breaking >= 0 ? 1 : 0, m.stunT > 0 ? 1 : 0, Math.round(m.lunge), m.swipe, m.tiltDir]);
        o.t = Math.round(G.time);
      }
      // the room takes at most 4 KiB a player: drop the oldest changes if it ever gets that big
      while (o.e.length && JSON.stringify(o).length > 3600) o.e.shift();
    }
    this.room.presence(o).catch(() => {});
  },

  // ---- the others ----
  onPeers(c) {
    for (const pr of c.peers) if (pr.sameTab) this.me = pr.peer;
    for (const pr of c.peers) {
      if (pr.sameTab) continue;
      if (pr.kind !== 'viewer' || !pr.presence || pr.presence.g !== 1) continue;
      let f = this.friends.get(pr.peer);
      if (!f) {
        const used = new Set([...this.friends.values()].map((q) => q.suit));
        const ch = pr.presence.ch;
        f = { peer: pr.peer, pres: null, lastSeq: 0, lastNoise: 0, lastChat: Array.isArray(ch) ? ch[0] : 0, player: null, alive: true, escaped: false, inBed: false, inGame: false,
          name: nameOf(pr.presence.nm), suit: SUITS.find((su) => !used.has(su)) || SUITS[0], tx: 0, ty: 0, t: 0 };
        this.friends.set(pr.peer, f);
        if (this.phase === 'play' && pr.presence.ph === 'play') G.toast(`${f.name} joined the game.`, '');
      }
      if (f.pres === pr.presence) continue;
      f.pres = pr.presence;
      f.name = nameOf(f.pres.nm);
      this.receive(f);
    }
    for (const pr of c.left) {
      const f = this.friends.get(pr.peer);
      if (!f) continue;
      this.friends.delete(pr.peer);
      if (this.phase === 'play' && f.inGame) G.toast(`${f.name} left the game.`, 'warn');
      if (f.pres && f.pres.r === 'host' && this.role === 'guest') this.hostLeft();
    }
    this.pickHost();
    MP.refresh();
  },
  // the host is gone: the player with the smallest id takes over the monsters and the days
  hostLeft() {
    const playing = this.phase === 'play';
    const left = [this.me, ...[...this.friends.values()].filter((q) => !playing || q.inGame).map((q) => q.peer)].filter(Boolean).sort();
    if (this.api === IURoom && !playing) return; // in Arena's lobby pickHost() chooses again
    if (left[0] !== this.me) return; // someone else takes over; their monsters will show up here
    for (const m of G.monsters) {
      m.target.x = m.x; m.target.y = m.y; m.flowT = 0; m.flowVer = -1;
      if (m.state === 'dormant') m.wakeAt = G.time + 5;
    }
    if (!this.friends.size) {
      this.role = null;
      if (playing) G.toast('Everyone else left. You are on your own now.', 'dread');
      this.leave(true);
      return;
    }
    this.role = 'host';
    this.pl = left;
    if (playing) G.toast('The host left. Your game runs the monsters now.', '');
    this.send();
  },

  receive(f) {
    const pr = f.pres;
    if (this.role === 'guest' && pr.r === 'host') this.adopt(pr.st);
    // the host started (or restarted) a game: build the same cave from the same seed
    if (this.role === 'guest' && pr.r === 'host' && pr.ph === 'play' && pr.sd && (this.phase !== 'play' || pr.sd !== G.seed)) {
      // a game that started without me (or is full)
      if (Array.isArray(pr.pl) && this.me && !pr.pl.includes(this.me)) {
        if (!this.full) { this.full = true; MP.err('That game has already started, or it is full. Ask for a new code.'); }
        return;
      }
      this.phase = 'play';
      this.edits = [];
      this.got++;
      newGame(pr.sd);
      startGame(false);
      MP.close();
    }
    const same = this.phase === 'play' && pr.ph === 'play' && pr.sd === G.seed;
    f.inGame = same && !!pr.p;
    // a line said in the lobby
    if (!same && this.phase === 'lobby' && Array.isArray(pr.ch) && pr.ch[0] !== f.lastChat) { f.lastChat = pr.ch[0]; if (CHAT_LINES[pr.ch[1] | 0]) { this.got++; UI.chatLine(f.name, CHAT_LINES[pr.ch[1] | 0], false); } }
    if (!same || !pr.p) return;
    // their body
    if (!f.player) {
      f.player = new Player(pr.p[0], pr.p[1]);
      f.player.suit = f.suit; f.player.remote = f;
      f.player.hurt = (dmg, sx, sy, cause) => { if (this.role === 'host') this.edit('b', f.peer, Math.round(dmg), Math.round(sx), Math.round(sy), cause); };
    }
    const q = f.player, a = pr.p;
    f.tx = a[0]; f.ty = a[1]; f.t = performance.now();
    q.netFace = a[2]; q.vx = a[3]; q.vy = a[4];
    const alive = !!(a[5] & 1), escaped = !!(a[5] & 64);
    const fell = f.alive && !alive && !escaped, out = !f.escaped && escaped, up = !f.alive && alive;
    f.alive = q.alive = alive; f.escaped = q.escaped = escaped; f.inBed = !!(a[5] & 32);
    if (fell && G.player.alive) G.toast(this.settings.revive === 'off' ? `It got ${f.name}!` : `${f.name} is down! Hold USE beside them to get them up.`, 'dread');
    if (out) G.toast(`${f.name} climbed out!`, 'gold');
    if (up && G.player.alive) G.toast(`${f.name} is back on their feet.`, '');
    // you were watching them: the over screen changes (everyone may be down now)
    if ((fell || out) && !G.player.alive && G.state === 'dead') { G.spectate = false; G.showOver(); }
    q.sprinting = !!(a[5] & 2); q.swingTool = a[5] & 4 ? 'pick' : 'hammer'; q.hurtT = a[5] & 8 ? 0.2 : 0;
    const rl = pr.rl | 0;
    for (const [bit, id] of [[1, 'charm'], [2, 'hearth'], [4, 'kinlamp']]) { if (rl & bit) q.relics.add(id); else q.relics.delete(id); }
    q.swing = a[6]; q.hammer = HAMMER_ORDER[a[7]] || 'mallet'; q.pick = PICK_ORDER[a[8]] || 'rustypick';
    // what they said
    if (Array.isArray(pr.ch) && pr.ch[0] !== f.lastChat) { f.lastChat = pr.ch[0]; this.got++; G.showChat(q, f.name, pr.ch[1] | 0); }
    // the host keeps the days
    if (this.role === 'guest' && pr.r === 'host' && typeof pr.dy === 'number' && pr.dy > G.day && pr.dy < 1000 && !(G.sleep && !G.sleep.wait)) G.newDay(pr.dy); // (asleep, the morning brings it)
    // what they changed
    const edits = Array.isArray(pr.e) ? pr.e : [];
    for (const e of edits) {
      if (!(e[0] > f.lastSeq)) continue;
      f.lastSeq = e[0];
      this.applying = true;
      this.got++;
      try { this.apply(e, f); } catch (_) {}
      this.applying = false;
    }
    // the host hears their footsteps and their digging
    if (this.role === 'host' && Array.isArray(pr.n) && pr.n[0] !== f.lastNoise) { f.lastNoise = pr.n[0]; G.noise(pr.n[1], pr.n[2], pr.n[3]); }
    // the monsters, as the host sees them
    if (this.role === 'guest' && pr.r === 'host' && Array.isArray(pr.m)) this.syncMonsters(pr.m);
  },

  apply(e, f) {
    const w = G.world, k = e[1];
    if (k === 'w') {
      const i = e[2], t = e[3], tx = i % w.w, ty = (i / w.w) | 0;
      if (!w.inb(tx, ty) || TD[t] === undefined || w.t[i] === t) return;
      const was = TD[w.t[i]];
      if (was.solid && !TD[t].solid) G.breakTile(tx, ty, 'remote');
      if (w.t[i] !== t) w.setTile(tx, ty, t);
      if (TD[t].solid) {
        w.hp[i] = w.maxhp[i] = e[4] || w.maxhp[i];
        const cx = tx * TILE + 16, cy = ty * TILE + 16;
        for (const pk of G.pickups) if (Math.floor(pk.x / TILE) === tx && Math.floor(pk.y / TILE) === ty) { pk.y += TILE; }
        G.fx.burst(8, () => ({ x: cx + rr(-14, 14), y: cy + rr(-14, 14), vx: rr(-30, 30), vy: rr(-30, 30), life: rr(0.6, 1.2), size: rr(3, 5), size2: rr(8, 12), col: '#7a6e62', alpha: 0.35, drag: 2.5 }));
        if (dist(cx, cy, G.player.x, G.player.y) < 10 * TILE && TD[t].mat) Sound.build(TD[t].mat);
      }
    } else if (k === 'k') {
      const j = G.pickups.findIndex((pk) => pk.uid === e[2]);
      if (j >= 0) G.pickups.splice(j, 1);
    } else if (k === 't') G.addTorch(e[2], e[3], LIGHT_KINDS[e[4]] || 'torch');
    else if (k === 'o') G.addProp(PROP_KINDS[e[2]], e[3], e[4]);
    else if (k === 'B') { if (!G.beds.some((b) => b.id === e[2])) G.placeBed(e[3], e[4], f.peer, e[2]); }
    else if (k === 'X') { const b = G.beds.find((o) => o.id === e[2]); if (b) { if (e[3]) G.removeBed(b); else G.breakBed(b, 'remote'); } }
    else if (k === 'd') { // things dropped on the ground
      const it = ITEMS[e[3]], n = e[4] | 0;
      if (it && (it.kind === 'mat' || it.kind === 'use') && n > 0 && n < 1000 && !G.pickups.some((pk) => pk.uid === e[2])) { const pk = mkPickup(e[3], n, e[5], e[6]); pk.uid = e[2]; G.pickups.push(pk); }
    } else if (k === 'g') { // a teammate who went down handed me their things
      if (e[2] !== this.me) return;
      for (let j = 3; j + 1 < e.length; j += 2) { const it = ITEMS[e[j]], n = e[j + 1] | 0; if (it && (it.kind === 'mat' || it.kind === 'use') && n > 0 && n < 1000) G.player.give(e[j], n); }
      G.toast(`${f.name}'s things came to you.`, 'gold');
    } else if (k === 'h') { // a teammate hit me with their hammer
      if (e[2] === this.me && this.settings.pvp === 'on' && G.player.alive) {
        G.player.hurt(clamp(e[3] | 0, 1, 40), e[4], e[5], 'player', f.name);
        const p = G.player, a = Math.atan2(p.y - e[5], p.x - e[4]); p.kx += Math.cos(a) * PVP.push; p.ky += Math.sin(a) * PVP.push;
      }
    } else if (k === 'r') { // a teammate got me back up
      if (e[2] === this.me && this.settings.revive !== 'off') G.revive(clamp(e[3] | 0, 10, 100), 'team', f.name);
    } else if (k === 'n') G.night(e[2] | 0); // everyone is in bed: the night passes
    else if (k === 'p') G.traps.push({ x: e[2], y: e[3], armed: true });
    else if (k === 'q') { for (const tr of G.traps) if (dist(tr.x, tr.y, e[2], e[3]) < 4) tr.armed = false; }
    else if (k === 'f') G.flares.push({ x: e[2], y: e[3], vx: e[4], vy: e[5], t: 0, life: 15, r: 3 });
    else if (k === 'z') { // a friend hit a monster with their hammer
      const m = G.monsters[e[2]];
      if (m && this.role !== 'guest') { m.stun(e[3]); m.vx += e[4]; m.vy += e[5]; }
    } else if (k === 'b') { // the host says a monster bit me
      if (e[2] === this.me && G.player.alive) G.player.hurt(e[3], e[4], e[5], e[6] || 'monster');
    }
  },

  syncMonsters(list) {
    while (G.monsters.length < list.length) { const a = list[G.monsters.length]; G.monsters.push(new Monster(a[0], a[1], G.monsterCount++, Infinity)); }
    while (G.monsters.length > list.length) G.monsters.pop();
    list.forEach((a, i) => { G.monsters[i].net = { x: a[0], y: a[1], face: a[2], state: MONSTER_STATES[a[3]] || 'roam', mouth: a[4], brk: a[5], stun: a[6], lunge: a[7], swipe: a[8], tilt: a[9], t: performance.now() }; });
  },

  // ---- every frame ----
  tick(dt) {
    if (!this.room) return;
    this.sendT -= dt;
    if (this.sendT <= 0) { this.sendT = 1 / 15; this.send(); }
    // glide the others toward where they say they are, a little ahead along their velocity
    const now = performance.now();
    for (const f of this.friends.values()) {
      const q = f.player;
      if (!q || !f.inGame) continue;
      const ahead = Math.min(0.2, (now - f.t) / 1000);
      const tx = f.tx + q.vx * ahead, ty = f.ty + q.vy * ahead;
      if (Math.hypot(tx - q.x, ty - q.y) > 200) { q.x = tx; q.y = ty; }
      const k = Math.min(1, dt * 12);
      q.x += (tx - q.x) * k; q.y += (ty - q.y) * k;
      q.face += angDiff(q.face, q.netFace || 0) * k;
      q.walk += (Math.hypot(q.vx, q.vy) * dt) / 9;
    }
  },

  // name tags over the others
  drawTags(ctx) {
    ctx.font = '600 8px system-ui, sans-serif'; ctx.textAlign = 'center';
    for (const f of this.friends.values()) {
      const q = f.player;
      if (!q || !f.inGame || q.escaped) continue;
      const label = q.alive ? f.name : `${f.name} (down)`;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillText(label, q.x + 0.6, q.y - 15.4);
      ctx.fillStyle = q.alive ? '#bfe3ff' : '#ff9a8a'; ctx.fillText(label, q.x, q.y - 16);
    }
    ctx.textAlign = 'start';
  },
};

// ---------- the "Play together" screen ----------
const MP = {
  $: (id) => document.getElementById(id),
  init() {
    const $ = this.$;
    $('btnLeave').addEventListener('click', () => G.leaveGame());
    $('btnPauseLeave').addEventListener('click', () => G.leaveGame());
    if (!$('mp')) return; // a build without multiplayer
    $('btnFriend').addEventListener('click', () => this.show());
    $('mpBack').addEventListener('click', () => this.back());
    $('mpHost').addEventListener('click', () => this.host());
    $('mpJoin').addEventListener('click', () => this.join());
    $('mpStart').addEventListener('click', () => this.start());
    $('mpReroll').addEventListener('click', () => this.reroll());
    $('mpCopy').addEventListener('click', () => { try { navigator.clipboard.writeText(Net.code).then(() => { $('mpCopy').textContent = 'Copied'; }, () => {}); } catch (_) {} });
    // the host's choices; the others see them but can't change them
    $('mpSet').addEventListener('click', (e) => {
      const b = e.target.closest('[data-set]');
      if (!b || Net.role !== 'host' || Net.phase === 'play') return;
      Net.settings[b.dataset.set] = b.dataset.val;
      Net.send();
      this.refresh();
    });
    const inp = $('mpCode');
    inp.addEventListener('input', () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.join(); });
    if (!Array.isArray(Save.data.name)) Save.setName([Math.floor(Math.random() * NAME_A.length), Math.floor(Math.random() * NAME_B.length)]);
  },
  // a new name from the word lists
  reroll() {
    const [a, b] = Net.nm();
    let n;
    do n = [Math.floor(Math.random() * NAME_A.length), Math.floor(Math.random() * NAME_B.length)]; while (n[0] === a && n[1] === b);
    Save.setName(n);
    Net.send();
    this.refresh();
  },
  show() {
    const $ = this.$;
    $('menu').classList.add('hidden');
    $('mp').classList.remove('hidden');
    this.err('');
    if (!Net.room && Net.arena()) { this.view('lobby'); this.enterArena(); return; } // in Arena: straight into Arena's room
    this.view(Net.room ? 'lobby' : 'choose');
    Net.connect(); // start connecting while they read
  },
  async enterArena() {
    if (this.entering) return this.entering;
    this.$('mpStatus').textContent = 'Joining the Arena room...';
    this.entering = Net.openArena().then(() => { this.refresh(); return true; }, () => { this.err("Couldn't reach the Arena room. Try again in a moment."); return false; });
    const ok = await this.entering;
    this.entering = null;
    return ok;
  },
  close() { this.$('mp').classList.add('hidden'); },
  async back() {
    if (Net.room && Net.phase === 'lobby') await Net.leave();
    this.close();
    this.$('menu').classList.remove('hidden');
  },
  view(v) {
    this.$('mpChoose').classList.toggle('hidden', v !== 'choose');
    this.$('mpLobby').classList.toggle('hidden', v !== 'lobby');
    this.refresh();
  },
  err(t) { this.$('mpErr').textContent = t; },
  noRoom() {
    this.err('Playing together needs an online room: open the game in IU Arena, or in Claude while signed in (send the others an invite with Share on the main menu).');
  },
  async host() {
    this.err(''); this.$('mpHost').disabled = true;
    try { await Net.host(); this.view('lobby'); this.$('mpCopy').textContent = 'Copy code'; }
    catch (e) { if (e.message === 'unavailable') this.noRoom(); else this.err("Couldn't create a game. Try again in a moment."); }
    this.$('mpHost').disabled = false;
  },
  async join() {
    const code = this.$('mpCode').value.trim().toUpperCase();
    if (code.length !== 5) { this.err('The code has 5 letters and numbers.'); return; }
    this.err(''); this.$('mpJoin').disabled = true;
    try { await Net.join(code); this.view('lobby'); this.joinedAt = performance.now(); }
    catch (e) { if (e.message === 'unavailable') this.noRoom(); else this.err("Couldn't join. Check the code and try again."); }
    this.$('mpJoin').disabled = false;
  },
  // the host starts the game with everyone in the lobby (up to MP_MAX players)
  start() {
    if (Net.role !== 'host' || !Net.friends.size) return;
    Net.phase = 'play';
    Net.edits = [];
    Net.pl = [Net.me, ...[...Net.friends.keys()]].filter(Boolean).slice(0, MP_MAX);
    startGame(true);
    Net.send();
    this.close();
  },
  refresh() {
    const $ = this.$;
    // in a game together: the chat, and "Leave game" on the pause and over screens
    const inGame = !!Net.role && Net.phase === 'play';
    document.body.classList.toggle('online', inGame);
    if ($('btnChatHide')) $('btnChatHide').classList.toggle('hidden', !inGame);
    $('btnLeave').classList.toggle('hidden', !inGame);
    $('btnPauseLeave').classList.toggle('hidden', !inGame);
    $('btnRestart').classList.toggle('hidden', Net.role === 'guest');
    if (!$('mp')) return;
    $('mpMe').textContent = Net.name();
    $('mpCodeShow').textContent = Net.code || '-----';
    const isHost = Net.role === 'host', n = Net.friends.size, full = n + 1 > MP_MAX, inArena = Net.api === IURoom;
    $('mpCodeShow').classList.toggle('hidden', inArena);
    $('mpCopy').classList.toggle('hidden', !isHost || inArena);
    $('mpStart').classList.toggle('hidden', !isHost);
    $('mpStart').disabled = !n;
    $('mpCodeLabel').textContent = inArena ? 'Everyone in this Arena room plays together. The first one here hosts.' : isHost ? 'Your game code: send it to the others' : 'You joined game';
    // who is here
    const list = [{ name: Net.name() + ' (you)', host: isHost }, ...[...Net.friends.values()].map((f) => ({ name: f.name, host: f.pres && f.pres.r === 'host' }))];
    const box = $('mpPlayers');
    // (players' updates arrive many times a second: only rebuild when something changed, so the buttons stay put)
    const key = JSON.stringify([list, Net.settings, isHost, Net.phase]);
    if (key !== this.lastKey) {
      this.lastKey = key;
      box.textContent = '';
      const head = document.createElement('div'); head.className = 'mpHead'; head.textContent = `Players ${Math.min(list.length, MP_MAX)} / ${MP_MAX}`; box.appendChild(head);
      list.slice(0, MP_MAX).forEach((p) => { const el = document.createElement('div'); el.className = 'mpP'; el.textContent = p.name + (p.host ? ' · host' : ''); box.appendChild(el); });
      // the host's choices
      $('mpSet').innerHTML = SETTING_KEYS.map((k) => `<div class="setRow"><span>${MP_SETTINGS[k].label}</span><div class="seg">` +
        MP_SETTINGS[k].opts.map(([v, label]) => `<button data-set="${k}" data-val="${v}" class="${Net.settings[k] === v ? 'on' : ''}"${isHost && Net.phase !== 'play' ? '' : ' disabled'}>${label}</button>`).join('') + '</div></div>').join('') +
        (isHost ? '' : '<p class="dim">The host chooses these.</p>');
    }
    let st;
    if (!Net.room) st = this.entering ? 'Joining the Arena room...' : '';
    else if (isHost) st = !n ? (inArena ? 'Waiting for others to join... Alone, you can go Back and play on your own meanwhile.' : 'Waiting for others to join...') : full ? `The game is full: only the first ${MP_MAX} play.` : 'Start when everyone is here.';
    else if (Net.role === 'guest') st = Net.hostFriend() ? 'Connected. Waiting for the host to start the game...' : 'Looking for the game... Make sure the code is right.';
    else st = '';
    $('mpStatus').textContent = st;
  },
};

// ===== js/main.js =====
'use strict';
// ---------- game state, loop and rendering ----------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const lighting = new Lighting();

const G = {
  state: 'menu', time: 0, seed: 0,
  world: null, player: null, monsters: [], critters: [], bot: null, pickups: [], torches: [], traps: [], flares: [], candles: [], decals: [], props: [],
  fx: null, floats: null, ui: UI,
  cam: { x: 0, y: 0, z: 2 }, W: 1, H: 1, dpr: 1,
  shake: 0, flash: 0, pulse: 0, scare: 0, punch: 0, blackout: 0, phantomT: 40, phantoms: [], hbT: 0, dripT: 1, rumbleT: 50, whisperT: 90, moteT: 0,
  nextSpawn: 300, monsterCount: 0, target: null, lights: [], glowTiles: [],
  toast(t, k) { UI.toast(t, k); },
  modeId: 'medium', mode: MODES.medium, buffs: {}, camp: null, campMask: null,
  beds: [], bed: null, ladder: null, day: 1, dayT: 0, bubbles: [],
};
// playing together online right now
G.online = () => !!Net.role && Net.phase === 'play';
// the difficulty you last played
G.loadMode = () => { const m = Save.data.mode; if (MODES[m]) { G.modeId = m; G.mode = MODES[m]; } };
G.loadMode();
G.setMode = (id) => {
  if (!MODES[id]) return;
  G.modeId = id; G.mode = MODES[id];
  Save.setMode(id);
};

// ---------- setup ----------
function resize() {
  G.dpr = G.demo ? 1 : Math.min(window.devicePixelRatio || 1, Input.isTouch ? 1.6 : 2);
  G.W = canvas.width = G.demo ? 1280 : Math.floor(innerWidth * G.dpr);
  G.H = canvas.height = G.demo ? 720 : Math.floor(innerHeight * G.dpr);
  let z = Math.min(G.W, G.H) / (TILE * 11);
  z = Math.max(z, G.W / (TILE * 26));
  G.baseZ = z;
  applyZoom();
  lighting.resize(G.W, G.H);
  const mkV = (rgb, a0, a1) => {
    const c = mkCan(G.W, G.H), g = c.getContext('2d');
    const gr = g.createRadialGradient(G.W / 2, G.H / 2, Math.min(G.W, G.H) * 0.25, G.W / 2, G.H / 2, Math.hypot(G.W, G.H) * 0.55);
    gr.addColorStop(0, `rgba(${rgb},${a0})`); gr.addColorStop(1, `rgba(${rgb},${a1})`);
    g.fillStyle = gr; g.fillRect(0, 0, G.W, G.H);
    return c;
  };
  G.vig = mkV('0,0,0', 0, 0.8);
  G.vigRed = mkV('150,0,0', 0, 0.9);
  ctx.imageSmoothingEnabled = true;
}

function applyZoom() { G.cam.z = (G.baseZ || 1) * (G.mode.reverse ? 1 / 3 : 1); }

function newGame(seed) {
  G.seed = seed;
  const gen = generateCave(seed);
  const w = G.world = gen.world;
  G.gen = gen;
  G.mapCan = mkCan(w.w, w.h);
  G.mapCtx = G.mapCan.getContext('2d');
  w.onChange = (x, y, i) => { if (w.explored[i]) paintMap(x, y); };
  G.player = new Player(gen.spawn.x * TILE + 16, gen.spawn.y * TILE + 16);
  G.monsters = []; G.critters = []; G.bot = null; G.buffs = {}; G.camp = null; G.campMask = null; G.pickups = []; G.torches = []; G.traps = []; G.flares = []; G.candles = []; G.decals = []; G.props = [];
  G.fx = new Particles(); G.floats = new FloatTexts();
  G.time = 0; G.shake = 0; G.flash = 0; G.pulse = 0; G.scare = 0; G.punch = 0; G.blackout = 0; G.phantomT = rr(14, 24); G.phantoms = []; G.nextSpawn = 300; G.monsterCount = 0; G.warned = false;
  G.bed = null; G.beds = []; G.day = 1; G.dayT = 0; G.ladder = null; G.bubbles = []; G.teamOver = false; G.daylight = 0;
  G.sleep = null; G.sleepCd = 0; G.wakeFade = 0;
  G.cam.x = G.player.x; G.cam.y = G.player.y;
  populate(gen);
  setupMode(gen);
  G.player.face = -Math.PI / 2;
  // multiplayer: every player builds the same cave from the same seed, so the starting
  // items get the same numbers everywhere; after that, each change to the cave is shared
  G.pickups.forEach((pk, i) => { pk.uid = i; });
  const setTile = w.setTile.bind(w);
  w.setTile = (x, y, t, mult) => { setTile(x, y, t, mult); if (w.inb(x, y)) Net.tile(y * w.w + x); };
  Net.edits = [];
  G.spectate = false;
  G.builtMode = G.modeId;
  applyZoom();
  UI.dirty = true;
}

// what the difficulty changes: monsters, the camp, critters, your kit, or (reverse) who you are
function setupMode(gen) {
  const M = G.mode, p = G.player, w = G.world;
  if (M.reverse) {
    // you are the monster: you start in a far cavern, the survivor at the start of the cave
    p.hunter = true; p.passDoors = false;
    const lair = pickLair(gen.rooms.map((r) => ({ r, d: r.d })), 95) || gen.rooms[gen.rooms.length - 1];
    p.x = lair.cx * TILE + 16; p.y = lair.cy * TILE + 16;
    p.stunT = HUNT.head; // the survivor gets a head start
    G.bot = new Bot(gen.spawn.x * TILE + 16, gen.spawn.y * TILE + 16);
    G.hunterBody = new Monster(p.x, p.y, 0, 0); G.hunterBody.state = 'roam';
    G.buffT = HUNT.every;
    G.cam.x = p.x; G.cam.y = p.y;
    return;
  }
  // the cave man's camp
  const cp = gen.camp;
  if (cp) {
    const cx = cp.x * TILE + 16, cy = cp.y * TILE + 16;
    G.camp = { x: cx, y: cy, r: CAMP.r * TILE, keeper: { x: cx, y: cy - 6, face: Math.PI / 2, sayT: 0 }, stock: [] };
    G.campMask = new Uint8Array(w.w * w.h);
    const R = Math.ceil(CAMP.r) + 1;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (Math.hypot(dx, dy) < CAMP.r + 0.5 && w.inb(cp.x + dx, cp.y + dy)) G.campMask[(cp.y + dy) * w.w + cp.x + dx] = 1;
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU + 0.3, tx = Math.round(cp.x + Math.cos(a) * (CAMP.r - 0.9)), ty = Math.round(cp.y + Math.sin(a) * (CAMP.r - 0.9));
      if (w.get(tx, ty) === T.FLOOR) G.torches.push({ x: tx * TILE + 16, y: ty * TILE + 16, kind: 'torch', big: false, seed: Math.random() * 100, path: null, ver: -1, camp: true });
    }
    G.torches.push({ x: cx, y: cy + 58, kind: 'brazier', big: true, seed: Math.random() * 100, path: null, ver: -1, camp: true }); // his campfire
    G.pickups = G.pickups.filter((pk) => !G.inCamp(pk.x, pk.y, 10));
    G.restock();
  }
  // monsters, each in its own far cavern
  const rooms = gen.rooms.map((r) => ({ r, d: r.d })), used = new Set();
  for (let k = 0; k < M.monsters; k++) {
    const lair = pickLair(rooms, 60 + k * 22, used) || gen.rooms[gen.rooms.length - 1 - k];
    used.add(lair);
    spawnMonster(lair.cx * TILE + 16, lair.cy * TILE + 16, M.head + (M.head ? k * 4 : 0));
  }
  G.firstWake = M.head;
  // hard: spiders sit in old webs, vampire bats hang in the caverns
  if (M.critters) {
    const A = (w.w * w.h) / (150 * 150), open = gen.open;
    const spot = (minD) => {
      for (let k = 0; k < 80; k++) { const i = open[Math.floor(Math.random() * open.length)]; if (gen.bfs[i] >= minD && w.t[i] === T.FLOOR) return { x: (i % w.w) * TILE + 16, y: ((i / w.w) | 0) * TILE + 16 }; }
      return null;
    };
    for (let k = 0; k < Math.round(8 * A); k++) {
      const o = spot(14);
      if (!o || G.inCamp(o.x, o.y, 6 * TILE)) continue;
      addDecal('web', o.x, o.y, 46, Math.random() * TAU, 0.85);
      G.critters.push(new Critter('spider', o.x, o.y));
    }
    const caverns = gen.rooms.filter((r) => r.d > 20 && !r.camp).sort(() => Math.random() - 0.5).slice(0, Math.round(4 * A));
    for (const r of caverns) for (let k = 0, n = ri(2, 4); k < n; k++) G.critters.push(new Critter('bat', r.cx * TILE + 16 + rr(-20, 20), r.cy * TILE + 16 + rr(-20, 20)));
  }
  // easy: iron tools and iron to start with
  if (M.kit) { p.give('ironpick'); p.give('warhammer'); p.give('ironwrench'); p.give('iron', 8); }
}

// ---------- the cave man's camp ----------
G.inCamp = (x, y, margin = 0) => { const c = G.camp; return !!c && dist(x, y, c.x, c.y) < c.r + margin; };
// a spot just outside the camp, on the side of (x, y)
G.campEdge = (x, y) => { const c = G.camp, a = Math.atan2(y - c.y, x - c.x); return { x: c.x + Math.cos(a) * (c.r + 2.2 * TILE), y: c.y + Math.sin(a) * (c.r + 2.2 * TILE) }; };
G.nearKeeper = () => { const c = G.camp, p = G.player; return !!c && p.alive && !p.hunter && dist(c.keeper.x, c.keeper.y, p.x, p.y) < 62; };
G.openShop = () => { if (G.nearKeeper()) UI.openShop(); };
// what he has on his blanket: changes every 2 minutes, and when you wake up
G.restock = (announce) => {
  const c = G.camp;
  if (!c) return;
  c.nextStock = G.time + SHOP_EVERY;
  // what he buys: 3 wants, now and then at a better price
  c.buys = SHOP_BUY.slice().sort(() => Math.random() - 0.5).slice(0, 3).map(([id, n, gold]) => (Math.random() < 0.25 ? [id, n, gold + 1, true] : [id, n, gold]));
  if (announce && G.state === 'play' && (UI.shopOpen || G.player.inCamp)) { G.toast('The cave man lays out new things to trade.', 'gold'); Sound.coin(); }
  c.stock = [];
  for (let k = 0; k < 2; k++) {
    const u = G.rollUnique();
    if (u && !c.stock.some((s) => s.id === u)) c.stock.push({ id: u, n: 1, price: 3 + Math.floor(UNIQUE_ORDER.indexOf(u) / 6), left: 1, unique: true });
  }
  // water and food always, then a few other things he found
  for (const [id, n, price, ch] of SHOP_STOCK.filter((s) => s[3] >= 1)) c.stock.push({ id, n, price, left: 2 });
  const more = SHOP_STOCK.filter((s) => s[3] < 1 && Math.random() < s[3]).sort(() => Math.random() - 0.5).slice(0, 4);
  for (const [id, n, price] of more) c.stock.push({ id, n, price, left: Math.random() < 0.4 ? 2 : 1 });
  UI.shopDirty = true;
};
G.buy = (k) => {
  const c = G.camp, p = G.player, s = c && c.stock[k];
  if (!s || !p.alive) return;
  if (s.unique && p.owns(s.id)) { G.toast('You already have one of those', ''); return; }
  if (p.count('gold') < s.price) { G.toast(`You need ${s.price} gold for that`, 'warn'); Sound.deny(); return; }
  p.inv.gold -= s.price;
  p.give(s.id, s.n);
  Sound.coin();
  if (s.unique) { p.stats.found++; Sound.pickup(true); G.toast(`Bought the ${ITEMS[s.id].name}: ${ITEMS[s.id].desc.charAt(0).toLowerCase() + ITEMS[s.id].desc.slice(1)}`, 'gold'); }
  if (--s.left <= 0) c.stock.splice(k, 1);
  UI.shopDirty = true; UI.dirty = true;
};
G.sell = (k) => {
  const c = G.camp, b = c && c.buys && c.buys[k], p = G.player;
  if (!b) return;
  const [id, n, gold] = b;
  if (p.count(id) < n) { G.toast(`He wants ${n} ${ITEMS[id].name.toLowerCase()}`, 'warn'); Sound.deny(); return; }
  p.inv[id] -= n; p.give('gold', gold);
  Sound.coin();
  UI.shopDirty = true; UI.dirty = true;
};

// ---------- reverse mode ----------
G.huntEnd = (win) => {
  if (G.state !== 'play') return;
  G.state = 'dead';
  Sound.setTension(0);
  const p = G.player;
  const best = Save.best('reverse');
  if (win && (!best || G.time < best)) Save.setBest('reverse', G.time);
  if (win) { Sound.shriek(0.6, 0); G.shake = 12; }
  setTimeout(() => {
    document.getElementById('overTitle').textContent = win ? 'You caught it' : 'It got away';
    document.getElementById('overTime').textContent = win ? `Caught in ${fmtTime(G.time)}` : `It survived ${fmtTime(HUNT.limit)}`;
    document.getElementById('overStats').textContent = `Reverse · ${p.stats.bites || 0} bites · ${p.stats.smashed || 0} walls smashed` +
      (win && (!best || G.time < best) ? ' · New best!' : best ? ` · Fastest catch ${fmtTime(best)}` : '');
    G.showOver();
  }, 1600);
};
// instead of more monsters, you get a buff now and then
function giveBuff() {
  const ids = Object.keys(BUFFS), id = ids[Math.floor(Math.random() * ids.length)], b = BUFFS[id];
  G.buffs[id] = b.dur;
  Sound.buff();
  G.toast(`Buff: ${b.name}! For ${b.dur} seconds ${b.desc}.`, 'gold');
  UI.dirty = true;
}

// the room whose walking distance (in tiles) is closest to "want", preferring further rather than nearer
function pickLair(list, want, skip) {
  let best = null, bs = Infinity;
  for (const { r, d } of list) {
    if (!(d < Infinity) || d < 35 || r.camp || (skip && skip.has(r))) continue;
    const s = d < want ? (want - d) * 1.5 : d - want;
    if (s < bs) { bs = s; best = r; }
  }
  return best;
}

function spawnMonster(x, y, wakeAt) {
  const m = new Monster(x, y, G.monsterCount++, wakeAt);
  G.monsters.push(m);
  return m;
}

function populate(gen) {
  const w = G.world, rng = makeRng(gen.world.w * 7 + G.seed);
  const open = gen.open, W = w.w, A = (w.w * w.h) / (150 * 150), n = (k) => Math.round(k * A);
  const randOpen = (minD = 0, maxD = 1e9) => {
    for (let k = 0; k < 60; k++) {
      const i = open[Math.floor(rng() * open.length)], d = gen.bfs[i];
      if (d >= minD && d <= maxD && w.t[i] === T.FLOOR) return { x: i % W, y: (i / W) | 0, d };
    }
    const i = open[Math.floor(rng() * open.length)];
    return { x: i % W, y: (i / W) | 0, d: gen.bfs[i] };
  };
  const nearWall = (x, y) => w.solid(x + 1, y) || w.solid(x - 1, y) || w.solid(x, y + 1) || w.solid(x, y - 1);
  const used = new Set();

  // unique tools and relics, deeper = better
  const spots = [...gen.rooms.slice(1, -1).map((r) => ({ x: r.cx, y: r.cy, d: r.d })), ...gen.deadEnds].sort((a, b) => a.d - b.d);
  const online = G.online(), uniques = UNIQUE_DEPTH.filter(([id]) => online || !ITEMS[id].online);
  const copies = Math.max(3, Math.round(A * 1.4)); // tools and relics: plenty of chances to find each one
  for (let c = 0; c < copies; c++) for (const [id, f0] of uniques) {
    const f = f0 * (0.45 + 0.55 * c / (copies - 1)) + (rng() - 0.5) * 0.06;
    let k = clamp(Math.floor(f * (spots.length - 1)), 0, spots.length - 1);
    for (let s = 0; s < spots.length && used.has(k); s++) k = (k + 1) % spots.length;
    if (used.has(k)) continue;
    used.add(k);
    const s = spots[k];
    if (!s) continue;
    G.pickups.push({ x: s.x * TILE + 16, y: s.y * TILE + 16, id, n: 1, z: 0, vz: 0, vx: 0, vy: 0, bob: rng() * TAU, unique: true });
    // a candle and the remains of whoever carried it
    const around = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    let placedCandle = false, placedBones = false;
    for (const [dx, dy] of around.sort(() => rng() - 0.5)) {
      const tx = s.x + dx, ty = s.y + dy;
      if (w.get(tx, ty) !== T.FLOOR) continue;
      if (!placedCandle) { G.candles.push({ x: tx * TILE + 16 + rr(-6, 6), y: ty * TILE + 16 + rr(-6, 6), path: null, ver: -1, seed: rng() * 10 }); placedCandle = true; }
      else if (!placedBones) { addDecal('skeleton', tx * TILE + 16, ty * TILE + 16, 30, rng() * TAU, 1); placedBones = true; }
    }
  }

  // scattered loot
  const near = randOpen(0, 4);
  const startLoot = [['flask', 1], ['beans', 1], ['wood', 3]];
  for (const [id, n] of startLoot) { const o = randOpen(2, 9); G.pickups.push(mkPickup(id, n, o.x * TILE + rr(8, 24), o.y * TILE + rr(8, 24))); }
  void near;
  for (let k = 0; k < n(95); k++) {
    const o = randOpen(6);
    let [id, n] = rollLoot(LOOT_GROUND, rng);
    if ((id === 'iron' && o.d < 30) || (id === 'crystal' && o.d < 60) || (id === 'gold' && o.d < 22) || (id === 'medkit' && o.d < 25) || (id === 'copper' && o.d < 14)) [id, n] = ['wood', 2];
    G.pickups.push(mkPickup(id, n, o.x * TILE + rr(8, 24), o.y * TILE + rr(8, 24)));
  }
  for (const de of gen.deadEnds) {
    const [id, n] = rollLoot(LOOT_CRATE, rng);
    G.pickups.push(mkPickup(id, n, de.x * TILE + 16, de.y * TILE + 16));
  }
  // old bones lie about: a building material
  for (let k = 0; k < n(30); k++) {
    const o = randOpen(8);
    addDecal('bones', o.x * TILE + 16, o.y * TILE + 16, 26, rng() * TAU, 0.9);
    G.pickups.push(mkPickup('bone', 1 + Math.floor(rng() * 2), o.x * TILE + rr(8, 24), o.y * TILE + rr(8, 24)));
  }
  // rare bed materials: silk in old webs deep down, pelts left with the dead
  for (let k = 0; k < n(9); k++) {
    const o = randOpen(25);
    addDecal('web', o.x * TILE + 16, o.y * TILE + 16, 46, rng() * TAU, 0.85);
    G.pickups.push(mkPickup('silk', rng() < 0.35 ? 2 : 1, o.x * TILE + rr(10, 22), o.y * TILE + rr(10, 22)));
  }
  for (let k = 0; k < n(7); k++) {
    const o = randOpen(18);
    addDecal('skeleton', o.x * TILE + 16, o.y * TILE + 16, 30, rng() * TAU, 1);
    G.pickups.push(mkPickup('pelt', 1, o.x * TILE + rr(8, 24), o.y * TILE + rr(8, 24)));
  }
  // glowing mushrooms grow against walls
  for (let k = 0; k < n(70); k++) {
    const o = randOpen(3);
    if (!nearWall(o.x, o.y)) continue;
    const c = 1 + Math.floor(rng() * 3);
    for (let j = 0; j < c; j++) G.pickups.push(mkPickup('glowcap', 1, o.x * TILE + 6 + rng() * 20, o.y * TILE + 6 + rng() * 20));
  }

  // decals
  const dec = (kind, n, size, minD = 0, wall = false) => {
    for (let k = 0; k < n; k++) {
      const o = randOpen(minD);
      if (wall && !nearWall(o.x, o.y)) continue;
      addDecal(kind, o.x * TILE + 16 + rr(-8, 8), o.y * TILE + 16 + rr(-8, 8), size * rr(0.8, 1.2), rng() * TAU, rr(0.6, 1));
    }
  };
  dec('pebbles', n(260), 26); dec('bones', n(40), 26, 8); dec('puddle', n(40), 30); dec('claw', n(30), 28, 12); dec('stain', n(18), 26, 15); dec('skull', n(10), 16, 10);
  for (let k = 0; k < n(10); k++) {
    const o = randOpen(10);
    addDecal('skeleton', o.x * TILE + 16, o.y * TILE + 16, 30, rng() * TAU, 1);
    const [id, n] = rollLoot(LOOT_CRATE, rng);
    G.pickups.push(mkPickup(id, n, o.x * TILE + 16 + rr(-10, 10), o.y * TILE + 16 + rr(-10, 10)));
    if (rng() < 0.65) {
      const list = UNIQUE_ORDER.filter((id) => online || !ITEMS[id].online);
      const u = list[Math.floor(rng() * rng() * list.length)];
      const pk = mkPickup(u, 1, o.x * TILE + 16 + rr(-10, 10), o.y * TILE + 16 + rr(-10, 10)); pk.unique = true; pk.glow = false;
      G.pickups.push(pk);
    }
  }
  const words = [...WRITINGS].sort(() => rng() - 0.5);
  for (let k = 0; k < n(10); k++) {
    const o = randOpen(k < 2 ? 3 : 8);
    G.decals.push({ text: words[k % words.length], x: o.x * TILE + 16, y: o.y * TILE + 16, rot: (rng() - 0.5) * 0.6 });
  }
}

function mkPickup(id, n, x, y) { return { x, y, id, n, z: 0, vz: 0, vx: 0, vy: 0, bob: Math.random() * TAU, glow: id === 'glowcap' }; }
function addDecal(kind, x, y, s, rot, a) {
  const list = Tex.decal[kind];
  if (!list) return;
  G.decals.push({ img: list[Math.floor(Math.random() * list.length)], x, y, s, rot, a });
  if (G.decals.length > 6000) G.decals.splice(2000, 1);
}
G.addDecal = addDecal;

function paintMap(x, y) {
  const t = G.world.get(x, y);
  G.mapCtx.fillStyle = TD[t].map;
  G.mapCtx.fillRect(x, y, 1, 1);
}
const markExplored = (x, y) => {
  const w = G.world;
  if (!w.inb(x, y)) return;
  const i = y * w.w + x;
  if (!w.explored[i]) { w.explored[i] = 1; paintMap(x, y); }
};

// ---------- game actions used by entities ----------
G.objectAt = (tx, ty) => {
  const inT = (o) => Math.floor(o.x / TILE) === tx && Math.floor(o.y / TILE) === ty;
  return G.torches.some(inT) || G.traps.some(inT) || G.candles.some(inT) || G.props.some(inT);
};
// lights you build: a torch, a lantern, a brazier or a campfire (see LIGHTS)
G.addTorch = (x, y, kind = 'torch') => {
  if (!LIGHTS[kind]) kind = 'torch';
  G.torches.push({ x, y, kind, big: kind === 'brazier', seed: Math.random() * 100, path: null, ver: -1 });
  Net.edit('t', x, y, LIGHT_KINDS.indexOf(kind));
};
// bells, wards, basins, tar pits and decoy chimes
const PROP_KINDS = ['bell', 'ward', 'basin', 'tar', 'chime'];
G.addProp = (kind, x, y) => {
  if (!PROP_KINDS.includes(kind)) return;
  G.props.push({ kind, x, y, cd: kind === 'chime' ? 8 : 0, ring: 0, fill: 0, seed: Math.random() * 10 });
  Net.edit('o', PROP_KINDS.indexOf(kind), x, y);
};
G.inTar = (x, y) => { for (const pr of G.props) if (pr.kind === 'tar' && Math.abs(pr.x - x) < 16 && Math.abs(pr.y - y) < 16) return true; return false; };
G.nearFire = (x, y) => { for (const t of G.torches) if (t.kind === 'campfire' && dist(t.x, t.y, x, y) < 2.4 * TILE) return true; return false; };

// ---------- beds: one for each player; a broken bed drops what it was made of ----------
const BED_COST = BUILDS.find((b) => b.id === 'b_bed').cost;
G.placeBed = (x, y, owner, id) => {
  const b = { kind: 'bed', x, y, owner: owner || 'me', id: id || `${Net.me || 'me'}:${Math.floor(Math.random() * 1e9)}`, hp: BED_HP, hitT: 0, seed: Math.random() * 10 };
  G.props.push(b); G.beds.push(b);
  if (!owner) { G.bed = b; Net.edit('B', b.id, Math.round(x), Math.round(y)); }
  UI.dirty = true;
  return b;
};
G.removeBed = (b) => {
  G.props = G.props.filter((o) => o !== b);
  G.beds = G.beds.filter((o) => o !== b);
  if (G.bed === b) { G.bed = null; if (G.sleep) G.wake('bed'); }
  UI.dirty = true;
};
// by: 'monster' (it smashed it here), 'remote' (it happened in another player's game: they drop the things)
G.breakBed = (b, by) => {
  if (!G.beds.includes(b)) return;
  const mine = b === G.bed, p = G.player;
  G.removeBed(b);
  if (by !== 'remote') { G.dropItems(BED_COST, b.x, b.y); Net.edit('X', b.id, 0); }
  G.fx.burst(22, () => { const a = Math.random() * TAU, v = rr(40, 170); return { x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rr(40, 140), g: 300, bounce: 0.3, life: rr(0.8, 1.6), size: rr(2, 4), col: '#7a5230', shape: 's', vr: rr(-10, 10), drag: 1.2 }; });
  G.fx.burst(16, () => ({ x: b.x + rr(-8, 8), y: b.y + rr(-8, 8), vx: rr(-40, 40), vy: rr(-40, 40), life: rr(1.2, 2.2), size: rr(2, 3), size2: rr(4, 7), col: '#e8e4dc', alpha: 0.6, drag: 1.5 }));
  const d = dist(b.x, b.y, p.x, p.y), vol = clamp(1 - d / (24 * TILE), 0.08, 1);
  Sound.breakTile('wood', vol, clamp((b.x - p.x) / (9 * TILE), -1, 1));
  addDecal('pebbles', b.x, b.y, 28, Math.random() * TAU, 1);
  if (mine) G.toast('It wrecked your bed! Its silk and pelts lie where it stood.', 'warn');
};
// your own bed, packed up: everything it was made of goes back in your pack
G.packBed = () => {
  const b = G.bed;
  if (!b || G.sleep) return;
  G.removeBed(b);
  Net.edit('X', b.id, 1);
  for (const k in BED_COST) G.player.give(k, BED_COST[k]);
  Sound.build('wood');
  G.floats.add(b.x, b.y - 12, 'bed packed up', '#ffd890');
  G.toast('You packed up your bed. Build it again wherever you like.', 'gold');
};

// things that fall on the ground for anyone to pick up (online, everyone sees them)
G.dropSeq = 0;
G.dropItems = (items, x, y) => {
  const w = G.world;
  for (const id in items) {
    const n = items[id];
    if (!(n > 0) || !ITEMS[id]) continue;
    let px = x, py = y;
    for (let k = 0; k < 6; k++) {
      const a = Math.random() * TAU, r = rr(4, 15), qx = x + Math.cos(a) * r, qy = y + Math.sin(a) * r;
      if (!w.solid(Math.floor(qx / TILE), Math.floor(qy / TILE))) { px = qx; py = qy; break; }
    }
    const pk = mkPickup(id, n, px, py);
    pk.uid = `${Net.me || 'me'}#${++G.dropSeq}`;
    pk.vz = rr(60, 110); pk.z = 1;
    G.pickups.push(pk);
    Net.edit('d', pk.uid, id, n, Math.round(px), Math.round(py));
  }
};

// ---------- playing together: teammates near you ----------
G.friendsIn = () => Net.friendList().filter((f) => f.inGame);
G.hearthNear = (p) => {
  if (!G.online()) return false;
  for (const f of G.friendsIn()) { const q = f.player; if (q.alive && dist(q.x, q.y, p.x, p.y) < 6 * TILE && (p.relics.has('hearth') || q.relics.has('hearth'))) return true; }
  return false;
};
G.kinNear = (p) => {
  if (!G.online()) return false;
  for (const f of G.friendsIn()) { const q = f.player; if (q.alive && dist(q.x, q.y, p.x, p.y) < 8 * TILE && (p.relics.has('kinlamp') || q.relics.has('kinlamp'))) return true; }
  return false;
};
// a teammate who is down, close enough to help up
G.downFriendNear = (x, y) => {
  if (!G.online() || Net.settings.revive === 'off') return null;
  // the one you are already helping up counts from a little further away
  const cur = G.player && G.player.reviving;
  for (const f of G.friendsIn()) { const q = f.player; if (!q.alive && !q.escaped && dist(q.x, q.y, x, y) < (f === cur ? 56 : 44)) return f; }
  return null;
};
// a teammate right in front of you (for hitting)
G.friendInFront = (p) => {
  for (const f of G.friendsIn()) {
    const q = f.player;
    if (!q.alive) continue;
    const d = dist(q.x, q.y, p.x, p.y);
    if (d < 38 && (d < 16 || Math.abs(angDiff(p.face, Math.atan2(q.y - p.y, q.x - p.x))) < 1.1)) return f;
  }
  return null;
};
G.hitFriend = (f) => {
  const p = G.player, q = f.player, dmg = PVP.dmg + p.H.tier * PVP.perTier;
  Net.edit('h', f.peer, dmg, Math.round(p.x), Math.round(p.y));
  Sound.bash(); G.shake = Math.max(G.shake, 3);
  G.fx.burst(10, () => ({ x: q.x, y: q.y, vx: rr(-120, 120), vy: rr(-120, 120), life: rr(0.2, 0.4), size: 1.3, col: '#ffd27a', glow: true, shape: 'l', drag: 4 }));
  const a = Math.atan2(q.y - p.y, q.x - p.x); q.x += Math.cos(a) * 6; q.y += Math.sin(a) * 6; // a small shove until their own position arrives
  p.face = a;
  G.noise(p.x, p.y, 8);
};
G.reviveFriend = (f) => {
  Net.edit('r', f.peer, G.player.relics.has('rope') ? REVIVE.ropeHp : REVIVE.hp);
  Sound.saved();
  G.toast(`You got ${f.name} back up!`, 'gold');
  f.player.alive = true; // until their own update arrives
};
// you went down in a game together: your things follow the host's choice, and you wait for help
G.fall = () => {
  const p = G.player, set = Net.settings;
  if (set.items !== 'keep') {
    const loot = p.takeLoot();
    if (Object.keys(loot).length) {
      let give = null, bd = Infinity;
      if (set.items === 'give') for (const f of G.friendsIn()) { const q = f.player, d = dist(q.x, q.y, p.x, p.y); if (q.alive && d < bd) { bd = d; give = f; } }
      if (give) { Net.edit('g', give.peer, ...Object.entries(loot).flat()); G.toast(`Your things went to ${give.name}.`, ''); }
      else G.dropItems(loot, p.x, p.y);
    }
  }
  if (p.relics.has('soulbond')) { p.relics.delete('soulbond'); p.selfRev = REVIVE.selfAfter; G.toast('Your soul pendant starts to glow...', 'gold'); }
  G.sleep = null; G.spectate = false;
  G.state = 'dead';
  Sound.setTension(0);
  Net.send();
  UI.dirty = true;
  setTimeout(() => { if (!p.alive && !p.escaped && G.state === 'dead') G.showOver(); }, 1300);
};
// back on your feet: how = 'team' (a teammate helped you up), 'bed' or 'self' (the soul pendant)
G.revive = (hp, how, by) => {
  const p = G.player;
  if (p.alive || p.escaped || !G.online()) return;
  if (how === 'bed') { if (!G.bed) return; p.x = G.bed.x; p.y = G.bed.y + 6; G.cam.x = p.x; G.cam.y = p.y; }
  p.alive = true; p.hp = hp; p.invuln = 2.5; p.lastHurt = G.time; p.selfRev = 0; p.downT = 0; p.hurtT = 0;
  p.hunger = Math.max(p.hunger, 25); p.thirst = Math.max(p.thirst, 25);
  G.state = 'play'; G.spectate = false; G.teamOver = false;
  document.getElementById('over').classList.add('hidden');
  UI.bedUp = false; document.getElementById('btnBedUp').classList.add('hidden');
  Sound.saved();
  G.toast(how === 'bed' ? 'You wake up in your bed.' : how === 'self' ? 'Your soul pendant pulls you back up!' : `${by || 'A teammate'} got you back up!`, 'gold');
  Net.send();
  UI.dirty = true;
};

// ---------- days and the rescue ladder ----------
G.newDay = (day, slept) => {
  if (G.mode.reverse) return;
  const next = day || G.day + 1;
  if (next <= G.day) return; // this day already came (in a game together the host's day may arrive first)
  G.day = next; G.dayT = 0;
  if (!slept) G.toast(G.day >= RESCUE.day ? `Day ${G.day}.` : `Day ${G.day}. Hold on: a rescue ladder comes on day ${RESCUE.day}.`, 'gold');
  if (G.day >= RESCUE.day && !G.ladder) G.dropLadder();
  UI.dirty = true;
};
// where the ladder comes down: a far cavern, the same one in every player's game
G.ladderSpot = () => {
  const w = G.world, rng = makeRng(G.seed * 3 + 17);
  const rooms = G.gen.rooms.filter((r) => !r.camp && r.d > 50 && r.d < Infinity).sort((a, b) => a.d - b.d);
  const far = rooms.slice(Math.floor(rooms.length * 0.4));
  const r = far[Math.floor(rng() * far.length)] || G.gen.rooms[G.gen.rooms.length - 1];
  for (let k = 0; k <= 4; k++) for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) {
    if (w.get(r.cx + dx, r.cy + dy) === T.FLOOR) return { x: (r.cx + dx) * TILE + 16, y: (r.cy + dy) * TILE + 16 };
  }
  return { x: r.cx * TILE + 16, y: r.cy * TILE + 16 };
};
G.dropLadder = () => {
  if (G.ladder || G.mode.reverse) return;
  const s = G.ladderSpot(), p = G.player;
  G.ladder = { x: s.x, y: s.y, path: null, ver: -1 };
  Sound.rumble(0.7, 0); G.shake = Math.max(G.shake, 6);
  setTimeout(() => Sound.wake(), 700);
  G.toast(`A rescue ladder dropped down to the ${G.dirName(s.x - p.x, s.y - p.y)}! Find it and climb out.`, 'gold');
  setTimeout(() => { if (G.state === 'play') G.toast('They heard it too...', 'dread'); }, 3800);
  // they wake and go to see
  if (Net.role !== 'guest') for (const m of G.monsters) {
    if (m.state === 'dormant') m.wakeAt = Math.min(m.wakeAt, G.time + 4);
    else if (m.state !== 'hunt' && m.state !== 'stare') { m.setState('search'); m.target.x = s.x + rr(-3, 3) * TILE; m.target.y = s.y + rr(-3, 3) * TILE; }
  }
  UI.dirty = true;
};
// up the ladder and out: you won
G.escape = () => {
  const p = G.player;
  if (!p.alive || p.escaped || G.state !== 'play') return;
  p.escaped = true; p.alive = false; p.climbT = 0;
  G.state = 'dead'; G.sleep = null; G.daylight = 1;
  Sound.setTension(0); Sound.wake(); Sound.saved();
  const fastest = Save.escape(G.modeId), isBest = !fastest || G.time < fastest;
  if (isBest) Save.setEscape(G.modeId, G.time);
  if (G.time > Save.best(G.modeId)) Save.setBest(G.modeId, G.time);
  Net.send();
  setTimeout(() => {
    document.getElementById('overTitle').textContent = 'You climbed out!';
    document.getElementById('overTime').textContent = `Escaped on day ${G.day} after ${fmtTime(G.time)}`;
    document.getElementById('overStats').textContent = `${G.mode.name} · ${p.stats.built} things built · ${p.stats.mined} tiles dug · ${p.stats.found} relics and tools found` +
      (isBest ? ' · Fastest escape!' : ` · Fastest escape ${fmtTime(fastest)}`);
    G.showOver();
  }, 1500);
};

// ---------- quick chat (online): only the lines in CHAT_LINES can be sent ----------
G.chatRate = { last: -99, times: [] };
G.chatSend = (i) => {
  if (!G.online() || !CHAT_LINES[i]) return;
  const now = performance.now() / 1000, c = G.chatRate;
  c.times = c.times.filter((t) => now - t < CHAT.burstT);
  if (now - c.last < CHAT.gap || c.times.length >= CHAT.burst) { G.toast('Wait a moment before the next message', 'warn'); return; }
  c.last = now; c.times.push(now);
  Net.say(i);
  G.showChat(G.player, 'You', i);
  UI.toggleChat(false);
};
G.showChat = (who, name, i) => {
  if (!CHAT_LINES[i]) return;
  if (who !== G.player && UI.chatHidden) return;
  G.bubbles = G.bubbles.filter((b) => b.who !== who);
  G.bubbles.push({ who, text: CHAT_LINES[i], t: 0 });
  UI.chatLine(name, CHAT_LINES[i], who === G.player);
  Sound.clink();
};
// a bone ward bursts: it throws the monster back and stuns it
G.burstWard = (i, m) => {
  const pr = G.props[i], p = G.player;
  G.props.splice(i, 1);
  const a = Math.atan2(m.y - pr.y, m.x - pr.x);
  m.stun(2.6); m.vx += Math.cos(a) * 520; m.vy += Math.sin(a) * 520; m.rage = 0;
  const d = dist(pr.x, pr.y, p.x, p.y), vol = clamp(1 - d / (22 * TILE), 0.08, 1);
  Sound.ward(0.7 * vol, clamp((pr.x - p.x) / (9 * TILE), -1, 1));
  m.growlT = 0.3;
  G.fx.burst(26, () => { const k = Math.random() * TAU, v = rr(60, 240); return { x: pr.x, y: pr.y, vx: Math.cos(k) * v, vy: Math.sin(k) * v, vz: rr(40, 140), g: 300, bounce: 0.3, life: rr(0.7, 1.4), size: rr(1.5, 3.2), col: '#e4d8bc', shape: 's', vr: rr(-10, 10), drag: 1.2 }; });
  G.fx.burst(22, () => { const k = Math.random() * TAU, v = rr(40, 160); return { x: pr.x, y: pr.y, vx: Math.cos(k) * v, vy: Math.sin(k) * v, life: rr(0.4, 0.9), size: 1.8, col: '#c8a8ff', glow: true, drag: 2.5 }; });
  addDecal('bones', pr.x, pr.y, 26, Math.random() * TAU, 1);
  if (d < 14 * TILE) { G.toast('Your bone ward burst and threw it back!', ''); G.shake = Math.max(G.shake, 6 * vol); }
};
// ---------- your bed ----------
// close enough to sleep, and not aiming at something else to dig or drink
G.nearBed = (tg) => {
  const b = G.bed, p = G.player;
  if (!b || !p || !p.alive || dist(b.x, b.y, p.x, p.y) > 46) return false;
  if (!tg || (Math.floor(b.x / TILE) === tg.tx && Math.floor(b.y / TILE) === tg.ty)) return true;
  const t = G.world.get(tg.tx, tg.ty);
  return !TD[t].solid && t !== T.WATER && G.world.tileAt(p.x, p.y) !== T.WATER;
};
const DREAMS = ['You dream of the sky.', 'Something breathes, close by.', 'You hear digging, far away.', 'You dream of scratching.', 'Someone whispers your name.', 'You dream you got out.'];
G.trySleep = () => {
  const p = G.player;
  if (G.sleep || !G.bed || !p.alive || G.sleepCd > 0) return;
  const no = (msg) => { G.toast(msg, 'warn'); Sound.deny(); G.sleepCd = 0.8; };
  if (G.monsters.some((m) => m.state === 'hunt' || m.state === 'stare')) return no('You cannot sleep while it hunts you.');
  if (G.monsters.some((m) => m.state !== 'dormant' && dist(m.x, m.y, p.x, p.y) < 16 * TILE)) return no('You cannot sleep. It is too close.');
  if (p.hunger < SLEEP.need) return no('You are too hungry to sleep. Eat something first.');
  if (p.thirst < SLEEP.need) return no('You are too thirsty to sleep. Drink something first.');
  const wait = G.online();
  G.sleep = { t: 0, wait, hp0: p.hp, h0: p.hunger, w0: p.thirst, dream: DREAMS[Math.floor(Math.random() * DREAMS.length)] };
  p.x = G.bed.x; p.y = G.bed.y; p.vx = p.vy = p.kx = p.ky = 0; p.face = -Math.PI / 2; p.mineIdx = -1;
  if (wait) G.toast('You lie down. The night passes when everyone still standing is in bed. Move to get up.', '');
  else { Sound.setMuffled(true); Sound.sleep(); }
  UI.dirty = true;
};
// online: everyone is in bed, the night begins (day = the day you wake up to)
G.night = (day) => {
  const s = G.sleep, p = G.player;
  if (s && s.wait) {
    s.wait = false; s.t = 0; s.night = day; s.hp0 = p.hp; s.h0 = p.hunger; s.w0 = p.thirst;
    Sound.setMuffled(true); Sound.sleep();
  } else if (!s && day > G.day) G.newDay(day);
};
// a night passes in a few seconds; the world runs faster meanwhile, so it can still find you
function sleepTick(dt) {
  const s = G.sleep, p = G.player;
  s.t += dt;
  if (s.wait) {
    // lying in bed, waiting for the others: moving gets you up, it coming close wakes you
    p.vx = p.vy = 0;
    if (Math.hypot(Input.move.x, Input.move.y) > 0.5 || Input.usePressed) G.wake('up');
    else if (G.monsters.some((m) => m.state !== 'dormant' && dist(m.x, m.y, p.x, p.y) < 6 * TILE)) G.wake('near');
    return;
  }
  const k = clamp(s.t / SLEEP.dur, 0, 1);
  p.hp = Math.max(p.hp, lerp(s.hp0, 100, k));
  p.hunger = Math.max(0, s.h0 - SLEEP.hunger * k);
  p.thirst = Math.max(0, s.w0 - SLEEP.thirst * k);
  p.vx = p.vy = 0; p.stam = 100; p.exhausted = false;
  if (!G.online()) G.time += dt * (SLEEP.fast - 1); // together, time can't hurry for one player
  // you wake when it gets close, so walls around your bed buy you time to run
  if (G.monsters.some((m) => m.state !== 'dormant' && dist(m.x, m.y, p.x, p.y) < 6 * TILE)) G.wake('near');
  else if (s.t >= SLEEP.dur) G.wake(false);
}
// why: 'attack', 'near' or 'bell' cut the night short (no new day); nothing = you slept the night through
G.wake = (why) => {
  const p = G.player, s = G.sleep;
  if (!s) return;
  G.sleep = null; G.sleepCd = 2;
  if (why === 'up') { UI.dirty = true; return; } // got up before the night began
  G.wakeFade = why ? 0.45 : 1;
  Sound.setMuffled(G.state === 'pause');
  if (why) {
    const msg = { attack: 'You wake to claws! RUN!', near: 'You jolt awake. Something is right outside!', bell: 'Your bell woke you. It is coming!', bite: 'Something bit you awake!', bed: 'Your bed is wrecked! RUN!' }[why];
    if (msg && !(s.wait && why === 'near')) G.toast(msg, 'dread');
    else if (msg) G.toast('You get up. Something is right outside!', 'dread');
    G.scare = Math.max(G.scare, why === 'attack' ? 0.6 : 0.3);
    G.shake = Math.max(G.shake, 4);
  } else {
    p.hp = 100;
    G.toast(`Day ${s.night ? Math.max(G.day, s.night) : G.day + 1}. You feel rested, but hungry and thirsty.`, 'gold');
    Sound.wake();
    G.newDay(s.night, true);
    if (Net.role !== 'guest') G.resetMonsters();
    G.restock();
    if (G.monsters.length) setTimeout(() => { if (G.state === 'play') G.toast('Its tracks lead far away. It lost your trail while you slept.', ''); }, 1800);
  }
  UI.dirty = true;
};
// after a night's sleep every monster is back in a far-off cavern, asleep again for the difficulty's head start
G.resetMonsters = () => {
  if (!G.monsters.length) return;
  const p = G.player, w = G.world, fl = new FlowField(w);
  fl.compute(Math.floor(p.x / TILE), Math.floor(p.y / TILE), (i) => (TD[w.t[i]].solid ? Infinity : 1));
  const list = G.gen.rooms.map((r) => ({ r, d: fl.cost[r.cy * w.w + r.cx] })), used = new Set();
  G.monsters.forEach((m, k) => {
    const lair = pickLair(list, 90 + k * 20, used);
    if (!lair) return;
    used.add(lair);
    m.x = lair.cx * TILE + 16; m.y = lair.cy * TILE + 16; m.vx = m.vy = 0;
    m.target = { x: m.x, y: m.y }; m.flowVer = -1; m.flowT = 0; m.lastSeen = -99; m.rage = 0; m.stunT = 0; m.breaking = -1; m.crawl = 0; m.reach = 0; m.mouth = 0;
    m.state = 'dormant'; m.stateT = 0; m.wakeAt = G.time + G.mode.head + (G.mode.head ? k * 4 : 0);
  });
};
const DIRS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
G.dirName = (dx, dy) => DIRS[((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8];
G.nearestMonster = (x, y) => {
  let best = null, bd = Infinity;
  for (const m of G.monsters) { const d = dist(x, y, m.x, m.y); if (d < bd) { bd = d; best = m; } }
  return best;
};
G.noise = (x, y, radiusTiles) => {
  if (Net.role === 'guest') { Net.sendNoise(x, y, radiusTiles); return; } // the host's monsters hear it
  for (const m of G.monsters) if (dist(x, y, m.x, m.y) < radiusTiles * TILE) m.hear(x, y);
};
// phones: tap a spot near you to build the chosen thing there
G.tapBuild = (pt) => {
  const p = G.player, z = G.cam.z;
  if (!p.alive || !pt) return;
  const wx = G.cam.x + (pt.x * G.dpr - G.W / 2) / z, wy = G.cam.y + (pt.y * G.dpr - G.H / 2) / z;
  const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE), cx = tx * TILE + 16, cy = ty * TILE + 16;
  if (p.hunter) return;
  const c = G.camp;
  if (c && dist(wx, wy, c.keeper.x, c.keeper.y) < 26) {
    if (G.nearKeeper()) G.openShop(); else G.toast('Walk up to the cave man to trade.', '');
    return;
  }
  const b = G.bed;
  if (b && Math.floor(b.x / TILE) === tx && Math.floor(b.y / TILE) === ty && dist(b.x, b.y, p.x, p.y) < 3.3 * TILE) {
    if (G.nearBed()) G.trySleep(); else G.toast('Walk up to your bed to sleep.', '');
    return;
  }
  G.tapMark = { tx, ty, t: 0.5 };
  if (dist(cx, cy, p.x, p.y) > 3.3 * TILE) { G.toast('Too far away. Tap a spot closer to you.', 'warn'); Sound.deny(); G.tapMark.bad = true; return; }
  if (p.buildCd > 0) return;
  p.tryBuild({ tx, ty, cx, cy }, true);
  if (G.world.solid(tx, ty) || G.objectAt(tx, ty)) G.tapMark.ok = true;
};
G.select = (i) => { if (!G.player) return; G.player.sel = (i + BUILDS.length) % BUILDS.length; UI.lastSel = -1; UI.dirty = true; }; // the chosen build always scrolls into view
G.throwFlare = (p) => {
  const c = Math.cos(p.face), s = Math.sin(p.face);
  const f = { x: p.x + c * 10, y: p.y + s * 10, vx: c * 320 + p.vx * 0.5, vy: s * 320 + p.vy * 0.5, t: 0, life: p.relics.has('bandolier') ? 30 : 15, r: 3 };
  G.flares.push(f);
  Net.edit('f', Math.round(f.x), Math.round(f.y), Math.round(f.vx), Math.round(f.vy));
  Sound.flare();
  G.toast('Flare thrown. It will go for the light.', '');
};
// a random tool or relic you don't own yet, the weaker ones more likely
G.rollUnique = () => {
  const p = G.player, online = G.online(), list = UNIQUE_ORDER.filter((id) => !p.owns(id) && (online || !ITEMS[id].online));
  if (!list.length) return null;
  let tot = 0;
  const wts = list.map((id) => { const v = 1 / (1 + UNIQUE_ORDER.indexOf(id) * 0.18); tot += v; return v; });
  let r = Math.random() * tot;
  for (let i = 0; i < list.length; i++) { r -= wts[i]; if (r <= 0) return list[i]; }
  return list[list.length - 1];
};
G.spawnPickup = (id, n, x, y, pop) => {
  const pk = mkPickup(id, n, x, y);
  if (pop) { const a = Math.random() * TAU; pk.vx = Math.cos(a) * rr(30, 70); pk.vy = Math.sin(a) * rr(30, 70); pk.vz = rr(80, 140); pk.z = 2; }
  G.pickups.push(pk);
};
G.breakTile = (tx, ty, by, m) => {
  const w = G.world, t = w.get(tx, ty), d = TD[t];
  if (!d.solid || d.hp === Infinity) return;
  const cx = tx * TILE + 16, cy = ty * TILE + 16, p = G.player;
  if (by === 'player' && d.drop) {
    let yOff = 0;
    for (const k in d.drop) {
      const [a, b] = d.drop[k], n = ri(a, b) + (d.ore && p.P.lucky && k !== 'stone' ? 1 : 0);
      if (n > 0) { p.give(k, n); G.floats.add(cx, cy - yOff, `+${n} ${ITEMS[k].name.toLowerCase()}`, '#f0d9a8'); yOff += 10; }
    }
  }
  if (d.loot && by !== 'remote') {
    const [id, n] = rollLoot(LOOT_CRATE);
    G.spawnPickup(id, n, cx, cy, true);
    const lucky = p.relics.has('luckyclaw');
    if (Math.random() < (lucky ? 0.85 : 0.35)) { const [id2, n2] = rollLoot(LOOT_CRATE); G.spawnPickup(id2, n2, cx, cy, true); }
    if (lucky && Math.random() < 0.4) { const [id3, n3] = rollLoot(LOOT_CRATE); G.spawnPickup(id3, n3, cx, cy, true); }
    if (Math.random() < CRATE_UNIQUE * (lucky ? 1.6 : 1)) {
      const u = G.rollUnique();
      if (u) { G.spawnPickup(u, 1, cx, cy, true); G.pickups[G.pickups.length - 1].unique = true; }
    }
  }
  w.setTile(tx, ty, d.built || d.onFloor ? T.FLOOR : T.RUBBLE);
  const col = d.map;
  const brute = by === 'monster' || by === 'hunter';
  G.fx.burst(brute ? 26 : 18, () => {
    const a = Math.random() * TAU, s = rr(30, 170);
    return { x: cx + rr(-10, 10), y: cy + rr(-10, 10), vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rr(40, 160), g: 320, bounce: 0.35, life: rr(0.8, 1.8), size: rr(2, 5), col, shape: 's', vr: rr(-10, 10), drag: 1.2 };
  });
  G.fx.burst(12, () => ({ x: cx + rr(-14, 14), y: cy + rr(-14, 14), vx: rr(-40, 40), vy: rr(-40, 40), life: rr(1.2, 2.4), size: rr(5, 9), size2: rr(16, 26), col: '#6f655a', alpha: 0.32, drag: 1.6 }));
  if (d.mat === 'crystal') G.fx.burst(12, () => ({ x: cx, y: cy, vx: rr(-120, 120), vy: rr(-120, 120), life: rr(0.3, 0.8), size: 1.5, col: '#9ff4ff', glow: true, drag: 3 }));
  addDecal('pebbles', cx, cy, 28, Math.random() * TAU, 1);
  const pd = dist(cx, cy, p.x, p.y), vol = Math.pow(clamp(1 - pd / (26 * TILE), 0, 1), 1.4);
  Sound.breakTile(d.mat, Math.max(0.1, vol * (brute ? 1 : 0.7)), clamp((cx - p.x) / (9 * TILE), -1, 1));
  G.shake = Math.max(G.shake, (brute ? 9 : 3) * vol);
  if (by === 'monster' && d.sticky && m) {
    m.stun(d.sticky); m.vx = m.vy = 0;
    G.fx.burst(18, () => ({ x: cx + rr(-12, 12), y: cy + rr(-12, 12), vx: rr(-70, 70), vy: rr(-70, 70), life: rr(0.6, 1.2), size: rr(1.5, 3), col: '#ffc860', glow: true, drag: 2.5 }));
    if (pd < 16 * TILE) G.toast('It broke through your amber wall, and the resin holds it!', '');
  } else if (by === 'monster' && d.built && pd < 16 * TILE) G.toast(`It broke through your ${d.name.toLowerCase()}!`, 'warn');
  UI.dirty = true;
};
G.gameOver = () => {
  G.state = 'dead';
  Sound.setTension(0);
  const p = G.player;
  const best = Save.best(G.modeId);
  if (G.time > best) Save.setBest(G.modeId, G.time);
  const title = { monster: 'It caught you', starved: 'You starved in the dark', thirst: 'You died of thirst', camp: 'You withered by the fire', bite: 'The dark got you', player: 'Knocked out' }[p.cause] || 'You died';
  setTimeout(() => {
    document.getElementById('overTitle').textContent = title;
    document.getElementById('overTime').textContent = `You survived ${fmtTime(G.time)} · Day ${G.day}`;
    document.getElementById('overTitle').dataset.mode = G.mode.name;
    document.getElementById('overStats').textContent =
      `${G.mode.name} · ${p.stats.built} things built · ${p.stats.mined} tiles dug · ${p.stats.found} relics and tools found` +
      (G.time > best ? ' · New best!' : ` · Best ${fmtTime(best)}`);
    G.showOver();
  }, 1600);
};
G.showOver = () => {
  const again = document.getElementById('btnAgain'), p = G.player, $ = (id) => document.getElementById(id);
  const online = G.online();
  const friendAlive = online && G.friendsIn().some((f) => f.player.alive);
  again.disabled = false;
  if (online && !p.escaped && !p.alive) {
    if (friendAlive) {
      // down, while the others keep going
      $('overTitle').textContent = p.cause === 'player' && p.killer ? `${p.killer} knocked you out` : 'You are down';
      $('overTime').textContent = Net.settings.revive === 'off' ? 'You are out of this game. Watch your team.' : 'A teammate can get you back up: they hold USE beside you.';
      $('overStats').textContent = p.selfRev > 0 ? 'Your soul pendant is glowing...' : Net.settings.revive === 'bed' ? (G.bed ? `Or wake up in your bed after ${REVIVE.bedAfter} seconds.` : 'You have no bed to wake up in.') : '';
    } else if (!G.teamOver) {
      // nobody is left standing
      G.teamOver = true;
      const out = G.friendsIn().filter((f) => f.player.escaped).length;
      const best = Save.best(G.modeId);
      if (G.time > best) Save.setBest(G.modeId, G.time);
      $('overTitle').textContent = out ? (out === 1 ? 'Only one of you got out' : `${out} of you got out`) : 'Everyone is down';
      $('overTime').textContent = `You held out ${fmtTime(G.time)} · Day ${G.day}`;
      $('overStats').textContent = `${G.mode.name} together · ${p.stats.built} things built · ${p.stats.found} relics and tools found`;
    }
  }
  if (!online) { again.textContent = 'Try again'; again.dataset.mode = 'restart'; }
  else if (friendAlive) { again.textContent = 'Watch your team'; again.dataset.mode = 'watch'; }
  else if (Net.role === 'host') { again.textContent = 'Play again together'; again.dataset.mode = 'restart'; }
  else { again.textContent = 'Waiting for the host to start again...'; again.dataset.mode = 'wait'; again.disabled = true; }
  MP.refresh();
  $('over').classList.remove('hidden');
};
// back to the main menu, alone
G.leaveGame = async () => {
  await Net.leave();
  G.spectate = false;
  Tut.on = false; Tut.el.classList.add('hidden'); UI.closeShop();
  for (const id of ['over', 'pause', 'mp', 'shop']) document.getElementById(id).classList.add('hidden');
  UI.els.hud.classList.add('hidden');
  document.body.classList.remove('playing');
  Sound.setTension(0); Sound.setMuffled(false);
  newGame((Math.random() * 1e9) | 0);
  G.state = 'menu';
  document.getElementById('menu').classList.remove('hidden');
  MP.refresh();
};
G.pause = (on) => {
  if (on) UI.closeShop();
  if (on && G.state === 'play') { G.state = 'pause'; document.getElementById('pause').classList.remove('hidden'); Sound.setMuffled(true); }
  else if (!on && G.state === 'pause') { G.state = 'play'; document.getElementById('pause').classList.add('hidden'); Sound.setMuffled(!!G.sleep); }
};

// ---------- per-frame update ----------
function computeTarget() {
  const p = G.player, z = G.cam.z;
  let cx, cy, mouse = false;
  if (Input.mouseActive()) {
    const wx = G.cam.x + (Input.mouse.x * G.dpr - G.W / 2) / z, wy = G.cam.y + (Input.mouse.y * G.dpr - G.H / 2) / z;
    let dx = wx - p.x, dy = wy - p.y;
    const d = Math.hypot(dx, dy), reach = 84;
    if (d > reach) { dx *= reach / d; dy *= reach / d; }
    cx = p.x + dx; cy = p.y + dy; mouse = true;
  } else {
    cx = p.x + Math.cos(p.face) * 26; cy = p.y + Math.sin(p.face) * 26;
  }
  let tx = Math.floor(cx / TILE), ty = Math.floor(cy / TILE);
  // without a mouse, aim at the first tile ahead that you are not standing on (so BUILD doesn't say "step back")
  if (!mouse) for (const d of [36, 46]) {
    const onMe = (tx === Math.floor(p.x / TILE) && ty === Math.floor(p.y / TILE)) || (!G.world.solid(tx, ty) && G.world.circleHitsTile(p.x, p.y, p.r + 1, tx, ty));
    if (!onMe) break;
    cx = p.x + Math.cos(p.face) * d; cy = p.y + Math.sin(p.face) * d;
    tx = Math.floor(cx / TILE); ty = Math.floor(cy / TILE);
  }
  if (tx === Math.floor(p.x / TILE) && ty === Math.floor(p.y / TILE)) {
    cx = p.x + Math.cos(p.face) * 36; cy = p.y + Math.sin(p.face) * 36;
    tx = Math.floor(cx / TILE); ty = Math.floor(cy / TILE);
  }
  G.target = { tx, ty, cx, cy, mouse };
}

function handleActions() {
  for (const a of Input.actions) {
    // quick chat: C or Enter opens it, and while it is open the number keys send a line
    if (a === 'chat') { if (G.online() && (G.state === 'play' || G.state === 'dead')) UI.toggleChat(); continue; }
    if (UI.chatOpen && a.startsWith('sel')) { G.chatSend(+a.slice(3)); continue; }
    if (a === 'pause' && UI.chatOpen) { UI.toggleChat(false); continue; }
    if (a === 'pause' && UI.shopOpen) { UI.closeShop(); continue; }
    if (a === 'pause') { if (G.state === 'play') G.pause(true); else if (G.state === 'pause') G.pause(false); continue; }
    if (a === 'blur') { if (G.state === 'play') G.pause(true); continue; }
    if (a === 'map') { UI.toggleMap(); continue; }
    if (G.state !== 'play' || G.sleep) continue;
    const p = G.player;
    if (p.hunter) continue; // the monster has no builds, items or tools
    if (a === 'tap') { G.tapBuild(Input.tapAt); continue; }
    if (a === 'prev') G.select(p.sel - 1);
    else if (a === 'next') G.select(p.sel + 1);
    else if (a.startsWith('sel')) G.select(+a.slice(3));
    else if (a === 'builds') UI.toggleBuilds();
    else if (a === 'eat') p.quickUse('eat');
    else if (a === 'drink') p.quickUse('drink');
    else if (a === 'heal') p.quickUse('heal');
    else if (a === 'flare') p.quickUse('flare');
    else if (a === 'toolH') p.cycleTool('hammer');
    else if (a === 'toolP') p.cycleTool('pick');
  }
  Input.actions.length = 0;
}

function update(dt) {
  const p = G.player, w = G.world;
  const playing = G.state === 'play';
  Net.tick(dt);
  if (playing) {
    G.time += dt;
    if (G.sleep) sleepTick(dt);
    else { computeTarget(); p.update(dt, Input); }
  }
  G.sleepCd -= dt; G.wakeFade = Math.max(0, G.wakeFade - dt * 0.8);
  // the days go by (the host keeps the days in a game together)
  const live = playing || (G.online() && (G.state === 'dead' || G.state === 'pause'));
  if (live && !G.mode.reverse && !(playing && G.sleep) && Net.role !== 'guest') {
    G.dayT += dt;
    if (G.dayT >= RESCUE.dayLen) G.newDay();
  }
  // online: down, waiting for help (or your soul pendant, or your bed)
  if (G.state === 'dead' && G.online() && !p.alive && !p.escaped) {
    p.downT += dt;
    if (p.selfRev > 0 && (p.selfRev -= dt) <= 0) G.revive(REVIVE.selfHp, 'self');
    const canBed = Net.settings.revive === 'bed' && !!G.bed && p.downT > REVIVE.bedAfter;
    if (canBed !== !!UI.bedUp) { UI.bedUp = canBed; document.getElementById('btnBedUp').classList.toggle('hidden', !canBed); }
  }
  // online, the host: everyone still standing is lying in bed, so the night begins
  if (G.online() && Net.role === 'host' && live && (!p.alive || (G.sleep && G.sleep.wait && G.sleep.t > 1))) {
    const team = G.friendsIn().filter((f) => f.player.alive);
    if ((p.alive || team.length) && team.every((f) => f.inBed)) { const day = G.day + 1; Net.edit('n', day); G.night(day); }
  }
  for (let i = G.bubbles.length - 1; i >= 0; i--) if ((G.bubbles[i].t += dt) > CHAT.show) G.bubbles.splice(i, 1);
  G.daylight = Math.max(0, G.daylight - dt * 0.35);
  for (const b of G.beds) b.hitT = Math.max(0, b.hitT - dt);
  const L = G.ladder;
  if (L && dist(L.x, L.y, G.cam.x, G.cam.y) < 20 * TILE && Math.random() < dt * 14) {
    G.fx.add({ x: L.x + rr(-26, 26), y: L.y + rr(-30, 20), vx: rr(-4, 4), vy: rr(6, 18), life: rr(1.5, 3), size: rr(0.8, 1.6), col: '#eef4ff', glow: true, alpha: 0.7, drag: 0.2, fadeIn: 1 });
  }
  // in a game together the world keeps going while you pause; while you sleep alone it runs faster
  if (playing || G.state === 'dead' || (G.state === 'pause' && Net.role)) {
    const reps = playing && G.sleep && !G.sleep.wait && !G.online() ? SLEEP.fast : 1;
    for (let r = 0; r < reps && (r === 0 || G.sleep); r++) {
      for (const m of G.monsters) { if (Net.role === 'guest') m.puppet(dt); else m.update(dt); }
    }
  }

  // critters
  for (let i = G.critters.length - 1; i >= 0; i--) {
    const c = G.critters[i];
    if (c.dead) { G.critters.splice(i, 1); continue; }
    if (playing) c.update(dt);
  }
  // reverse: the survivor runs, your buffs tick down, a new buff now and then, and the clock runs out
  if (G.bot && playing) {
    G.bot.update(dt);
    for (const k in G.buffs) { G.buffs[k] -= dt; if (G.buffs[k] <= 0) { delete G.buffs[k]; UI.dirty = true; } }
    G.buffT -= dt;
    if (G.buffT <= 0) { G.buffT = HUNT.every; giveBuff(); }
    if (G.time >= HUNT.limit) G.huntEnd(false);
  }
  // the cave man turns to watch you, and talks when you come close
  const cm = G.camp;
  // new trades every 2 minutes
  if (cm && playing && !G.sleep) {
    if (cm.nextStock == null || cm.nextStock - G.time > SHOP_EVERY) cm.nextStock = G.time + SHOP_EVERY;
    if (G.time >= cm.nextStock) G.restock(true);
  }
  if (cm && playing) {
    const k = cm.keeper, d = dist(k.x, k.y, p.x, p.y);
    if (d < 7 * TILE) k.face += angDiff(k.face, Math.atan2(p.y - k.y, p.x - k.x)) * Math.min(1, dt * 3);
    k.sayT -= dt;
    if (d < 3.2 * TILE && k.sayT <= 0 && p.alive) { k.sayT = 9; G.floats.a.push({ x: k.x, y: k.y - 22, text: KEEPER_LINES[Math.floor(Math.random() * KEEPER_LINES.length)], col: '#ffd890', t: 0, life: 3.2 }); }
    if (UI.shopOpen && !G.nearKeeper() && d > 70) UI.closeShop();
  }
  // creeping dread before it wakes
  if (playing && !G.warned && G.monsters.length && G.time > G.firstWake * 0.5) { G.warned = true; G.toast('Something is scratching, far away...', 'dread'); Sound.whisper(0.25, rr(-1, 1)); }
  // more of them over time
  if (playing && Net.role !== 'guest' && G.time >= G.nextSpawn && G.monsters.length < G.mode.max) {
    G.nextSpawn += 300;
    const fl = new FlowField(w);
    fl.compute(Math.floor(p.x / TILE), Math.floor(p.y / TILE), (i) => (TD[w.t[i]].solid ? Infinity : 1));
    const best = pickLair(G.gen.rooms.map((r) => ({ r, d: fl.cost[r.cy * w.w + r.cx] })), 100);
    if (best) spawnMonster(best.cx * TILE + 16, best.cy * TILE + 16, G.time + 3);
    G.toast('The ground trembles...', 'dread');
    Sound.rumble(0.6, 0); G.shake = Math.max(G.shake, 5);
  }

  // pickups
  for (let i = G.pickups.length - 1; i >= 0; i--) {
    const pk = G.pickups[i];
    if (pk.vz || pk.z > 0) {
      pk.vz -= 400 * dt; pk.z += pk.vz * dt;
      const nx = pk.x + pk.vx * dt, ny = pk.y + pk.vy * dt;
      if (!w.solid(Math.floor(nx / TILE), Math.floor(pk.y / TILE))) pk.x = nx; else pk.vx *= -0.4;
      if (!w.solid(Math.floor(pk.x / TILE), Math.floor(ny / TILE))) pk.y = ny; else pk.vy *= -0.4;
      if (pk.z <= 0) { pk.z = 0; if (Math.abs(pk.vz) > 60) pk.vz = -pk.vz * 0.4; else { pk.vz = 0; pk.vx = pk.vy = 0; } }
    }
    if (playing && p.alive && !p.hunter && pk.z < 3 && dist(pk.x, pk.y, p.x, p.y) < 20) {
      G.pickups.splice(i, 1);
      if (pk.uid !== undefined) Net.edit('k', pk.uid);
      const it = ITEMS[pk.id];
      if (pk.unique && p.owns(pk.id)) {
        // you already have one: take it apart
        const tier = UNIQUE_ORDER.indexOf(pk.id);
        p.give('iron', 2); if (tier >= UNIQUE_ORDER.indexOf('warhammer')) p.give('crystal', 1);
        if (tier >= UNIQUE_ORDER.indexOf('obsidianmaul')) p.give('obsidian', 1); else if (Math.random() < 0.5) p.give('gold', 1);
        if (Math.random() < 0.5) p.give('bandage', 1);
        Sound.pickup(false);
        G.floats.add(pk.x, pk.y - 8, `spare ${it.name.toLowerCase()}: salvaged for parts`, '#ffd890');
        continue;
      }
      p.give(pk.id, pk.n);
      if (pk.unique) {
        p.stats.found++;
        Sound.pickup(true);
        G.toast(`Found the ${it.name}: ${it.desc.charAt(0).toLowerCase() + it.desc.slice(1)}`, 'gold');
        G.fx.burst(20, () => ({ x: pk.x, y: pk.y, vx: rr(-80, 80), vy: rr(-80, 80), life: rr(0.5, 1), size: 1.6, col: '#ffd890', glow: true, drag: 2.5 }));
      } else {
        Sound.pickup(!!it.rare);
        G.floats.add(pk.x, pk.y - 8, `+${pk.n} ${it.name.toLowerCase()}`, it.rare ? '#cfe6ff' : '#f0d9a8');
        if (it.rare && !p.warned['found_' + pk.id]) { p.warned['found_' + pk.id] = true; G.toast(`Found ${it.name.toLowerCase()}. ${it.desc}`, 'gold'); }
      }
      continue;
    }
    // glints help you spot loot in the dark
    const rare = ITEMS[pk.id].rare;
    if (!pk.glow && Math.random() < dt * (pk.unique ? 2 : rare ? 1.3 : 0.35) && dist(pk.x, pk.y, p.x, p.y) < 12 * TILE) {
      G.fx.add({ x: pk.x + rr(-4, 4), y: pk.y - 3 + rr(-4, 4), life: 0.45, size: pk.unique || rare ? 2.4 : 1.6, size2: 0.2, col: pk.unique ? '#ffd890' : rare ? '#cfe6ff' : '#ffffff', glow: true, drag: 0, alpha: 0.9 });
    }
  }

  // flares
  for (let i = G.flares.length - 1; i >= 0; i--) {
    const f = G.flares[i];
    f.t += dt;
    const k = Math.exp(-2.4 * dt);
    f.vx *= k; f.vy *= k;
    const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt;
    if (w.solid(Math.floor(nx / TILE), Math.floor(f.y / TILE))) f.vx *= -0.45; else f.x = nx;
    if (w.solid(Math.floor(f.x / TILE), Math.floor(ny / TILE))) f.vy *= -0.45; else f.y = ny;
    if (Math.random() < dt * 40) G.fx.add({ x: f.x, y: f.y, vx: rr(-60, 60), vy: rr(-60, 60), life: rr(0.2, 0.5), size: 1.2, col: Math.random() < 0.5 ? '#ff7050' : '#ffd0a0', glow: true, shape: 'l', drag: 3 });
    if (Math.random() < dt * 8) G.fx.add({ x: f.x, y: f.y, vx: rr(-10, 10), vy: rr(-25, -5), life: rr(1.5, 2.5), size: 4, size2: 18, col: '#5a4a48', alpha: 0.25, drag: 0.5 });
    if (f.t >= f.life) { G.flares.splice(i, 1); addDecal('scorch', f.x, f.y, 26, 0, 0.8); }
  }

  // torch embers
  for (const t of G.torches) if (t.kind !== 'lantern' && Math.random() < dt * (t.big ? 16 : t.kind === 'campfire' ? 11 : 5) && dist(t.x, t.y, G.cam.x, G.cam.y) < 20 * TILE) {
    const big = t.kind !== 'torch', sp = t.big ? 7 : big ? 5 : 2;
    G.fx.add({ x: t.x + rr(-sp, sp), y: t.y - (big ? 10 : 8), vx: rr(-12, 12), vy: rr(-30, -10) * (big ? 1.5 : 1), life: rr(0.6, 1.4), size: big ? 1.5 : 1.2, col: '#ffb060', glow: true, drag: 1 });
  }
  if (playing) updateProps(G.sleep ? dt * SLEEP.fast : dt);

  G.fx.update(dt, w, G);
  G.floats.update(dt);

  // ---- ambience ----
  G.dripT -= dt;
  if (G.dripT <= 0) {
    G.dripT = rr(0.5, 2.2);
    for (let k = 0; k < 8; k++) {
      const x = p.x + rr(-9, 9) * TILE, y = p.y + rr(-9, 9) * TILE;
      if (w.solid(Math.floor(x / TILE), Math.floor(y / TILE))) continue;
      const d = dist(x, y, p.x, p.y);
      G.fx.add({ x, y, shape: 'r', size: 1, size2: 9, life: 0.7, col: '#a8c8d8', alpha: 0.55, drag: 0 });
      G.fx.burst(3, () => ({ x, y, vx: rr(-25, 25), vy: rr(-25, 25), vz: rr(20, 50), g: 300, life: 0.4, size: 1, col: '#b8d8e8', alpha: 0.6 }));
      if (Sound.ready) Sound.drip(0.12 * clamp(1 - d / (10 * TILE), 0.1, 1), clamp((x - p.x) / (8 * TILE), -1, 1));
      break;
    }
  }
  // dust motes only show up where light falls
  G.moteT -= dt;
  while (G.moteT <= 0) {
    G.moteT += 0.04;
    const a = Math.random() * TAU, r = rr(10, 220);
    G.fx.add({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, vx: rr(-6, 6), vy: rr(-6, 6), life: rr(2.5, 5), size: rr(0.7, 1.4), col: '#e8dcc8', alpha: 0.45, drag: 0.2, fadeIn: 1 });
  }
  if (playing) {
    G.rumbleT -= dt;
    if (G.rumbleT <= 0) {
      G.rumbleT = rr(45, 90);
      Sound.rumble(0.35, rr(-0.6, 0.6)); G.shake = Math.max(G.shake, 2.5);
      G.fx.burst(30, () => ({ x: p.x + rr(-180, 180), y: p.y + rr(-180, 180), vx: rr(-5, 5), vy: rr(-5, 5), z: rr(30, 80), vz: 0, g: 60, life: rr(1.5, 2.5), size: rr(1, 2.2), col: '#8a7e70', alpha: 0.6, drag: 0.5 }));
    }
    G.whisperT -= dt;
    if (G.whisperT <= 0) { G.whisperT = rr(60, 140); Sound.whisper(0.12, rr(-1, 1)); }
  }

  // ---- tension: heartbeat, dissonance, flicker ----
  let nd = Infinity;
  for (const m of G.monsters) if (m.state !== 'dormant') nd = Math.min(nd, dist(m.x, m.y, p.x, p.y));
  const tension = playing && p.alive ? clamp(1 - nd / (13 * TILE), 0, 1) : 0;
  G.tension = tension;
  Sound.setTension(tension * 0.7);
  if (tension > 0) {
    G.hbT -= dt;
    if (G.hbT <= 0) { G.hbT = lerp(1.15, 0.38, tension); Sound.heartbeat(0.2 + tension * 0.5); G.pulse = 1; }
  }
  G.pulse = Math.max(0, G.pulse - dt * 2.5);
  G.scare = Math.max(0, G.scare - dt * 1.5);
  G.punch = Math.max(0, G.punch - dt * 3);
  // close to it, your light starts to die: it stutters, then cuts out for moments at a time
  G.near = playing && p.alive ? clamp(1 - nd / (10 * TILE), 0, 1) : 0;
  G.blackout -= dt;
  if (G.near > 0 && G.blackout < -0.7 && Math.random() < dt * G.near * 0.9) G.blackout = rr(0.1, 0.4) * (0.6 + G.near);
  // something watching you from the dark... that is gone when you look
  G.phantomT -= dt;
  if (playing && p.alive && G.phantomT <= 0) {
    G.phantomT = rr(30, 70);
    if (G.monsters.some((m) => m.state !== 'dormant') && nd > 14 * TILE) spawnPhantom();
  }
  for (let i = G.phantoms.length - 1; i >= 0; i--) {
    const ph = G.phantoms[i];
    ph.t += dt;
    const a = Math.atan2(ph.y - p.y, ph.x - p.x), d = dist(ph.x, ph.y, p.x, p.y);
    const lit = Math.abs(angDiff(p.face, a)) < 0.5 && d < 300 || d < 90;
    if (lit && !ph.gone) { ph.gone = true; ph.life = ph.t + 0.12; Sound.whisper(0.2, clamp((ph.x - p.x) / (9 * TILE), -1, 1)); }
    if (ph.t > ph.life) G.phantoms.splice(i, 1);
  }
  G.flash = Math.max(0, G.flash - dt * 2.2);
  G.shake = Math.max(0, G.shake - dt * 18);
  G.nearDist = nd;

  // ---- camera ----
  const look = 22;
  const watch = !p.alive && G.spectate ? G.friendsIn().find((f) => f.player.alive) : null;
  const fp = watch ? watch.player : p;
  const tx = fp.x + Math.cos(fp.face) * look + fp.vx * 0.12, ty = fp.y + Math.sin(fp.face) * look + fp.vy * 0.12;
  if (G.state === 'menu') {
    G.cam.x = p.x + Math.cos(G.menuT * 0.15) * 30; G.cam.y = p.y + Math.sin(G.menuT * 0.12) * 20;
  } else { G.cam.x = damp(G.cam.x, tx, 5, dt); G.cam.y = damp(G.cam.y, ty, 5, dt); }

  if (playing) { UI.update(); Tut.update(dt); }
}

// alarm bells and water basins
function updateProps(dt) {
  const p = G.player;
  for (const pr of G.props) {
    if (pr.kind === 'bell') {
      pr.cd -= dt; pr.ring = Math.max(0, pr.ring - dt);
      if (pr.ring > 0) {
        pr.strikeT -= dt;
        if (pr.strikeT <= 0) {
          pr.strikeT = 0.7;
          const d = dist(pr.x, pr.y, p.x, p.y);
          Sound.bell(Math.max(0.16, 0.6 * (1 - d / (45 * TILE))), clamp((pr.x - p.x) / (12 * TILE), -1, 1));
        }
      } else if (pr.cd <= 0 && G.monsters.some((m) => m.state !== 'dormant' && dist(m.x, m.y, pr.x, pr.y) < 7 * TILE)) {
        pr.ring = 2.6; pr.strikeT = 0; pr.cd = 12;
        if (G.sleep) G.wake('bell');
        const d = dist(pr.x, pr.y, p.x, p.y);
        G.toast(d > 6 * TILE ? `Your bell is ringing, to the ${G.dirName(pr.x - p.x, pr.y - p.y)}!` : 'Your bell is ringing! It is here!', 'dread');
      }
    } else if (pr.kind === 'chime') {
      // now and then it rings, and anything that hears it comes to look (in a game together the host's monsters hear it)
      pr.cd -= dt; pr.ring = Math.max(0, pr.ring - dt);
      if (pr.cd <= 0) {
        pr.cd = rr(18, 26); pr.ring = 1.6;
        const d = dist(pr.x, pr.y, p.x, p.y);
        Sound.bell(Math.max(0.05, 0.3 * (1 - d / (30 * TILE))), clamp((pr.x - p.x) / (12 * TILE), -1, 1));
        if (Net.role !== 'guest') G.noise(pr.x, pr.y, 30);
        if (d < 14 * TILE) G.floats.add(pr.x, pr.y - 18, 'ting... ting...', '#f0d0a8');
      }
    } else if (pr.kind === 'basin') {
      const was = pr.fill;
      pr.fill = Math.min(1, pr.fill + dt / 70);
      if (was < 1 && pr.fill >= 1 && dist(pr.x, pr.y, p.x, p.y) < 12 * TILE) G.floats.add(pr.x, pr.y - 12, 'basin full', '#7cc4ec');
      if (pr.fill >= 1 && p.alive && dist(pr.x, pr.y, p.x, p.y) < 24) {
        pr.fill = 0; p.give('flask', 1);
        Sound.drink(); G.floats.add(pr.x, pr.y - 12, '+1 water flask', '#7cc4ec');
        G.fx.add({ x: pr.x, y: pr.y, shape: 'r', size: 2, size2: 14, life: 0.8, col: '#9fd0e0', alpha: 0.6, drag: 0 });
      }
      if (Math.random() < dt * 0.8 && dist(pr.x, pr.y, p.x, p.y) < 14 * TILE) G.fx.add({ x: pr.x + rr(-4, 4), y: pr.y + rr(-3, 3), shape: 'r', size: 1, size2: 7, life: 0.6, col: '#a8c8d8', alpha: 0.5, drag: 0 });
    }
  }
}

function spawnPhantom() {
  const p = G.player, w = G.world;
  for (let k = 0; k < 50; k++) {
    // just outside your beam, at the edge of what you can see
    const a = p.face + (Math.random() < 0.5 ? -1 : 1) * rr(0.75, 1.5), d = rr(5, 8.5) * TILE;
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    if (w.solid(Math.floor(x / TILE), Math.floor(y / TILE)) || !w.los(p.x, p.y, x, y)) continue;
    if (G.torches.some((t) => dist(t.x, t.y, x, y) < 200)) continue;
    G.phantoms.push({ x, y, t: 0, life: rr(1.6, 3), face: Math.atan2(p.y - y, p.x - x), gone: false });
    Sound.clicks(0.22, clamp((x - p.x) / (9 * TILE), -1, 1), false);
    return;
  }
}

// a glitch: the picture tears sideways in strips, with a red ghost
function tearScreen(k) {
  const W = G.W, H = G.H, n = Math.ceil(9 * k);
  for (let i = 0; i < n; i++) {
    const sh = rr(3, 46) * G.dpr, y = Math.random() * (H - sh), off = rr(-1, 1) * 70 * k * G.dpr;
    ctx.drawImage(canvas, 0, y, W, sh, off, y, W, sh);
  }
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.22 * k;
  ctx.drawImage(canvas, rr(6, 14) * k * G.dpr, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = `rgba(90,0,0,${0.25 * k})`; ctx.fillRect(0, 0, W, H);
}

// ---------- rendering ----------
function buildLights(view, camC) {
  const L = [], w = G.world, p = G.player;
  const vr = Math.hypot(view.x1 - view.x0, view.y1 - view.y0) / 2;
  const inView = (x, y, r) => dist(x, y, camC.x, camC.y) < vr + r;
  const lamp = (p.relics.has('lamp') ? 1.4 : 1) * (G.kinNear(p) ? 1.3 : 1), wide = p.relics.has('owlfeather') ? 1.45 : 1;
  let flick = 0.96 + Math.sin(G.time * 13) * 0.02 + Math.sin(G.time * 31) * 0.02;
  if (G.blackout > 0) flick *= 0.05;
  else if ((G.near || 0) > 0 && Math.random() < 0.12 + G.near * 0.35) flick *= rr(0.12, 0.85);
  if (p.hunter) {
    // the monster sees a little way in the dark all around it
    L.push({ x: p.x, y: p.y, r: 330, i: 0.85, path: lightPath(w, { x: p.x, y: p.y, r: 330, rays: 96, pen: 30 }, markExplored), col: [255, 60, 40], ci: 0.05 });
  } else if (p.alive) {
    const fx = p.x + Math.cos(p.face) * 5, fy = p.y + Math.sin(p.face) * 5;
    L.push({ x: p.x, y: p.y, r: 92 * lamp, i: 0.82 * flick, path: lightPath(w, { x: p.x, y: p.y, r: 92 * lamp, rays: 80, pen: 30 }, markExplored), col: [255, 205, 150], ci: 0.05 });
    L.push({ x: fx, y: fy, r: 300 * lamp, i: 0.9 * flick, path: lightPath(w, { x: fx, y: fy, r: 300 * lamp, cone: true, dir: p.face, spread: 0.52 * wide, rays: 96, pen: 30 }, markExplored), col: [255, 228, 185], ci: 0.07 });
    L.push({ x: fx, y: fy, r: 320 * lamp, i: 0.55 * flick, path: lightPath(w, { x: fx, y: fy, r: 320 * lamp, cone: true, dir: p.face, spread: 0.24 * wide, rays: 48, pen: 30 }), col: null });
    // the ember pick glows like a coal
    if (p.P.glow) L.push({ x: p.x, y: p.y, r: 140, i: 0.55, path: lightPath(w, { x: p.x, y: p.y, r: 140, rays: 48, pen: 20 }, markExplored), col: [255, 120, 40], ci: 0.12 });
  }
  // daylight pours down the rescue ladder's shaft
  const lad = G.ladder;
  if (lad && inView(lad.x, lad.y, 380)) {
    if (lad.ver !== w.version) { lad.path = lightPath(w, { x: lad.x, y: lad.y, r: 360, rays: 120, pen: 26 }); lad.ver = w.version; }
    L.push({ x: lad.x, y: lad.y, r: 360, i: 0.95, path: lad.path, col: [190, 215, 255], ci: 0.16 });
  }
  // the survivor's lamp gives it away
  const bot = G.bot;
  if (bot && bot.alive && inView(bot.x, bot.y, 330)) {
    const bx = bot.x + Math.cos(bot.face) * 5, by = bot.y + Math.sin(bot.face) * 5;
    L.push({ x: bot.x, y: bot.y, r: 92, i: 0.75, path: lightPath(w, { x: bot.x, y: bot.y, r: 92, rays: 48, pen: 30 }), col: [255, 205, 150], ci: 0.05 });
    L.push({ x: bx, y: by, r: 300, i: 0.85, path: lightPath(w, { x: bx, y: by, r: 300, cone: true, dir: bot.face, spread: 0.52, rays: 64, pen: 30 }), col: [255, 228, 185], ci: 0.07 });
  }
  for (const f of Net.friendList()) {
    const q = f.player;
    if (!f.inGame || !q.alive || !inView(q.x, q.y, 330)) continue;
    const qx = q.x + Math.cos(q.face) * 5, qy = q.y + Math.sin(q.face) * 5;
    L.push({ x: q.x, y: q.y, r: 92, i: 0.75, path: lightPath(w, { x: q.x, y: q.y, r: 92, rays: 48, pen: 30 }), col: [255, 205, 150], ci: 0.05 });
    L.push({ x: qx, y: qy, r: 300, i: 0.85, path: lightPath(w, { x: qx, y: qy, r: 300, cone: true, dir: q.face, spread: 0.52, rays: 64, pen: 30 }), col: [255, 228, 185], ci: 0.07 });
  }
  for (const t of G.torches) {
    const R = (LIGHTS[t.kind] || LIGHTS.torch).r, small = t.kind === 'torch', lan = t.kind === 'lantern';
    if (!inView(t.x, t.y, R + 10)) continue;
    if (t.ver !== w.version) { t.path = lightPath(w, { x: t.x, y: t.y, r: R, rays: R > 250 ? 140 : 110, pen: 26 }); t.ver = w.version; }
    const f = lan ? 0.97 + Math.sin(G.time * 3 + t.seed) * 0.02 : 0.88 + Math.sin(G.time * 9 + t.seed) * 0.05 + Math.sin(G.time * 23 + t.seed * 2) * 0.05;
    L.push({ x: t.x, y: t.y, r: R * f, i: small ? 0.92 : 0.97, path: t.path, col: lan ? [255, 196, 120] : [255, 140, 50], ci: (small ? 0.17 : lan ? 0.18 : 0.24) * f });
  }
  for (const c of G.candles) {
    if (!inView(c.x, c.y, 120)) continue;
    if (c.ver !== w.version) { c.path = lightPath(w, { x: c.x, y: c.y, r: 115, rays: 64 }); c.ver = w.version; }
    const f = 0.9 + Math.sin(G.time * 11 + c.seed) * 0.06;
    L.push({ x: c.x, y: c.y, r: 115 * f, i: 0.8, path: c.path, col: [255, 170, 80], ci: 0.15 });
  }
  for (const f of G.flares) {
    if (!inView(f.x, f.y, 300)) continue;
    const left = f.life - f.t, fade = clamp(left / 2, 0, 1);
    const fl = (0.85 + Math.random() * 0.15) * fade;
    L.push({ x: f.x, y: f.y, r: 280 * fl + 20, i: 0.95 * fl, path: lightPath(w, { x: f.x, y: f.y, r: 300, rays: 110, pen: 26 }), col: [255, 50, 30], ci: 0.28 * fl });
  }
  for (const pk of G.pickups) {
    if (!pk.glow || !inView(pk.x, pk.y, 60)) continue;
    if (pk.ver !== w.version || pk.z > 0) { pk.path = lightPath(w, { x: pk.x, y: pk.y, r: 50, rays: 32, pen: 8 }); pk.ver = w.version; }
    L.push({ x: pk.x, y: pk.y, r: 50, i: 0.5, path: pk.path, col: [80, 240, 210], ci: 0.14 });
  }
  for (const gt of G.glowTiles) L.push({ x: gt.x, y: gt.y, r: gt.r, i: gt.i, path: null, col: [70, 210, 255], ci: 0.1 });
  return L;
}

function drawTiles(view) {
  const w = G.world, W = w.w, S = TILE + 0.6;
  const x0 = Math.max(0, Math.floor(view.x0 / TILE)), x1 = Math.min(w.w - 1, Math.floor(view.x1 / TILE));
  const y0 = Math.max(0, Math.floor(view.y0 / TILE)), y1 = Math.min(w.h - 1, Math.floor(view.y1 / TILE));
  const wallish = (x, y) => { const d = TD[w.get(x, y)]; return d.solid && !d.onFloor; };
  const natural = (x, y) => { const d = TD[w.get(x, y)]; return d.solid && !d.onFloor && !d.built; };
  const glow = G.glowTiles; glow.length = 0;
  const tOff = G.time * 7, shadeRock = !!G.mode.reverse;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * W + x, t = w.t[i], v = w.v[i], d = TD[t], px = x * TILE, py = y * TILE;
    const sx = (x % BIG) * TEX, sy = (y % BIG) * TEX, bk = Tex.baseOf[t];
    if (!d.solid || d.onFloor) {
      ctx.drawImage(Tex.base[bk], sx, sy, TEX, TEX, px, py, S, S);
      const ft = Tex.feat[t === T.RUBBLE ? T.RUBBLE : T.FLOOR];
      if (t !== T.WATER) ctx.drawImage(ft[v], px, py, S, S);
      if (t === T.WATER) {
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.13;
        const sx = (x * 64 + tOff) % 128, sy = (y * 64 + tOff * 0.6) % 128;
        ctx.drawImage(Tex.caustic2, sx, sy, 64, 64, px, py, S, S);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
      const e = v % 3;
      if (wallish(x, y - 1)) { ctx.drawImage(Tex.ov.aoN, px, py, S, S); if (natural(x, y - 1)) ctx.drawImage(Tex.edge.N[e], px, py, S, S); }
      if (wallish(x, y + 1)) { ctx.drawImage(Tex.ov.aoS, px, py, S, S); if (natural(x, y + 1)) ctx.drawImage(Tex.edge.S[e], px, py, S, S); }
      if (wallish(x - 1, y)) { ctx.drawImage(Tex.ov.aoW, px, py, S, S); if (natural(x - 1, y)) ctx.drawImage(Tex.edge.W[e], px, py, S, S); }
      if (wallish(x + 1, y)) { ctx.drawImage(Tex.ov.aoE, px, py, S, S); if (natural(x + 1, y)) ctx.drawImage(Tex.edge.E[e], px, py, S, S); }
      if (d.solid) {
        // a door swings open while you stand in it
        ctx.globalAlpha = d.door && w.circleHitsTile(G.player.x, G.player.y, G.player.r, x, y) ? 0.3 : d.alpha || 1;
        ctx.drawImage(Tex.tiles[t][v], px, py, S, S); ctx.globalAlpha = 1;
        const rf = w.rf[i];
        if (rf) {
          for (let k = 0; k < rf; k++) {
            const yy = py + (rf === 1 ? 16 : 7 + k * (18 / (rf - 1)));
            ctx.fillStyle = 'rgba(28,30,34,0.95)'; ctx.fillRect(px + 1, yy - 1.8, 30, 3.6);
            ctx.fillStyle = '#9aa2ac'; ctx.fillRect(px + 1, yy - 1.8, 30, 1);
            ctx.fillStyle = '#d8dde2'; for (const rx of [4, 16, 28]) { ctx.beginPath(); ctx.arc(px + rx, yy, 1.1, 0, TAU); ctx.fill(); }
          }
        }
      }
    } else {
      if (bk) { ctx.drawImage(Tex.base[bk], sx, sy, TEX, TEX, px, py, S, S); ctx.drawImage(Tex.feat[t][v], px, py, S, S); }
      else ctx.drawImage(Tex.tiles[t][v], px, py, S, S);
      if (!wallish(x, y + 1)) ctx.drawImage(Tex.ov.face, px, py, S, S);
      if (!wallish(x, y - 1)) ctx.drawImage(Tex.ov.rim, px, py, S, S);
      if (!wallish(x - 1, y)) ctx.drawImage(Tex.ov.sideL, px, py, S, S);
      if (!wallish(x + 1, y)) ctx.drawImage(Tex.ov.sideR, px, py, S, S);
      if (shadeRock) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(px, py, S, S); } // zoomed far out, the tunnels must stand out from the rock
    }
    if (d.solid && w.hp[i] < w.maxhp[i]) {
      const r = w.hp[i] / w.maxhp[i];
      ctx.drawImage(Tex.cracks[r < 0.3 ? 2 : r < 0.65 ? 1 : 0], px, py, S, S);
    }
    if (d.glow && (!wallish(x, y + 1) || !wallish(x, y - 1) || !wallish(x - 1, y) || !wallish(x + 1, y))) {
      glow.push({ x: px + 16, y: py + 16, r: t === T.W_CRYSTAL ? 90 : 58, i: t === T.W_CRYSTAL ? 0.5 : 0.32 });
    }
  }
  // the tile you are mining cracks up as you dig
  const p = G.player;
  if (p.mineIdx >= 0) {
    const t = w.t[p.mineIdx], d = TD[t];
    if (d.solid) {
      const r = p.mineProg / d.mine, mx = (p.mineIdx % W) * TILE, my = ((p.mineIdx / W) | 0) * TILE;
      ctx.drawImage(Tex.cracks[r > 0.66 ? 2 : r > 0.33 ? 1 : 0], mx, my, S, S);
    }
  }
}

function drawWorldObjects(view) {
  const inV = (x, y, m = 40) => x > view.x0 - m && x < view.x1 + m && y > view.y0 - m && y < view.y1 + m;
  // decals
  for (const d of G.decals) {
    if (!inV(d.x, d.y)) continue;
    if (d.text) {
      ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot);
      ctx.font = 'italic bold 8px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(90,10,8,0.85)'; ctx.fillText(d.text, 0, 3);
      ctx.fillStyle = 'rgba(150,20,14,0.5)'; ctx.fillText(d.text, -0.4, 2.6);
      ctx.restore();
      continue;
    }
    ctx.globalAlpha = d.a;
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot);
    ctx.drawImage(d.img, -d.s / 2, -d.s / 2, d.s, d.s);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // traps
  for (const tr of G.traps) {
    if (!inV(tr.x, tr.y)) continue;
    ctx.save(); ctx.translate(tr.x, tr.y);
    ctx.globalAlpha = tr.armed ? 1 : 0.6;
    ctx.drawImage(Tex.icon.b_trap, -11, -12, 22, 22);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // torches and candles (bodies; flames are drawn after the darkness)
  // bells, wards and basins
  // tar pits lie flat on the floor, under everything else
  for (const pr of G.props) if (pr.kind === 'tar' && inV(pr.x, pr.y)) {
    ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(pr.seed);
    ctx.drawImage(Tex.icon.b_tar, -17, -17, 34, 34);
    ctx.restore();
  }
  if (G.ladder && inV(G.ladder.x, G.ladder.y, 80)) drawLadder(G.ladder);
  for (const pr of G.props) {
    if (!inV(pr.x, pr.y) || pr.kind === 'tar') continue;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(pr.x + 1.5, pr.y + 8, 9, 3.5, 0, 0, TAU); ctx.fill();
    if (pr.kind === 'bed') {
      const j = pr.hitT > 0 ? rr(-1.5, 1.5) : 0;
      ctx.drawImage(Tex.icon.b_bed, pr.x - 17 + j, pr.y - 17, 34, 34);
      // another player's bed has their colour on the blanket
      if (pr.owner !== 'me') { const f = Net.friends.get(pr.owner); ctx.fillStyle = f ? f.suit[0] : '#5a6a7a'; ctx.globalAlpha = 0.55; ctx.fillRect(pr.x - 9 + j, pr.y - 2, 18, 12); ctx.globalAlpha = 1; }
      if (pr.hp < BED_HP) { const r = pr.hp / BED_HP; ctx.drawImage(Tex.cracks[r < 0.3 ? 2 : r < 0.65 ? 1 : 0], pr.x - 16 + j, pr.y - 16, 32, 32); }
    } else if (pr.kind === 'basin') {
      const was = pr.fill;
      ctx.drawImage(Tex.icon.b_basin, pr.x - 13, pr.y - 12, 26, 26);
      // empty basins show dark stone; the water rises as it fills
      ctx.globalAlpha = 1 - pr.fill;
      ctx.fillStyle = '#2a2826'; ctx.beginPath(); ctx.ellipse(pr.x, pr.y + 2.2, 6.3, 3.9, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.save(); ctx.translate(pr.x, pr.y);
      if ((pr.kind === 'bell' || pr.kind === 'chime') && pr.ring > 0) ctx.rotate(Math.sin(G.time * (pr.kind === 'chime' ? 9 : 22)) * 0.25 * Math.min(1, pr.ring));
      ctx.drawImage(Tex.icon['b_' + pr.kind], -12, -15, 24, 24);
      ctx.restore();
    }
  }
  const cm = G.camp;
  if (cm && inV(cm.keeper.x, cm.keeper.y, 80)) drawKeeper(cm);
  for (const t of G.torches) {
    if (!inV(t.x, t.y)) continue;
    if (t.kind === 'brazier') { ctx.drawImage(Tex.icon.b_brazier, t.x - 14, t.y - 14, 28, 28); continue; }
    if (t.kind === 'lantern') { ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(t.x + 2, t.y + 5, 7, 3, 0, 0, TAU); ctx.fill(); ctx.drawImage(Tex.icon.b_lantern, t.x - 13, t.y - 22, 26, 26); continue; }
    if (t.kind === 'campfire') { ctx.drawImage(Tex.icon.b_campfire, t.x - 15, t.y - 18, 30, 30); continue; }
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(t.x + 2, t.y + 3, 5, 3, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#4a2e16'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(t.x, t.y + 2); ctx.lineTo(t.x, t.y - 7); ctx.stroke();
    ctx.fillStyle = '#2a2420'; ctx.fillRect(t.x - 2.5, t.y - 9, 5, 3);
  }
  for (const c of G.candles) {
    if (!inV(c.x, c.y)) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(c.x + 1, c.y + 2, 4, 2.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d8cfb8'; ctx.beginPath(); ctx.arc(c.x, c.y, 2.8, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,240,0.5)'; ctx.beginPath(); ctx.arc(c.x - 0.8, c.y - 0.8, 1, 0, TAU); ctx.fill();
  }
  // flares (body)
  for (const f of G.flares) {
    if (!inV(f.x, f.y)) continue;
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.t * 0.3 + Math.atan2(f.vy, f.vx));
    ctx.fillStyle = '#a3241a'; ctx.fillRect(-5, -1.5, 10, 3);
    ctx.restore();
  }
  // pickups
  for (const pk of G.pickups) {
    if (!inV(pk.x, pk.y)) continue;
    const s = pk.unique ? 20 : pk.glow ? 13 : 15;
    const b = pk.glow ? 0 : Math.sin(G.time * 2.5 + pk.bob) * 1.2;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(pk.x + 1, pk.y + 4, s * 0.38, s * 0.18, 0, 0, TAU); ctx.fill();
    ctx.drawImage(Tex.icon[pk.id], pk.x - s / 2, pk.y - s / 2 - pk.z - 2 + b, s, s);
  }
}

// the rescue ladder: a pool of daylight and a rope ladder swaying down out of the dark above
function drawLadder(L) {
  const t = G.time, sway = Math.sin(t * 1.1) * 2;
  const g = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, 54);
  g.addColorStop(0, 'rgba(225,238,255,0.38)'); g.addColorStop(1, 'rgba(200,220,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(L.x, L.y, 54, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(L.x + 2, L.y + 12, 12, 4, 0, 0, TAU); ctx.fill();
  // it reaches up toward you, so it widens and fades as it rises
  const top = -46, rail = (k) => 7 + (k / top) * 7;
  for (let y = 10; y > top; y -= 7) {
    const k = y, a = clamp(1 - (k - 10) / (top - 10), 0.15, 1), wdt = rail(k);
    ctx.strokeStyle = `rgba(150,112,70,${a})`; ctx.lineWidth = 2.4 - (k / top);
    ctx.beginPath(); ctx.moveTo(L.x - wdt + sway * (k / top), L.y + k); ctx.lineTo(L.x + wdt + sway * (k / top), L.y + k); ctx.stroke();
  }
  ctx.strokeStyle = '#b4895a'; ctx.lineWidth = 1.6;
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(L.x + sd * 7, L.y + 12); ctx.quadraticCurveTo(L.x + sd * 10 + sway * 0.5, L.y - 20, L.x + sd * 14 + sway, L.y + top); ctx.stroke(); }
  // you are climbing it
  const p = G.player;
  if (p.climbT > 0) {
    ctx.strokeStyle = 'rgba(235,245,255,0.95)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(L.x, L.y, 20, -Math.PI / 2, -Math.PI / 2 + (p.climbT / RESCUE.climb) * TAU); ctx.stroke();
  }
}

// a hunched old man in furs, sitting on a rock, his finds laid out on a blanket in front of him
function drawKeeper(cm) {
  const k = cm.keeper, t = G.time, bx = k.x, by = k.y + 30;
  ctx.save(); ctx.translate(bx, by); ctx.scale(1.3, 1.3);
  ctx.fillStyle = '#4a2c22'; ctx.beginPath(); ctx.roundRect(-20, -6, 40, 15, 3); ctx.fill();
  ctx.strokeStyle = '#7a4a30'; ctx.lineWidth = 1; ctx.strokeRect(-18, -4, 36, 11);
  const goods = cm.stock.slice(0, 5);
  goods.forEach((s, i) => { const ic = Tex.icon[s.id]; if (ic) ctx.drawImage(ic, -18 + i * 7.6, -5, 9, 9); });
  ctx.restore();
  ctx.save(); ctx.translate(k.x, k.y); ctx.scale(1.45, 1.45);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(1.5, 4, 14, 11, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3a3633'; ctx.beginPath(); ctx.ellipse(-2, 2, 10, 8, 0, 0, TAU); ctx.fill(); // his rock
  ctx.rotate(k.face);
  const sway = Math.sin(t * 1.3) * 0.6;
  // fur cloak with a ragged edge
  ctx.fillStyle = '#5e4630';
  ctx.beginPath();
  for (let a = 0; a <= 24; a++) { const ang = (a / 24) * TAU, r = (a % 2 ? 10.5 : 12) + sway * 0.3; ctx.lineTo(Math.cos(ang) * r * 0.95 - 1, Math.sin(ang) * r); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,18,10,0.6)'; ctx.lineWidth = 0.8;
  for (let i = 0; i < 7; i++) { const a = i * 0.9; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4); ctx.lineTo(Math.cos(a) * 9.5, Math.sin(a) * 9.5); ctx.stroke(); }
  // a gnarled staff
  ctx.strokeStyle = '#6a4a28'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-4, 11); ctx.lineTo(14, 9); ctx.stroke();
  ctx.fillStyle = '#c8b898'; ctx.beginPath(); ctx.arc(14.5, 9, 2.2, 0, TAU); ctx.fill();
  // head: wild grey hair and a long beard
  ctx.fillStyle = '#8a8478'; ctx.beginPath(); ctx.ellipse(1, 0, 6.5, 6.8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#b8a888'; ctx.beginPath(); ctx.ellipse(3.6, 0, 3.4, 3.8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#d8d2c4'; ctx.beginPath(); ctx.moveTo(4, -3); ctx.quadraticCurveTo(13 + sway, 0, 4, 3); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#a8a094'; ctx.lineWidth = 0.7;
  for (let i = 0; i < 6; i++) { const a = Math.PI * 0.6 + i * 0.4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 5, Math.sin(a) * 5); ctx.lineTo(Math.cos(a) * 8.5, Math.sin(a) * 8.5 + sway); ctx.stroke(); }
  ctx.fillStyle = '#140c08'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(5, s * 1.6, 0.8, 0, TAU); ctx.fill(); }
  ctx.restore();
}

// reverse mode: the scent buff puts an arrow at your feet that points to it
function drawScent() {
  const p = G.player, b = G.bot;
  if (!b || !b.alive || !(G.buffs.scent > 0)) return;
  const a = Math.atan2(b.y - p.y, b.x - p.x), r = 34, pul = 0.6 + Math.sin(G.time * 6) * 0.3;
  ctx.save(); ctx.translate(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); ctx.rotate(a);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = `rgba(255,70,50,${pul})`;
  ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-5, -6); ctx.lineTo(-2, 0); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// with no darkness, whatever is on screen counts as explored
function markView(view) {
  const w = G.world;
  const x0 = Math.max(0, Math.floor(view.x0 / TILE)), x1 = Math.min(w.w - 1, Math.floor(view.x1 / TILE));
  const y0 = Math.max(0, Math.floor(view.y0 / TILE)), y1 = Math.min(w.h - 1, Math.floor(view.y1 / TILE));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!w.explored[y * w.w + x]) markExplored(x, y);
}

function drawEmissive(view) {
  const t = G.time, p = G.player;
  ctx.globalCompositeOperation = 'lighter';
  const flame = (x, y, size, seed) => {
    const f = 0.85 + Math.sin(t * 14 + seed) * 0.1 + Math.random() * 0.08;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 14 * size * f);
    g.addColorStop(0, 'rgba(255,170,70,0.75)'); g.addColorStop(1, 'rgba(255,80,10,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 14 * size * f, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,90,0.9)';
    ctx.beginPath(); ctx.ellipse(x, y - 1.5 * size, 2.4 * size * f, 4 * size * f, Math.sin(t * 6 + seed) * 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,210,0.95)';
    ctx.beginPath(); ctx.ellipse(x, y - 0.8 * size, 1.1 * size, 2 * size * f, 0, 0, TAU); ctx.fill();
  };
  for (const tc of G.torches) {
    if (tc.x < view.x0 - 30 || tc.x > view.x1 + 30 || tc.y < view.y0 - 30 || tc.y > view.y1 + 30) continue;
    if (tc.kind === 'lantern') {
      const g = ctx.createRadialGradient(tc.x, tc.y - 13, 0, tc.x, tc.y - 13, 14);
      g.addColorStop(0, 'rgba(255,236,170,0.8)'); g.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tc.x, tc.y - 13, 14, 0, TAU); ctx.fill();
    } else flame(tc.x, tc.y - (tc.kind === 'brazier' ? 6 : tc.kind === 'campfire' ? 8 : 10), tc.kind === 'brazier' ? 1.9 : tc.kind === 'campfire' ? 1.5 : 1.1, tc.seed);
  }
  // the ward's eyes glow faintly; a ringing bell flashes
  for (const pr of G.props) {
    if (pr.x < view.x0 - 30 || pr.x > view.x1 + 30 || pr.y < view.y0 - 30 || pr.y > view.y1 + 30) continue;
    if (pr.kind === 'ward') {
      const a = 0.35 + Math.sin(t * 2.2 + pr.seed) * 0.15;
      for (const ex of [-1.75, 1.75]) { const g = ctx.createRadialGradient(pr.x + ex, pr.y - 11.5, 0, pr.x + ex, pr.y - 11.5, 5); g.addColorStop(0, `rgba(200,160,255,${a})`); g.addColorStop(1, 'rgba(120,60,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pr.x + ex, pr.y - 11.5, 5, 0, TAU); ctx.fill(); }
    } else if (pr.kind === 'bell' && pr.ring > 0) {
      const g = ctx.createRadialGradient(pr.x, pr.y - 4, 0, pr.x, pr.y - 4, 22);
      g.addColorStop(0, `rgba(255,220,120,${0.35 * Math.min(1, pr.ring)})`); g.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pr.x, pr.y - 4, 22, 0, TAU); ctx.fill();
    }
  }
  for (const c of G.candles) if (c.x > view.x0 - 30 && c.x < view.x1 + 30 && c.y > view.y0 - 30 && c.y < view.y1 + 30) flame(c.x, c.y - 3, 0.55, c.seed);
  for (const f of G.flares) {
    const k = clamp((f.life - f.t) / 2, 0, 1) * (0.8 + Math.random() * 0.2);
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 26);
    g.addColorStop(0, `rgba(255,120,90,${0.9 * k})`); g.addColorStop(1, 'rgba(255,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, 26, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(255,240,220,${k})`; ctx.beginPath(); ctx.arc(f.x, f.y, 2.2, 0, TAU); ctx.fill();
  }
  for (const pk of G.pickups) {
    if (!pk.glow || pk.x < view.x0 || pk.x > view.x1 || pk.y < view.y0 || pk.y > view.y1) continue;
    const a = 0.35 + Math.sin(t * 2 + pk.bob) * 0.12;
    ctx.globalAlpha = a; ctx.drawImage(Tex.icon.glowcap, pk.x - 7, pk.y - 9, 14, 14); ctx.globalAlpha = 1;
  }
  for (const gt of G.glowTiles) {
    if (Math.random() < 0.02) G.fx.add({ x: gt.x + rr(-14, 14), y: gt.y + rr(-14, 14), life: 0.6, size: 1.8, size2: 0.2, col: '#bff8ff', glow: true, drag: 0 });
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const ph of G.phantoms) {
    const a = clamp(Math.min(ph.t / 0.4, (ph.life - ph.t) / 0.15), 0, 1) * (Math.sin(ph.t * 1.3) > 0.97 ? 0.1 : 1);
    const cf = Math.cos(ph.face), sf = Math.sin(ph.face);
    for (const s of [-1, 1]) {
      const ex = ph.x + cf * 6 - sf * s * 3.6, ey = ph.y + sf * 6 + cf * s * 3.6;
      const g = ctx.createRadialGradient(ex, ey, 0, ex, ey, 14);
      g.addColorStop(0, `rgba(255,45,20,${0.55 * a})`); g.addColorStop(1, 'rgba(255,0,0,0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, 14, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(255,130,90,${a})`; ctx.beginPath(); ctx.arc(ex, ey, 1.8, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  for (const c of G.critters) if (c.x > view.x0 && c.x < view.x1 && c.y > view.y0 && c.y < view.y1 && dist(c.x, c.y, p.x, p.y) < 14 * TILE) c.drawEyes(ctx);
  if (p.hunter && G.hunterBody) G.hunterBody.drawEyes(ctx);
  // eyes in the dark: only if it could see you too
  for (const m of G.monsters) {
    if (m.state === 'dormant') continue;
    const d = dist(m.x, m.y, p.x, p.y);
    if (d < 18 * TILE && G.world.los(p.x, p.y, m.x, m.y)) m.drawEyes(ctx);
  }
}

function drawTarget() {
  if (G.state !== 'play' || !G.target || !G.player.alive) return;
  const tm = G.tapMark;
  if (tm && tm.t > 0) {
    tm.t -= 1 / 60;
    ctx.strokeStyle = tm.bad ? `rgba(255,110,90,${tm.t * 1.6})` : `rgba(255,225,160,${tm.t * 1.8})`;
    ctx.lineWidth = 2; ctx.strokeRect(tm.tx * TILE + 1, tm.ty * TILE + 1, TILE - 2, TILE - 2);
  }
  const { tx, ty } = G.target, w = G.world, p = G.player;
  const t = w.get(tx, ty), d = TD[t], b = BUILDS[p.sel];
  const px = tx * TILE, py = ty * TILE;
  const box = (col) => {
    ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.setLineDash([4, 3]); ctx.lineDashOffset = -G.time * 12;
    ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2); ctx.setLineDash([]);
  };
  const pul = 0.55 + Math.sin(G.time * 6) * 0.2;
  // the monster: only what it built can be smashed
  if (p.hunter) { if (d.built || t === T.CRATE) box(`rgba(255,80,60,${pul})`); return; }
  // the wrench: blue on a damaged wall, gold on one it can still reinforce
  if (b.fix) {
    const i = ty * w.w + tx, W = p.W;
    box(!d.built || !W ? `rgba(255,110,90,${pul * 0.8})` : w.hp[i] < w.maxhp[i] - 0.5 ? `rgba(150,205,255,${pul})` : W.rf > w.rf[i] ? `rgba(255,215,120,${pul})` : `rgba(200,190,170,${pul * 0.6})`);
    if (d.built && w.hp[i] < w.maxhp[i]) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(px + 3, py - 5, 26, 3);
      ctx.fillStyle = '#9fd0ff'; ctx.fillRect(px + 3, py - 5, 26 * (w.hp[i] / w.maxhp[i]), 3);
    }
    return;
  }
  const canBuild = !d.solid && t !== T.WATER && !G.objectAt(tx, ty) && p.canAfford(b.cost) && p.H.tier >= b.req && !w.circleHitsTile(p.x, p.y, p.r + 1, tx, ty);
  if (canBuild && b.tile !== undefined) {
    ctx.globalAlpha = 0.28; ctx.drawImage(Tex.tiles[b.tile][0], px, py, TILE, TILE); ctx.globalAlpha = 1;
  }
  const pulse = 0.55 + Math.sin(G.time * 6) * 0.2;
  ctx.strokeStyle = d.solid ? `rgba(150,205,255,${pulse})` : canBuild ? `rgba(255,215,150,${pulse})` : `rgba(255,110,90,${pulse * 0.8})`;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 3]); ctx.lineDashOffset = -G.time * 12;
  ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
  ctx.setLineDash([]);
  if (p.mineIdx === ty * w.w + tx && d.solid) {
    const r = clamp(p.mineProg / d.mine, 0, 1);
    ctx.strokeStyle = 'rgba(255,240,210,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px + 16, py + 16, 7, -Math.PI / 2, -Math.PI / 2 + r * TAU); ctx.stroke();
  }
}

function render() {
  const W = G.W, H = G.H, z = G.cam.z * (1 + G.punch * G.punch * 0.12);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (!G.world) return;
  const sh = G.shake;
  const cam = { x: G.cam.x + (Math.random() - 0.5) * sh, y: G.cam.y + (Math.random() - 0.5) * sh, z };
  const view = { x0: cam.x - W / 2 / z - 40, x1: cam.x + W / 2 / z + 40, y0: cam.y - H / 2 / z - 40, y1: cam.y + H / 2 / z + 40 };
  ctx.setTransform(z, 0, 0, z, W / 2 - cam.x * z, H / 2 - cam.y * z);
  drawTiles(view);
  drawWorldObjects(view);
  G.fx.draw(ctx, false, view);
  for (const c of G.critters) if (c.x > view.x0 - 20 && c.x < view.x1 + 20 && c.y > view.y0 - 20 && c.y < view.y1 + 20) c.draw(ctx);
  if (G.bot && G.bot.alive && G.bot.x > view.x0 - 30 && G.bot.x < view.x1 + 30 && G.bot.y > view.y0 - 30 && G.bot.y < view.y1 + 30) G.bot.draw(ctx);
  for (const m of G.monsters) if (m.x > view.x0 - 110 && m.x < view.x1 + 110 && m.y > view.y0 - 110 && m.y < view.y1 + 110) m.draw(ctx);
  if (G.player.alive) G.player.draw(ctx);
  else if (G.online() && !G.player.escaped && !G.player.hunter) G.player.drawDown(ctx);
  for (const f of G.friendsIn()) { if (f.player.alive) f.player.draw(ctx); else if (!f.player.escaped) f.player.drawDown(ctx); }

  // party mode and reverse (the monster sees everything): no darkness at all
  const lights = buildLights(view, cam);
  if (G.mode.bright || G.mode.reverse) markView(view);
  if (G.mode.reverse) {
    // monster vision: everything in sight, washed faintly red
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(90,10,6,0.16)'; ctx.fillRect(0, 0, W, H);
  } else if (!G.mode.bright) lighting.render(ctx, W, H, cam, lights, 'rgb(3,3,6)');

  ctx.setTransform(z, 0, 0, z, W / 2 - cam.x * z, H / 2 - cam.y * z);
  drawEmissive(view);
  drawScent();
  Net.drawTags(ctx);
  drawBubbles();
  const rv = G.player.reviving;
  if (rv && G.player.reviveT > 0) {
    ctx.strokeStyle = 'rgba(170,220,255,0.95)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(rv.player.x, rv.player.y, 22, -Math.PI / 2, -Math.PI / 2 + (G.player.reviveT / REVIVE.time) * TAU); ctx.stroke();
  }
  G.fx.draw(ctx, true, view);
  drawTarget();
  G.floats.draw(ctx);

  // screen-space effects
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(G.vig, 0, 0);
  const p = G.player;
  const red = Math.max(G.flash * 0.9, (G.tension || 0) * 0.35 * (0.5 + G.pulse * 0.5), p.alive && p.hp < 30 ? (0.25 + Math.sin(G.time * 4) * 0.1) : 0, G.state === 'dead' ? 0.6 : 0);
  if (red > 0.01) { ctx.globalAlpha = Math.min(1, red); ctx.drawImage(G.vigRed, 0, 0); ctx.globalAlpha = 1; }
  if (G.flash > 0.4) { ctx.fillStyle = `rgba(120,0,0,${(G.flash - 0.4) * 0.35})`; ctx.fillRect(0, 0, W, H); }
  // film grain
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = G.grainPat;
  const ox = Math.random() * 160, oy = Math.random() * 160;
  ctx.translate(-ox, -oy); ctx.fillRect(0, 0, W + 160, H + 160);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  // asleep: the screen goes dark, a dream, then the new day
  const dark = G.sleep ? Math.min(1, G.sleep.t / 0.9) : G.wakeFade;
  if (dark > 0.01) {
    ctx.fillStyle = `rgba(2,2,5,${0.96 * dark})`; ctx.fillRect(0, 0, W, H);
    if (G.sleep) {
      const t = G.sleep.t, u = Math.min(W, H) / 420;
      const a1 = clamp((t - 0.7) / 0.6, 0, 1) * clamp((2.9 - t) / 0.5, 0, 1), a2 = clamp((t - 3) / 0.6, 0, 1);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (a1 > 0) {
        ctx.globalAlpha = a1; ctx.fillStyle = '#a8c4dc'; ctx.font = `italic ${Math.round(22 * u)}px Georgia, serif`;
        ctx.fillText('You sleep...', W / 2, H / 2 - 16 * u);
        ctx.globalAlpha = a1 * 0.75; ctx.fillStyle = '#c8b8a4'; ctx.font = `italic ${Math.round(15 * u)}px Georgia, serif`;
        ctx.fillText(G.sleep.dream, W / 2, H / 2 + 18 * u);
      }
      if (a2 > 0) {
        ctx.globalAlpha = a2; ctx.fillStyle = '#e8dccb'; ctx.font = `600 ${Math.round(40 * u)}px Georgia, serif`;
        ctx.fillText(`Day ${G.sleep.night ? Math.max(G.day, G.sleep.night) : G.day + 1}`, W / 2, H / 2);
      }
      ctx.globalAlpha = 1; ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
    }
  }
  if (G.daylight > 0.01) { ctx.fillStyle = `rgba(235,242,255,${Math.min(1, G.daylight) * 0.85})`; ctx.fillRect(0, 0, W, H); }
  if (G.scare > 0.03) tearScreen(G.scare);
}

// chat lines float over the head of whoever sent them
function drawBubbles() {
  if (!G.bubbles.length) return;
  ctx.font = '600 8px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const b of G.bubbles) {
    const q = b.who, a = clamp(Math.min(b.t / 0.15, (CHAT.show - b.t) / 0.4), 0, 1);
    if (!q || (!q.alive && q.escaped)) continue;
    const wd = ctx.measureText(b.text).width + 10, x = q.x, y = q.y - 30;
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(14,12,10,0.85)'; ctx.beginPath(); ctx.roundRect(x - wd / 2, y - 7, wd, 14, 5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 3, y + 7); ctx.lineTo(x, y + 11); ctx.lineTo(x + 3, y + 7); ctx.fill();
    ctx.fillStyle = q === G.player ? '#ffe2b0' : '#d8ecff'; ctx.fillText(b.text, x, y + 0.5);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
}

// ---------- loop ----------
let last = performance.now();
G.menuT = 0;
function frame(now) {
  if (G.demo) { last = now; requestAnimationFrame(frame); return; } // recording the demo: it steps the game itself
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleActions();
  Input.poll();
  if (G.state === 'menu') { G.menuT += dt; update(dt); }
  else if (G.state === 'play' || G.state === 'dead' || (G.state === 'pause' && Net.role)) update(dt);
  render();
  requestAnimationFrame(frame);
}

function startGame(fresh) {
  Sound.init();
  if (fresh || G.builtMode !== G.modeId) newGame((Math.random() * 1e9) | 0);
  document.getElementById('menu').classList.add('hidden');
  document.getElementById('over').classList.add('hidden');
  document.getElementById('pause').classList.add('hidden');
  UI.els.hud.classList.remove('hidden');
  document.body.classList.add('playing');
  Sound.setMuffled(false);
  G.state = 'play';
  UI.dirty = true;
  G.toast(Net.role ? `Stay close to your team: it hunts whoever is nearest. Press ${Input.isTouch ? 'Chat' : 'C'} for quick chat. Hold on until day ${RESCUE.day} for the rescue ladder.` : G.mode.reverse ? (Input.isTouch ? 'You are the monster. Find the survivor (blue on your map) and catch it. Hold SMASH at its walls.' : 'You are the monster. Find the survivor (blue on your map) and catch it. Shift runs, hold F or right click to smash its walls.') : `Find water, food and better tools. Hold on until day ${RESCUE.day}: a rescue ladder will drop down.`, '');
  if (G.camp && !G.mode.reverse) setTimeout(() => { if (G.state === 'play') G.toast(`Firelight to the ${G.dirName(G.camp.x - G.player.x, G.camp.y - G.player.y)}: the cave man's camp is on your map.`, ''); }, 3500);
  G.spectate = false;
  MP.refresh();
  Net.send(); // a new cave reaches the others at once
  // the tutorial: on your very first game, or when asked for from the menu
  const seen = Save.tutDone();
  if (!G.mode.reverse && !Net.role && (G.wantTut || !seen)) Tut.start(); else { Tut.on = false; Tut.el.classList.add('hidden'); }
  G.wantTut = false;
}

// the loading screen: each step is real work, and the bar moves when it is done
const LoadUI = typeof Loader !== 'undefined' ? Loader : { step() {}, paint: () => Promise.resolve(), finish() {} };
async function boot() {
  await Promise.race([Save.ready, new Promise((r) => setTimeout(r, 3000))]);
  G.loadMode();
  G.loaded = false;
  LoadUI.step('Carving the rock...'); await LoadUI.paint();
  buildTextures();
  // a wider copy of the caustics so any 64px window can be sampled without wrapping
  const c2 = mkCan(192), g2 = c2.getContext('2d');
  for (const [x, y] of [[0, 0], [128, 0], [0, 128], [128, 128]]) g2.drawImage(Tex.caustic, x, y);
  Tex.caustic2 = c2;
  G.grainPat = ctx.createPattern(Tex.grain, 'repeat');
  LoadUI.step('Digging the tunnels...'); await LoadUI.paint();
  Input.init(canvas);
  UI.init();
  resize();
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (document.hidden) G.pause(true); });
  newGame((Math.random() * 1e9) | 0);
  LoadUI.step('Something is waking up...'); await LoadUI.paint();
  UI.initModes();
  Tut.init();
  document.getElementById('btnStart').addEventListener('click', () => startGame(false));
  document.getElementById('btnTut').addEventListener('click', () => {
    if (G.mode.reverse) { G.setMode('medium'); UI.initModes(); }
    G.wantTut = true; startGame(false);
  });
  document.getElementById('btnResume').addEventListener('click', () => G.pause(false));
  document.getElementById('btnBedUp').addEventListener('click', () => G.revive(REVIVE.bedHp, 'bed'));
  document.getElementById('btnRestart').addEventListener('click', () => startGame(true));
  document.getElementById('btnAgain').addEventListener('click', (e) => {
    const mode = e.currentTarget.dataset.mode;
    if (mode === 'watch') { G.spectate = true; document.getElementById('over').classList.add('hidden'); }
    else if (mode !== 'wait') startGame(true);
  });
  MP.init();
  if (document.getElementById('btnFriend')) document.getElementById('btnFriend').classList.toggle('hidden', !MULTIPLAYER);
  requestAnimationFrame(frame);
  await LoadUI.paint(); // one frame of the cave behind the menu, then the loading screen fades away
  LoadUI.finish();
  G.loaded = true;
  setupApp();
}

// ---------- desktop app ----------
// From the Claude desktop app the game installs as an app with its own window and icon.
async function setupApp() {
  if (!window.claude || !window.claude.use) return;
  let desktop = null;
  try { desktop = await window.claude.use('desktop'); } catch (_) {}
  if (!desktop) return;
  if (desktop.app) { // running inside the installed app
    
    return;
  }
  const btn = document.getElementById('btnApp');
  const offer = (state) => {
    if (state === 'opened' || state === 'cancelled') return;
    const open = state === 'installed' && desktop.install.open;
    if (!open && state !== 'available') { btn.classList.add('hidden'); return; }
    btn.textContent = open ? 'Open the app' : 'Install as app';
    btn.classList.remove('hidden');
    btn.onclick = () => desktop.install[open ? 'open' : 'request']().then(offer, () => {});
  };
  try { offer(await desktop.install.state()); } catch (_) {}
}
// the warning screen can be dismissed while the cave is still loading
document.getElementById('btnWarn').addEventListener('click', () => {
  document.getElementById('warn').classList.add('hidden');
});
G.booted = boot();

// ---------- checks for IU Arena ----------
// Arena calls these to see that the game reacts to input and keeps its progress.
// They only read the game's state or call its own save.
globalThis.IUArenaTest = {
  // which screen is showing: warn, loading, menu, play, pause or dead
  state() {
    if (!document.getElementById('warn').classList.contains('hidden')) return 'warn';
    if (!G.loaded) return 'loading';
    return G.state;
  },
  // save the progress now, through IUArena.storage in Arena
  async save() {
    await G.booted;
    await Save.commit();
    return Save.summary();
  },
  // the progress the game is using: difficulty, tutorial done, best times
  async progress() {
    await G.booted;
    return Save.summary();
  },
  // games together in IU Arena's room: open "Play together", which joins the room
  async join() {
    await G.booted;
    if (!Net.arena()) return false;
    if (Net.room) return true;
    if (!document.getElementById('warn').classList.contains('hidden')) document.getElementById('btnWarn').click();
    MP.show();
    return !!(await (MP.entering || Promise.resolve(!!Net.room)));
  },
  // one real action: the host starts the game for everyone in the lobby; otherwise a chat line
  send() {
    if (!Net.room) return 'not in a room';
    if (Net.phase === 'lobby' && Net.role === 'host' && Net.friends.size) { MP.start(); return 'start'; }
    if (Net.phase === 'play') { G.chatSend(0); return 'chat'; }
    Net.say(0);
    return 'chat';
  },
  // how many of the others' actions this game has taken in
  received() { return Net.got; },
};

// ===== js/demo.js =====
'use strict';
// ---------- demo for the IU Arena trailer ----------
// Only when globalThis.IUArenaRecording === true before the game starts (never from the menu).
// It registers globalThis.IUArenaDemo: each scene is played by this game's own engine (world, player,
// monster, building, lights, particles) on a fixed cave seed with fixed random numbers, with the
// player's keys and taps simulated here, one 1/30 s step per frame. Nothing goes online, nothing is
// saved, no time or reward is kept, and the clock and requestAnimationFrame do not matter.
// The scenes match IU-VIDEO.md.
const DEMO_SEED = 73519;
const DEMO_FPS = 30;

const Demo = {
  scene: -1, f: 0, ox: 0, oy: 0, out: null,
  // build things for the scenes on the spot, the way a player would
  pick(id) { G.select(BUILDS.findIndex((b) => b.id === id)); },
  at(tx, ty) { return [tx * TILE + 16, ty * TILE + 16]; },
  // a tap on the screen over tile (tx, ty): the phone way of building
  tap(tx, ty) {
    const z = G.cam.z, [wx, wy] = this.at(tx, ty);
    G.tapBuild({ x: (G.W / 2 + (wx - G.cam.x) * z) / G.dpr, y: (G.H / 2 + (wy - G.cam.y) * z) / G.dpr });
  },
  wall(tx, ty, t, hp = 1) {
    const w = G.world;
    w.setTile(tx, ty, t);
    const i = ty * w.w + tx;
    w.hp[i] = w.maxhp[i] * hp;
  },
  monster(tx, ty) {
    const [x, y] = this.at(tx, ty), m = new Monster(x, y, G.monsterCount++, 0);
    m.setState('hunt'); m.target = { x: G.player.x, y: G.player.y }; m.lastSeen = G.time; m.face = 0; m.rage = 1;
    G.monsters = [m];
    return m;
  },
  put(tx, ty, face = 0) {
    const p = G.player;
    [p.x, p.y] = this.at(tx, ty); p.vx = p.vy = 0; p.face = face;
    G.cam.x = p.x; G.cam.y = p.y;
  },

  // the same cave every time, with one long tunnel cut through it for the camera
  setup(k) {
    // every scene starts from the same game state: the game's own timers (heartbeat, drips, rumbles, whispers...) included
    if (!this.base) { this.base = {}; for (const [key, v] of Object.entries(G)) if (typeof v === 'number' || typeof v === 'boolean') this.base[key] = v; this.baseCam = { ...G.cam }; }
    Object.assign(G, this.base); Object.assign(G.cam, this.baseCam);
    seedRandom(1000 + k * 7919);
    G.demo = true;
    if (!this.ladderSpot) this.ladderSpot = G.ladderSpot;
    G.ladderSpot = this.ladderSpot;
    this.amber = false; this.queue = null;
    this.timers = []; this.clock = 0;
    resize();
    Sound.setTension && Sound.setTension(0);
    G.modeId = 'medium'; G.mode = MODES.medium; // (not saved: Save writes nothing in the demo)
    newGame(DEMO_SEED);
    const w = G.world, s = G.gen.spawn;
    let ox = clamp(s.x - 14, 14, w.w - 64), oy = clamp(s.y, 8, w.h - 8);
    const c = G.camp;
    if (c && Math.abs(c.y / TILE - oy) < 12 && c.x / TILE > ox - 16 && c.x / TILE < ox + 64) oy = clamp(oy + (c.y / TILE > oy ? -20 : 20), 8, w.h - 8);
    this.ox = ox; this.oy = oy;
    for (let x = ox - 14; x <= ox + 52; x++) {
      for (let y = oy - 1; y <= oy + 1; y++) w.setTile(x, y, T.FLOOR);
      w.setTile(x, oy - 2, (x % 9) === 4 ? T.IRON : T.STONE);
      w.setTile(x, oy + 2, (x % 11) === 6 ? T.CRYSTAL : T.GRANITE);
    }
    G.pickups = G.pickups.filter((pk) => Math.abs(pk.y / TILE - oy) > 3 || pk.x / TILE < ox - 14 || pk.x / TILE > ox + 52);
    G.critters = []; G.monsters = []; G.props = []; G.torches = []; G.candles = [];
    const p = G.player;
    p.hunger = p.thirst = p.hp = 100; p.stam = 100;
    p.give('wood', 40); p.give('stone', 20); p.give('amber', 8); p.give('resin', 6); p.give('copper', 6); p.give('iron', 6);
    p.hammers.add('amberhammer'); p.hammer = 'amberhammer';
    p.picks.add('copperpick'); p.pick = 'copperpick';
    G.state = 'play';
    this.scene = k; this.f = 0;
    DEMO_SCENES[k].setup.call(this, ox, oy);
    Input.keys.clear(); Input.actions.length = 0; Input.mouse.inside = false;
    G.toast = () => {}; // no messages over the picture
  },
  step(k) {
    const sc = DEMO_SCENES[k], b = this.f / (DEMO_FPS * 60 / IUArenaDemo.bpm); // in beats
    Input.keys.clear();
    for (const key of sc.keys.call(this, b, this.f) || []) Input.keys.add(key);
    if (sc.event) sc.event.call(this, b, this.f);
    Input.poll();
    update(1 / DEMO_FPS);
    this.clock += 1 / DEMO_FPS;
    this.runTimers();
    this.f++;
  },
  // the game's own timers (setTimeout) run on the demo's clock, one 1/30 s step per frame, not on the wall clock
  timers: [], clock: 0,
  runTimers() {
    const due = this.timers.filter((t) => t.at <= this.clock + 1e-9);
    this.timers = this.timers.filter((t) => t.at > this.clock + 1e-9);
    for (const t of due.sort((a, b) => a.at - b.at || a.n - b.n)) { try { t.fn(); } catch (_) {} }
  },
  frame(k, i) {
    const other = Math.random, otherTimeout = globalThis.setTimeout;
    Math.random = demoRandom; // the demo's own fixed sequence, only while it draws
    let n = 0;
    globalThis.setTimeout = (fn, ms) => { if (typeof fn === 'function') this.timers.push({ fn, at: this.clock + (+ms || 0) / 1000, n: n++ }); return 0; };
    try {
      if (k !== this.scene || i < this.f) this.setup(k);
      while (this.f < i) this.step(k);
      render();
    } finally { Math.random = other; globalThis.setTimeout = otherTimeout; }
    if (!this.out) { this.out = document.createElement('canvas'); this.out.width = 1280; this.out.height = 720; }
    const g = this.out.getContext('2d', { alpha: false });
    g.fillStyle = '#000'; g.fillRect(0, 0, 1280, 720);
    g.drawImage(canvas, 0, 0, 1280, 720);
    return this.out;
  },
};

// ---------- the scenes (see IU-VIDEO.md) ----------
// keys(beat, frame): the keys held on that frame; event(beat, frame): a tap or a change in the cave
const once = (f, at) => f === Math.round(at * 15); // beat -> frame at 120 BPM
const DEMO_SCENES = [
  { // 0: the hook: it smashes through your wall
    setup(ox, oy) {
      for (let y = oy - 1; y <= oy + 1; y++) this.wall(ox + 8, y, T.W_WOOD, 0.08);
      this.put(ox + 12, oy, Math.PI); this.monster(ox + 4, oy);
      G.addTorch(...this.at(ox + 10, oy - 1), 'torch');
    },
    keys(b) { return b < 1.6 ? [] : ['ArrowRight', 'ShiftLeft']; },
  },
  { // 1: dig: the pickaxe bites into the rock
    setup(ox, oy) {
      this.wall(ox + 22, oy - 1, T.STONE); this.wall(ox + 22, oy, T.COPPER); this.wall(ox + 22, oy + 1, T.STONE);
      this.wall(ox + 23, oy, T.STONE); this.wall(ox + 24, oy, T.AMBER);
      this.put(ox + 21, oy, 0);
      G.addTorch(...this.at(ox + 19, oy - 1), 'lantern');
    },
    keys() { return ['KeyF', 'ArrowRight']; },
  },
  { // 2: build: three walls across the tunnel, tap tap tap
    setup(ox, oy) {
      this.put(ox + 20, oy, Math.PI); this.pick('b_wood');
      G.addTorch(...this.at(ox + 22, oy - 1), 'torch');
    },
    keys() { return []; },
    event(b, f) {
      const x = this.ox + 18;
      if (once(f, 1)) this.tap(x, this.oy - 1);
      if (once(f, 2)) this.tap(x, this.oy);
      if (once(f, 3)) this.tap(x, this.oy + 1);
      if (once(f, 4.5)) this.pick('b_stone');
      if (once(f, 5)) this.tap(x - 1, this.oy);
      if (once(f, 6)) this.pick('b_lantern');
      if (once(f, 6.5)) this.tap(x + 1, this.oy + 1);
    },
  },
  { // 3: run: it hunts you down the tunnel
    setup(ox, oy) {
      this.put(ox + 6, oy, 0); this.monster(ox - 2, oy);
    },
    keys(b) { return ['ArrowRight', ...(b < 6 ? ['ShiftLeft'] : [])]; },
  },
  { // 4: hold the line: it breaks the wood, the amber wall sticks it fast
    setup(ox, oy) {
      for (let y = oy - 1; y <= oy + 1; y++) this.wall(ox + 26, y, T.W_WOOD, 0.12);
      this.put(ox + 29, oy, Math.PI); this.monster(ox + 22, oy); this.pick('b_amber');
      G.addTorch(...this.at(ox + 30, oy + 1), 'campfire');
    },
    keys() { return []; },
    event(b, f) {
      // when the wood gives way, an amber wall goes up in the gap (one tap each, as fast as building allows)
      const x = this.ox + 27, w = G.world;
      if (!this.amber && f > 15 && w.get(this.ox + 26, this.oy) === T.FLOOR) { this.amber = true; this.queue = [this.oy, this.oy - 1, this.oy + 1]; }
      if (this.queue && this.queue.length && G.player.buildCd <= 0) {
        const y = this.queue.shift();
        this.tap(x, y);
        // (the amber is fresh: it gives way quickly here so the stun shows inside the scene)
        const i = y * w.w + x;
        if (w.t[i] === T.W_AMBER) w.hp[i] = Math.min(w.hp[i], 16);
      }
    },
  },
  { // 5: day 7: the rescue ladder drops into the tunnel and daylight pours down
    setup(ox, oy) {
      this.put(ox + 12, oy, 0); this.monster(ox + 1, oy);
      G.ladderSpot = () => ({ x: (this.ox + 30) * TILE + 16, y: this.oy * TILE + 16 }); // in this tunnel, for the camera
      G.day = RESCUE.day - 1;
    },
    keys(b) { const L = G.ladder; return b < 2 || (L && G.player.x > L.x - 8) ? [] : ['ArrowRight', 'ShiftLeft']; }, // run to the ladder and stop there
    event(b, f) { if (once(f, 0.5)) G.newDay(RESCUE.day); },
  },
  { // 6: climb out: you made it
    setup(ox, oy) {
      G.ladderSpot = () => ({ x: (this.ox + 30) * TILE + 16, y: this.oy * TILE + 16 });
      G.day = RESCUE.day - 1; G.newDay(RESCUE.day);
      this.put(ox + 30, oy, -Math.PI / 2); G.player.y += 18;
      this.monster(ox + 10, oy); // far behind: it comes too late
    },
    keys() { return ['KeyF']; },
  },
];

if (globalThis.IUArenaRecording === true) {
  globalThis.IUArenaDemo = {
    bpm: 120,
    music: 'dark cave pulse: low drones and a heartbeat kick, rising strings for the chase, a held breath, then a warm bright chord as daylight comes in',
    scenes: [
      { tag: 'smash-in', act: 0, beats: 4, action: 'The monster smashes through a wooden barricade as you run', cues: [[1, 'boost'], [2, 'hit']] },
      { tag: 'dig', act: 1, beats: 8, action: 'Your copper pickaxe digs through stone, copper and amber', cues: [[1, 'hit'], [3, 'hit'], [5, 'hit'], [7, 'hit']] },
      { tag: 'build', act: 1, beats: 8, action: 'Tap, tap, tap: a wooden wall across the tunnel, then stone and a lantern', cues: [[1, 'block'], [2, 'block'], [3, 'block'], [5, 'block'], [6, 'lift']] },
      { tag: 'chase', act: 2, beats: 8, action: 'It hunts you down the long dark tunnel and you outrun it', cues: [[0, 'boost'], [4, 'switch'], [6, 'skid']] },
      { tag: 'amber-wall', act: 2, beats: 8, action: 'It breaks your wall, your amber wall sticks it fast', cues: [[2, 'hit'], [3, 'block'], [4, 'hit']] },
      { tag: 'ladder-drops', act: 3, beats: 12, action: 'Day 7: the rescue ladder drops and daylight pours in, you sprint to it', cues: [[0, 'ring'], [2, 'boost'], [8, 'lift']] },
      { tag: 'climb-out', act: 3, beats: 4, action: 'You climb the ladder out of the cave', cues: [[1, 'lift'], [3, 'finish']] },
    ],
    async draw(sceneIndex, frameIndex, frameCount) {
      await G.booted;
      if (!(sceneIndex >= 0 && sceneIndex < DEMO_SCENES.length)) throw new Error('no scene ' + sceneIndex);
      return Demo.frame(sceneIndex, Math.max(0, frameIndex | 0));
    },
  };
}
