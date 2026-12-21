'use strict';
// ---------- the cave: tiles, generation, raycasting, collision, pathfinding ----------
class World {
  constructor(w, h) {
    this.w = w; this.h = h;
    const N = w * h;
    this.t = new Uint8Array(N);
    this.hp = new Float32Array(N);
    this.maxhp = new Float32Array(N);
    this.v = new Uint8Array(N);          // texture variant
    this.explored = new Uint8Array(N);
    this.rf = new Uint8Array(N);         // how many times a wall was reinforced with a wrench
    this.version = 0;                    // bumps on any tile change (lights re-cast)
    this.onChange = null;
    for (let i = 0; i < N; i++) this.v[i] = (Math.random() * VARIANTS) | 0;
  }
  inb(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.t[y * this.w + x] : T.BEDROCK; }
  solid(x, y) { return TD[this.get(x, y)].solid; }
  opaque(x, y) { const d = TD[this.get(x, y)]; return d.solid && !d.clear; }
  setTile(x, y, t, hpMult = 1) {
    if (!this.inb(x, y)) return;
    const i = y * this.w + x;
    this.t[i] = t;
    this.hp[i] = this.maxhp[i] = (TD[t].hp || 0) * hpMult;
    this.rf[i] = 0;
    this.version++;
    if (this.onChange) this.onChange(x, y, i);
  }
  tileAt(px, py) { return this.get(Math.floor(px / TILE), Math.floor(py / TILE)); }

  // Grid DDA ray. Returns distance to the first opaque tile (or, with solidStops, the first solid one) or maxD.
  castRay(x, y, dx, dy, maxD, mark, solidStops = false) {
    let mx = Math.floor(x / TILE), my = Math.floor(y / TILE);
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
    const tdx = dx !== 0 ? Math.abs(TILE / dx) : Infinity, tdy = dy !== 0 ? Math.abs(TILE / dy) : Infinity;
    let tmx = dx > 0 ? ((mx + 1) * TILE - x) / dx : dx < 0 ? (x - mx * TILE) / -dx : Infinity;
    let tmy = dy > 0 ? ((my + 1) * TILE - y) / dy : dy < 0 ? (y - my * TILE) / -dy : Infinity;
    if (mark) mark(mx, my);
    let t = 0;
    for (let guard = 0; guard < 200; guard++) {
      if (tmx < tmy) { mx += sx; t = tmx; tmx += tdx; } else { my += sy; t = tmy; tmy += tdy; }
      if (t >= maxD) return maxD;
      if (mark) mark(mx, my);
      if (solidStops ? this.solid(mx, my) : this.opaque(mx, my)) return t;
    }
    return maxD;
  }
  los(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay);
    if (d < 1) return true;
    return this.castRay(ax, ay, (bx - ax) / d, (by - ay) / d, d) >= d - 0.5;
  }
  // like los, but see-through walls block it too: "could something walk this line?"
  passable(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay);
    if (d < 1) return true;
    return this.castRay(ax, ay, (bx - ax) / d, (by - ay) / d, d, null, true) >= d - 0.5;
  }

  // Circle vs tile grid. Pushes the circle out of solid tiles; slides around corners.
  // Something with passDoors (the player) walks through doors.
  moveCircle(e, dx, dy) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (e.r * 0.7)));
    let hit = false;
    for (let s = 0; s < steps; s++) {
      e.x += dx / steps; e.y += dy / steps;
      if (this.resolve(e)) hit = true;
    }
    return hit;
  }
  resolve(e) {
    const r = e.r;
    let hit = false;
    for (let it = 0; it < 3; it++) {
      let moved = false;
      const x0 = Math.floor((e.x - r) / TILE), x1 = Math.floor((e.x + r) / TILE);
      const y0 = Math.floor((e.y - r) / TILE), y1 = Math.floor((e.y + r) / TILE);
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        const td = TD[this.get(tx, ty)];
        if (!td.solid || (td.door && e.passDoors)) continue;
        const rx = tx * TILE, ry = ty * TILE;
        const cx = clamp(e.x, rx, rx + TILE), cy = clamp(e.y, ry, ry + TILE);
        let ddx = e.x - cx, ddy = e.y - cy;
        const d2 = ddx * ddx + ddy * ddy;
        if (d2 >= r * r) continue;
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2), push = r - d;
          e.x += (ddx / d) * push; e.y += (ddy / d) * push;
        } else {
          // centre inside the tile: push out the shortest way
          const l = e.x - rx, rt = rx + TILE - e.x, u = e.y - ry, dn = ry + TILE - e.y;
          const m = Math.min(l, rt, u, dn);
          if (m === l) e.x = rx - r; else if (m === rt) e.x = rx + TILE + r; else if (m === u) e.y = ry - r; else e.y = ry + TILE + r;
        }
        moved = hit = true;
      }
      if (!moved) break;
    }
    return hit;
  }
  circleHitsTile(cx, cy, r, tx, ty) {
    const rx = tx * TILE, ry = ty * TILE;
    const px = clamp(cx, rx, rx + TILE), py = clamp(cy, ry, ry + TILE);
    return (cx - px) ** 2 + (cy - py) ** 2 < r * r;
  }
}

// Pathfinder: a "flow field" of the cost to reach a target from each tile. Walls cost the time it takes to smash them,
// so the monster weighs tunnelling straight through rock against walking round by the corridors.
// Given a seeker tile (stopAt) it runs as A*, searching from the target toward the seeker, and stops soon after
// reaching it, so only the tiles around the best route are settled.
class FlowField {
  constructor(world) {
    this.world = world;
    const N = world.w * world.h;
    this.cost = new Float64Array(N);
    this.done = new Uint8Array(N);
    this.hi = new Int32Array(N * 8);
    this.hc = new Float64Array(N * 8);
    this.target = -1;
  }
  // maxCost: stop once everything that close is settled (further tiles stay Infinity)
  compute(tx, ty, tileCost, stopAt = -1, maxCost = Infinity) {
    const w = this.world, W = w.w, H = w.h, cost = this.cost, hi = this.hi, hc = this.hc;
    cost.fill(Infinity);
    const done = this.done; done.fill(0);
    let n = 0;
    const push = (i, c) => {
      let k = n++;
      while (k > 0) { const p = (k - 1) >> 1; if (hc[p] <= c) break; hi[k] = hi[p]; hc[k] = hc[p]; k = p; }
      hi[k] = i; hc[k] = c;
    };
    const pop = () => {
      const top = hi[0];
      n--;
      if (n > 0) {
        const li = hi[n], lc = hc[n];
        let k = 0;
        for (;;) {
          let c = 2 * k + 1;
          if (c >= n) break;
          if (c + 1 < n && hc[c + 1] < hc[c]) c++;
          if (hc[c] >= lc) break;
          hi[k] = hi[c]; hc[k] = hc[c]; k = c;
        }
        hi[k] = li; hc[k] = lc;
      }
      return top;
    };
    tx = clamp(tx, 0, W - 1); ty = clamp(ty, 0, H - 1);
    const start = ty * W + tx;
    this.target = start;
    // octile distance to the seeker: never more than the true cost, since every step costs at least 1 per tile
    const gx = stopAt >= 0 ? stopAt % W : 0, gy = stopAt >= 0 ? (stopAt / W) | 0 : 0;
    const h = stopAt < 0 ? () => 0 : (i) => {
      const ax = Math.abs(i % W - gx), ay = Math.abs(((i / W) | 0) - gy);
      return ax > ay ? ax + 0.4142 * ay : ay + 0.4142 * ax;
    };
    cost[start] = 0; push(start, h(start));
    const tt = w.t;
    let limit = Infinity;
    this.settled = 0;
    while (n > 0) {
      const f0 = hc[0];
      if (f0 > limit || f0 > maxCost) break;
      const i = pop();
      if (done[i]) continue;
      const c0 = cost[i];
      if (f0 > c0 + h(i) + 1e-9) continue; // stale heap entry
      done[i] = 1; this.settled++;
      if (i === stopAt) limit = f0 + 30; // settle the seeker's neighbours too
      const step = tileCost(i);           // cost of stepping INTO tile i
      if (step === Infinity) continue;
      const x = i % W, y = (i / W) | 0;
      const iSolid = TD[tt[i]].solid;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        let m = 1;
        if (dx && dy) {
          if (iSolid || TD[tt[j]].solid || TD[tt[y * W + nx]].solid || TD[tt[ny * W + x]].solid) continue;
          m = 1.4142;
        }
        const nc = c0 + step * m;
        if (nc < cost[j]) { cost[j] = nc; if (n < hi.length) push(j, nc + h(j)); }
      }
    }
  }
}

// ---------- cave generation ----------
function generateCave(seed, size = CAVE_SIZE) {
  const rng = makeRng(seed), nz = makeNoise(rng);
  const W = size, H = size, w = new World(W, H);
  const AREA = (W * H) / (150 * 150); // counts below were tuned for a 150x150 cave
  w.t.fill(T.STONE);
  const M = 4;
  const setF = (x, y) => { if (x >= M && y >= M && x < W - M && y < H - M) w.t[y * W + x] = T.FLOOR; };
  const isF = (x, y) => w.t[y * W + x] === T.FLOOR;

  // caverns
  const rooms = [];
  for (let tries = 0; rooms.length < Math.round(30 * AREA) && tries < 6000 * AREA; tries++) {
    const r = rng() < 0.16 ? 6 + rng() * 4 : 2.8 + rng() * 3.4;
    const x = 9 + r + rng() * (W - 18 - 2 * r), y = 9 + r + rng() * (H - 18 - 2 * r);
    if (rooms.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 10)) continue;
    rooms.push({ x, y, r });
  }
  for (const rm of rooms) {
    const R = Math.ceil(rm.r * 1.6) + 1;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const gx = Math.round(rm.x + dx), gy = Math.round(rm.y + dy);
      const n = nz.fbm(gx * 0.17, gy * 0.17, 3);
      if (Math.hypot(dx, dy) < rm.r * (0.6 + 0.8 * n)) setF(gx, gy);
    }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) setF(Math.round(rm.x) + dx, Math.round(rm.y) + dy);
  }
  // ragged cavern edges and the odd rock pillar to hide behind
  for (const rm of rooms) {
    const R = Math.ceil(rm.r * 1.5) + 2;
    for (let pass = 0; pass < 2; pass++) {
      const add = [];
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const gx = Math.round(rm.x + dx), gy = Math.round(rm.y + dy);
        if (gx < M + 1 || gy < M + 1 || gx >= W - M - 1 || gy >= H - M - 1 || isF(gx, gy)) continue;
        let c = 0;
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (isF(gx + ox, gy + oy)) c++;
        if (c >= 4 && rng() < 0.5) add.push([gx, gy]);
      }
      for (const [gx, gy] of add) setF(gx, gy);
    }
    if (rm.r > 3.5) for (let k = 0; k < Math.floor(rm.r / 1.6); k++) {
      const a = rng() * TAU, d = 1.8 + rng() * rm.r * 0.8;
      const gx = Math.round(rm.x + Math.cos(a) * d), gy = Math.round(rm.y + Math.sin(a) * d);
      let open = true;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (!isF(gx + ox, gy + oy)) open = false;
      if (open) w.t[gy * W + gx] = T.STONE;
    }
  }

  // long winding corridors: minimum spanning tree + extra loops
  const edges = [], inTree = new Set([0]);
  while (inTree.size < rooms.length) {
    let best = null, bd = Infinity;
    for (const a of inTree) for (let b = 0; b < rooms.length; b++) {
      if (inTree.has(b)) continue;
      const d = Math.hypot(rooms[a].x - rooms[b].x, rooms[a].y - rooms[b].y);
      if (d < bd) { bd = d; best = [a, b]; }
    }
    edges.push(best); inTree.add(best[1]);
  }
  for (let a = 0; a < rooms.length; a++) {
    if (rng() > 0.45) continue;
    const near = rooms.map((r, i) => [i, Math.hypot(r.x - rooms[a].x, r.y - rooms[a].y)]).filter((e) => e[0] !== a).sort((p, q) => p[1] - q[1]).slice(0, 4);
    const b = near[Math.floor(rng() * near.length)][0];
    if (!edges.some((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a))) edges.push([a, b]);
  }
  const walk = (p, q, wide) => {
    let x = Math.round(p.x), y = Math.round(p.y);
    const tx = Math.round(q.x), ty = Math.round(q.y);
    let run = 0, axisX = true;
    for (let s = 0; s < 3000 && (x !== tx || y !== ty); s++) {
      const dx = tx - x, dy = ty - y;
      if (run <= 0 || (axisX && dx === 0) || (!axisX && dy === 0)) {
        axisX = dx === 0 ? false : dy === 0 ? true : rng() < Math.abs(dx) / (Math.abs(dx) + Math.abs(dy));
        run = 2 + Math.floor(rng() * 8);
      }
      if (rng() < 0.06) { // small jog sideways
        const j = rng() < 0.5 ? 1 : -1, len = 1 + Math.floor(rng() * 2);
        for (let k = 0; k < len; k++) { if (axisX) y = clamp(y + j, M, H - M - 1); else x = clamp(x + j, M, W - M - 1); setF(x, y); if (wide) setF(x + 1, y + 1); }
      }
      if (axisX) x += Math.sign(dx); else y += Math.sign(dy);
      run--;
      setF(x, y);
      if (wide) { setF(x + 1, y); setF(x, y + 1); setF(x + 1, y + 1); }
    }
  };
  for (const [a, b] of edges) {
    const A = rooms[a], B = rooms[b], len = Math.hypot(B.x - A.x, B.y - A.y);
    const pts = [A];
    const nWay = len > 22 ? 2 : 1;
    for (let k = 1; k <= nWay; k++) {
      const t = k / (nWay + 1), off = (rng() - 0.5) * len * 0.7;
      pts.push({ x: clamp(A.x + (B.x - A.x) * t + (-(B.y - A.y) / len) * off, M + 2, W - M - 3), y: clamp(A.y + (B.y - A.y) * t + ((B.x - A.x) / len) * off, M + 2, H - M - 3) });
    }
    pts.push(B);
    const wide = rng() < 0.22;
    for (let k = 0; k < pts.length - 1; k++) walk(pts[k], pts[k + 1], wide);
  }

  // dead-end side tunnels
  const deadEnds = [];
  const floors = () => { const f = []; for (let y = M; y < H - M; y++) for (let x = M; x < W - M; x++) if (isF(x, y)) f.push([x, y]); return f; };
  let fl = floors();
  for (let k = 0; k < Math.round(28 * AREA); k++) {
    let [x, y] = fl[Math.floor(rng() * fl.length)];
    let dir = Math.floor(rng() * 4);
    const len = 8 + Math.floor(rng() * 20);
    let carved = 0;
    for (let s = 0; s < len; s++) {
      if (rng() < 0.18) dir = (dir + (rng() < 0.5 ? 1 : 3)) % 4;
      const nx = x + [1, 0, -1, 0][dir], ny = y + [0, 1, 0, -1][dir];
      if (nx < M + 1 || ny < M + 1 || nx >= W - M - 1 || ny >= H - M - 1) break;
      x = nx; y = ny;
      if (!isF(x, y)) carved++;
      setF(x, y);
    }
    if (carved > 5) {
      deadEnds.push({ x, y });
      if (rng() < 0.4) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (rng() < 0.75) setF(x + dx, y + dy);
    }
  }

  // spawn = room nearest the centre
  rooms.sort((a, b) => Math.hypot(a.x - W / 2, a.y - H / 2) - Math.hypot(b.x - W / 2, b.y - H / 2));
  const sp = rooms[0];
  const spx = Math.round(sp.x), spy = Math.round(sp.y);
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) setF(spx + dx, spy + dy);

  // rock types
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) { w.t[i] = T.BEDROCK; continue; }
    if (w.t[i] === T.FLOOR) continue;
    const n = nz.fbm(x * 0.06 + 100, y * 0.06, 3);
    let t = n < 0.4 ? T.DIRT : n > 0.6 ? T.GRANITE : T.STONE;
    const dSp = Math.hypot(x - spx, y - spy);
    if (dSp > 8 && nz.fbm(x * 0.15 + 900, y * 0.15 + 200, 2) > 0.72 && rng() < 0.65) t = T.COAL;
    if (dSp > 10 && nz.fbm(x * 0.17 + 2100, y * 0.17 + 1300, 2) > 0.72 && rng() < 0.6) t = T.COPPER;
    if (dSp > 12 && nz.fbm(x * 0.16 + 300, y * 0.16 + 300, 2) > 0.7 && rng() < 0.6) t = T.IRON;
    if (dSp > 45 && nz.fbm(x * 0.19 + 2700, y * 0.19 + 400, 2) > 0.75 && rng() < 0.55) t = T.AMBER;
    if (dSp > 38 && nz.fbm(x * 0.2 + 1200, y * 0.2 + 700, 2) > 0.74 && rng() < 0.55) t = T.GOLD;
    if (dSp > 30 && nz.fbm(x * 0.13 + 600, y * 0.13 + 50, 2) > 0.7 && rng() < 0.7) t = T.CRYSTAL;
    if (dSp > 65 && n > 0.52 && nz.fbm(x * 0.11 + 1500, y * 0.11 + 900, 2) > 0.66 && rng() < 0.75) t = T.OBSIDIAN;
    w.t[i] = t;
  }

  // shallow pools
  for (const rm of rooms) {
    if (rm === sp || rm.r < 3.8 || rng() > 0.45) continue;
    const cx = rm.x + (rng() - 0.5) * rm.r * 0.6, cy = rm.y + (rng() - 0.5) * rm.r * 0.6, pr = rm.r * (0.35 + rng() * 0.2);
    for (let dy = -Math.ceil(pr) - 1; dy <= pr + 1; dy++) for (let dx = -Math.ceil(pr) - 1; dx <= pr + 1; dx++) {
      const gx = Math.round(cx + dx), gy = Math.round(cy + dy);
      if (Math.hypot(dx, dy) < pr * (0.8 + 0.4 * nz.n(gx * 0.5, gy * 0.5)) && w.t[gy * W + gx] === T.FLOOR) w.t[gy * W + gx] = T.WATER;
    }
  }
  // old mine timber along corridors
  const natural = (x, y) => { const t = w.get(x, y); return t === T.DIRT || t === T.STONE || t === T.GRANITE; };
  for (let y = M; y < H - M; y++) for (let x = M; x < W - M; x++) {
    if (!isF(x, y) || rng() > 0.05) continue;
    if (isF(x - 1, y) && isF(x + 1, y) && natural(x, y - 1) && natural(x, y + 1)) { w.t[(y - 1) * W + x] = T.TIMBER; w.t[(y + 1) * W + x] = T.TIMBER; }
    else if (isF(x, y - 1) && isF(x, y + 1) && natural(x - 1, y) && natural(x + 1, y)) { w.t[y * W + x - 1] = T.TIMBER; w.t[y * W + x + 1] = T.TIMBER; }
  }
  // crates in caverns and dead ends (never in corridors, so they never block the way)
  const openAround = (x, y) => { let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (w.t[(y + dy) * W + x + dx] === T.FLOOR) c++; return c; };
  for (const rm of rooms) {
    if (rm === sp) continue;
    const n = Math.floor(rng() * 3);
    for (let k = 0, tries = 0; k < n && tries < 30; tries++) {
      const a = rng() * TAU, d = rng() * rm.r;
      const x = Math.round(rm.x + Math.cos(a) * d), y = Math.round(rm.y + Math.sin(a) * d);
      if (w.t[y * W + x] === T.FLOOR && openAround(x, y) === 9) { w.t[y * W + x] = T.CRATE; k++; }
    }
  }

  // finalize hp
  for (let i = 0; i < W * H; i++) w.hp[i] = w.maxhp[i] = TD[w.t[i]].hp || 0;

  // walking distance from spawn, used to place better loot further away
  const bfs = new Int32Array(W * H).fill(-1);
  const q = [spy * W + spx]; bfs[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const j = (y + dy) * W + x + dx;
      if (bfs[j] < 0 && !TD[w.t[j]].solid) { bfs[j] = bfs[i] + 1; q.push(j); }
    }
  }
  const nearestOpen = (x, y) => {
    x = Math.round(x); y = Math.round(y);
    for (let r = 0; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const j = (y + dy) * W + x + dx;
      if (w.inb(x + dx, y + dy) && w.t[j] === T.FLOOR && bfs[j] >= 0) return { x: x + dx, y: y + dy, d: bfs[j] };
    }
    return null;
  };
  const roomInfo = rooms.map((r) => { const o = nearestOpen(r.x, r.y); return o ? { ...r, cx: o.x, cy: o.y, d: o.d } : null; }).filter(Boolean);
  roomInfo.sort((a, b) => a.d - b.d);
  const dead = deadEnds.map((e) => { const j = e.y * W + e.x; return bfs[j] >= 0 ? { ...e, d: bfs[j] } : null; }).filter(Boolean);
  const open = [];
  for (let i = 0; i < W * H; i++) if (bfs[i] >= 0 && w.t[i] === T.FLOOR) open.push(i);

  // the cave man's camp: a cavern about a minute's walk from the start, cleared into a round open space
  let camp = null, cbest = Infinity;
  for (const r of roomInfo) {
    if (r.d < 30 || r.cx < 14 || r.cy < 14 || r.cx > W - 14 || r.cy > H - 14) continue;
    const s = Math.abs(r.d - 55) - r.r * 2;
    if (s < cbest) { cbest = s; camp = r; }
  }
  if (camp) {
    camp.camp = true;
    const R = CAMP.r + 0.6;
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
      const x = camp.cx + dx, y = camp.cy + dy, j = y * W + x;
      if (Math.hypot(dx, dy) >= R || x < M || y < M || x >= W - M || y >= H - M) continue;
      w.t[j] = T.FLOOR; w.hp[j] = w.maxhp[j] = 0;
      if (bfs[j] < 0) bfs[j] = camp.d + Math.round(Math.hypot(dx, dy));
    }
    camp = { x: camp.cx, y: camp.cy, d: camp.d };
  }
  return { world: w, spawn: { x: spx, y: spy }, rooms: roomInfo, deadEnds: dead, bfs, open, rng, camp };
}
