// Checks the IU Arena demo (js/demo.js) in the exact Arena files, as IU describes it:
//  - with globalThis.IUArenaRecording === true set before the start, IUArenaDemo appears within 5 s;
//  - bpm, scenes, acts, tags, beats and cues follow the rules;
//  - draw() is called for every scene from 0 and every frame 0..frameCount-1 (30 frames a second,
//    scene borders at round(beats so far * 1800 / bpm)), and each call gives an opaque 1280x720 canvas;
//  - two runs give the same frames; nothing is saved; a normal start has no demo.
// Run from the project root: node tests/demo.test.js
//   --frames <dir>   also writes every frame as a PNG (to make the trailer, see IU-VIDEO.md)
//   --stills <dir>   writes the first and last frame of each scene and one on every beat
// Nothing here is part of the game.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..');
const URL_ARENA = 'file:///' + path.join(ROOT, 'arena', 'index.html').split(path.sep).join('/');
const EFFECTS = ['engine', 'pass', 'boost', 'switch', 'ring', 'jump', 'hit', 'finish', 'skid', 'lift', 'block', 'bridge', 'blade'];
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const results = [];
const ok = (name, detail = '') => { results.push([true, name]); console.log('PASS', name, detail); };
const bad = (name, detail = '') => { results.push([false, name]); console.log('FAIL', name, detail); };

function chromePath() {
  const list = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  return list.find((p) => p && fs.existsSync(p));
}

function checkPlan(d) {
  const errs = [];
  if (!Number.isInteger(d.bpm) || d.bpm < 96 || d.bpm > 182) errs.push('bpm ' + d.bpm);
  if (typeof d.music !== 'string' || !d.music.trim()) errs.push('music');
  if (!Array.isArray(d.scenes) || d.scenes.length < 5 || d.scenes.length > 32) errs.push('scene count');
  let lastAct = 0;
  const acts = new Set();
  (d.scenes || []).forEach((s, i) => {
    if (!/^[a-z0-9-]{1,28}$/.test(s.tag)) errs.push(`scene ${i} tag`);
    if (!Number.isInteger(s.act) || s.act < 0 || s.act > 3 || s.act < lastAct) errs.push(`scene ${i} act`);
    lastAct = s.act; acts.add(s.act);
    if (!Number.isInteger(s.beats) || s.beats < 1 || s.beats > 24) errs.push(`scene ${i} beats`);
    if (typeof s.action !== 'string' || !s.action.trim()) errs.push(`scene ${i} action`);
    if (!Array.isArray(s.cues) || s.cues.length > 15) errs.push(`scene ${i} cues`);
    for (const c of s.cues || []) if (!Array.isArray(c) || c.length !== 2 || !(c[0] >= 0 && c[0] < s.beats) || !EFFECTS.includes(c[1])) errs.push(`scene ${i} cue ${JSON.stringify(c)}`);
  });
  for (const a of [0, 1, 2, 3]) if (!acts.has(a)) errs.push('act ' + a + ' missing');
  return errs;
}

async function openPage(browser, recording) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, offline: true, serviceWorkers: 'block' });
  const errors = [], writes = [];
  await ctx.route('**/*', (r) => (r.request().url().startsWith('file:') ? r.continue() : (errors.push('external ' + r.request().url()), r.abort())));
  await ctx.exposeFunction('__wrote', (k) => writes.push(k));
  await ctx.addInitScript((rec) => {
    if (rec) globalThis.IUArenaRecording = true;
    // LOCAL IMITATION of IUArena.storage, to see whether anything is saved
    const store = Object.create(null), on = {};
    globalThis.IUArena = { imitation: true, storage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); __wrote(k); }, removeItem: (k) => { delete store[k]; __wrote(k); } }, on: (e, f) => { (on[e] = on[e] || []).push(f); } };
  }, recording);
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000);
  page.on('pageerror', (e) => errors.push('page error: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(URL_ARENA);
  return { ctx, page, errors, writes };
}

// every frame of every scene, in order; returns one hash per frame (and writes PNGs when asked)
async function record(s, plan, framesDir, stillsDir) {
  const hashes = [];
  let beats = 0, n = 0;
  for (let k = 0; k < plan.scenes.length; k++) {
    const a = Math.round(beats * 1800 / plan.bpm);
    beats += plan.scenes[k].beats;
    const count = Math.round(beats * 1800 / plan.bpm) - a;
    for (let i = 0; i < count; i++) {
      const want = framesDir || (stillsDir && (i === 0 || i % 15 === 0 || i === count - 1));
      const r = await s.page.evaluate(async ([k, i, count, want]) => {
        const c = await IUArenaDemo.draw(k, i, count);
        if (!(c instanceof HTMLCanvasElement)) return { err: 'not a canvas' };
        if (c.width !== 1280 || c.height !== 720) return { err: `size ${c.width}x${c.height}` };
        const g = c.getContext('2d'), d = g.getImageData(0, 0, 1280, 720).data;
        let opaque = true, sum = 0, h = 2166136261;
        for (let j = 0; j < d.length; j += 4) { if (d[j + 3] !== 255) { opaque = false; break; } }
        for (let j = 0; j < d.length; j += 397) { h = Math.imul(h ^ d[j], 16777619); sum += d[j]; }
        return { opaque, hash: (h >>> 0).toString(16) + ':' + sum, png: want ? c.toDataURL('image/png') : null };
      }, [k, i, count, !!want]);
      if (r.err) throw new Error(`scene ${k} frame ${i}: ${r.err}`);
      if (!r.opaque) throw new Error(`scene ${k} frame ${i}: not opaque`);
      hashes.push(r.hash);
      if (r.png) {
        const buf = Buffer.from(r.png.split(',')[1], 'base64');
        if (framesDir) fs.writeFileSync(path.join(framesDir, `f${String(n).padStart(4, '0')}.png`), buf);
        if (stillsDir && (i === 0 || i % 15 === 0 || i === count - 1)) fs.writeFileSync(path.join(stillsDir, `${k}-${plan.scenes[k].tag}-${i}.png`), buf);
      }
      n++;
    }
  }
  return hashes;
}

(async () => {
  const framesDir = arg('--frames'), stillsDir = arg('--stills');
  for (const d of [framesDir, stillsDir]) if (d) fs.mkdirSync(d, { recursive: true });
  const browser = await chromium.launch({ executablePath: chromePath(), headless: true, args: ['--allow-file-access-from-files'] });
  try {
    // a normal start: no demo
    let s = await openPage(browser, false);
    await s.page.evaluate(() => G.booted);
    const none = await s.page.evaluate(() => typeof globalThis.IUArenaDemo);
    none === 'undefined' ? ok('a normal start has no demo') : bad('a normal start has no demo', none);
    await s.ctx.close();

    // recording
    s = await openPage(browser, true);
    const t0 = Date.now();
    let there = false;
    while (Date.now() - t0 < 5000 && !there) { there = await s.page.evaluate(() => !!globalThis.IUArenaDemo); if (!there) await new Promise((r) => setTimeout(r, 100)); }
    there ? ok('IUArenaDemo within 5 s', `${Date.now() - t0} ms`) : bad('IUArenaDemo within 5 s');
    const plan = await s.page.evaluate(() => JSON.parse(JSON.stringify({ bpm: IUArenaDemo.bpm, music: IUArenaDemo.music, scenes: IUArenaDemo.scenes })));
    const errs = checkPlan(plan);
    const beats = plan.scenes.reduce((a, x) => a + x.beats, 0);
    errs.length ? bad('the plan', errs.join('; ')) : ok('the plan', `${plan.scenes.length} scenes, ${beats} beats at ${plan.bpm} BPM = ${(beats * 60 / plan.bpm).toFixed(1)} s`);
    const before = s.writes.length;
    const t1 = Date.now();
    const run1 = await record(s, plan, framesDir, stillsDir);
    ok('first run', `${run1.length} frames, opaque 1280x720, ${((Date.now() - t1) / 1000).toFixed(0)} s`);
    const run2 = await record(s, plan, null, null);
    const diff = run1.findIndex((h, i) => h !== run2[i]);
    diff < 0 && run1.length === run2.length ? ok('two runs give the same frames') : bad('two runs give the same frames', 'first difference at frame ' + diff);
    // a scene that changes nothing would be a still picture
    let k0 = 0, still = [];
    for (const [k, sc] of plan.scenes.entries()) { const n = Math.round((k0 + sc.beats) * 1800 / plan.bpm) - Math.round(k0 * 1800 / plan.bpm); const start = Math.round(k0 * 1800 / plan.bpm); if (new Set(run1.slice(start, start + n)).size < n / 2) still.push(sc.tag); k0 += sc.beats; }
    still.length ? bad('every scene moves', still.join(', ')) : ok('every scene moves');
    s.writes.length === before ? ok('nothing saved while recording') : bad('nothing saved while recording', s.writes.slice(before).join(', '));
    const online = await s.page.evaluate(() => !!Net.room);
    !online ? ok('no room joined') : bad('no room joined');
    s.errors.length ? bad('no errors', s.errors.join('; ')) : ok('no errors');
    await s.ctx.close();
  } finally { await browser.close(); }
  const failed = results.filter((r) => !r[0]);
  console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
  process.exit(failed.length ? 1 : 0);
})();
