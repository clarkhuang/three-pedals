// Four-wheel vehicle model: combined-slip tyres, load transfer, aero, turbo lag, clutch and a six-speed.
import { torqueAt } from './specs.js';
const G = 9.81, RHO = 1.2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const MF = r => Math.sin(1.5 * Math.atan(1.73 * r)), MIX = .2; // MIX: side grip the driven tyres give up while they also pull or brake hard, beyond the friction circle. Set by eye, and only where a slide is wanted (stability Sport or Off, or Power Drift): without it nothing but first gear could move the tail, and with it everywhere Easy's bends run wide

export class Car {
  constructor(spec, track) {
    this.c = spec; this.tr = track; this.a = spec.wb * (1 - spec.wdf); this.b = spec.wb * spec.wdf;
    this.x = this.z = this.yaw = 0; this.u = this.v = this.r = 0; this.y = 0; this.vy = 0;
    this.w = [0, 0, 0, 0]; this.spin = [0, 0, 0, 0]; this.load = [0, 0, 0, 0]; this.slip = [0, 0, 0, 0]; this.alpha = [0, 0, 0, 0];
    this.gear = 1; this.rpm = spec.idle; this.clutch = 1; this.shiftT = 0; this.shiftTo = 1; this.boost = 0; this.thr = 0; this.brk = 0; this.steer = 0; this.rs = 0;
    this.roll = this.pitch = this.vroll = this.vpitch = 0; this.ax = this.ay = 0; this.lim = 0; this.hint = -1; this.s = 0; this.d = 0; this.off = false;
    this.auto = true; this.psm = 1; this.slide = 0; /* the angle Power Drift asks for: Easy sets it */ this.air = 0; this.torque = 0; this.hit = 0; this.lap = 0; this.dist = 0; this.pitchG = 0; this.bankG = 0; this.shiftN = 0; this.blip = 0; this.rev = false; this.held = 0;
  }
  place(s, d = 0, v = 0) {
    const p = this.tr.point(s, d); this.x = p.x; this.z = p.z; this.ok = null; this.y = p.y; this.yaw = p.h; this.slide = 0; this.u = v; this.v = this.r = this.vy = 0; this.hint = -1; this.dist = s; this.s = s; this.d = d; this.lap = 0;
    this.rev = false; this.held = 0; this.w = [v / this.c.Rf, v / this.c.Rf, v / this.c.Rr, v / this.c.Rr]; this.gear = 1; this.shiftT = 0; this.clutch = 1;
    while (this.gear < 6 && this.rpmFor(this.gear, v) > this.c.redline * 0.72) this.gear++;
    this.shiftTo = this.gear; this.rpm = Math.max(this.c.idle, this.rpmFor(this.gear, v)); this.roll = this.pitch = this.vroll = this.vpitch = 0; this.thr = this.brk = this.steer = 0; this._gy = undefined; this._vg = 0; this.boost = 0;
  }
  // back on the road at s without losing the lap: place() starts a new one
  reset(s, d) { const L = this.tr.length; let { lap, dist } = this, ds = s - this.s; if (this.tr.closed) { if (ds > L / 2) { ds -= L; lap--; } if (ds < -L / 2) { ds += L; lap++; } } this.place(s, d); this.lap = lap; this.dist = dist + ds; }
  stage() { this.rpm = this.c.launch; this.boost = this.c.turbo ? 0.85 : 1; this.thr = 1; }
  rpmFor(g, v) { return v / this.c.Rr * this.c.ratios[g - 1] * this.c.final * 9.549; }
  get speed() { return Math.hypot(this.u, this.v); }
  get mph() { return this.speed * 2.23694; }
  shift(d) {
    if (this.rev) return; const g = clamp(this.shiftTo + d, 1, 6); if (g === this.shiftTo || (this.shiftT > 0 && this.shiftT > this.c.shift * 0.45)) return;
    if (d < 0 && this.rpmFor(g, Math.max(0, this.u)) > this.c.redline * 1.02) return;
    this.shiftTo = g; this.shiftT = this.c.shift * (d < 0 ? 0.92 : 1); this.shiftN++; this.up = d > 0;
  }
  step(dt, inp) {
    // reverse: hold the brake once stopped. The pedals then swap, so the brake backs up and the gas stops the car and drives off forwards
    if (this.rev) { if (!inp.reverse || (inp.throttle > 0.05 && this.u > -0.6)) this.rev = false; } else { this.held = inp.reverse && inp.brake > 0.3 && inp.throttle < 0.05 && this.speed < 0.6 ? this.held + dt : 0; if (this.held > 0.35) { this.rev = true; this.held = 0; this.gear = this.shiftTo = 1; this.shiftT = 0; } }
    if (this.rev) inp = { ...inp, throttle: inp.brake, brake: inp.throttle };
    const n = Math.max(1, Math.ceil(dt * 480)), h = Math.min(dt, 0.05) / n; this.hit *= Math.exp(-dt * 5);
    for (let i = 0; i < n; i++) this.sub(h, inp);
    const q = this.near(); this.hint = q.i; let ds = q.s - this.s; const L = this.tr.length;
    if (this.tr.closed) { if (ds < -L / 2) { ds += L; this.lap++; } if (ds > L / 2) { ds -= L; this.lap--; } } this.dist += ds; this.s = q.s; this.d = q.d; this.i = q.i;
    if (this.auto && !this.rev && this.shiftT <= 0) this.autobox(inp);
  }
  // the stretch of track we are on. Out on the run-off another stretch can be nearer: take it, unless its wall stands between us and it
  near() {
    const t = this.tr, q = t.nearest(this.x, this.z, this.hint); if (this.hint < 0 || q.i === this.hint) return q; let di = Math.abs(q.i - this.hint); if (t.closed) di = Math.min(di, t.n - di);
    return di > 12 && Math.abs(q.d) > t.wallAt(q.i, q.d > 0) - 0.95 ? t.nearest(this.x, this.z, this.hint, 1e9) : q;
  }
  autobox(inp) {
    const c = this.c, u = Math.max(0, this.u), r = this.rpmFor(this.gear, u), load = this.thr;
    const up = load > 0.75 ? c.redline * 0.985 : load > 0.3 ? c.redline * (0.55 + 0.4 * load) : c.redline * 0.5;
    if (r > up && this.gear < 6 && this.brk < 0.15 && Math.abs(this.ay) < c.mu * G * 0.93) this.shift(1);
    else if (this.gear > 1) {
      const rd = this.rpmFor(this.gear - 1, u), want = this.brk > 0.25 ? c.redline * 0.84 : load > 0.8 ? c.redline * 0.80 : c.redline * 0.36;
      if (rd < want) this.shift(-1);
    }
  }
  sub(h, inp) {
    const c = this.c, tr = this.tr, m = c.mass, u = this.u, v = this.v, r = this.r, au = Math.max(Math.abs(u), 2.5);
    const kt = 1 - Math.exp(-h * 14); this.thr += (inp.throttle - this.thr) * kt; this.brk += (inp.brake - this.brk) * (1 - Math.exp(-h * 16));
    // steering: rack limited to a little past peak front slip so keyboard inputs stay catchable
    const kmax = c.mu * G * 1.05 / Math.max(25, u * u), dmax = inp.raw ? 0.6 : Math.min(0.6, Math.atan(c.wb * kmax) + c.apk * 1.25);
    // the front wheels follow the slide by themselves, as castor makes them do (assist: how much of it). With the help turned down there is also lock enough left to steer against a bigger one
    const as = inp.assist ?? 0.55, bt = Math.atan2(v, au), dm = dmax + (this.psm < 1 && inp.steer * bt > 0 && u > 4 ? Math.max(0, Math.min(Math.abs(bt), 0.6) - 0.05) * (1 - as) : 0), want = inp.raw ? inp.steer : inp.steer * dm + clamp(bt * as * (u > 4 ? 1 : 0), -0.6, 0.6);
    this.steer += clamp(want - this.steer, -h * (inp.raw ? 5 : 2.6), h * (inp.raw ? 5 : 2.6));
    const ve = Math.abs(u); this.rs = this.steer * (ve < 14 ? -0.13 : ve > 22 ? 0.055 : -0.13 + (ve - 14) / 8 * 0.185);
    // ground under the car
    const x0 = this.x, z0 = this.z;
    const p = this._p || (this._p = {}); const L = tr.length; let s = this.s + (Math.sin(this.yaw - (tr.h[this.i || 0] || 0)) * 0); 
    const nd = this.near(); this.hint = nd.i; tr.at(nd.s, p); let gy = p.y + tr.cross(nd.s, nd.d, p.bank);
    const hw = tr.width / 2, off = Math.abs(nd.d) > hw + 0.35; this.off = off; const mus = (off ? (tr.paved?.(this.x, this.z) ? tr.look.grip : 0.5) : 1) * (inp.grip ?? 1);
    const rel = this.yaw - p.h, bs = (tr.cross(nd.s, nd.d + 0.8, p.bank) - tr.cross(nd.s, nd.d - 0.8, p.bank)) / 1.6; // slope to the left
    let gf = p.g * Math.cos(rel) + bs * Math.sin(rel), gl = -p.g * Math.sin(rel) + bs * Math.cos(rel);
    // wide run-off at the real circuits: past the edge the road's own slope stops meaning anything, so hand over to the drawn ground within 2 m
    if (tr.land && Math.abs(nd.d) > hw) { const e = 1.5, k = Math.min(1, (Math.abs(nd.d) - hw) / 2), S = Math.sin(this.yaw) * e, C = Math.cos(this.yaw) * e, X = this.x, Z = this.z, H = tr.land; gy += (H(X, Z) - gy) * k; gf += ((H(X + S, Z + C) - H(X - S, Z - C)) / (2 * e) - gf) * k; gl += ((H(X + C, Z - S) - H(X - C, Z + S)) / (2 * e) - gl) * k; }
    this.pitchG = gf; this.bankG = gl;
    // heave: the surface can fall away over crests (Flugplatz, Pflanzgarten)
    this._vg = (this._vg ?? 0) + ((gy - (this._gy ?? gy)) / h - (this._vg ?? 0)) * Math.min(1, h * 45); const vg = clamp(this._vg, -14, 14); this._gy = gy; let ay = -G; const pen = gy - this.y;
    if (pen > -0.09) ay += Math.max(0, G * (1 + pen / 0.09) + 13 * (clamp(vg, -12, 12) - this.vy));
    this.vy += ay * h; this.y += this.vy * h; if (this.y < gy - 0.10) { this.y = gy - 0.10; this.vy = Math.max(this.vy, vg); } if (Math.abs(pen) > 3) { this.y = gy; this.vy = 0; }
    this.air = pen < -0.09 ? this.air + h : 0; const N = clamp((ay + G) / G, 0, 2.2) * G * m;
    // loads
    const q = 0.5 * RHO * u * u, Ff = N * c.wdf + q * c.clf, Fr = N * (1 - c.wdf) + q * c.clr, lon = this.ax * m * c.h / c.wb, lat = this.ay * m * c.h, fs = 0.53;
    const lf = lat * fs / c.tf, lr = lat * (1 - fs) / c.tr, on = N > 100 ? 1 : 0;
    const W = this.load; W[0] = Math.max(0, (Ff - lon) / 2 - lf) * on; W[1] = Math.max(0, (Ff - lon) / 2 + lf) * on; W[2] = Math.max(0, (Fr + lon) / 2 - lr) * on; W[3] = Math.max(0, (Fr + lon) / 2 + lr) * on;
    // drivetrain
    const gr = c.ratios[this.gear - 1] * c.final * (this.rev ? -1 : 1), wr = (this.w[2] + this.w[3]) / 2; let thr = this.thr * (this.rev ? 0.8 * clamp(u + 6, 0, 1) * clamp((4300 - this.rpm) / 900, 0, 1) : 1); this.blip = 0;
    if (this.shiftT > 0) {
      const T = c.shift, k = 1 - this.shiftT / T; this.shiftT -= h; this.clutch = k < 0.2 ? 1 - k * 5 : k > 0.72 ? clamp((k - 0.72) / 0.24, 0, 1) : 0;
      if (k > 0.45 && this.gear !== this.shiftTo) this.gear = this.shiftTo;
      const goal = clamp(this.rpmFor(this.shiftTo, Math.max(u, 0)), c.idle, c.redline); thr = this.up ? thr * (k < 0.08 ? 1 : k > 0.85 ? 0.8 : 0) : 0;
      if (this.clutch < 0.5) { if (!this.up && this.rpm < goal) { this.rpm += (goal * 1.02 - this.rpm) * Math.min(1, h * 26); this.blip = 1; } else if (this.up && k > 0.3) this.rpm += (goal - this.rpm) * Math.min(1, h * 9); }
      if (this.shiftT <= 0) { this.shiftT = 0; this.clutch = 1; }
    } else this.clutch = 1;
    this.rf = (this.rf ?? this.rpm) + (this.rpm - (this.rf ?? this.rpm)) * Math.min(1, h * 80); if (this.rf > c.redline) this.lim = 0.045; if (this.lim > 0) { this.lim -= h; thr = 0; }
    // traction control: trims throttle when the rears run past peak slip
    const sw = Math.min(1, Math.abs(this.slide) / .05), mix = MIX * Math.max(sw, Math.min(1, (1 - this.psm) / .65));
    const kr = Math.max(this.slip[2], this.slip[3]); if (this.psm > 0 && inp.throttle > 0 && u > 4) { const lim = (this.psm > 0.5 ? 1.0 : 1.7) + Math.abs(this.slide) / c.apk * 1.4, goal = clamp(1.05 - (kr - lim) * 0.55, 0.1, 1); this.tc = (this.tc ?? 1) + (goal - (this.tc ?? 1)) * Math.min(1, h * 60); thr *= this.tc; } else this.tc = 1;
    const na = torqueAt(c, this.rpm), base = c.turbo ? 0.52 : 1, wantB = this.thr * clamp((this.rpm - 1200) / 1400, 0, 1);
    this.boost += (wantB - this.boost) * (1 - Math.exp(-h / (wantB > this.boost ? c.lag * (1 + 1500 / Math.max(1500, this.rpm)) * 0.7 : 0.15)));
    const drag = (c.turbo ? 24 : 26) + this.rpm * (c.turbo ? 0.0058 : 0.0066); let Te = na * thr * (base + (1 - base) * this.boost) - drag * (1 - thr) * (this.rpm > c.idle ? 1 : 0);
    if (this.rpm < c.idle) Te += (c.idle - this.rpm) * 0.6; this.torque = Te;
    const we = this.rpm / 9.549, wg = wr * gr, dw = we - wg; let Td = 0, Ieq = 0;
    const slipping = this.clutch < 0.98 || (wg * 9.549 < c.idle * 1.25 && this.gear === 1) || Math.abs(dw) > 22;
    if (slipping) {
      /* on grass, and in reverse, let the clutch bite harder so the car can free itself */ const launch = this.gear === 1 && thr > 0.1 && wg * 9.549 < c.launch, trac = c.mu * mus * (W[2] + W[3]) * c.Rr / (Math.abs(gr) * c.eff) * (0.78 + 0.05 * clamp(u, 0, 4)) * (this.rev || off ? 1.6 : 1), cap = this.rev ? Math.min(trac, Math.max(0, Te) * clamp((this.rpm - 700) / 1200, 0.25, 0.98) + Math.max(0, this.rpm - 1900) * 0.3) : launch ? Math.min(trac, Math.max(0, Te) * 0.98 + clamp((this.rpm - c.launch * (0.35 + 0.65 * thr)) * 0.45, -Te, 420)) : 620;
      Td = Math.sign(dw) * Math.max(0, cap) * this.clutch * Math.min(1, Math.abs(dw) / 6); if (this.gear === 1 && thr < 0.05 && Math.abs(u) < 5) Td = 0;
      const lk = this.shiftT > 0 && this.clutch < 0.05; if (!(lk && (this.blip || this.up))) this.rpm = clamp((we + (Te - Td) / c.Ie * h) * 9.549, 300, c.redline * 1.03);
    } else { Td = Te; Ieq = c.Ie * gr * gr / 2; this.rpm = wg * 9.549; }
    const Tw = Td * gr * (Td > 0 ? c.eff : 1) / 2, lsd = clamp((this.w[2] - this.w[3]) * 55, -c.lsd, c.lsd) + (Math.abs(this.w[2] - this.w[3]) > .5 ? Math.sign(this.w[2] - this.w[3]) * Math.abs(Tw) * (Tw > 0 ? c.lockOn : c.lockOff) : 0);
    // tyres
    let Fx = 0, Fy = 0, Mz = 0; const yb = this.brk * c.brake * m, st = this.steer, rs = this.rs;
    for (let i = 0; i < 4; i++) {
      const front = i < 2, left = i % 2 === 0, lx = front ? this.a : -this.b, ly = (left ? 0.5 : -0.5) * (front ? c.tf : c.tr), R = front ? c.Rf : c.Rr, dl = front ? st : rs;
      const vx = u - r * ly, vy = v + r * lx, cs = Math.cos(dl), sn = Math.sin(dl), wx = vx * cs + vy * sn, wy = -vx * sn + vy * cs, den = Math.max(Math.abs(wx), 2.5);
      const ta = Math.atan2(wy, den); this.alpha[i] += (ta - this.alpha[i]) * Math.min(1, h * den / (front ? 0.26 : 0.32));
      const kap = (this.w[i] * R - wx) / den, sx = kap / 0.085, sy = this.alpha[i] / (front ? c.apk : c.apk * 0.86), rh = Math.hypot(sx, sy) + 1e-6;
      const Fz = W[i], mu = c.mu * mus * (front ? c.bal + 0.05 : c.rearMu) * (1 - 0.045 * (Fz / 3700 - 1)), F = mu * Fz * MF(rh);
      const fx = F * sx / rh, fy = -F * sy / rh * (front ? 1 : 1 - mix * Math.min(1, Math.abs(sx))); this.slip[i] = Math.abs(rh);
      const wt = W[0] + W[1] + W[2] + W[3] + 1, rb = 0.88 * (W[2] + W[3]) / wt, bias = front ? 1 - rb : rb; let Tb = yb * bias * R / 2; if (Math.abs(sx) > 1.0 && sx < 0) Tb *= clamp(1.9 - Math.abs(sx), 0.15, 1); // ABS
      const I = 1.35 + (front ? 0 : Ieq), T = front ? 0 : Tw + (left ? -lsd : lsd); const dF = mu * Fz * 2.6 / 0.085 * R / den * (rh > 1.2 ? 0.2 : 1);
      let nw = this.w[i] + h * (T - fx * R) / (I + h * R * dF); const db = h * Tb / (I + h * R * dF); nw = Math.abs(nw) <= db ? (Math.abs(wx) < 1 ? 0 : nw - Math.sign(nw) * Math.min(db, Math.abs(nw))) : nw - Math.sign(nw) * db; this.w[i] = nw; this.spin[i] += nw * h;
      Fx += fx * cs - fy * sn; Fy += fx * sn + fy * cs; Mz += lx * (fx * sn + fy * cs) - ly * (fx * cs - fy * sn);
    }
    const spd = Math.hypot(u, v), Dg = q * c.cda + (off ? 0.09 : 0.012) * N * Math.min(1, spd); Fx -= Math.sign(u) * Dg;
    if (this.psm > 0 && spd > 6) { const rt = clamp(u * Math.tan(st - rs) / (c.wb * (1 + 0.0016 * u * u)), -c.mu * G * 1.1 / spd, c.mu * G * 1.1 / spd), beta = Math.atan2(v, au); if (sw > 0) Mz += sw * m * 9 * (this.ay / Math.max(8, spd) + 3 * (beta - this.slide) - r); /* Power Drift: turn the car until it sits at the angle asked for, and no further */ if (sw < 1 && (Math.abs(beta) > 0.075 / this.psm || Math.abs(r - rt) > 0.2 / this.psm)) Mz += (1 - sw) * ((rt - r) * m * 3.5 * this.psm + Math.sign(beta) * Math.max(0, Math.abs(beta) - 0.075) * m * 34 * this.psm); }
    const axb = Fx / m - G * gf * (N > 100 ? 1 : 0), ayb = Fy / m - G * gl * (N > 100 ? 1 : 0), hold = spd < 0.4 && inp.throttle < 0.02;
    this.u += (axb + r * v) * h; this.v += (ayb - r * u) * h; this.r += Mz / c.inertia * h; if (hold) { this.u *= 0.9; this.v *= 0.9; this.r *= 0.8; }
    if (this.u < -6) this.u = -6; const kf = 1 - Math.exp(-h * 18); this.ax += (Fx / m - this.ax) * kf; this.ay += (Fy / m - this.ay) * kf;
    this.yaw += this.r * h; const S = Math.sin(this.yaw), C = Math.cos(this.yaw); this.x += (S * this.u + C * this.v) * h; this.z += (C * this.u - S * this.v) * h;
    // barrier
    const wall = tr.wallAt(nd.i, nd.d > 0); if (Math.abs(nd.d) > wall + 1.05 && this.ok) { // drove into the end of a wall, or one that runs across: stop there
      this.hit = Math.max(this.hit, Math.hypot(this.u, this.v)); [this.x, this.z] = this.ok; this.u *= -0.25; this.v *= -0.25; this.r *= 0.5; if (tr.land) this.vy = Math.min(this.vy, 0);
    } else if (Math.abs(nd.d) > wall - 0.95) {
      const sg = Math.sign(nd.d), nx = -Math.cos(p.h) * sg, nz = Math.sin(p.h) * sg, ov = Math.abs(nd.d) - (wall - 0.95); this.x += nx * ov; this.z += nz * ov;
      let wx = S * this.u + C * this.v, wz = C * this.u - S * this.v; const vn = wx * nx + wz * nz; if (vn < 0) { this.hit = Math.max(this.hit, -vn); wx -= 1.25 * vn * nx; wz -= 1.25 * vn * nz; const f = 1 - Math.min(0.25, -vn * 0.02); wx *= f; wz *= f; this.u = S * wx + C * wz; this.v = C * wx - S * wz; if (tr.land) { this._vg = gf * this.u + gl * this.v; this.vy = Math.min(this.vy, this._vg); } /* the wall stops the climb up a bank as well */ this.r *= 0.5; let e = this.yaw - p.h; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) < 1.2) this.yaw -= e * 0.15; }
    }
    if (Math.abs(nd.d) <= wall + 1.05) this.ok = [x0, z0];
    // visible body motion
    const tr0 = clamp(this.ay * (c.wing ? 0.0030 : 0.0042), -.06, .06), tp = clamp(-this.ax * (c.wing ? 0.0018 : 0.0026), -.04, .04);
    this.vroll += ((tr0 - this.roll) * 130 - this.vroll * 15) * h; this.roll += this.vroll * h; this.vpitch += ((tp - this.pitch) * 150 - this.vpitch * 15) * h; this.pitch += this.vpitch * h;
  }
}

// Follows a race line: used for rivals, the film and the validation laps.
export class Driver {
  constructor(car, line, o = {}) { this.car = car; this.line = line; this.pace = o.pace ?? 0.97; this.bias = o.bias ?? 0; this.out = { throttle: 0, brake: 0, steer: 0, raw: true, assist: 0 }; this.p = {}; this.ei = 0; }
  at(a, s) { const t = this.car.tr, f = t.wrapS(s) / t.step, i = t.wrap(Math.floor(f)), j = t.wrap(i + 1), e = f - Math.floor(f); return a[i] + (a[j] - a[i]) * e; }
  drive(dt) {
    const c = this.car, t = c.tr, l = this.line, u = Math.max(3, c.u), look = 3.5 + u * 0.26, o = this.out, p = this.p;
    const sa = c.s + look; t.point(sa, this.at(l.d, sa) + this.bias, p); const dx = p.x - c.x, dz = p.z - c.z, S = Math.sin(c.yaw), C = Math.cos(c.yaw);
    const fwd = dx * S + dz * C, left = dx * C - dz * S, kp = 2 * left / Math.max(4, fwd * fwd + left * left), k = this.at(l.k, c.s + u * 0.10);
    const kk = 0.35 * k + 0.65 * kp, ug = 0.0021; const rr = (kk * u - c.r); 
    o.steer = Math.max(-0.5, Math.min(0.5, Math.atan(c.c.wb * kk) + ug * kk * u * u + rr * 0.045 + Math.atan2(c.v, u) * 0.12));
    const lim = 1.15 * c.c.apk, ff = Math.atan2(c.v + c.a * c.r, u); o.steer = clamp(o.steer, ff - lim, ff + lim); const wide = Math.max(c.slip[0], c.slip[1]) > 1.02 && Math.abs(this.at(l.d, c.s) + this.bias - c.d) > 0.5;
    const pace = this.pace, pw = Math.abs(this.at(l.k, c.s)) * u * u < 4 ? 1.05 : 1, vt = this.at(l.v, c.s + u * 0.05) * pace * pw, va = this.at(l.v, c.s + u * 0.2) * pace * pw, e = Math.min(vt, va + 1.5) - u;
    const acc = (this.at(l.v, c.s + u * 0.3) ** 2 - this.at(l.v, c.s) ** 2) * pace * pace / (2 * Math.max(1, u * 0.3)), lat = Math.min(1, Math.abs(c.ay) / (c.c.mu * 9.81));
    if (e > -0.25 && acc > -1.5) { o.brake = 0; o.throttle = Math.max(0, Math.min(1, 0.35 + e * 0.5 + acc * 0.12)) * (lat > 0.9 ? 0.82 : 1); }
    else { o.throttle = 0; o.brake = Math.max(0, Math.min(1, (-acc * 0.95 - e * 2.2) / c.c.brake)); if (e > -0.5 && acc > -3) { o.brake *= 0.3; } }
    if (wide) { o.throttle *= 0.25; if (o.brake < 0.08) o.brake = 0.08; }
    return o;
  }
}
