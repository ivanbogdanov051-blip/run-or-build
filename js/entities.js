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
