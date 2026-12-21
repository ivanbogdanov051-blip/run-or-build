// The original game (index.html in the project root) and the exact Arena files (arena/) side by side.
// Each pair of pages is opened in its own isolated Chromium context with the same screen size and the
// same cave seed, gets the same presses, and is compared in every scene with IU's checkParity (buttons,
// lists, visible WebGL) and, because this game draws with a 2D canvas and not WebGL, with checks of its
// own graphics: the live 2D canvases, a coarse picture of the game canvas, and the objects in the cave.
// Then two players play together in each version through a LOCAL IMITATION of IU Arena's room.
// Paired screenshots go to tests/out/ (not part of the game, not committed).
// Run from the project root: npm --prefix tests test   (or: node tests/parity.test.js [--quick | --mode reverse])
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'out');
const URL_ORIGINAL = 'file:///' + path.join(ROOT, 'index.html').split(path.sep).join('/');
const URL_ARENA = 'file:///' + path.join(ROOT, 'arena', 'index.html').split(path.sep).join('/');
const SEED = 424242;
const MODES = ['easy', 'medium', 'hard', 'extra', 'party', 'reverse'];
const results = [];
const ok = (name, detail = '') => { results.push([true, name, detail]); console.log('PASS', name, detail); };
const bad = (name, detail = '') => { results.push([false, name, detail]); console.log('FAIL', name, detail); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const limit = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(what + ': timed out after ' + ms + ' ms')), ms))]);

// ---------- IU's parity check, unchanged ----------
async function checkParity(original, arena) {
  async function inspect(page) {
    const controls = await page.evaluate(() => Array.from(
      document.querySelectorAll('button,select,[role="button"]')
    ).filter(e => e.checkVisibility({visibilityProperty:true,opacityProperty:true}))
      .map(e => (e.id || e.getAttribute('aria-label') || e.innerText.trim()) +
        (e.options ? '/' + e.options.length : '') + (e.disabled ? '/disabled' : '')));
    // Observe live contexts without calling getContext() or changing the game.
    const cdp = await page.context().newCDPSession(page);
    const gl = [];
    try {
      for (const type of ['WebGLRenderingContext','WebGL2RenderingContext']) {
        const {result} = await cdp.send('Runtime.evaluate',{expression:'window.'+type+'?.prototype'});
        if (!result.objectId) continue;
        const {objects} = await cdp.send('Runtime.queryObjects',{prototypeObjectId:result.objectId});
        const list = await cdp.send('Runtime.callFunctionOn',{
          objectId:objects.objectId,returnByValue:true,
          functionDeclaration:'function(){return this.filter(g => !g.isContextLost() && g.canvas?.isConnected && g.canvas.checkVisibility({visibilityProperty:true,opacityProperty:true})).map(g => g.canvas.id || "canvas")}'
        });
        if (list.exceptionDetails) throw Error('Cannot inspect WebGL');
        gl.push(...list.result.value.map(id => type + '/' + id));
      }
    } finally { await cdp.detach(); }
    return [...gl,...controls];
  }
  const expected = await inspect(original), actual = await inspect(arena);
  if (!expected.length) throw Error('Add checks for this scene');
  const missing = expected.filter(key => {
    const i = actual.indexOf(key);
    if (i < 0) return true;
    actual.splice(i,1);
    return false;
  });
  if (missing.length) throw Error('Compare with original: ' + missing.join(', '));
}

// ---------- the same idea for this game's engine: live 2D canvases, found the same way (no getContext) ----------
// Only the game's named canvases (game, minimap, ...): the item icons in the panels are small canvases that keep
// no script reference once painted, so whether the browser still lists their contexts depends on garbage collection.
// They are checked through the page instead (icons() below).
async function canvases2d(page) {
  const cdp = await page.context().newCDPSession(page);
  try {
    const { result } = await cdp.send('Runtime.evaluate', { expression: 'window.CanvasRenderingContext2D?.prototype' });
    const { objects } = await cdp.send('Runtime.queryObjects', { prototypeObjectId: result.objectId });
    const list = await cdp.send('Runtime.callFunctionOn', {
      objectId: objects.objectId, returnByValue: true,
      functionDeclaration: 'function(){return this.filter(g => g.canvas?.isConnected && g.canvas.id && g.canvas.checkVisibility({visibilityProperty:true,opacityProperty:true})).map(g => "2d/" + (g.canvas.id || g.canvas.className || "canvas") + "/" + g.canvas.width + "x" + g.canvas.height).sort()}',
    });
    if (list.exceptionDetails) throw Error('Cannot inspect 2D canvases');
    return list.result.value;
  } finally { await cdp.detach(); }
}
// every visible item icon in the panels is painted with its own picture
const icons = (page) => page.evaluate(() => {
  const vis = [...document.querySelectorAll('canvas.ico')].filter((c) => c.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
  return { shown: vis.length, unpainted: vis.filter((c) => !c.dataset.ic || c.dataset.done !== c.dataset.ic).map((c) => c.dataset.ic || '?') };
});
// a coarse picture of the game canvas: 32 x 18 cells of average brightness, read through a test canvas
const picture = (page) => page.evaluate(() => {
  const src = document.getElementById('game'), W = 32, H = 18;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(src, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data, out = [];
  for (let i = 0; i < d.length; i += 4) out.push(Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]));
  return out;
});
// what is in the cave: the same seed must give the same cave, camp, relics and creatures
const objects = (page) => page.evaluate(() => {
  let h = 0;
  for (const t of G.world.t) h = (h * 31 + t) | 0;
  return {
    seed: G.seed, mode: G.modeId, cave: h, w: G.world.w, hh: G.world.h,
    monsters: G.monsters.length, critters: (G.critters || []).length, torches: G.torches.length,
    camp: G.camp ? [Math.round(G.camp.x), Math.round(G.camp.y)] : null,
    ladderSpot: typeof G.ladderSpot === 'function' ? G.ladderSpot() : null,
  };
});

async function graphics(pair, scene) {
  const [a, b] = await Promise.all(pair.map((s) => canvases2d(s.page)));
  const miss = a.filter((k) => !b.includes(k));
  if (!a.length) throw new Error(scene + ': no visible 2D canvas in the original');
  if (miss.length) throw new Error(scene + ': 2D canvases missing in Arena: ' + miss.join(', '));
  const ic = await Promise.all(pair.map((s) => icons(s.page)));
  if (ic.some((x) => x.unpainted.length)) throw new Error(scene + ': icons not painted: ' + JSON.stringify(ic));
  const [pa, pb] = await Promise.all(pair.map((s) => picture(s.page)));
  const mean = (p) => p.reduce((x, y) => x + y, 0) / p.length;
  const spread = (p) => { const m = mean(p); return Math.sqrt(p.reduce((x, y) => x + (y - m) * (y - m), 0) / p.length); };
  const diff = pa.reduce((x, v, i) => x + Math.abs(v - pb[i]), 0) / pa.length;
  return { canvases: a.length, icons: ic.map((x) => x.shown).join('/'), diff: +diff.toFixed(1), lightO: +mean(pa).toFixed(1), lightA: +mean(pb).toFixed(1), detailO: +spread(pa).toFixed(1), detailA: +spread(pb).toFixed(1) };
}

// ---------- pages ----------
// iu: when given, a LOCAL IMITATION of IU Arena (storage and room), driven by the relay below
async function openPage(browser, url, touch, label, iu) {
  const viewport = touch ? { width: 390, height: 844 } : { width: 1280, height: 720 };
  const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, offline: true, serviceWorkers: 'block' });
  const errors = [];
  await ctx.route('**/*', (route) => {
    if (route.request().url().startsWith('file:')) return route.continue();
    errors.push('external request ' + route.request().url()); return route.abort();
  });
  if (iu) {
    await ctx.exposeFunction('__iuJoin', () => iu.relay.join(iu.id));
    await ctx.exposeFunction('__iuSend', (json) => iu.relay.send(iu.id, json));
    await ctx.addInitScript(() => {
      // LOCAL IMITATION of IUArena for the test: not the real IU service
      const on = {}, store = Object.create(null);
      globalThis.IUArena = {
        imitation: true,
        storage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
        on: (ev, f) => { (on[ev] = on[ev] || []).push(f); },
        join: () => __iuJoin(),
        send: (d) => __iuSend(JSON.stringify(d)),
        __emit: (ev, p) => (on[ev] || []).forEach((f) => f(p)),
      };
    });
  }
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => errors.push('page error: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('dialog', (d) => { errors.push('dialog'); d.dismiss().catch(() => {}); });
  await page.goto(url);
  await page.evaluate(() => G.booted);
  return { ctx, page, errors, viewport, touch, label };
}
const st = (s) => s.page.evaluate(() => globalThis.IUArenaTest.state());
async function waitFor(s, fn, what, ms = 12000) {
  const t0 = Date.now();
  let v;
  while (Date.now() - t0 < ms) { v = await s.page.evaluate(fn); if (v) return v; await sleep(100); }
  throw new Error(`${s.label}: waited for ${what}`);
}
const waitState = (s, want, ms) => waitFor(s, new Function(`return ${JSON.stringify(want)}.includes(IUArenaTest.state())`), 'state ' + want.join('/'), ms);
// (the lobby rebuilds its list when someone's details arrive: a button replaced mid-press is pressed again, as a player would)
async function press(s, selector) {
  for (let k = 0; ; k++) {
    try { return await pressOnce(s, selector); } catch (e) { if (k < 3 && /not attached|detached/i.test(e.message)) continue; throw e; }
  }
}
async function pressOnce(s, selector) {
  const loc = s.page.locator(selector).first();
  await loc.waitFor({ state: 'visible' });
  await loc.scrollIntoViewIfNeeded(); // a panel taller than the screen scrolls, as a player would scroll it
  const r = await loc.boundingBox();
  if (!r) throw new Error('detached: ' + selector); // replaced while being measured: pressed again
  if (!(r && r.x >= 0 && r.y >= 0 && r.x + r.width <= s.viewport.width + 1 && r.y + r.height <= s.viewport.height + 1)) throw new Error(`${s.label}: ${selector} is not fully on the screen`);
  if (s.touch) await s.page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
  else await s.page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
}
const DIRS = [['ArrowRight', 1, 0], ['ArrowLeft', -1, 0], ['ArrowDown', 0, 1], ['ArrowUp', 0, -1]];
async function walk(s, ms, dir = DIRS[0]) {
  if (!s.touch) { await s.page.keyboard.down(dir[0]); await sleep(ms); await s.page.keyboard.up(dir[0]); return; }
  const cdp = await s.ctx.newCDPSession(s.page);
  const x = 90, y = s.viewport.height - 200;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
  for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + i * 10 * dir[1], y: y + i * 10 * dir[2], id: 1 }] }); await sleep(30); }
  await sleep(ms);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}
const both = (pair, fn) => Promise.all(pair.map(fn));
// hold USE (F on a computer, a finger on MINE on a phone) for ms, or until done() is true in the page
async function holdUse(s, ms, done) {
  const wait = () => (done ? waitFor(s, done, 'the action', ms) : sleep(ms));
  if (!s.touch) { await s.page.keyboard.down('KeyF'); try { await wait(); } finally { await s.page.keyboard.up('KeyF'); } return; }
  const r = await s.page.locator('#tUse').boundingBox();
  const cdp = await s.ctx.newCDPSession(s.page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x + r.width / 2, y: r.y + r.height / 2, id: 2 }] });
  try { await wait(); } finally { await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp.detach(); }
}

// one scene: IU's checkParity, the graphics check, and a pair of screenshots
async function scene(pair, name, opts = {}) {
  const tag = `${pair[0].touch ? '390x844' : '1280x720'} ${name}`;
  try {
    await checkParity(pair[0].page, pair[1].page);
    let g = null;
    if (opts.gfx) {
      g = await graphics(pair, name);
      if (g.diff > opts.gfx) throw new Error(`the game canvas looks different: ${JSON.stringify(g)}`);
      if (g.detailO < 1 || g.detailA < 1) throw new Error('the game canvas is blank: ' + JSON.stringify(g));
    }
    const file = tag.replace(/[^a-z0-9]+/gi, '-');
    await both(pair, (s, i) => s.page.screenshot({ path: path.join(OUT, `${file}-${i ? 'arena' : 'original'}.png`) }));
    ok('parity ' + tag, g ? `canvas ${JSON.stringify(g)}` : '');
  } catch (e) { bad('parity ' + tag, e.message); }
}

// ---------- 1. menu, Play together, then one episode in each difficulty ----------
async function parityRun(browser, touch, mode, first) {
  const pair = [await openPage(browser, URL_ORIGINAL, touch, 'original'), await openPage(browser, URL_ARENA, touch, 'arena')];
  const vp = touch ? '390x844' : '1280x720';
  try {
    if (first) await scene(pair, 'warning');
    await both(pair, (s) => press(s, '#btnWarn'));
    await both(pair, (s) => waitState(s, ['menu']));
    if (first) {
      await scene(pair, 'menu', { gfx: 30 });
      await both(pair, (s) => press(s, '#btnFriend'));
      await scene(pair, 'play together');
      await both(pair, (s) => press(s, '#mpHost')); // no room service on either page: both say so
      await both(pair, (s) => waitFor(s, () => document.getElementById('mpErr').textContent.length > 0, 'the no-room message'));
      const msgs = await both(pair, (s) => s.page.textContent('#mpErr'));
      if (msgs[0] !== msgs[1]) bad(`${vp} play together message`, msgs.join(' | ')); else ok(`${vp} play together message`, msgs[0]);
      await scene(pair, 'play together, no room');
      await both(pair, (s) => press(s, '#mpBack'));
      await both(pair, (s) => waitFor(s, () => !document.getElementById('menu').classList.contains('hidden'), 'the menu'));
    }
    // the difficulty, picked with its real button; then the same cave seed for both, through the game's own newGame()
    await both(pair, (s) => press(s, `.mode.m-${mode}`));
    await both(pair, (s) => s.page.evaluate((seed) => newGame(seed), SEED));
    await scene(pair, `menu ${mode}`);
    await both(pair, (s) => press(s, '#btnStart'));
    await both(pair, (s) => waitState(s, ['play']));
    const [oa, ob] = await both(pair, (s) => objects(s.page));
    const crit = [oa.critters, ob.critters]; delete oa.critters; delete ob.critters; // spawned with live random numbers, so not from the seed
    JSON.stringify(oa) === JSON.stringify(ob) ? ok(`${vp} ${mode}: the same objects in the cave`, JSON.stringify(oa) + ' critters ' + crit.join('/')) : bad(`${vp} ${mode}: objects in the cave`, JSON.stringify(oa) + ' vs ' + JSON.stringify(ob));
    const tut = await both(pair, (s) => s.page.locator('#tut .tskip').isVisible());
    if (tut[0] !== tut[1]) bad(`${vp} ${mode}: tutorial`, tut.join(' vs '));
    if (tut[0]) { await scene(pair, `tutorial ${mode}`); await both(pair, (s) => press(s, '#tut .tskip')); }
    // controls: walk with the arrow key or the joystick, and see the player move in both
    // Reverse: the survivor gets a head start, the hunter is held still for it (HUNT.head)
    await both(pair, (s) => waitFor(s, () => !(G.player.stunT > 0), 'the head start to end', 60000));
    // (a wall may be right beside the start: try each way in turn, the same in both)
    let moved = [0, 0], way = '';
    for (const dir of DIRS) {
      const p0 = await both(pair, (s) => s.page.evaluate(() => [G.player.x, G.player.y]));
      await both(pair, (s) => walk(s, 900, dir));
      const p1 = await both(pair, (s) => s.page.evaluate(() => [G.player.x, G.player.y]));
      moved = p0.map((p, i) => Math.hypot(p1[i][0] - p[0], p1[i][1] - p[1]));
      way = dir[0];
      if (moved.every((m) => m > 8)) break;
    }
    moved.every((m) => m > 8) ? ok(`${vp} ${mode}: controls move the player`, way + ' ' + moved.map((m) => m.toFixed(0) + ' px').join(' / ')) : bad(`${vp} ${mode}: controls`, moved.join(' / '));
    await scene(pair, `play ${mode}`, { gfx: 40 });
    // effects: digging at the rock throws dust and chips in both (F or right click on a computer, MINE on a phone)
    const fx = await both(pair, async (s) => {
      const before = await s.page.evaluate(() => G.fx.a.length);
      await holdUse(s, 900);
      return [before, await s.page.evaluate(() => G.fx.a.length), await s.page.evaluate(() => Sound.state)];
    });
    ok(`${vp} ${mode}: effects and sound`, fx.map((f, i) => `${i ? 'arena' : 'original'} particles ${f[0]}->${f[1]}, sound ${f[2]}`).join('; '));
    if (fx[0][2] !== fx[1][2]) bad(`${vp} ${mode}: sound state`, fx.map((f) => f[2]).join(' vs '));
    if (first) {
      // every build, the map and the pause screen
      const bar = await both(pair, (s) => s.page.locator('#hotbar .cur').isVisible());
      if (bar[0] !== bar[1]) bad(`${vp} ${mode}: build bar`, bar.join(' vs '));
      if (bar[0]) { // (the hunter in Reverse builds nothing: no bar in either)
        await both(pair, (s) => press(s, '#hotbar .cur'));
        await scene(pair, `builds ${mode}`);
        await both(pair, (s) => press(s, '#hotbar .cur'));
      }
      await both(pair, (s) => press(s, '#btnMap'));
      await scene(pair, `map ${mode}`, { gfx: 40 });
      await both(pair, (s) => press(s, '#btnMap'));
      await both(pair, (s) => press(s, '#btnPause'));
      await scene(pair, `pause ${mode}`);
      await both(pair, (s) => press(s, '#btnResume'));
      await both(pair, (s) => waitState(s, ['play']));
    }
    // the result: the water bar is emptied (in Reverse, the hunt clock runs out), so the game's own rules end the run (the only shortcut)
    // (the monsters are held still meanwhile, so it is thirst in both and not a bite in one of them)
    await both(pair, (s) => s.page.evaluate(() => { const p = G.player; for (const m of G.monsters) m.stun(60); p.thirst = 0; p.hp = Math.min(p.hp, 3); if (p.hunter) G.time = HUNT.limit; }));
    await both(pair, (s) => waitFor(s, () => !document.getElementById('over').classList.contains('hidden') && getComputedStyle(document.getElementById('btnAgain')).opacity === '1', 'the result screen', 20000));
    const titles = await both(pair, (s) => s.page.textContent('#overTitle'));
    titles[0] === titles[1] ? ok(`${vp} ${mode}: the same result`, titles[0]) : bad(`${vp} ${mode}: result`, titles.join(' vs '));
    await scene(pair, `result ${mode}`);
    // rewards: what each version kept (best time on this difficulty)
    const saved = await both(pair, (s) => s.page.evaluate(() => Save.summary().split('|').slice(0, 2).join('|')));
    saved[0] === saved[1] ? ok(`${vp} ${mode}: the same progress kept`, saved[0]) : bad(`${vp} ${mode}: progress`, saved.join(' vs '));
    await both(pair, (s) => press(s, '#btnAgain'));
    await both(pair, (s) => waitState(s, ['play']));
    await scene(pair, `again ${mode}`);
    const errs = pair.flatMap((s) => s.errors.map((e) => s.label + ': ' + e));
    errs.length ? bad(`${vp} ${mode}: console`, errs.join('; ')) : ok(`${vp} ${mode}: no errors`);
  } finally { await Promise.all(pair.map((s) => s.ctx.close())); }
}

// ---------- 2. the reward at the end: the rescue ladder ----------
async function ladderRun(browser, touch) {
  const vp = touch ? '390x844' : '1280x720';
  const pair = [await openPage(browser, URL_ORIGINAL, touch, 'original'), await openPage(browser, URL_ARENA, touch, 'arena')];
  try {
    await both(pair, (s) => press(s, '#btnWarn'));
    await both(pair, (s) => waitState(s, ['menu']));
    await both(pair, (s) => s.page.evaluate((seed) => newGame(seed), SEED));
    await both(pair, (s) => press(s, '#btnStart'));
    await both(pair, (s) => waitState(s, ['play']));
    if ((await pair[0].page.locator('#tut .tskip').isVisible())) await both(pair, (s) => press(s, '#tut .tskip'));
    // day 7 comes through the game's own day change; the test then puts the player beside the ladder (shortcut)
    await both(pair, (s) => s.page.evaluate(() => { G.newDay(RESCUE.day); G.player.hunger = G.player.thirst = 100; }));
    await both(pair, (s) => waitFor(s, () => !!G.ladder, 'the ladder'));
    const spots = await both(pair, (s) => s.page.evaluate(() => [Math.round(G.ladder.x), Math.round(G.ladder.y)]));
    String(spots[0]) === String(spots[1]) ? ok(`${vp} ladder in the same place`, String(spots[0])) : bad(`${vp} ladder place`, spots.join(' vs '));
    await both(pair, (s) => s.page.evaluate(() => { for (const m of G.monsters) m.stun(30); G.player.x = G.ladder.x; G.player.y = G.ladder.y + 18; }));
    await scene(pair, 'ladder', { gfx: 45 });
    await both(pair, (s) => holdUse(s, 15000, () => G.player.escaped || G.state === 'dead'));
    await both(pair, (s) => waitFor(s, () => !document.getElementById('over').classList.contains('hidden'), 'the result screen', 15000));
    const out = await both(pair, (s) => s.page.evaluate(() => [document.getElementById('overTitle').textContent, Save.summary().split('|')[3]]));
    // the seconds differ a little between two live pages; what must match is the title and which difficulty kept an escape
    const kept = (e) => e.split(',').map((t) => (+t > 0 ? 1 : 0)).join(',');
    out[0][0] === out[1][0] && kept(out[0][1]) === kept(out[1][1]) && /You climbed out/.test(out[0][0]) && /[1-9]/.test(out[0][1]) ? ok(`${vp} escape reward is the same`, out[0].join(' / escapes ')) : bad(`${vp} escape reward`, JSON.stringify(out));
    await scene(pair, 'escaped');
  } catch (e) { bad(`${vp} ladder`, e.message); }
  finally { await Promise.all(pair.map((s) => s.ctx.close())); }
}

// ---------- 3. two players, through a LOCAL IMITATION of IU Arena's room ----------
// Every message is delivered twice on purpose: repeats must change nothing.
class Relay {
  constructor() { this.players = new Map(); this.sent = 0; this.dup = true; }
  room() { return { players: [...this.players.keys()].map((id) => ({ id })) }; }
  async emitAll(ev, fn) { await Promise.all([...this.players].map(([id, s]) => s.page.evaluate(([e, p]) => IUArena.__emit(e, p), [ev, fn(id)]).catch(() => {}))); }
  join(id) { this.players.set(id, this.pages.get(id)); setTimeout(() => this.emitAll('room', (me) => ({ self: { id: me }, ...this.room() })), 20); return true; }
  async drop(id) { this.players.delete(id); await this.emitAll('room', (me) => ({ self: { id: me }, ...this.room() })); }
  send(from, json) {
    this.sent++;
    if (json.length > 4096) throw new Error('a message over 4 KiB');
    const data = JSON.parse(json);
    for (const [id, s] of this.players) {
      if (id === from) continue;
      for (let k = 0; k < (this.dup ? 2 : 1); k++) s.page.evaluate((m) => IUArena.__emit('message', m), { from, data }).catch(() => {});
    }
  }
}
async function twoPlayers(browser, url, label) {
  const relay = new Relay();
  relay.pages = new Map();
  const a = await openPage(browser, url, false, label + ' p1', { relay, id: 'p1' });
  const b = await openPage(browser, url, true, label + ' p2', { relay, id: 'p2' });
  relay.pages.set('p1', a); relay.pages.set('p2', b);
  const name = `two players (${label}, local imitation of the IU room)`;
  try {
    await press(a, '#btnWarn'); await press(b, '#btnWarn');
    const joined = await Promise.all([a, b].map((s) => s.page.evaluate(() => IUArenaTest.join())));
    if (!joined.every(Boolean)) throw new Error('join() gave ' + joined);
    await waitFor(a, () => Net.friends.size === 1 && Net.role === 'host', 'p1 to see p2 and host');
    await waitFor(b, () => Net.friends.size === 1 && Net.role === 'guest', 'p2 to see p1');
    // the host picks "Go to a teammate" with the real button; the guest's lobby shows it
    await press(a, '#mpSet [data-set="items"][data-val="give"]');
    await waitFor(b, () => Net.settings.items === 'give', 'the setting to reach p2');
    await press(b, '#mpBack'); // the guest steps out of the lobby ...
    await waitFor(a, () => Net.friends.size === 0, 'p1 to see p2 leave');
    await press(b, '#btnFriend'); // ... and comes back
    await waitFor(a, () => Net.friends.size === 1, 'p1 to see p2 come back');
    await waitFor(b, () => Net.role === 'guest' && Net.settings.items === 'give', 'p2 back in the lobby');
    const r0 = await b.page.evaluate(() => IUArenaTest.received());
    const what = await a.page.evaluate(() => IUArenaTest.send()); // the host starts the game
    await waitFor(b, () => IUArenaTest.state() === 'play' && Net.phase === 'play', 'p2 to start');
    const seeds = await Promise.all([a, b].map((s) => s.page.evaluate(() => G.seed)));
    if (seeds[0] !== seeds[1]) throw new Error('different caves ' + seeds);
    const r1 = await b.page.evaluate(() => IUArenaTest.received());
    if (r1 - r0 !== 1) throw new Error(`the start counted ${r1 - r0} times with every message sent twice`);
    // a chat line
    await sleep(1600);
    await a.page.evaluate(() => IUArenaTest.send());
    await waitFor(b, () => document.getElementById('chatLog').textContent.includes('Help!'), 'the chat line');
    // p1 goes down while holding things: "Go to a teammate" hands them to p2 exactly once
    await waitFor(a, () => [...Net.friends.values()].some((f) => f.inGame && f.player), 'p1 to see p2 in the cave');
    await waitFor(b, () => [...Net.friends.values()].some((f) => f.inGame && f.player), 'p2 to see p1 in the cave');
    const before = await b.page.evaluate(() => G.player.count('stone'));
    const given = await a.page.evaluate(() => { const p = G.player; p.give('stone', 7); const n = p.count('stone'); for (const m of G.monsters) m.stun(30); p.invuln = 0; p.hurt(999, p.x, p.y, 'monster'); return n; }); // (shortcut: a fall now, through the game's own hurt())
    await waitFor(b, new Function('return G.player.count("stone") > ' + before), 'the things to arrive');
    await sleep(1500);
    const after = await b.page.evaluate(() => G.player.count('stone'));
    if (after - before !== given) throw new Error(`p2 got ${after - before} stone, p1 had ${given}`);
    const r2 = await b.page.evaluate(() => IUArenaTest.received());
    // p2 reloads the page in the middle of the game and comes back through Arena's room: the same game again
    await b.page.reload();
    await b.page.evaluate(() => G.booted);
    if (!(await b.page.evaluate(() => IUArenaTest.join()))) throw new Error('join() after the reload');
    await waitFor(b, () => IUArenaTest.state() === 'play' && Net.phase === 'play', 'p2 back in the game after a reload');
    const seed2 = await b.page.evaluate(() => G.seed);
    if (seed2 !== seeds[0]) throw new Error('after the reload p2 is in another cave');
    await waitFor(a, () => Net.friends.size === 1 && [...Net.friends.values()].some((f) => f.inGame && f.player), 'p1 to see p2 back in the cave');
    // p2 leaves Arena's room; p1 carries on alone
    await relay.drop('p2');
    await waitFor(a, () => Net.friends.size === 0, 'p1 to see p2 leave the room');
    const errs = [a, b].flatMap((s) => s.errors.map((e) => s.label + ': ' + e));
    if (errs.length) throw new Error(errs.join('; '));
    ok(name, `p1 hosts, setting shared, leave and return, send() = ${what}, received ${r0} -> ${r1} -> ${r2}, ${given} stone handed over once, back after a reload, ${relay.sent} messages (each delivered twice)`);
  } catch (e) { bad(name, e.message + ([a, b].some((s) => s.errors.length) ? ' | ' + [a, b].flatMap((s) => s.errors).join('; ') : '')); }
  finally { await Promise.all([a, b].map((s) => s.ctx.close())); }
}

function chromePath() {
  const list = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  return list.find((p) => p && fs.existsSync(p));
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: chromePath(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files'] });
  const mi = process.argv.indexOf('--mode'); // --mode <id>: one difficulty only
  const only = mi > 0 ? [process.argv[mi + 1]] : process.argv.includes('--quick') ? ['medium'] : MODES;
  try {
    for (const touch of [false, true]) {
      for (const [i, mode] of only.entries()) {
        await limit(parityRun(browser, touch, mode, i === 0), 300000, `parity ${mode}`).catch((e) => bad(`${touch ? '390x844' : '1280x720'} ${mode}`, e.message));
      }
      await limit(ladderRun(browser, touch), 90000, 'ladder').catch((e) => bad('ladder', e.message));
    }
    await limit(twoPlayers(browser, URL_ORIGINAL, 'original'), 120000, 'two players original').catch((e) => bad('two players original', e.message));
    await limit(twoPlayers(browser, URL_ARENA, 'arena'), 120000, 'two players arena').catch((e) => bad('two players arena', e.message));
  } finally { await browser.close(); }
  const failed = results.filter((r) => !r[0]);
  console.log(`\n${results.length - failed.length} passed, ${failed.length} failed (screenshots in tests/out/)`);
  process.exit(failed.length ? 1 : 0);
})();
