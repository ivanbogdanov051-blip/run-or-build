// Checks of the IU Arena build in arena/. Run from the project root:
//   npm --prefix tests install      (once: playwright-core, it uses the Chrome or Edge already installed)
//   npm --prefix tests test         (builds arena/ and runs every check)
//   node tests/arena.test.js --pages https://ivanbogdanov051-blip.github.io/run-or-build/
//                                   (also opens the live GitHub Pages version)
// Set CHROME_PATH if Chrome is somewhere else.
// Nothing here is part of the game.
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..');
const ARENA = path.join(ROOT, 'arena');
const results = [];
const ok = (name, detail = '') => { results.push([true, name, detail]); console.log('PASS', name, detail); };
const bad = (name, detail = '') => { results.push([false, name, detail]); console.log('FAIL', name, detail); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const limit = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(what + ': timed out after ' + ms + ' ms')), ms))]);

// ---------- 1. files, paths, letter case, size and dependencies ----------
function staticChecks() {
  const files = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p); else files.push(path.relative(ARENA, p).split(path.sep).join('/'));
    }
  })(ARENA);
  const total = files.reduce((s, f) => s + fs.statSync(path.join(ARENA, f)).size, 0);
  files.length <= 96 ? ok('file count', `${files.length} of 96`) : bad('file count', String(files.length));
  const badNames = files.filter((f) => !/^[A-Za-z0-9._\/-]+$/.test(f));
  badNames.length ? bad('file names', badNames.join(', ')) : ok('file names', 'latin letters, no spaces');

  const html = fs.readFileSync(path.join(ARENA, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ARENA, 'style.css'), 'utf8');
  const js = fs.readFileSync(path.join(ARENA, 'game.js'), 'utf8');
  try { new TextDecoder('utf-8', { fatal: true }).decode(fs.readFileSync(path.join(ARENA, 'index.html'))); ok('utf-8'); } catch (_) { bad('utf-8'); }
  /^<!DOCTYPE html>/i.test(html) && /<meta charset="utf-8">/i.test(html) ? ok('full html page') : bad('full html page');

  // every src, href and url() must name a file of the build, with the exact case
  const refs = [...html.matchAll(/\s(?:src|href)="([^"]*)"/g)].map((m) => m[1]).concat([...css.matchAll(/url\(\s*['"]?([^'")]*)/g)].map((m) => m[1]));
  const missing = refs.filter((r) => !files.includes(r));
  missing.length ? bad('references', 'not in the build: ' + missing.join(', ')) : ok('references', refs.join(', '));
  /<link rel="stylesheet" href="style\.css">/.test(html) ? ok('stylesheet link') : bad('stylesheet link');
  /<script src="game\.js"><\/script>\n<\/body>/.test(html) ? ok('script at the end of body') : bad('script at the end of body');
  /<script>/.test(html) ? bad('inline script', 'found') : ok('no inline script');
  /data-iu-start/.test(html) ? ok('start button is marked') : bad('start button is marked');

  const banned = [
    [/https?:\/\//, 'web address'], [/\bfetch\s*\(/, 'fetch'], [/WebSocket/, 'WebSocket'], [/\beval\s*\(/, 'eval'],
    [/new\s+Function\b/, 'new Function'], [/\bimport\s*\(|^\s*import\s|^\s*export\s/m, 'module import/export'],
    [/new\s+(Shared)?Worker\b|serviceWorker/, 'background worker'], [/XMLHttpRequest|sendBeacon|EventSource/, 'network request'],
    [/<iframe|<form|<textarea|<a\s/i, 'iframe, form or link element'],
    [/location\.(href|assign|replace)\s*[=(]|window\.open\s*\(/, 'navigation'],
    [/setTimeout\(\s*['"`]|setInterval\(\s*['"`]/, 'code in a string'], [/\basync\s+src|<script[^>]+(async|type="module")/, 'async or module script'],
    [/rel="(icon|manifest|preconnect|apple-touch-icon)"|link\.rel\s*=\s*'icon'/, 'icon, manifest or preconnect'],
    [/claude-share/, 'Claude share element'],
    // IU's finding: picture addresses made at run time (src="${...}", .src =); the game paints its icons into canvases instead
    [/src="\$\{|\.src\s*=|toDataURL|createObjectURL/, 'picture address made at run time'],
    [/url\(\s*['"]?(?!#)[a-z]+:/i, 'url() to another place'],
  ];
  // the only text field is the game code for Play together: 5 letters and digits, nothing typed reaches anyone else
  const inputs = [...html.matchAll(/<input[^>]*>/g)].map((m) => m[0]);
  inputs.every((i) => /maxlength="5"/.test(i) && /id="mpCode"/.test(i)) ? ok('text fields', inputs.length + ' (the 5-character game code)') : bad('text fields', inputs.join(' '));
  for (const [re, what] of banned) {
    const where = [['index.html', html], ['style.css', css], ['game.js', js]].filter(([, s]) => re.test(s)).map(([f]) => f);
    where.length ? bad('no ' + what, where.join(', ')) : ok('no ' + what);
  }
  // inlined, the page is the three texts together (there are no binary files to grow by a third)
  const inlined = Buffer.byteLength(html) + Buffer.byteLength(css) + Buffer.byteLength(js);
  total <= 16 * 1024 * 1024 && inlined <= 16 * 1024 * 1024 ? ok('size', `${(total / 1024).toFixed(0)} KiB, inlined ${(inlined / 1024).toFixed(0)} KiB of 16 MiB`) : bad('size', String(total));
  return { html, css, js };
}

// the whole build as one HTML string with the styles and the script inside, for a test with no network
function inline({ html, css, js }) {
  if (/<\/script/i.test(js)) throw new Error('game.js contains </script');
  return html.replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + css + '\n</style>')
    .replace('<script src="game.js"></script>', () => '<script>\n' + js + '\n</script>');
}

// ---------- 2. the launch check from IU, unchanged ----------
async function checkLaunch(browser, html, touch) {
  const viewport = touch ? {width:390,height:844} : {width:1280,height:720}
  const ctx = await browser.newContext({viewport, hasTouch:touch, isMobile:touch, offline:true, serviceWorkers:'block'})
  try {
    const page = await ctx.newPage(), issues = []
    page.setDefaultTimeout(5000)
    page.on('pageerror', e => issues.push(e.name))
    page.on('dialog', d => { issues.push('dialog'); d.dismiss().catch(()=>{}) })
    await ctx.route('**/*', route => { issues.push('external'); return route.abort() })
    await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><iframe sandbox="allow-scripts allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe>')
    const [f] = await Promise.all([
      page.waitForEvent('framenavigated', {predicate: frame => frame.url()==='about:srcdoc'}),
      page.locator('iframe').evaluate((f, code) => { f.srcdoc = code }, html)
    ])
    await f.waitForLoadState()
    const state = () => f.evaluate(async () => {
      const value = await globalThis.IUArenaTest.state()
      if (!['string','number','boolean'].includes(typeof value)) throw Error('state')
      return String(value).slice(0,512)
    })
    const before = await state()
    const start = f.locator('[data-iu-start]').first()
    const r = await start.count() ? await start.boundingBox() : null
    const x = r ? r.x+r.width/2 : viewport.width/2
    const y = r ? r.y+r.height/2 : viewport.height/2
    if (touch) await page.touchscreen.tap(x,y)
    else { await page.mouse.click(x,y); await page.keyboard.press('ArrowRight') }
    await page.waitForTimeout(700)
    if (before === await state()) issues.push('input')
    if (await f.evaluate(() => document.documentElement.scrollWidth > innerWidth+5)) issues.push('width')
    if (issues.length) throw Error(viewport.width+' '+issues.join(', '))
  } finally { await ctx.close() }
}

// ---------- shared: open the build the way Arena does, in a sandboxed frame with no network ----------
// fakeStore: when given, a local imitation of IUArena.storage is put into the frame (marked as an imitation)
async function open(browser, html, touch, fakeStore) {
  const viewport = touch ? { width: 390, height: 844 } : { width: 1280, height: 720 };
  const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, offline: true, serviceWorkers: 'block' });
  const errors = [];
  await ctx.route('**/*', (route) => { errors.push('external request ' + route.request().url()); return route.abort(); });
  if (fakeStore) {
    await ctx.addInitScript((init) => {
      if (location.href !== 'about:srcdoc') return;
      // LOCAL IMITATION of IUArena: not the real IU service
      const store = Object.assign(Object.create(null), init), on = {};
      let rev = 0;
      globalThis.IUArena = {
        imitation: true,
        storage: {
          getItem: (k) => (k in store ? store[k] : null),
          setItem: (k, v) => { store[k] = String(v); const r = ++rev; setTimeout(() => (on.saved || []).forEach((f) => f({ rev: r })), 0); },
          removeItem: (k) => { delete store[k]; },
        },
        on: (ev, f) => { (on[ev] = on[ev] || []).push(f); },
        __dump: () => Object.assign({}, store),
      };
    }, fakeStore);
  }
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push('page error: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('dialog', (d) => { errors.push('dialog'); d.dismiss().catch(() => {}); });
  await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><iframe sandbox="allow-scripts allow-pointer-lock" style="border:0;width:100vw;height:100vh"></iframe>');
  const [f] = await Promise.all([
    page.waitForEvent('framenavigated', { predicate: (fr) => fr.url() === 'about:srcdoc' }),
    page.locator('iframe').evaluate((el, code) => { el.srcdoc = code; }, html),
  ]);
  await f.waitForLoadState();
  return { ctx, page, f, errors, viewport, touch };
}
const state = (s) => s.f.evaluate(() => globalThis.IUArenaTest.state());
async function waitState(s, want, ms = 10000) {
  const t0 = Date.now();
  let v;
  while (Date.now() - t0 < ms) { v = await state(s); if (want.includes(v)) return v; await sleep(100); }
  throw new Error(`state stayed "${v}", wanted ${want.join(' or ')}`);
}
// press a real button, with the mouse or a finger
async function press(s, selector) {
  const loc = s.f.locator(selector).first();
  await loc.waitFor({ state: 'visible' });
  const r = await loc.boundingBox();
  const inside = r && r.x >= 0 && r.y >= 0 && r.x + r.width <= s.viewport.width && r.y + r.height <= s.viewport.height;
  if (!inside) throw new Error(`${selector} is not fully on the screen`);
  if (s.touch) await s.page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
  else await s.page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
}
// move for a moment: arrow key on a computer, the joystick on a phone
async function walk(s, ms) {
  if (!s.touch) { await s.page.keyboard.down('ArrowRight'); await sleep(ms); await s.page.keyboard.up('ArrowRight'); return; }
  const cdp = await s.ctx.newCDPSession(s.page);
  const x = 90, y = s.viewport.height - 200;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
  for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + i * 10, y, id: 1 }] }); await sleep(30); }
  await sleep(ms);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
const pos = (s) => s.f.evaluate(() => [G.player.x, G.player.y]);

// ---------- 3. one real episode: start, move, sound, result, start again ----------
async function episode(browser, html, touch) {
  const name = touch ? 'episode 390x844 touch' : 'episode 1280x720 mouse';
  const s = await open(browser, html, touch);
  try {
    await press(s, '#btnWarn');
    await waitState(s, ['menu']);
    await press(s, '#btnStart');
    await waitState(s, ['play']);
    const sound = await s.f.evaluate(() => Sound.state);
    const p0 = await pos(s);
    await walk(s, 900);
    const p1 = await pos(s);
    const moved = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    if (moved < 8) throw new Error('the player did not move (' + moved.toFixed(1) + ' px)');
    // the tutorial is on for a first game: skip it with its own button
    if (await s.f.locator('#tut .tskip').isVisible()) await press(s, '#tut .tskip');
    // To reach the result screen quickly the test empties the water bar: thirst then ends the run by the
    // game's own rules. This is the only shortcut in the episode.
    await s.f.evaluate(() => { G.player.thirst = 0; G.player.hp = Math.min(G.player.hp, 3); });
    await waitState(s, ['dead'], 15000);
    await s.f.locator('#over:not(.hidden) #btnAgain').waitFor({ state: 'visible', timeout: 6000 });
    const title = await s.f.locator('#overTitle').textContent();
    const time = await s.f.locator('#overTime').textContent();
    await press(s, '#btnAgain');
    await waitState(s, ['play']);
    const again = await s.f.evaluate(() => [G.time, G.player.alive, G.player.thirst]);
    if (!(again[0] < 3 && again[1] && again[2] > 50)) throw new Error('the new run did not start fresh: ' + again.join(' '));
    const width = await s.f.evaluate(() => document.documentElement.scrollWidth > innerWidth + 5);
    if (width) throw new Error('the page is wider than the screen');
    if (s.errors.length) throw new Error(s.errors.join('; '));
    ok(name, `moved ${moved.toFixed(0)} px, sound ${sound}, result "${title}" / "${time}", started again`);
  } catch (e) { bad(name, e.message + (s.errors.length ? ' | ' + s.errors.join('; ') : '')); }
  finally { await s.ctx.close(); }
}

// ---------- 4. progress: change it, save, and compare in a clean window ----------
async function progress(browser, html) {
  const name = 'progress survives a new window (local imitation of IUArena.storage)';
  let s = await open(browser, html, false, {});
  try {
    const has = await s.f.evaluate(() => !!(globalThis.IUArena && globalThis.IUArena.imitation));
    if (!has) throw new Error('the imitation of IUArena did not reach the game frame');
    const first = await s.f.evaluate(() => globalThis.IUArenaTest.progress());
    await press(s, '#btnWarn');
    await waitState(s, ['menu']);
    await press(s, '.mode.m-hard'); // pick Hard: saved at once
    await press(s, '#btnStart');
    await waitState(s, ['play']);
    if (await s.f.locator('#tut .tskip').isVisible()) await press(s, '#tut .tskip'); // the tutorial counts as done
    await walk(s, 500);
    await s.f.evaluate(() => { G.player.thirst = 0; G.player.hp = Math.min(G.player.hp, 3); }); // same shortcut as above
    await waitState(s, ['dead'], 15000);
    await sleep(1800);
    const saved = await s.f.evaluate(() => globalThis.IUArenaTest.save());
    const p1 = await s.f.evaluate(() => globalThis.IUArenaTest.progress());
    await sleep(100);
    const rev = await s.f.evaluate(() => Save.rev);
    const store = await s.f.evaluate(() => globalThis.IUArena.__dump());
    if (s.errors.length) throw new Error(s.errors.join('; '));
    const data = JSON.parse(store['progress.v1'] || 'null');
    if (!data || data.v !== 1 || data.mode !== 'hard' || data.tut !== true || !(data.best.hard > 0)) throw new Error('saved: ' + store['progress.v1']);
    if (p1 === first) throw new Error('progress did not change: ' + p1);
    if (!(rev > 0)) throw new Error('no "saved" confirmation reached the game');
    await s.ctx.close();

    s = await open(browser, html, false, store);
    const p2 = await s.f.evaluate(() => globalThis.IUArenaTest.progress()); // before any input
    const picked = await s.f.evaluate(async () => { await G.booted; return document.querySelector('.mode.on').dataset.mode; });
    if (p2 !== p1) throw new Error(`after saving "${p1}", a new window has "${p2}"`);
    if (picked !== 'hard') throw new Error('the menu shows ' + picked);
    if (s.errors.length) throw new Error(s.errors.join('; '));
    ok(name, `before "${first}", saved "${saved}", new window "${p2}", saved rev ${rev}`);
  } catch (e) { bad(name, e.message); }
  finally { await s.ctx.close(); }
}

// ---------- the original version: its own saving through localStorage still works ----------
async function original(browser, url, label) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  try {
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', (e) => errors.push('page error: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    await page.goto(url);
    const st = () => page.evaluate(() => globalThis.IUArenaTest ? IUArenaTest.state() : 'no IUArenaTest');
    await page.click('#btnWarn');
    for (let i = 0; i < 100 && (await st()) !== 'menu'; i++) await sleep(100);
    await page.click('.mode.m-easy');
    await page.click('#btnStart');
    for (let i = 0; i < 50 && (await st()) !== 'play'; i++) await sleep(100);
    if ((await st()) !== 'play') throw new Error('did not start: ' + (await st()));
    await page.reload();
    const mode = await page.evaluate(async () => { await G.booted; return G.modeId; });
    if (mode !== 'easy') throw new Error('the picked difficulty was not kept after a reload: ' + mode);
    if (errors.length) throw new Error(errors.join('; '));
    ok(label, 'starts, and keeps the difficulty after a reload');
  } catch (e) { bad(label, e.message + (errors.length ? ' | ' + errors.join('; ') : '')); }
  finally { await ctx.close(); }
}

function chromePath() {
  const list = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  return list.find((p) => p && fs.existsSync(p));
}

(async () => {
  const files = staticChecks();
  const html = inline(files);
  const browser = await chromium.launch({ executablePath: chromePath(), headless: true, args: [
    '--autoplay-policy=no-user-gesture-required',
    // Chrome 159 driven by Playwright closes itself when a sandboxed iframe gets its own process (even an empty
    // page); keeping such frames in the page's process avoids that. It changes nothing in the game.
    '--disable-site-isolation-trials',
  ] });
  try {
    for (const touch of [false, true]) {
      const label = touch ? 'checkLaunch 390x844 touch' : 'checkLaunch 1280x720 mouse';
      try { await limit(checkLaunch(browser, html, touch), 30000, label); ok(label); } catch (e) { bad(label, e.message); }
    }
    await limit(episode(browser, html, false), 60000, 'episode desktop').catch((e) => bad('episode desktop', e.message));
    await limit(episode(browser, html, true), 60000, 'episode touch').catch((e) => bad('episode touch', e.message));
    await limit(progress(browser, html), 90000, 'progress').catch((e) => bad('progress', e.message));
    await limit(original(browser, 'file:///' + path.join(ROOT, 'index.html').split(path.sep).join('/'), 'original index.html (local file)'), 60000, 'original').catch((e) => bad('original', e.message));
    const i = process.argv.indexOf('--pages');
    if (i > 0) await limit(original(browser, process.argv[i + 1], 'GitHub Pages ' + process.argv[i + 1]), 90000, 'pages').catch((e) => bad('pages', e.message));
  } finally { await browser.close(); }
  const failed = results.filter((r) => !r[0]);
  console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
  process.exit(failed.length ? 1 : 0);
})();
