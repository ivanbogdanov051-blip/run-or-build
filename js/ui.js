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
    this.els.hotbar.innerHTML = '<button class="cur" aria-label="Choose what to build" aria-expanded="false"><img alt=""><span class="ct"><b></b><span class="c"></span></span><span class="car">&#9650;</span></button>' +
      '<div class="pick hidden"><div class="slots">' + BUILDS.map((b, i) =>
      `<button class="hs" data-i="${i}" aria-label="${b.name}"><span class="k">${keyName(i)}</span><img src="${Tex.iconURL[b.id]}" alt=""><span class="c"></span></button>`).join('') + '</div>' +
      '<button class="hbArrow l hidden" aria-label="Scroll builds left">&#8249;</button><button class="hbArrow r hidden" aria-label="Scroll builds right">&#8250;</button></div>';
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
      `<button class="cs hidden" data-id="${id}" aria-label="${ITEMS[id].name}" title="${ITEMS[id].name}"><span class="k">${ITEMS[id].key}</span><img src="${Tex.iconURL[id]}" alt=""><span class="n"></span></button>`).join('');
    this.cs = [...this.els.consum.querySelectorAll('.cs')];
    this.cs.forEach((c) => c.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (G.state === 'play') G.player.consume(c.dataset.id); }));

    $('btnMap').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.toggleMap(); });
    $('btnPause').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); G.pause(true); });

    // the cave man's shop
    $('shopList').addEventListener('click', (e) => { const b = e.target.closest('[data-buy]'); if (b) G.buy(+b.dataset.buy); });
    $('shopSell').addEventListener('click', (e) => { const b = e.target.closest('[data-sell]'); if (b) G.sell(+b.dataset.sell); });
    $('shopClose').addEventListener('click', () => this.closeShop());
    $('shopGoldIc').src = Tex.iconURL.gold;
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
    const row = (attr, icon, name, sub, price, ok) => `<button class="srow${ok ? '' : ' no'}" ${attr}><img src="${Tex.iconURL[icon]}" alt=""><span class="sn"><b>${name}</b>${sub ? `<i>${sub}</i>` : ''}</span><span class="sp">${price}</span></button>`;
    const goldTag = (n) => `<img src="${Tex.iconURL.gold}" alt="gold">${n}`;
    document.getElementById('shopList').innerHTML = c.stock.length ? c.stock.map((s, k) => {
      const it = ITEMS[s.id], have = s.unique && p.owns(s.id);
      return row(`data-buy="${k}"`, s.id, `${it.name}${s.n > 1 ? ' ×' + s.n : ''}`, s.unique ? (have ? 'you have one' : it.desc) : it.desc || '', goldTag(s.price), !have && p.count('gold') >= s.price);
    }).join('') : '<p class="dim">Nothing left. He will find more soon.</p>';
    document.getElementById('shopSell').innerHTML = (c.buys || []).map(([id, n, g, deal], k) =>
      row(`data-sell="${k}"`, id, `${n} ${ITEMS[id].name.toLowerCase()}`, `you have ${p.count(id)}${deal ? ' · good price' : ''}`, '+' + goldTag(g), p.count(id) >= n)).join('');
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
      return Object.entries(b.cost).map(([k, v]) => `<i class="${p.count(k) < v ? 'no' : ''}"><img src="${Tex.iconURL[k]}" alt="">${v}</i>`).join('');
    };
    this.slots.forEach((s, i) => {
      const b = BUILDS[i];
      s.classList.toggle('sel', i === p.sel);
      s.classList.toggle('lock', !!(p.H.tier < b.req || (b.fix && !p.W)));
      const cost = Object.entries(b.cost).map(([k, v]) => `${v} ${ITEMS[k].name.toLowerCase()}`).join(' + ');
      const done = b.once && !!G.bed;
      s.classList.toggle('done', done);
      s.querySelector('.c').innerHTML = b.fix ? (p.W ? '<i class="ok">fix</i>' : '') : costHTML(b);
      s.title = b.fix ? (p.W ? `Fix wall: aim at one of your walls to fix it${p.W.rf ? ', or make a whole one stronger' : ''}` : 'Fix wall: find a wrench first') : done ? `${b.name}: you have one (it is on your map). Aim at it and build to pack it up.` : `${b.name}: ${cost}`;
    });
    // the folded bar: the chosen build, its cost, and whether you can make it
    const b = BUILDS[p.sel];
    this.cur.querySelector('img').src = Tex.iconURL[b.id];
    this.cur.querySelector('b').textContent = b.name;
    this.cur.querySelector('.c').innerHTML = costHTML(b);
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
      `<div class="g${p.hammers.size > 1 ? ' sw' : ''}" data-tool="hammer" title="${p.H.name}: ${p.H.desc}${p.hammers.size > 1 ? ' (Z or tap to switch)' : ''}"><img src="${Tex.iconURL[p.hammer]}" alt="${p.H.name}">${p.hammers.size > 1 ? `<i>${p.hammers.size}</i>` : ''}</div>`,
      `<div class="g${p.picks.size > 1 ? ' sw' : ''}" data-tool="pick" title="${p.P.name}: ${p.P.desc}${p.picks.size > 1 ? ' (X or tap to switch)' : ''}"><img src="${Tex.iconURL[p.pick]}" alt="${p.P.name}">${p.picks.size > 1 ? `<i>${p.picks.size}</i>` : ''}</div>`,
      ...(p.wrench ? [`<div class="g" title="${p.W.name}: ${p.W.desc} (use Fix wall)"><img src="${Tex.iconURL[p.wrench]}" alt="${p.W.name}"></div>`] : []),
      ...[...p.relics].map((r) => `<div class="g relic" title="${ITEMS[r].name}: ${ITEMS[r].desc}"><img src="${Tex.iconURL[r]}" alt="${ITEMS[r].name}"></div>`),
    ].join('');
    this.els.gear.innerHTML = html + '<div class="brk"></div>' +
      MATS.filter((k, i) => i < 4 || p.count(k) > 0).map((k) => `<div class="mat" title="${ITEMS[k].name}"><img src="${Tex.iconURL[k]}" alt="${ITEMS[k].name}"><b>${p.count(k)}</b></div>`).join('');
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
