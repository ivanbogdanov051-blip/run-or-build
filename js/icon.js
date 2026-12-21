'use strict';
// ---------- the game's icon: two red eyes in a cave mouth ----------
// Drawn in code, so the same picture is the app icon, the tab icon and the loading screen.
// open: 0..1 how open the eyes are (for blinking on the loading screen)
// glow: 0..1 how bright they burn
function drawIcon(size = 256, open = 1, glow = 1, out) {
  const c = out || document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const S = size / 256;
  g.setTransform(S, 0, 0, S, 0, 0);
  g.clearRect(0, 0, 256, 256);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // rounded tile of rock
  const tile = new Path2D();
  tile.roundRect ? tile.roundRect(0, 0, 256, 256, 56) : tile.rect(0, 0, 256, 256);
  g.save();
  g.clip(tile);
  const rock = g.createLinearGradient(0, 0, 0, 256);
  rock.addColorStop(0, '#4a4038'); rock.addColorStop(0.55, '#2b241f'); rock.addColorStop(1, '#16120f');
  g.fillStyle = rock; g.fillRect(0, 0, 256, 256);
  // grit and pebbles
  for (let i = 0; i < 260; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 0.6 + rnd() * 2.4, l = rnd();
    g.fillStyle = l < 0.5 ? `rgba(10,8,6,${0.25 + rnd() * 0.3})` : `rgba(150,130,110,${0.08 + rnd() * 0.12})`;
    g.beginPath(); g.ellipse(x, y, r * 1.3, r, rnd() * 3, 0, Math.PI * 2); g.fill();
  }
  // cracks
  g.strokeStyle = 'rgba(8,6,5,0.55)'; g.lineWidth = 1.6; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    let x = rnd() * 256, y = rnd() * 90;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 30; y += 8 + rnd() * 14; g.lineTo(x, y); }
    g.stroke();
  }

  // the cave mouth: a ragged arch going down into black
  const mouth = new Path2D();
  mouth.moveTo(30, 256);
  mouth.bezierCurveTo(22, 190, 36, 118, 74, 92);
  mouth.lineTo(84, 96); mouth.lineTo(96, 80); mouth.lineTo(108, 86);
  mouth.bezierCurveTo(122, 70, 140, 70, 152, 84);
  mouth.lineTo(164, 80); mouth.lineTo(176, 94); mouth.lineTo(186, 92);
  mouth.bezierCurveTo(222, 120, 236, 190, 228, 256);
  mouth.closePath();
  // lit rim
  g.save(); g.translate(0, -5);
  g.fillStyle = 'rgba(120,100,82,0.55)'; g.fill(mouth);
  g.restore();
  const dark = g.createRadialGradient(128, 160, 10, 128, 170, 130);
  dark.addColorStop(0, '#000'); dark.addColorStop(0.65, '#050302'); dark.addColorStop(1, '#1a1410');
  g.fillStyle = dark; g.fill(mouth);
  // stalactites hanging into the mouth
  g.fillStyle = '#2a231e';
  for (const [x, w, h] of [[70, 9, 30], [92, 7, 22], [112, 10, 40], [138, 6, 18], [158, 11, 34], [182, 8, 24]]) {
    g.beginPath(); g.moveTo(x - w, 84 + (x % 3) * 3); g.quadraticCurveTo(x - w * 0.2, 84 + h * 0.6, x, 84 + h); g.quadraticCurveTo(x + w * 0.2, 84 + h * 0.6, x + w, 84 + (x % 5) * 2); g.fill();
  }

  // red light spilling onto the cave floor
  const spill = g.createRadialGradient(128, 168, 4, 128, 168, 80);
  spill.addColorStop(0, `rgba(170,10,4,${0.32 * glow})`); spill.addColorStop(1, 'rgba(120,0,0,0)');
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = spill; g.fillRect(0, 60, 256, 196);

  // the eyes: slanted, too far apart, burning
  for (const s of [-1, 1]) {
    const ex = 128 + s * 27, ey = 160;
    const halo = g.createRadialGradient(ex, ey, 0, ex, ey, 46);
    halo.addColorStop(0, `rgba(255,40,10,${0.75 * glow})`); halo.addColorStop(0.35, `rgba(200,0,0,${0.3 * glow})`); halo.addColorStop(1, 'rgba(150,0,0,0)');
    g.fillStyle = halo; g.beginPath(); g.arc(ex, ey, 46, 0, Math.PI * 2); g.fill();
    if (open > 0.02) {
      g.save(); g.translate(ex, ey); g.rotate(s * 0.32); g.scale(1, open);
      g.fillStyle = `rgba(255,30,10,${glow})`;
      g.beginPath(); g.ellipse(0, 0, 15, 7.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = `rgba(255,170,110,${glow})`;
      g.beginPath(); g.ellipse(0, 0, 7, 3.4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,245,220,0.9)';
      g.beginPath(); g.ellipse(s * 1.5, 0, 2.6, 1.6, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  }
  g.globalCompositeOperation = 'source-over';
  // a soft dark edge
  const vig = g.createRadialGradient(128, 128, 90, 128, 128, 190);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = vig; g.fillRect(0, 0, 256, 256);
  g.restore();
  return c;
}
/*arena-strip*/function iconPNG(size = 256) { return drawIcon(size).toDataURL('image/png'); }/*/arena-strip*/ // the tab and app icon (not in the Arena build)

// ---------- loading screen ----------
const Loader = {
  el: null, bar: null, label: null, pct: null, done: 0, total: 1, t0: performance.now(), raf: 0,
  start(total) {
    this.el = document.getElementById('loader');
    this.bar = document.getElementById('loadFill');
    this.label = document.getElementById('loadText');
    this.pct = document.getElementById('loadPct');
    this.total = total;
    // the tab gets the icon too
    /*arena-strip*/try {
      const link = document.createElement('link');
      link.rel = 'icon'; link.href = iconPNG(64);
      document.head.appendChild(link);
    } catch (_) {}/*/arena-strip*/
    const cv = document.getElementById('loadIcon');
    const anim = () => {
      const t = (performance.now() - this.t0) / 1000;
      const blink = (t % 3.4) > 3.25 ? Math.abs(Math.sin(((t % 3.4) - 3.25) / 0.15 * Math.PI)) : 1;
      const k = 1 - blink;
      drawIcon(cv.width, 1 - k * 0.95, 0.75 + Math.sin(t * 2.2) * 0.15 + Math.random() * 0.06, cv);
      this.raf = requestAnimationFrame(anim);
    };
    if (cv) anim();
  },
  // one real step of the work finished
  step(text) {
    this.done++;
    const f = Math.min(1, this.done / this.total);
    if (this.bar) this.bar.style.width = (f * 100).toFixed(1) + '%';
    if (this.pct) this.pct.textContent = Math.round(f * 100) + '%';
    if (this.label && text) this.label.textContent = text;
  },
  // let the browser draw the bar before the next heavy step
  paint() { return new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); },
  finish() {
    if (!this.el) return;
    this.step('');
    this.el.classList.add('gone');
    setTimeout(() => { cancelAnimationFrame(this.raf); this.el.remove(); }, 900);
  },
};
