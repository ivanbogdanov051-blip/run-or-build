'use strict';
// ---------- particles, floating text and dynamic lighting ----------
class Particles {
  constructor() { this.a = []; this.max = 1500; }
  add(o) {
    if (this.a.length >= this.max) return;
    this.a.push({
      x: o.x, y: o.y, z: o.z || 0, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0,
      g: o.g || 0, drag: o.drag ?? 2, life: o.life || 1, t: 0,
      size: o.size || 2, size2: o.size2 ?? o.size ?? 2, col: o.col || '#888',
      glow: !!o.glow, shape: o.shape || 'c', bounce: o.bounce || 0, alpha: o.alpha ?? 1,
      fadeIn: o.fadeIn || 0, decal: o.decal || null, rot: o.rot || 0, vr: o.vr || 0, solidKill: !!o.solidKill,
    });
  }
  burst(n, f) { for (let i = 0; i < n; i++) this.add(f(i)); }
  update(dt, world, game) {
    const a = this.a;
    for (let i = a.length - 1; i >= 0; i--) {
      const p = a[i];
      p.t += dt;
      if (p.t >= p.life) {
        if (p.decal) game.addDecal(p.decal, p.x, p.y, p.size * 2.2, Math.random() * TAU, 0.8);
        a[i] = a[a.length - 1]; a.pop(); continue;
      }
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy *= k;
      const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
      if ((p.vx || p.vy) && world.solid(Math.floor(nx / TILE), Math.floor(ny / TILE))) {
        if (p.solidKill) { p.t = p.life; continue; }
        if (world.solid(Math.floor(nx / TILE), Math.floor(p.y / TILE))) p.vx *= -0.35; else p.x = nx;
        if (world.solid(Math.floor(p.x / TILE), Math.floor(ny / TILE))) p.vy *= -0.35; else p.y = ny;
      } else { p.x = nx; p.y = ny; }
      if (p.g) {
        p.vz -= p.g * dt; p.z += p.vz * dt;
        if (p.z < 0) {
          p.z = 0;
          if (p.bounce && Math.abs(p.vz) > 25) { p.vz = -p.vz * p.bounce; p.vx *= 0.55; p.vy *= 0.55; }
          else { p.vz = 0; p.vx *= 0.3; p.vy *= 0.3; }
        }
      }
      p.rot += p.vr * dt;
    }
  }
  draw(ctx, glow, view) {
    const a = this.a;
    if (glow) ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < a.length; i++) {
      const p = a[i];
      if (p.glow !== glow) continue;
      if (p.x < view.x0 || p.x > view.x1 || p.y < view.y0 || p.y > view.y1) continue;
      const k = p.t / p.life;
      let al = p.alpha * (1 - k);
      if (p.fadeIn && p.t < p.fadeIn) al *= p.t / p.fadeIn;
      if (al <= 0.01) continue;
      const s = p.size + (p.size2 - p.size) * k;
      const y = p.y - p.z;
      if (p.z > 2 && !glow) { ctx.globalAlpha = al * 0.35; ctx.fillStyle = '#000'; ctx.fillRect(p.x - s / 2, p.y - s / 4, s, s / 2); }
      ctx.globalAlpha = al;
      ctx.fillStyle = p.col;
      switch (p.shape) {
        case 's': ctx.save(); ctx.translate(p.x, y); ctx.rotate(p.rot); ctx.fillRect(-s / 2, -s / 2, s, s * 0.75); ctx.restore(); break;
        case 'l': {
          const sp = Math.hypot(p.vx, p.vy) || 1, L = Math.min(10, sp * 0.03 + 1);
          ctx.strokeStyle = p.col; ctx.lineWidth = s;
          ctx.beginPath(); ctx.moveTo(p.x, y); ctx.lineTo(p.x - (p.vx / sp) * L, y - (p.vy / sp) * L); ctx.stroke();
          break;
        }
        case 'r': ctx.strokeStyle = p.col; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, y, s, 0, TAU); ctx.stroke(); break;
        default:
          if (s < 2.2) ctx.fillRect(p.x - s / 2, y - s / 2, s, s);
          else { ctx.beginPath(); ctx.arc(p.x, y, s / 2, 0, TAU); ctx.fill(); }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}

// Visibility polygon for a light: rays against the tile grid, pushed slightly into walls so wall faces get lit.
function lightPath(world, L, mark) {
  const pts = [];
  const pen = L.pen ?? 12;
  if (L.cone) {
    pts.push(L.x, L.y);
    const a0 = L.dir - L.spread, a1 = L.dir + L.spread, n = L.rays;
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, dx = Math.cos(a), dy = Math.sin(a);
      let d = world.castRay(L.x, L.y, dx, dy, L.r, mark);
      if (d < L.r) d = Math.min(L.r, d + pen);
      pts.push(L.x + dx * d, L.y + dy * d);
    }
  } else {
    const n = L.rays;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, dx = Math.cos(a), dy = Math.sin(a);
      let d = world.castRay(L.x, L.y, dx, dy, L.r, mark);
      if (d < L.r) d = Math.min(L.r, d + pen);
      pts.push(L.x + dx * d, L.y + dy * d);
    }
  }
  const p = new Path2D();
  p.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]);
  p.closePath();
  return p;
}

class Lighting {
  constructor() { this.c = mkCan(2, 2); this.g = this.c.getContext('2d'); this.res = 0.5; }
  resize(W, H) {
    this.res = Math.min(0.5, 760 / Math.max(W, H));
    this.c.width = Math.max(2, Math.ceil(W * this.res));
    this.c.height = Math.max(2, Math.ceil(H * this.res));
  }
  // lights: {x,y,r,i (0..1 strength), path (Path2D or null), col:[r,g,b], ci (colour strength)}
  render(ctx, W, H, cam, lights, dark) {
    const g = this.g, s = this.res, z = cam.z;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = dark;
    g.fillRect(0, 0, this.c.width, this.c.height);
    g.setTransform(z * s, 0, 0, z * s, (W / 2 - cam.x * z) * s, (H / 2 - cam.y * z) * s);
    g.globalCompositeOperation = 'destination-out';
    for (const L of lights) {
      const gr = g.createRadialGradient(L.x, L.y, L.r * (L.inner || 0), L.x, L.y, L.r);
      gr.addColorStop(0, `rgba(0,0,0,${L.i})`);
      gr.addColorStop(0.45, `rgba(0,0,0,${L.i * 0.7})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      if (L.path) g.fill(L.path);
      else { g.beginPath(); g.arc(L.x, L.y, L.r, 0, TAU); g.fill(); }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.c, 0, 0, W, H);
    // coloured bounce light
    ctx.setTransform(z, 0, 0, z, W / 2 - cam.x * z, H / 2 - cam.y * z);
    ctx.globalCompositeOperation = 'lighter';
    for (const L of lights) {
      if (!L.col || !L.ci) continue;
      const [r, gg, b] = L.col;
      const gr = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r * 0.9);
      gr.addColorStop(0, `rgba(${r},${gg},${b},${L.ci})`);
      gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
      ctx.fillStyle = gr;
      if (L.path) ctx.fill(L.path);
      else { ctx.beginPath(); ctx.arc(L.x, L.y, L.r, 0, TAU); ctx.fill(); }
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}

class FloatTexts {
  constructor() { this.a = []; }
  add(x, y, text, col = '#e8dccb') { this.a.push({ x, y, text, col, t: 0, life: 1.4 }); }
  update(dt) { for (let i = this.a.length - 1; i >= 0; i--) { const f = this.a[i]; f.t += dt; f.y -= 18 * dt; if (f.t > f.life) this.a.splice(i, 1); } }
  draw(ctx) {
    ctx.font = 'bold 9px "Trebuchet MS",sans-serif';
    ctx.textAlign = 'center';
    for (const f of this.a) {
      const al = 1 - f.t / f.life;
      ctx.globalAlpha = al;
      ctx.fillStyle = '#000'; ctx.fillText(f.text, f.x + 0.6, f.y + 0.6);
      ctx.fillStyle = f.col; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}
