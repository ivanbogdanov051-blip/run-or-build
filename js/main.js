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
    /*arena-strip*/desktop.app.dock.setIcon(iconPNG(256)).catch(() => {});/*/arena-strip*/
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
