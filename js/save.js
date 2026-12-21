'use strict';
// ---------- personal progress ----------
// Everything the game remembers between visits lives in one JSON string under 'progress.v1':
// the difficulty you last picked, whether you finished the tutorial, your best time on each
// difficulty, your fastest escape up the rescue ladder on each, and your name for games together
// (two numbers into the word lists NAME_A and NAME_B, never typed text). In IU Arena it is kept by IUArena.storage; anywhere else (GitHub Pages, a
// local file) it goes to localStorage as before, and if even that is blocked, to memory.
const SAVE_KEY = 'progress.v1';
const SAVE_MODES = ['easy', 'medium', 'hard', 'extra', 'party', 'reverse'];

const Save = {
  data: { v: 1, mode: 'medium', tut: false, best: {}, esc: {}, name: null },
  rev: 0, // the last revision IU Arena confirmed
  memory: new Map(),
  ready: null,

  iu() { return globalThis.IUArena || null; },
  read(key) {
    const iu = this.iu();
    if (iu) return iu.storage.getItem(key);
    try { return localStorage.getItem(key); } catch (_) { return this.memory.has(key) ? this.memory.get(key) : null; }
  },
  write(key, value) {
    if (globalThis.IUArenaRecording === true) return; // recording the demo: nothing is saved
    const iu = this.iu();
    if (iu) return iu.storage.setItem(key, value);
    try { localStorage.setItem(key, value); } catch (_) { this.memory.set(key, value); }
  },

  // only keep what has the right version, type and range
  clean(o) {
    const d = { v: 1, mode: 'medium', tut: false, best: {}, esc: {}, name: null };
    if (!o || typeof o !== 'object' || o.v !== 1) return null;
    if (Array.isArray(o.name) && o.name.length === 2 && o.name.every((k) => Number.isInteger(k) && k >= 0 && k < 16)) d.name = [o.name[0], o.name[1]];
    if (SAVE_MODES.includes(o.mode)) d.mode = o.mode;
    d.tut = o.tut === true;
    if (o.best && typeof o.best === 'object') {
      for (const id of SAVE_MODES) {
        const t = o.best[id];
        if (typeof t === 'number' && isFinite(t) && t > 0 && t < 1e7) d.best[id] = Math.round(t * 100) / 100;
      }
    }
    if (o.esc && typeof o.esc === 'object') {
      for (const id of SAVE_MODES) {
        const t = o.esc[id];
        if (typeof t === 'number' && isFinite(t) && t > 0 && t < 1e7) d.esc[id] = Math.round(t * 100) / 100;
      }
    }
    return d;
  },
  // what an older version of the game kept in separate localStorage keys
  legacy() {
    if (this.iu()) return null;
    try {
      const d = { v: 1, mode: 'medium', tut: !!localStorage.getItem('rob_tut_done'), best: {} };
      const m = localStorage.getItem('rob_mode');
      if (SAVE_MODES.includes(m)) d.mode = m;
      for (const id of SAVE_MODES) {
        const t = +localStorage.getItem(id === 'medium' ? 'rob_best' : 'rob_best_' + id);
        if (t > 0) d.best[id] = t;
      }
      return this.clean(d);
    } catch (_) { return null; }
  },

  // read once at start-up; IUArena storage may answer at once or with a promise
  load() {
    const iu = this.iu();
    if (iu && typeof iu.on === 'function') {
      try { iu.on('saved', (e) => { if (e && typeof e.rev === 'number') this.rev = e.rev; }); } catch (_) {}
    }
    const apply = (raw) => {
      let d = null;
      if (typeof raw === 'string') { try { d = this.clean(JSON.parse(raw)); } catch (_) { d = null; } }
      this.data = d || this.legacy() || this.data;
      return this.data;
    };
    let raw = null;
    try { raw = this.read(SAVE_KEY); } catch (_) { raw = null; }
    if (raw && typeof raw.then === 'function') this.ready = raw.then(apply, () => this.data);
    else { apply(raw); this.ready = Promise.resolve(this.data); }
    return this.ready;
  },
  // write the whole progress after something that matters
  commit() {
    try {
      const r = this.write(SAVE_KEY, JSON.stringify(this.data));
      if (r && typeof r.catch === 'function') r.catch(() => {});
      return r;
    } catch (_) { return null; }
  },

  best(id) { return this.data.best[id] || 0; },
  setBest(id, t) { this.data.best[id] = Math.round(t * 100) / 100; this.commit(); },
  escape(id) { return this.data.esc[id] || 0; },
  setEscape(id, t) { this.data.esc[id] = Math.round(t * 100) / 100; this.commit(); },
  setName(n) { this.data.name = n; this.commit(); },
  setMode(id) { if (SAVE_MODES.includes(id) && this.data.mode !== id) { this.data.mode = id; this.commit(); } },
  tutDone() { return this.data.tut; },
  setTutDone() { if (!this.data.tut) { this.data.tut = true; this.commit(); } },
  // a short summary of the progress, for checks
  summary() {
    const d = this.data;
    return `${d.mode}|${d.tut ? 1 : 0}|` + SAVE_MODES.map((id) => (d.best[id] ? Math.round(d.best[id]) : 0)).join(',') + '|' + SAVE_MODES.map((id) => (d.esc[id] ? Math.round(d.esc[id]) : 0)).join(',');
  },
};
Save.load();
