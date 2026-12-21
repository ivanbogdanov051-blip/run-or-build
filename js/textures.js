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
