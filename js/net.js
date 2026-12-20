'use strict';
// ---------- multiplayer: play together with a code ----------
// Built on the page's "room" from Claude. Players can be anywhere, they only need to be online:
// the room connects everyone who has this game open, and a code puts two (or more) of them
// in their own named room. Each player shares their state as their "presence", about 15 times
// a second: where they are, and everything they changed in the cave. The host's game runs the
// monsters and the friends' games show them.
const MONSTER_STATES = ['dormant', 'roam', 'search', 'hunt', 'distracted', 'stare'];
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const SUITS = [['#3e4f5a', '#232d33', '#304049'], ['#5a3e4c', '#33232b', '#4a3040'], ['#5a553e', '#333023', '#4a4630']];

const Net = {
  role: null, // null when playing alone, 'host' or 'guest'
  api: null, apiTried: false, room: null, code: '', me: null,
  phase: 'off', // 'lobby' while waiting, 'play' in a game
  friends: new Map(), // peer -> { player, pres, lastSeq, lastNoise, alive, colour }
  edits: [], seq: 0, applying: false,
  noiseSeq: 0, noise: null,
  sendT: 0, unsub: [],

  // ---- connecting ----
  async connect() {
    if (this.api) return this.api;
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
    this.room = room; this.code = code; this.role = role; this.phase = 'lobby';
    this.friends.clear(); this.edits = [];
    this.unsub.push(room.onPeers((c) => this.onPeers(c), (e) => this.lost(e)));
    this.send(true);
    return room;
  },
  host() { return this.open(this.newCode(), 'host'); },
  join(code) { return this.open(code, 'guest'); },
  async leave(quiet) {
    for (const u of this.unsub) { try { u(); } catch (_) {} }
    this.unsub = [];
    const room = this.room;
    this.room = null; this.role = null; this.phase = 'off'; this.code = '';
    this.friends.clear();
    if (room) { try { await room.leave(); } catch (_) {} }
    if (!quiet) UI.dirty = true;
  },
  lost() {
    if (!this.role) return;
    const wasGuest = this.role === 'guest';
    this.leave(true);
    G.toast(wasGuest ? 'Lost the connection. You are on your own now.' : 'Lost the connection to your friend.', 'warn');
    MP.refresh();
  },
  friendList() { return [...this.friends.values()].filter((f) => f.player); },
  hostFriend() { for (const f of this.friends.values()) if (f.pres && f.pres.r === 'host') return f; return null; },
  // remote players the monsters can hunt (host only)
  preys() { const out = []; for (const f of this.friends.values()) if (f.player && f.inGame) out.push(f.player); return out; },

  // ---- things I did, shared with the others ----
  edit(...e) { if (!this.role || this.applying || this.phase !== 'play') return; this.edits.push([++this.seq, ...e]); if (this.edits.length > 70) this.edits.shift(); },
  tile(i) { this.edit('w', i); },
  sendNoise(x, y, r) { this.noise = [++this.noiseSeq, Math.round(x), Math.round(y), +r.toFixed(1)]; },

  // ---- my presence ----
  send(now) {
    if (!this.room) return;
    const p = G.player, o = { g: 1, r: this.role, ph: this.phase, sd: G.seed };
    if (this.phase === 'play' && p && G.world) {
      const flags = (p.alive ? 1 : 0) | (p.sprinting ? 2 : 0) | (p.swingTool === 'pick' ? 4 : 0) | (p.hurtT > 0 ? 8 : 0) | (p.relics.has('charm') ? 16 : 0);
      o.p = [Math.round(p.x), Math.round(p.y), Math.round(p.face * 100) / 100, Math.round(p.vx), Math.round(p.vy), flags,
        Math.round(p.swing * 100) / 100, HAMMER_ORDER.indexOf(p.hammer), PICK_ORDER.indexOf(p.pick)];
      const w = G.world;
      o.e = this.edits.map((e) => (e[1] === 'w' ? [e[0], 'w', e[2], w.t[e[2]], Math.round(w.maxhp[e[2]])] : e));
      if (this.noise) o.n = this.noise;
      if (this.role === 'host') {
        o.m = G.monsters.map((m) => [Math.round(m.x), Math.round(m.y), Math.round(m.face * 100) / 100, MONSTER_STATES.indexOf(m.state),
          Math.round(m.mouth * 100) / 100, m.breaking >= 0 ? 1 : 0, m.stunT > 0 ? 1 : 0, Math.round(m.lunge), m.swipe, m.tiltDir]);
        o.t = Math.round(G.time);
      }
      // the room takes at most 4 KiB a player: drop the oldest changes if it ever gets that big
      while (o.e.length && JSON.stringify(o).length > 3800) o.e.shift();
    }
    this.room.presence(o).catch(() => {});
  },

  // ---- the others ----
  onPeers(c) {
    for (const pr of c.peers) {
      if (pr.sameTab) { this.me = pr.peer; continue; }
      if (pr.kind !== 'viewer' || !pr.presence || pr.presence.g !== 1) continue;
      let f = this.friends.get(pr.peer);
      if (!f) {
        f = { peer: pr.peer, pres: null, lastSeq: 0, lastNoise: 0, player: null, alive: true, inGame: false, suit: SUITS[this.friends.size % SUITS.length], tx: 0, ty: 0, t: 0 };
        this.friends.set(pr.peer, f);
        if (this.phase === 'play') G.toast('Your friend joined the game.', '');
      }
      if (f.pres === pr.presence) continue;
      f.pres = pr.presence;
      this.receive(f);
    }
    for (const pr of c.left) {
      const f = this.friends.get(pr.peer);
      if (!f) continue;
      this.friends.delete(pr.peer);
      if (f.pres && f.pres.r === 'host' && this.role === 'guest') {
        // the host is gone: this game takes over the monsters
        this.role = null;
        if (this.phase === 'play') {
          for (const m of G.monsters) { m.target.x = m.x; m.target.y = m.y; m.flowT = 0; }
          G.toast('Your friend left. The monster is yours alone now.', 'dread');
        }
        this.leave(true);
      } else if (this.phase === 'play') G.toast('Your friend left the game.', 'warn');
    }
    MP.refresh();
  },

  receive(f) {
    const pr = f.pres;
    // the host started (or restarted) a game: build the same cave from the same seed
    if (this.role === 'guest' && pr.r === 'host' && pr.ph === 'play' && pr.sd && (this.phase !== 'play' || pr.sd !== G.seed)) {
      this.phase = 'play';
      this.edits = [];
      newGame(pr.sd);
      startGame(false);
      MP.close();
    }
    const same = this.phase === 'play' && pr.ph === 'play' && pr.sd === G.seed;
    f.inGame = same && !!pr.p;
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
    const alive = !!(a[5] & 1);
    const died = f.alive && !alive;
    f.alive = q.alive = alive;
    if (died && G.player.alive) G.toast('It caught your friend!', 'dread');
    // you were watching them: now everyone is down
    if (died && !G.player.alive && G.state === 'dead') { G.spectate = false; G.showOver(); }
    q.sprinting = !!(a[5] & 2); q.swingTool = a[5] & 4 ? 'pick' : 'hammer'; q.hurtT = a[5] & 8 ? 0.2 : 0;
    if (a[5] & 16) q.relics.add('charm'); else q.relics.delete('charm');
    q.swing = a[6]; q.hammer = HAMMER_ORDER[a[7]] || 'mallet'; q.pick = PICK_ORDER[a[8]] || 'rustypick';
    // what they changed
    const edits = Array.isArray(pr.e) ? pr.e : [];
    for (const e of edits) {
      if (!(e[0] > f.lastSeq)) continue;
      f.lastSeq = e[0];
      this.applying = true;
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
    } else if (k === 't') G.addTorch(e[2], e[3], e[4]);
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
      if (!q || !f.inGame) continue;
      const label = q.alive ? 'Friend' : 'Friend (down)';
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillText(label, q.x + 0.6, q.y - 15.4);
      ctx.fillStyle = q.alive ? '#bfe3ff' : '#ff9a8a'; ctx.fillText(label, q.x, q.y - 16);
    }
    ctx.textAlign = 'start';
  },
};

// ---------- the "Play with a friend" screen ----------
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
    $('mpCopy').addEventListener('click', () => { try { navigator.clipboard.writeText(Net.code).then(() => { $('mpCopy').textContent = 'Copied'; }, () => {}); } catch (_) {} });
    const inp = $('mpCode');
    inp.addEventListener('input', () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.join(); });
  },
  show() {
    const $ = this.$;
    $('menu').classList.add('hidden');
    $('mp').classList.remove('hidden');
    this.view(Net.room ? 'lobby' : 'choose');
    this.err('');
    Net.connect(); // start connecting while they read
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
    this.err("Multiplayer works only when the game is opened in Claude, signed in. Your friend needs an invite to this game: use Share on the main menu to send it.");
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
  start() {
    if (Net.role !== 'host' || !Net.friends.size) return;
    Net.phase = 'play';
    Net.edits = [];
    startGame(true);
    Net.send();
    this.close();
  },
  refresh() {
    const $ = this.$;
    if (!$('mp')) return;
    $('mpCodeShow').textContent = Net.code || '-----';
    const n = Net.friends.size;
    const isHost = Net.role === 'host';
    $('mpCopy').classList.toggle('hidden', !isHost);
    $('mpStart').classList.toggle('hidden', !isHost);
    $('mpStart').disabled = !n;
    $('mpCodeLabel').textContent = isHost ? 'Your game code: send it to your friend' : 'You joined game';
    let s;
    if (isHost) s = n ? (n === 1 ? 'Your friend is here. Start when you are ready.' : `${n} friends are here. Start when you are ready.`) : 'Waiting for your friend to join...';
    else if (Net.role === 'guest') s = Net.hostFriend() ? 'Connected. Waiting for your friend to start the game...' : 'Looking for the game... Make sure your friend created it and the code is right.';
    else s = '';
    $('mpStatus').textContent = s;
    // the pause and death screens get a "Leave game" button while playing together
    const inGame = !!Net.role && Net.phase === 'play';
    $('btnLeave').classList.toggle('hidden', !inGame);
    $('btnPauseLeave').classList.toggle('hidden', !inGame);
    $('btnRestart').classList.toggle('hidden', Net.role === 'guest');
  },
};
