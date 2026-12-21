'use strict';
// ---------- procedural sound: everything is synthesized, no audio files ----------
const Sound = (() => {
  let ac = null, master, revSend, noiseBuf, brownBuf, tenseGain, ambGain;
  const last = {};

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (e) { ac = null; return; }
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5;
    master = ac.createGain(); master.gain.value = 0.85;
    master.connect(comp); comp.connect(ac.destination);
    // cave reverb
    const rev = ac.createConvolver();
    rev.buffer = impulse(3.2, 2.4);
    revSend = ac.createGain(); revSend.gain.value = 0.5;
    revSend.connect(rev); rev.connect(master);
    noiseBuf = makeNoiseBuf(2, false);
    brownBuf = makeNoiseBuf(4, true);
    ambience();
  }

  function impulse(sec, decay) {
    const len = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }
  function makeNoiseBuf(sec, brown) {
    const len = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
    let l = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w;
    }
    return b;
  }

  // output chain: gain -> pan -> master (+ reverb send)
  function out(vol, pan, wet) {
    const g = ac.createGain(); g.gain.value = vol;
    let node = g;
    if (ac.createStereoPanner) {
      const p = ac.createStereoPanner(); p.pan.value = clamp(pan || 0, -1, 1);
      g.connect(p); node = p;
    }
    node.connect(master);
    if (wet > 0) { const s = ac.createGain(); s.gain.value = wet; node.connect(s); s.connect(revSend); }
    return g;
  }
  function env(g, t, a, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(1, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function noise(o) {
    if (!ac) return;
    const t = ac.currentTime + (o.delay || 0), dur = o.dur || 0.2, a = o.attack || 0.004;
    const src = ac.createBufferSource();
    src.buffer = o.brown ? brownBuf : noiseBuf;
    src.loop = true;
    src.playbackRate.value = o.rate || 1;
    const f = ac.createBiquadFilter();
    f.type = o.type || 'lowpass';
    f.frequency.setValueAtTime(o.freq || 800, t);
    if (o.freqEnd) f.frequency.exponentialRampToValueAtTime(o.freqEnd, t + a + dur);
    f.Q.value = o.Q || 0.8;
    const g = ac.createGain(); env(g, t, a, dur);
    src.connect(f); f.connect(g); g.connect(out(o.vol ?? 0.4, o.pan, o.wet ?? 0.3));
    src.start(t, Math.random() * 1.5);
    src.stop(t + a + dur + 0.05);
  }
  function tone(o) {
    if (!ac) return;
    const t = ac.currentTime + (o.delay || 0), dur = o.dur || 0.2, a = o.attack || 0.004;
    const osc = ac.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq || 440, t);
    if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(o.freqEnd, t + a + dur);
    const g = ac.createGain(); env(g, t, a, dur);
    let node = osc;
    if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); node = f; }
    node.connect(g); g.connect(out(o.vol ?? 0.3, o.pan, o.wet ?? 0.3));
    osc.start(t); osc.stop(t + a + dur + 0.05);
  }
  function can(key, gap) {
    const n = performance.now();
    if (last[key] && n - last[key] < gap * 1000) return false;
    last[key] = n; return true;
  }

  function ambience() {
    ambGain = ac.createGain(); ambGain.gain.value = 0.0001; ambGain.connect(master);
    ambGain.gain.exponentialRampToValueAtTime(1, ac.currentTime + 4);
    // deep rumble
    const r = ac.createBufferSource(); r.buffer = brownBuf; r.loop = true;
    const rf = ac.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 160;
    const rg = ac.createGain(); rg.gain.value = 0.32;
    r.connect(rf); rf.connect(rg); rg.connect(ambGain); r.start();
    // moaning wind through tunnels
    const w = ac.createBufferSource(); w.buffer = noiseBuf; w.loop = true;
    const wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 380; wf.Q.value = 7;
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.06;
    const lg = ac.createGain(); lg.gain.value = 220; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    const wg = ac.createGain(); wg.gain.value = 0.07;
    w.connect(wf); wf.connect(wg); wg.connect(ambGain); wg.connect(revSend); w.start();
    // low drone
    [41.2, 55.2, 61.8].forEach((fr, i) => {
      const o = ac.createOscillator(); o.type = i === 1 ? 'triangle' : 'sine'; o.frequency.value = fr;
      const og = ac.createGain(); og.gain.value = 0.045;
      const l = ac.createOscillator(); l.frequency.value = 0.05 + i * 0.031;
      const lgg = ac.createGain(); lgg.gain.value = 0.035; l.connect(lgg); lgg.connect(og.gain);
      o.connect(og); og.connect(ambGain); o.start(); l.start();
    });
    // dissonant tension layer, faded in when the monster is close
    tenseGain = ac.createGain(); tenseGain.gain.value = 0;
    const tf = ac.createBiquadFilter(); tf.type = 'lowpass'; tf.frequency.value = 1100;
    tenseGain.connect(tf); tf.connect(master); tf.connect(revSend);
    [196, 207.6, 293.7, 311.1].forEach((fr, i) => {
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr;
      const vib = ac.createOscillator(); vib.frequency.value = 4 + i * 1.3;
      const vg = ac.createGain(); vg.gain.value = 2.5; vib.connect(vg); vg.connect(o.frequency);
      const og = ac.createGain(); og.gain.value = 0.018;
      o.connect(og); og.connect(tenseGain); o.start(); vib.start();
    });
  }

  return {
    init,
    get ready() { return !!ac; },
    get state() { return ac ? ac.state : 'off'; },
    setTension(v) { if (ac && tenseGain) tenseGain.gain.setTargetAtTime(v * 0.9, ac.currentTime, 0.4); },
    setMuffled(on) { if (ac && master) master.gain.setTargetAtTime(on ? 0.15 : 0.85, ac.currentTime, 0.2); },

    step(vol, pan, water) {
      if (water) noise({ dur: 0.12, type: 'bandpass', freq: 900, Q: 1.5, vol: vol * 0.9, pan, wet: 0.4 });
      noise({ dur: 0.06, type: 'lowpass', freq: rr(500, 800), vol, pan, wet: 0.25 });
      tone({ freq: 90, freqEnd: 50, dur: 0.06, vol: vol * 0.5, pan, wet: 0.1 });
    },
    drip(vol, pan) {
      tone({ freq: rr(1200, 1900), freqEnd: rr(380, 520), dur: 0.07, vol, pan, wet: 0.9 });
    },
    build(mat) {
      if (mat === 'metal') {
        tone({ freq: 880, type: 'triangle', dur: 0.4, vol: 0.18, wet: 0.5 });
        tone({ freq: 1320, type: 'triangle', dur: 0.3, vol: 0.1, wet: 0.5 });
        noise({ dur: 0.05, type: 'highpass', freq: 3000, vol: 0.25 });
      } else if (mat === 'crystal') {
        [1046, 1568, 2093].forEach((f, i) => tone({ freq: f, dur: 0.6, vol: 0.08, delay: i * 0.04, wet: 0.8 }));
      } else if (mat === 'stone') {
        noise({ dur: 0.12, type: 'bandpass', freq: 1400, Q: 1.2, vol: 0.5 });
        tone({ freq: 130, freqEnd: 70, dur: 0.12, vol: 0.3 });
      } else {
        noise({ dur: 0.08, type: 'bandpass', freq: 700, Q: 1.5, vol: 0.5 });
        tone({ freq: 190, type: 'triangle', freqEnd: 120, dur: 0.1, vol: 0.3 });
      }
    },
    mine(mat) {
      if (!can('mine', 0.08)) return;
      const f = mat === 'dirt' ? 600 : mat === 'wood' ? 900 : 2400;
      noise({ dur: 0.07, type: 'bandpass', freq: f * rr(0.85, 1.15), Q: 2, vol: 0.45, wet: 0.35 });
      if (mat !== 'dirt' && mat !== 'wood') tone({ freq: rr(1700, 2300), type: 'triangle', dur: 0.12, vol: 0.07, wet: 0.5 });
    },
    clink() { tone({ freq: 2600, type: 'triangle', dur: 0.18, vol: 0.1, wet: 0.5 }); noise({ dur: 0.04, type: 'highpass', freq: 4000, vol: 0.2 }); },
    breakTile(mat, vol, pan) {
      noise({ dur: 0.55, type: 'lowpass', freq: mat === 'wood' ? 1400 : 1000, freqEnd: 180, vol: vol, pan, wet: 0.5 });
      tone({ freq: 70, freqEnd: 30, dur: 0.5, vol: vol * 0.7, pan, wet: 0.3 });
      if (mat === 'wood') noise({ dur: 0.2, type: 'bandpass', freq: 500, Q: 3, vol: vol * 0.6, pan, delay: 0.05 });
      if (mat === 'metal') tone({ freq: 420, type: 'square', lp: 1600, freqEnd: 300, dur: 0.6, vol: vol * 0.15, pan, wet: 0.6 });
      if (mat === 'crystal') [1760, 2349, 2637].forEach((f, i) => tone({ freq: f, dur: 0.5, vol: vol * 0.08, pan, delay: i * 0.03, wet: 0.8 }));
    },
    pound(vol, pan) {
      if (!can('pound', 0.18)) return;
      tone({ freq: 60, freqEnd: 32, dur: 0.22, vol: vol, pan, wet: 0.45 });
      noise({ dur: 0.14, type: 'lowpass', freq: 600, vol: vol * 0.7, pan, wet: 0.45 });
    },
    mStep(vol, pan) {
      if (!can('mstep', 0.09)) return;
      tone({ freq: 55, freqEnd: 34, dur: 0.12, vol: vol * 0.7, pan, wet: 0.35 });
      noise({ dur: 0.05, type: 'bandpass', freq: 1800, Q: 2, vol: vol * 0.25, pan, wet: 0.3 }); // claw click
    },
    growl(vol, pan) {
      if (!ac) return;
      const t = ac.currentTime, dur = rr(1.1, 1.8);
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(1, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 3;
      const trem = ac.createGain(); trem.gain.value = 0.6;
      const lfo = ac.createOscillator(); lfo.frequency.value = rr(9, 14);
      const lg = ac.createGain(); lg.gain.value = 0.4; lfo.connect(lg); lg.connect(trem.gain);
      const base = rr(52, 72);
      [base, base * 1.04, base * 1.5].forEach((fr) => {
        const o = ac.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(fr * 1.15, t); o.frequency.exponentialRampToValueAtTime(fr * 0.8, t + dur);
        o.connect(f); o.start(t); o.stop(t + dur + 0.1);
      });
      f.connect(trem); trem.connect(g); g.connect(out(vol, pan, 0.6));
      lfo.start(t); lfo.stop(t + dur + 0.1);
    },
    screech(vol, pan) {
      if (!ac) return;
      const t = ac.currentTime, dur = 1.3;
      const ws = ac.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 6); }
      ws.curve = curve;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(1, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.9;
      [1, 1.06, 0.5].forEach((m) => {
        const o = ac.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(480 * m, t);
        o.frequency.exponentialRampToValueAtTime(1300 * m, t + 0.25);
        o.frequency.exponentialRampToValueAtTime(620 * m, t + dur);
        o.connect(ws); o.start(t); o.stop(t + dur + 0.1);
      });
      ws.connect(bp); bp.connect(g); g.connect(out(vol * 0.35, pan, 0.8));
      noise({ dur: 0.9, type: 'bandpass', freq: 2400, Q: 1, vol: vol * 0.3, pan, wet: 0.8 });
    },
    // wet clicking deep in its throat: you hear it before you see it
    clicks(vol, pan, fast) {
      if (!ac || !can('clicks', 0.4)) return;
      const n = fast ? ri(10, 16) : ri(5, 10);
      let d = 0;
      for (let i = 0; i < n; i++) {
        d += fast ? rr(0.025, 0.05) : rr(0.04, 0.1);
        noise({ dur: 0.016, type: 'bandpass', freq: rr(1300, 2600), Q: 9, vol: vol * rr(0.55, 1), pan, wet: 0.55, delay: d });
      }
      tone({ freq: rr(85, 115), freqEnd: 62, type: 'sawtooth', lp: 320, dur: d + 0.1, vol: vol * 0.16, pan, wet: 0.4, attack: 0.05 });
    },
    // the scream when it stops staring and charges: two throats, a boom, tearing air
    shriek(vol, pan) {
      this.screech(vol, pan);
      tone({ freq: 50, freqEnd: 24, dur: 1.0, vol: vol * 0.9, wet: 0.5 });
      noise({ dur: 0.55, type: 'highpass', freq: 3200, freqEnd: 900, vol: vol * 0.35, pan, wet: 0.6 });
      tone({ freq: 1950, freqEnd: 820, type: 'sawtooth', lp: 3600, dur: 0.85, vol: vol * 0.07, pan, delay: 0.13, wet: 0.8, attack: 0.05 });
    },
    bite(vol, pan) {
      noise({ dur: 0.12, type: 'bandpass', freq: 1200, Q: 1, vol, pan, wet: 0.3 });
      tone({ freq: 140, freqEnd: 60, type: 'sawtooth', lp: 600, dur: 0.2, vol: vol * 0.6, pan });
    },
    heartbeat(vol) {
      tone({ freq: 62, freqEnd: 40, dur: 0.11, vol, wet: 0.05 });
      tone({ freq: 56, freqEnd: 38, dur: 0.13, vol: vol * 0.8, delay: 0.17, wet: 0.05 });
    },
    hurt() {
      noise({ dur: 0.25, type: 'lowpass', freq: 1300, vol: 0.6, wet: 0.2 });
      tone({ freq: 170, freqEnd: 70, type: 'sawtooth', lp: 900, dur: 0.3, vol: 0.3 });
    },
    pickup(gold) {
      if (gold) { [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.5, vol: 0.1, delay: i * 0.08, wet: 0.7 })); return; }
      if (!can('pickup', 0.06)) return;
      tone({ freq: 660, dur: 0.1, vol: 0.12, wet: 0.5 }); tone({ freq: 990, dur: 0.14, vol: 0.1, delay: 0.06, wet: 0.5 });
    },
    eat() { for (let i = 0; i < 3; i++) noise({ dur: 0.06, type: 'bandpass', freq: rr(900, 1500), Q: 1.4, vol: 0.35, delay: i * 0.14, wet: 0.1 }); },
    drink() { for (let i = 0; i < 2; i++) tone({ freq: 280, freqEnd: 480, dur: 0.12, vol: 0.2, delay: i * 0.22, wet: 0.3 }); },
    heal() { noise({ dur: 0.35, type: 'highpass', freq: 2500, vol: 0.18 }); tone({ freq: 520, dur: 0.3, vol: 0.08, delay: 0.1, wet: 0.5 }); },
    flare() { noise({ dur: 1.6, type: 'highpass', freq: 2600, vol: 0.22, wet: 0.4 }); tone({ freq: 300, freqEnd: 120, dur: 0.15, vol: 0.2 }); },
    deny() { if (can('deny', 0.25)) tone({ freq: 150, type: 'square', lp: 700, dur: 0.12, vol: 0.12, wet: 0.1 }); },
    bash() { tone({ freq: 95, freqEnd: 45, dur: 0.25, vol: 0.55 }); noise({ dur: 0.15, type: 'lowpass', freq: 1500, vol: 0.5 }); },
    trap(vol, pan) { noise({ dur: 0.1, type: 'highpass', freq: 3500, vol, pan }); tone({ freq: 1250, type: 'triangle', dur: 0.35, vol: vol * 0.4, pan, wet: 0.5 }); },
    // an alarm bell: a bright strike with long inharmonic overtones
    bell(vol, pan) {
      [[620, 0.35, 2.2], [1712, 0.16, 1.4], [3350, 0.07, 0.8], [626, 0.2, 2.0]].forEach(([f, v, d]) => tone({ freq: f, dur: d, vol: vol * v, pan, wet: 0.75 }));
      noise({ dur: 0.03, type: 'highpass', freq: 5000, vol: vol * 0.3, pan });
    },
    // a bone ward bursting: a crack, a hollow moan and a rattle of bones
    ward(vol, pan) {
      noise({ dur: 0.4, type: 'lowpass', freq: 2400, freqEnd: 300, vol, pan, wet: 0.6 });
      tone({ freq: 220, freqEnd: 70, type: 'sawtooth', lp: 700, dur: 0.9, vol: vol * 0.25, pan, wet: 0.8 });
      for (let i = 0; i < 5; i++) noise({ dur: 0.04, type: 'bandpass', freq: rr(1800, 3200), Q: 3, vol: vol * 0.4, pan, delay: 0.1 + i * rr(0.04, 0.08), wet: 0.5 });
    },
    // the idol saves you: a deep choir-like chord that swells and fades
    saved() {
      [130.8, 196, 261.6, 329.6].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 2.2, attack: 0.25, vol: 0.12, delay: i * 0.05, wet: 0.9 }));
    },
    // falling asleep: a slow low hum; waking: a soft rising chord
    sleep() { [65.4, 98, 130.8].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 4, attack: 1.4, vol: 0.5, delay: i * 0.35, wet: 0.95 })); },
    wake() { [196, 246.9, 293.7, 392].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 1.8, attack: 0.08, vol: 0.09, delay: 0.25 + i * 0.12, wet: 0.85 })); },
    // a wrench: a ratchet click-click and a ring of metal
    wrench() { for (let i = 0; i < 3; i++) noise({ dur: 0.02, type: 'bandpass', freq: 3200, Q: 4, vol: 0.28, delay: i * 0.06, wet: 0.3 }); tone({ freq: 1750, type: 'triangle', dur: 0.3, vol: 0.06, delay: 0.18, wet: 0.6 }); },
    // gold changes hands at the cave man's fire
    coin() { [1318, 1760].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.25, vol: 0.09, delay: i * 0.07, wet: 0.6 })); },
    // vampire bats: thin high chirps; spiders: a dry hiss
    squeak(vol, pan) { if (!can('squeak', 0.35)) return; for (let i = 0; i < 3; i++) tone({ freq: rr(3600, 5200), freqEnd: rr(2400, 3200), dur: 0.05, vol: vol * 0.16, pan, delay: i * rr(0.05, 0.09), wet: 0.6 }); },
    hiss(vol, pan) { if (can('hiss', 0.5)) noise({ dur: 0.5, type: 'highpass', freq: 3800, vol: vol * 0.35, pan, attack: 0.03, wet: 0.4 }); },
    // reverse mode: a buff surges through you
    buff() { [220, 330, 440, 660].forEach((f, i) => tone({ freq: f, type: 'sawtooth', lp: 1400, dur: 0.6, vol: 0.06, delay: i * 0.05, wet: 0.8 })); },
    breath() { if (can('breath', 0.9)) noise({ dur: 0.55, type: 'bandpass', freq: 850, Q: 1, vol: 0.12, wet: 0.1, attack: 0.15 }); },
    rumble(vol, pan) { noise({ dur: 2.2, brown: true, type: 'lowpass', freq: 260, freqEnd: 90, vol, pan, attack: 0.5, wet: 0.6 }); },
    whisper(vol, pan) { noise({ dur: 1.4, type: 'bandpass', freq: rr(2500, 4200), Q: 6, vol, pan, attack: 0.5, wet: 0.9 }); },
  };
})();
// Recording the IU Arena demo (js/demo.js): the frames carry no sound, and sounds here are rationed by
// the clock, so while recording they do nothing (they would use up random numbers at uneven times).
if (globalThis.IUArenaRecording === true) for (const k of Object.keys(Sound)) if (typeof Sound[k] === 'function') Sound[k] = () => {};
