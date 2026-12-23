// Road geometry from OpenStreetMap centrelines + public elevation tiles. No three.js here,
// so the same code runs headless in tools/validate.mjs.
import { look } from './looks.js';
export class Track {
  constructor(j) {
    this.name = j.name; this.closed = j.closed; this.width = j.width; this.base = j.base; this.names = j.names; const lk = this.look = look(j.name); this.circuit = !!lk.circuit; this.bridges = j.bridges ?? []; this.trees = j.trees ?? []; this.walls = j.walls ?? []; this.tone = j.tone; this.spans = j.spans ?? []; this.sea = j.sea; if (lk.wall) this.wall = lk.wall;
    const n = this.n = j.x.length; this.step = j.step; this.length = this.closed ? n * j.step : (n - 1) * j.step;
    this.x = Float32Array.from(j.x, v => v / 20); this.z = Float32Array.from(j.z, v => v / 20); this.y = Float32Array.from(j.y, v => v / 50);
    // the source grid is quantised; a few light passes remove the ripple without cutting corners
    const smooth = (a, passes, w) => { for (let q = 0; q < passes; q++) { const b = a.slice(); for (let i = (this.closed ? 0 : 2); i < n - (this.closed ? 0 : 2); i++) a[i] = b[i] + w * (-b[this.wrap(i - 2)] + 4 * b[this.wrap(i - 1)] - 6 * b[i] + 4 * b[this.wrap(i + 1)] - b[this.wrap(i + 2)]) / 16; } };
    if (this.closed && !lk.real) { // the elevation tiles leave a small step where the lap joins: spread it over the last 1.2 km
      const gap = this.y[0] - this.y[n - 1] + (this.y[0] - this.y[1]) * 0.5, w = Math.min(n - 1, 300); for (let q = 0; q <= w; q++) { const e = q / w; this.y[n - 1 - w + q] += gap * e * e * (3 - 2 * e); }
    }
    smooth(this.x, 10, 0.9); smooth(this.z, 10, 0.9); smooth(this.y, 40, 0.9);
    let L = 0; for (let i = 0; i < n - (this.closed ? 0 : 1); i++) { const k = this.wrap(i + 1); L += Math.hypot(this.x[k] - this.x[i], this.z[k] - this.z[i]); }
    this.length = L; this.step = L / (this.closed ? n : n - 1);
    this.h = new Float32Array(n); this.k = new Float32Array(n); this.bank = new Float32Array(n); this.g = new Float32Array(n); this.kv = new Float32Array(n);
    const raw = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = this.wrap(i - 1), b = this.wrap(i + 1);
      this.h[i] = Math.atan2(this.x[b] - this.x[a], this.z[b] - this.z[a]);
      const d = Math.max(1e-3, Math.hypot(this.x[b] - this.x[a], this.z[b] - this.z[a])); this.g[i] = (this.y[b] - this.y[a]) / d;
    }
    for (let i = 0; i < n; i++) {
      const a = this.wrap(i - 1), b = this.wrap(i + 1); let dh = this.h[b] - this.h[a];
      while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
      raw[i] = dh / (2 * this.step); this.kv[i] = (this.g[b] - this.g[a]) / (2 * this.step);
    }
    for (let i = 0; i < n; i++) { let s = 0; for (let k = -2; k <= 2; k++) s += raw[this.wrap(i + k)]; this.k[i] = s / 5; }
    // superelevation: public roads up to ~7 %, the circuits less, the Karussell bowl much more
    const [kb, mx] = lk.bank ?? [3.2, 0.07];
    for (let i = 0; i < n; i++) { let s = 0; for (let k = -4; k <= 4; k++) s += raw[this.wrap(i + k)]; this.bank[i] = Math.max(-mx, Math.min(mx, s / 9 * kb)); }
    this.bowls = [];
    if (this.name === 'ring') /* slope of the inner slabs: a good 30 degrees in the first (docs/research/tracks.md). No figure found for the second */ for (const [nm, deg] of [['Karussell', 0.58], ['Mini-Karussell', 0.20]]) {
      const e = this.names.find(q => q[1] === nm); if (!e) continue;
      let best = 0, bi = 0; const i0 = Math.round(e[0] / this.step);
      for (let i = i0 - 20; i < i0 + 90; i++) { const q = this.wrap(i); if (Math.abs(this.k[q]) > best) { best = Math.abs(this.k[q]); bi = q; } }
      this.bowls.push({ s: bi * this.step, half: nm === 'Karussell' ? 94 : 45, ramp: nm === 'Karussell' ? 54 : 34 /* metres over which it deepens and runs out */, slope: deg, side: Math.sign(this.k[bi]) });
    }
    this.terrain = j.terrain; if (this.terrain) this.terrain.h = Float32Array.from(j.terrain.h, v => v / 4);
    // spatial hash of centreline points
    this.cell = 40; this.hash = new Map();
    for (let i = 0; i < n; i++) { const k = this.key(this.x[i], this.z[i]); let a = this.hash.get(k); if (!a) this.hash.set(k, a = []); a.push(i); }
    if (lk.real) this.reach();
    // bridges. sp: 0 on land to 1 well out on the span, where the ground is left where it is. ap: metres to the nearest span, since the shoulder narrows to the parapet
    if (this.spans.length) { this.sp = new Float32Array(n); this.ap = new Float32Array(n).fill(1e3); for (let i = 0; i < n; i++) for (const [a, b] of this.spans) { const s = i * this.step; this.sp[i] = Math.max(this.sp[i], Math.min(1, Math.min(s - a, b - s) / 12)); this.ap[i] = Math.min(this.ap[i], Math.max(0, a - s, s - b)); } }
  }
  // distance from the centreline to the mapped wall on each side, for every point of the lap. 60 where the map has none.
  reach() {
    const n = this.n, W = this.wl = [new Float32Array(n).fill(60), new Float32Array(n).fill(60)], hw = this.width / 2; // [left, right]
    for (const w of this.walls) for (let k = 1; k + 3 < w.length; k += 2) {
      const ax = w[k], az = w[k + 1], bx = w[k + 2], bz = w[k + 3], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
      for (let q = 0; q <= m; q++) { const x = ax + (bx - ax) * q / m, z = az + (bz - az) * q / m, r = this.nearest(x, z), a = Math.abs(r.d); if (a < hw + .8 || a > 60 || r.dist > a + 3) continue; const L = W[r.d > 0 ? 0 : 1]; for (let e = -1; e <= 1; e++) { const i = this.wrap(r.i + e); if (a < L[i]) L[i] = a; } }
    }
  }
  wallAt(i, left) { if (this.ap && this.ap[this.wrap(i)] < 28) return this.width / 2 + .5 + ((this.wall ?? 4.2) - .5) * this.ap[this.wrap(i)] / 28; return this.wl ? this.wl[left ? 0 : 1][this.wrap(i)] : this.width / 2 + (this.wall ?? 4.2); }
  wrap(i) { const n = this.n; return this.closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i)); }
  wrapS(s) { const L = this.length; return this.closed ? ((s % L) + L) % L : Math.max(0, Math.min(L, s)); }
  key(x, z) { return Math.floor(x / this.cell) * 73856093 ^ Math.floor(z / this.cell) * 19349663; }
  at(s, out = {}) {
    const f = this.wrapS(s) / this.step, i = this.wrap(Math.floor(f)), j = this.wrap(i + 1), t = f - Math.floor(f);
    const m = (a) => a[i] + (a[j] - a[i]) * t;
    const p0 = this.wrap(i - 1), p3 = this.wrap(j + 1), c = a => { const A = a[p0], B = a[i], C = a[j], D = a[p3]; return B + 0.5 * t * (C - A + t * (2 * A - 5 * B + 4 * C - D + t * (3 * (B - C) + D - A))); };
    out.x = c(this.x); out.z = c(this.z); out.y = c(this.y); out.k = m(this.k); out.bank = m(this.bank); out.g = m(this.g); out.kv = m(this.kv);
    let dh = this.h[j] - this.h[i]; if (dh > Math.PI) dh -= 2 * Math.PI; if (dh < -Math.PI) dh += 2 * Math.PI; out.h = this.h[i] + dh * t; out.s = this.wrapS(s);
    return out;
  }
  // world point at arclength s, offset d to the LEFT (+)
  point(s, d, out = {}) { this.at(s, out); const lx = Math.cos(out.h), lz = -Math.sin(out.h); out.y += this.cross(s, d, out.bank); out.x += lx * d; out.z += lz * d; return out; }
  cross(s, d, bank) {
    // positive curvature = left turn; banking drops the inside (left) edge
    return this.bowls.length ? -bank * d - this.dip(s, d) : -bank * d;
  }
  dip(s, d) { // how far a bowl's slabs lie below the road's own slope. Beyond the slabs it stays, so the ground beside them starts at their foot
    let y = 0;
    for (const b of this.bowls) {
      let ds = Math.abs(s - b.s); if (this.closed) ds = Math.min(ds, this.length - ds); if (ds > b.half) continue;
      let e = Math.min(1, (b.half - ds) / b.ramp); e = e * e * (3 - 2 * e); const q = d * b.side - 0.2; if (q > 0) y += e * b.slope * (q < 1 ? q * q / 2 : Math.min(q, 4.4) - 0.5);
    }
    return y;
  }
  nearest(x, z, hint = -1, far = 900) { // far: squared distance past which a hint is dropped and the whole track searched
    let bi = -1, bd = 1e18; const test = i => { const dx = this.x[i] - x, dz = this.z[i] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } };
    if (hint >= 0) { for (let k = -12; k <= 12; k++) test(this.wrap(hint + k)); if (bd > far) { bi = -1; bd = 1e18; } }
    if (bi < 0) {
      const cx = Math.floor(x / this.cell), cz = Math.floor(z / this.cell);
      for (let r = 0; r < 4 && bi < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
        if (r && Math.max(Math.abs(a), Math.abs(b)) < r) continue;
        const l = this.hash.get((cx + a) * 73856093 ^ (cz + b) * 19349663); if (l) l.forEach(test);
      }
      if (bi < 0) for (let i = 0; i < this.n; i += 4) test(i);
    }
    const h = this.h[bi], dx = x - this.x[bi], dz = z - this.z[bi];
    const al = dx * Math.sin(h) + dz * Math.cos(h), d = dx * Math.cos(h) - dz * Math.sin(h);
    return { i: bi, s: this.wrapS(bi * this.step + al), d, dist: Math.sqrt(bd) };
  }
  dem(x, z) {
    const T = this.terrain, u = Math.max(0, Math.min(T.nx - 1.001, (x - T.x0) / T.cell)), v = Math.max(0, Math.min(T.nz - 1.001, (z - T.z0) / T.cell));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = T.h, n = T.nx;
    return (h[j * n + i] * (1 - a) + h[j * n + i + 1] * a) * (1 - b) + (h[(j + 1) * n + i] * (1 - a) + h[(j + 1) * n + i + 1] * a) * b;
  }
  sectionAt(s) { let r = ''; for (const [a, n] of this.names) if (a <= s) r = n; return r; }
}

// Minimum-curvature line inside the road width, then a friction-limited speed profile.
export function raceLine(tr, car, o = {}) {
  const { torqueAt } = o, half = tr.width / 2 - (o.margin ?? 1.15), lane = o.lane, n = tr.n;
  const d = new Float32Array(n), nx = new Float32Array(n), nz = new Float32Array(n);
  for (let i = 0; i < n; i++) { nx[i] = Math.cos(tr.h[i]); nz[i] = -Math.sin(tr.h[i]); }
  const lo = new Float32Array(n).fill(lane ? lane[0] : -half), hi = new Float32Array(n).fill(lane ? lane[1] : half);
  for (const b of tr.bowls) for (let k = -Math.round(b.half / tr.step) + 5; k < b.half / tr.step - 5; k++) { const i = tr.wrap(Math.round(b.s / tr.step) + k); if (b.side > 0) { lo[i] = 1.2; hi[i] = 3.1; } else { hi[i] = -1.2; lo[i] = -3.1; } }
  for (const [stride, it] of [[8, 260], [4, 260], [2, 260], [1, 220]]) for (let q = 0; q < it; q++) for (let i0 = 0; i0 < stride; i0++) for (let i = i0; i < n; i += stride) {
    const a = tr.wrap(i - stride), b = tr.wrap(i + stride); if (a === i || b === i) continue;
    const a2 = tr.wrap(i - 2 * stride), b2 = tr.wrap(i + 2 * stride);
    const px = j => tr.x[j] + nx[j] * d[j], pz = j => tr.z[j] + nz[j] * d[j];
    const tx = (4 * (px(a) + px(b)) - px(a2) - px(b2)) / 6, tz = (4 * (pz(a) + pz(b)) - pz(a2) - pz(b2)) / 6;
    const want = (tx - tr.x[i]) * nx[i] + (tz - tr.z[i]) * nz[i];
    d[i] = Math.max(lo[i], Math.min(hi[i], d[i] + (want - d[i]) * 0.9));
  }
  const X = new Float32Array(n), Z = new Float32Array(n), k = new Float32Array(n), ds = new Float32Array(n);
  for (let i = 0; i < n; i++) { X[i] = tr.x[i] + nx[i] * d[i]; Z[i] = tr.z[i] + nz[i] * d[i]; }
  for (let i = 0; i < n; i++) {
    const a = tr.wrap(i - 2), b = tr.wrap(i + 2), ax = X[i] - X[a], az = Z[i] - Z[a], bx = X[b] - X[i], bz = Z[b] - Z[i];
    const A = Math.hypot(ax, az), B = Math.hypot(bx, bz), C = Math.hypot(X[b] - X[a], Z[b] - Z[a]);
    k[i] = A * B * C > 1e-4 ? 2 * (az * bx - ax * bz) / (A * B * C) : 0; ds[i] = Math.hypot(X[tr.wrap(i + 1)] - X[i], Z[tr.wrap(i + 1)] - Z[i]) || tr.step;
  }
  const ks = k.slice(); for (let i = 0; i < n; i++) ks[i] = (k[tr.wrap(i - 1)] + 2 * k[i] + k[tr.wrap(i + 1)]) / 4;
  const line = { d, k: ks, ds, v: new Float32Array(n) };
  if (car) speedProfile(tr, car, line, torqueAt, o);
  return line;
}
export function speedProfile(tr, car, line, torqueAt, o = {}) {
  const n = tr.n, g = 9.81, rho = 1.2, m = car.mass, use = o.grip ?? 1, cap = o.cap ?? 200, v = line.v, mu = car.mu * use;
  const grip = (i, u) => {
    const dn = 0.5 * rho * (car.clf + car.clr) * u * u / m; let N = g + dn + Math.max(-0.75 * g, Math.min(0.8 * g, tr.kv[i] * u * u));
    let bk = Math.abs(tr.bank[i]) * Math.sign(tr.bank[i] * line.k[i] || 1);
    for (const b of tr.bowls) { let q = Math.abs(i * tr.step - b.s); if (q < b.half - b.ramp) bk = b.slope * 0.8; }
    return Math.max(1, mu * N + bk * g);
  };
  for (let i = 0; i < n; i++) { let u = 60; const K = Math.abs(line.k[i]) + 1e-6; for (let q = 0; q < 12; q++) u = Math.min(cap, 0.5 * u + 0.5 * Math.sqrt(grip(i, u) / K)); v[i] = Math.min(cap, u); }
  const drive = (u) => { let best = 0; for (let q = 0; q < 6; q++) { const G = car.ratios[q] * car.final, r = u / car.Rr * G * 9.549; if (r > car.redline * 0.995) continue; best = Math.max(best, torqueAt(car, Math.max(r, 2200)) * G * car.eff / car.Rr); } return best; };
  const D = u => 0.5 * rho * car.cda * u * u + 0.012 * m * g;
  const laps = tr.closed ? 2 : 1;
  if (!tr.closed) v[0] = Math.min(v[0], o.v0 ?? 12);
  for (let q = 0; q < laps; q++) for (let i = 0; i < (tr.closed ? n : n - 1); i++) {
    const j = tr.wrap(i + 1), u = v[i], a = grip(i, u), lat = Math.min(1, Math.abs(line.k[i]) * u * u / a);
    const trac = a * m * 0.72 * Math.sqrt(1 - lat * lat), ax = (Math.min(drive(u) * (o.power ?? 0.965), trac) - D(u)) / m - g * tr.g[i];
    v[j] = Math.min(v[j], Math.sqrt(Math.max(1, u * u + 2 * ax * line.ds[i])));
  }
  for (let q = 0; q < laps; q++) for (let i = n - 1; i >= (tr.closed ? 0 : 1); i--) {
    const p = tr.wrap(i - 1), u = v[i], a = grip(i, u), lat = Math.min(1, Math.abs(line.k[p]) * u * u / a);
    const bx = Math.min(car.brake * (o.brake ?? 1) + 0.5 * rho * (car.clf + car.clr) * u * u / m, a * 0.95) * Math.sqrt(1 - lat * lat) + D(u) / m + g * tr.g[p];
    v[p] = Math.min(v[p], Math.sqrt(u * u + 2 * Math.max(0.5, bx) * line.ds[p]));
  }
  let T = 0; for (let i = 0; i < n - (tr.closed ? 0 : 1); i++) T += line.ds[i] / Math.max(1, (v[i] + v[tr.wrap(i + 1)]) / 2);
  line.time = T; return line;
}
