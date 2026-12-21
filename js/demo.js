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
