'use strict';
// ---------- input: keyboard, mouse, touch joystick + buttons ----------
// Produces one plain object per frame ({move, sprint, buildHeld, buildPressed, useHeld}),
// which is exactly what a remote player would send over the network later.
const Input = {
  keys: new Set(),
  move: { x: 0, y: 0 },
  sprint: false, buildHeld: false, buildPressed: false, useHeld: false,
  mouse: { x: 0, y: 0, moved: -1e9, l: false, r: false, inside: false },
  joy: { id: null, bx: 0, by: 0, vx: 0, vy: 0 },
  touch: { sprint: false, build: false, use: false, sprintToggle: false },
  btnPtr: {}, btnEl: {},
  actions: [],
  isTouch: false,
  _buildPrev: false,

  init(canvas) {
    const K = this.keys;
    addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
      if (e.repeat) { K.add(e.code); return; }
      K.add(e.code);
      const map = { KeyQ: 'prev', KeyE: 'next', KeyR: 'eat', KeyT: 'drink', KeyH: 'heal', KeyG: 'flare', KeyM: 'map', Escape: 'pause', KeyP: 'pause', KeyZ: 'toolH', KeyX: 'toolP', Digit0: 'sel9', Minus: 'sel10', Equal: 'sel11', KeyB: 'sel12', KeyV: 'sel13', KeyN: 'sel14', KeyJ: 'sel15', KeyK: 'sel16', KeyL: 'sel17', KeyU: 'sel18', Tab: 'builds', KeyC: 'chat', Enter: 'chat' };
      if (map[e.code]) this.actions.push(map[e.code]);
      const d = /^Digit([1-9])$/.exec(e.code);
      if (d) this.actions.push('sel' + (d[1] - 1));
    });
    addEventListener('keyup', (e) => K.delete(e.code));
    addEventListener('blur', () => { K.clear(); this.mouse.l = this.mouse.r = false; this.releaseAll(); this.actions.push('blur'); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.releaseAll(); });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.actions.push(e.deltaY > 0 ? 'next' : 'prev'); }, { passive: false });

    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') {
        this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.moved = performance.now();
        if (e.button === 0) this.mouse.l = true;
        if (e.button === 2) this.mouse.r = true;
        return;
      }
      this.setTouch(true);
      e.preventDefault();
      // a quick tap anywhere builds on the spot you tapped (a drag on the left is the joystick)
      this.tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
      // left side = joystick
      if (e.clientX < innerWidth * 0.55 && e.pointerId !== this.joy.id) {
        this.joy.id = e.pointerId;
        this.joy.bx = e.clientX; this.joy.by = e.clientY;
        this.joy.vx = this.joy.vy = 0;
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        this.drawJoy(true);
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.moved = performance.now(); this.mouse.inside = true;
        this.setTouch(false);
        return;
      }
    });
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' || e.pointerId !== this.joy.id) return;
      const R = 52;
      let dx = e.clientX - this.joy.bx, dy = e.clientY - this.joy.by;
      const d = Math.hypot(dx, dy);
      if (d > R) { // base follows the finger so you never run out of stick
        this.joy.bx += (dx / d) * (d - R); this.joy.by += (dy / d) * (d - R);
        dx = e.clientX - this.joy.bx; dy = e.clientY - this.joy.by;
      }
      let vx = dx / R, vy = dy / R;
      const m = Math.hypot(vx, vy), dz = 0.1;
      if (m < dz) { vx = vy = 0; this.joy.aim = m > 0.03 ? Math.atan2(dy, dx) : null; }
      else { const k = Math.min(1, (m - dz) / (1 - dz)) / m; vx *= k; vy *= k; this.joy.aim = null; }
      this.joy.vx = vx; this.joy.vy = vy;
      this.drawJoy(true, dx, dy);
    });
    const end = (e) => {
      if (e.pointerType === 'mouse') {
        if (e.button === 0) this.mouse.l = false;
        if (e.button === 2) this.mouse.r = false;
        return;
      }
      if (e.pointerId === this.joy.id) this.releaseJoy();
      const tp = this.tap;
      if (tp && tp.id === e.pointerId) {
        this.tap = null;
        if (Math.hypot(e.clientX - tp.x, e.clientY - tp.y) < 12 && performance.now() - tp.t < 300) { this.tapAt = { x: tp.x, y: tp.y }; this.actions.push('tap'); }
      }
      for (const k in this.btnPtr) if (this.btnPtr[k] === e.pointerId) this.releaseBtn(k);
    };
    // a finger lifted anywhere on the page lets go, not only over the game itself
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    addEventListener('pointerup', end, true);
    addEventListener('pointercancel', end, true);
    canvas.addEventListener('lostpointercapture', (e) => { if (e.pointerId === this.joy.id && e.pointerType !== 'mouse') this.releaseJoy(); });
    // safety net: when no finger is left on the screen, nothing can still be held
    const allUp = (e) => { if (e.touches.length === 0) this.releaseAll(); };
    addEventListener('touchend', allUp, true);
    addEventListener('touchcancel', allUp, true);
    canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.mouse.inside = false; });

    // touch buttons
    const hold = (id, key) => {
      const el = document.getElementById(id);
      this.btnEl[key] = el;
      const on = (e) => { e.preventDefault(); e.stopPropagation(); this.touch[key] = true; this.btnPtr[key] = e.pointerId; el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (_) {} };
      const off = (e) => { e.preventDefault(); this.releaseBtn(key); };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointercancel', off);
      el.addEventListener('lostpointercapture', off);
    };
    hold('tSprint', 'sprint'); hold('tBuild', 'build'); hold('tUse', 'use');

    if (matchMedia('(pointer: coarse)').matches) this.setTouch(true);
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    this.drawJoy(false);
    addEventListener('resize', () => this.drawJoy(this.joy.id !== null));
  },

  releaseJoy() {
    this.joy.id = null; this.joy.vx = this.joy.vy = 0; this.joy.aim = null;
    this.drawJoy(false);
  },
  releaseBtn(key) {
    this.touch[key] = false; this.btnPtr[key] = null;
    if (this.btnEl[key]) this.btnEl[key].classList.remove('on');
  },
  // let go of the stick and every touch button (lost focus, paused, all fingers lifted)
  releaseAll() {
    if (this.joy.id !== null) this.releaseJoy();
    for (const k in this.btnEl) this.releaseBtn(k);
  },

  setTouch(on) {
    if (this.isTouch === on) return;
    this.isTouch = on;
    document.body.classList.toggle('touch', on);
  },

  drawJoy(active, dx = 0, dy = 0) {
    const base = document.getElementById('joy'), knob = document.getElementById('joyKnob');
    if (!base) return;
    if (!active) { // resting spot so players know where it is
      this.joy.restX = 96 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safeL')) || 0);
      this.joy.restY = innerHeight - 110;
    }
    const x = active ? this.joy.bx : this.joy.restX, y = active ? this.joy.by : this.joy.restY;
    base.style.transform = `translate(${x}px,${y}px)`;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    base.classList.toggle('on', active);
  },

  // Called once per frame by the game.
  poll() {
    const K = this.keys;
    let x = 0, y = 0;
    if (K.has('KeyA') || K.has('ArrowLeft')) x -= 1;
    if (K.has('KeyD') || K.has('ArrowRight')) x += 1;
    if (K.has('KeyW') || K.has('ArrowUp')) y -= 1;
    if (K.has('KeyS') || K.has('ArrowDown')) y += 1;
    if (x || y) { const m = Math.hypot(x, y); x /= m; y /= m; }
    if (this.joy.id !== null) { x += this.joy.vx; y += this.joy.vy; }
    this.move.x = x; this.move.y = y;
    this.aim = this.joy.id !== null ? this.joy.aim : null; // tiny stick nudge = turn without walking
    this.sprint = K.has('ShiftLeft') || K.has('ShiftRight') || this.touch.sprint;
    const build = K.has('Space') || this.mouse.l || this.touch.build;
    this.buildPressed = build && !this._buildPrev;
    this._buildPrev = build;
    this.buildHeld = build;
    const use = K.has('KeyF') || this.mouse.r || this.touch.use;
    this.usePressed = use && !this._usePrev;
    this._usePrev = use;
    this.useHeld = use;
  },
  mouseActive() { return !this.isTouch && this.mouse.inside && performance.now() - this.mouse.moved < 2500; },
};
