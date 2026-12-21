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
