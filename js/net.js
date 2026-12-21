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
