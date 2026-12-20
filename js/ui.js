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

    // hotbar
    // a row that scrolls sideways when it doesn't fit; a tap (not a swipe) picks
    const keyName = (i) => (i < 9 ? String(i + 1) : ['0', '-', '='][i - 9] || '');
    this.els.hotbar.innerHTML = '<div class="name"></div><div class="slots">' + BUILDS.map((b, i) =>
      `<button class="hs" data-i="${i}" aria-label="${b.name}"><span class="k">${keyName(i)}</span><img src="${Tex.iconURL[b.id]}" alt=""><span class="c"></span></button>`).join('') + '</div>';
    this.slotRow = this.els.hotbar.querySelector('.slots');
    this.slots = [...this.els.hotbar.querySelectorAll('.hs')];
    this.slots.forEach((s) => {
      // with a mouse, don't let the button take focus (Space builds, and must not press it again)
      s.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.pointerType === 'mouse') e.preventDefault(); });
      s.addEventListener('click', (e) => { e.preventDefault(); s.blur(); G.select(+s.dataset.i); });
    });
    // tap your hammer or pickaxe to switch to another one you own
    this.els.gear.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('[data-tool]');
      if (!el || G.state !== 'play') return;
      e.preventDefault(); e.stopPropagation();
      G.player.cycleTool(el.dataset.tool);
    });
    this.crates = []; this.crateT = 0;
    this.nameEl = this.els.hotbar.querySelector('.name');

    // consumables
    this.els.consum.innerHTML = USE_ORDER.map((id) =>
      `<button class="cs hidden" data-id="${id}" aria-label="${ITEMS[id].name}" title="${ITEMS[id].name}"><span class="k">${ITEMS[id].key}</span><img src="${Tex.iconURL[id]}" alt=""><span class="n"></span></button>`).join('');
    this.cs = [...this.els.consum.querySelectorAll('.cs')];
    this.cs.forEach((c) => c.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (G.state === 'play') G.player.consume(c.dataset.id); }));

    $('btnMap').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.toggleMap(); });
    $('btnPause').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); G.pause(true); });
    setTimeout(() => this.els.keyHint.style.opacity = '0', 25000);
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
    set('hp', p.hp, p.hp < 30);
    set('food', p.hunger, p.hunger < 25);
    set('water', p.thirst, p.thirst < 25);
    set('stam', p.stam, false);
    this.els.stam.classList.toggle('exh', p.exhausted);
    const ct = fmtTime(G.time);
    if (this.els.clock.textContent !== ct) this.els.clock.textContent = ct;

    // contextual label on the mobile USE button
    if (Input.isTouch) {
      let label = 'MINE';
      const tg = G.target;
      const m = G.nearestMonster(p.x, p.y);
      if (m && m.state !== 'dormant' && p.bashCd <= 0 && dist(p.x, p.y, m.x, m.y) < 48) label = 'BASH';
      else if (tg) {
        const t = G.world.get(tg.tx, tg.ty);
        if (t === T.WATER || G.world.tileAt(p.x, p.y) === T.WATER) label = 'DRINK';
        else if (t === T.CRATE) label = 'OPEN';
        else if (TD[t].built) label = 'TAKE';
      }
      if (this.els.tUse.textContent !== label) this.els.tUse.textContent = label;
    }

    if (this.dirty) { this.dirty = false; this.refresh(); }
    if (this.showMap) this.drawMap();
  },

  refresh() {
    const p = G.player;
    this.slots.forEach((s, i) => {
      const b = BUILDS[i];
      s.classList.toggle('sel', i === p.sel);
      s.classList.toggle('lock', p.H.tier < b.req);
      const cost = Object.entries(b.cost).map(([k, v]) => `${v} ${ITEMS[k].name.toLowerCase()}`).join(' + ');
      const c = s.querySelector('.c');
      c.innerHTML = Object.entries(b.cost).map(([k, v]) =>
        `<i class="${p.count(k) < v ? 'no' : ''}"><img src="${Tex.iconURL[k]}" alt="">${v}</i>`).join('');
      s.title = `${b.name}: ${cost}`;
    });
    const b = BUILDS[p.sel];
    this.nameEl.textContent = `${b.name} · ${Object.entries(b.cost).map(([k, v]) => `${v} ${ITEMS[k].name.toLowerCase()}`).join(' + ')}`;
    // keep the chosen slot in view when the row scrolls
    const selEl = this.slots[p.sel], row = this.slotRow;
    if (selEl && row.scrollWidth > row.clientWidth + 2) {
      const l = selEl.offsetLeft - row.offsetLeft, r = l + selEl.offsetWidth;
      if (l < row.scrollLeft) row.scrollLeft = l - 6;
      else if (r > row.scrollLeft + row.clientWidth) row.scrollLeft = r - row.clientWidth + 6;
    }
    let any = false;
    this.cs.forEach((c) => {
      const n = p.count(c.dataset.id);
      c.classList.toggle('hidden', n <= 0);
      if (n > 0) any = true;
      c.querySelector('.n').textContent = n;
    });
    this.els.consum.classList.toggle('hidden', !any);
    // gear: current hammer, pickaxe, relics, materials
    const html = [
      `<div class="g${p.hammers.size > 1 ? ' sw' : ''}" data-tool="hammer" title="${p.H.name}: ${p.H.desc}${p.hammers.size > 1 ? ' (Z or tap to switch)' : ''}"><img src="${Tex.iconURL[p.hammer]}" alt="${p.H.name}">${p.hammers.size > 1 ? `<i>${p.hammers.size}</i>` : ''}</div>`,
      `<div class="g${p.picks.size > 1 ? ' sw' : ''}" data-tool="pick" title="${p.P.name}: ${p.P.desc}${p.picks.size > 1 ? ' (X or tap to switch)' : ''}"><img src="${Tex.iconURL[p.pick]}" alt="${p.P.name}">${p.picks.size > 1 ? `<i>${p.picks.size}</i>` : ''}</div>`,
      ...[...p.relics].map((r) => `<div class="g relic" title="${ITEMS[r].name}: ${ITEMS[r].desc}"><img src="${Tex.iconURL[r]}" alt="${ITEMS[r].name}"></div>`),
    ].join('');
    this.els.gear.innerHTML = html + '<div class="brk"></div>' +
      MATS.filter((k, i) => i < 4 || p.count(k) > 0).map((k) => `<div class="mat" title="${ITEMS[k].name}"><img src="${Tex.iconURL[k]}" alt="${ITEMS[k].name}"><b>${p.count(k)}</b></div>`).join('');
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
    for (const t of G.torches) if (G.world.explored[Math.floor(t.y / TILE) * G.world.w + Math.floor(t.x / TILE)]) { const k = t.big ? 1 : 0.6; g.fillRect(t.x / TILE - k, t.y / TILE - k, k * 2, k * 2); }
    // your bells (flashing while they ring) and wards
    for (const pr of G.props) {
      if (pr.kind === 'basin') continue;
      g.fillStyle = pr.kind === 'ward' ? '#c8a8ff' : pr.ring > 0 && Math.sin(performance.now() / 70) > 0 ? '#fff2b0' : '#d8a830';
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
    g.setTransform(1, 0, 0, 1, 0, 0);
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
    // friends: blue dots, pinned to the edge when they are far away
    for (const f of Net.friendList()) {
      if (!f.inGame) continue;
      let fx = (f.player.x / TILE - px) * z, fy = (f.player.y / TILE - py) * z;
      const e2 = S / 2 - 6, off = Math.max(Math.abs(fx), Math.abs(fy)) > e2;
      if (off) { const k = e2 / Math.max(Math.abs(fx), Math.abs(fy)); fx *= k; fy *= k; }
      g.fillStyle = f.player.alive ? '#7cc8ff' : '#6a7884';
      g.beginPath(); g.arc(S / 2 + fx, S / 2 + fy, off ? 3.5 : 4.5, 0, TAU); g.fill();
      g.lineWidth = 1.5; g.strokeStyle = '#e8f6ff'; g.stroke();
    }
    g.translate(S / 2, S / 2); g.rotate(p.face);
    g.fillStyle = '#fff1d0';
    g.beginPath(); g.moveTo(5, 0); g.lineTo(-3.5, -3.5); g.lineTo(-1.5, 0); g.lineTo(-3.5, 3.5); g.closePath(); g.fill();
    g.setTransform(1, 0, 0, 1, 0, 0);
  },
};
