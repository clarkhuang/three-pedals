// Rivals and film cars: they follow each car's own friction-limited speed profile on the real geometry,
// so relative pace comes from the cars' published figures, not from scripting.
import { torqueAt } from './specs.js'; import { raceLine, speedProfile } from './track.js';
const C = (v, a, b) => v < a ? a : v > b ? b : v;
// Grip that makes each car's simulated Nürburgring lap match those times (bash native/sim.sh laps prints them). The other circuits use it as is.
export const GRIP = { t: 1.020, s: 1.020, g: 1.042 };
export const REF = { s: 453.52, g: 424.58 }; // sport auto Nordschleife laps: Carrera S (PDK) 7:33.52, GT3 manual 7:04.58
export function profiles(w, cars) {
  const out = {}, tr = w.track; for (const c of cars) out[c.id] = { ...w.line, v: new Float32Array(tr.n) };
  if (w.id === 'ring') { const solve = (c, T) => { let a = .85, b = 1.25; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; speedProfile(tr, c, out[c.id], torqueAt, { grip: m }); out[c.id].time > T ? a = m : b = m; } return (a + b) / 2; }; let gs = 1.03, gg = 1.03; for (const c of cars) if (REF[c.id]) { const g = solve(c, REF[c.id]); if (c.id === 's') gs = g; else gg = g; } const t = cars.find(c => c.id === 't'); if (t) speedProfile(tr, t, out.t, torqueAt, { grip: gs }); w.grip = gs; w.grips = { t: gs, s: gs, g: gg }; }
  else if (tr.circuit) for (const c of cars) speedProfile(tr, c, out[c.id], torqueAt, { grip: GRIP[c.id] });
  else for (const c of cars) speedProfile(tr, c, out[c.id], torqueAt, w.id === 'drag' ? { grip: .66 * (1.18 / c.mu) * (1 + (c.mu - 1.18) * .4), brake: .55, cap: 29, v0: 14 } : { grip: .60 * (1.18 / c.mu), brake: .5, cap: 37, v0: 16 });
  w.prof = out; return out;
}
export class Rail {
  constructor(c, w) { this.c = c; this.w = w; this.tr = w.track; this.line = w.prof[c.id]; this.s = 0; this.v = 0; this.bias = 0; this.want = 0; this.pace = 1; this.gear = 2; this.rpm = 2000; this.shiftT = 0; this.shiftAt = .985; this.downAt = w.track.circuit ? .80 : .60; this.base = w.track.circuit ? 1.024 : 1; this.load = 0; this.boost = 0; this.brake = 0; this.lap = 0; this.spin = [0, 0, 0, 0]; this.p = {}; this.q = {}; this.roll = this.pitch = 0; this.ax = 0; this.ay = 0; this.steer = 0; this.yawOff = 0; this.shiftN = 0; this.hold = null; }
  prof(a, s) { const t = this.tr, f = t.wrapS(s) / t.step, i = t.wrap(Math.floor(f)), j = t.wrap(i + 1), e = f - Math.floor(f); return a[i] + (a[j] - a[i]) * e; }
  rpmAt(g, v) { return v / this.c.Rr * this.c.ratios[g - 1] * this.c.final * 9.549; }
  place(s, bias = 0, v) { this.s = this.tr.wrapS(s); this.bias = this.want = bias; this.v = v ?? this.prof(this.line.v, s) * this.pace; this.lap = 0; this.gear = 1; while (this.gear < 6 && this.rpmAt(this.gear, this.v) > this.c.redline * Math.min(.86, this.shiftAt * .92)) this.gear++; this.rpm = Math.max(this.c.idle, this.rpmAt(this.gear, this.v)); this.shiftT = 0; this.ax = 0; this.step(1e-4); this.roll = this.ay * -.0; return this; }
  step(dt) {
    const c = this.c, t = this.tr; let vt = this.prof(this.line.v, this.s + this.v * .02) * this.pace * this.base; if (this.hold !== null) vt = Math.min(vt, this.hold); const v0 = this.v, u = Math.max(this.v, 3), G = c.ratios[this.gear - 1] * c.final;
    const pull = this.shiftT > 0 ? -.4 : (torqueAt(c, C(this.rpm, 1500, c.redline)) * G * c.eff / c.Rr - .6 * c.cda * u * u) / c.mass, amax = Math.max(.4, Math.min(pull * 1.04, c.mu * 9.81 * .75)) + (this.pace > 1.02 ? .6 : 0); if (dt > 1e-3) this.v += C(vt - this.v, -12.5 * dt, amax * dt);
    const ds = this.v * dt; this.s += ds; const L = t.length; if (t.closed) { if (this.s >= L) { this.s -= L; this.lap++; } } else this.s = Math.min(this.s, L - 6);
    this.bias += C(this.want - this.bias, -2.1 * dt, 2.1 * dt) * Math.min(1, this.v / 12); const a = dt > 1e-3 ? (this.v - v0) / dt : 0; this.ax += (a - this.ax) * Math.min(1, dt * 9);
    // where the driver's right foot is
    const need = this.ax + .6 * c.cda * this.v * this.v / c.mass + 9.81 * t.at(this.s, this.p).g * .6, load = this.shiftT > 0 ? 0 : C(need / Math.max(.8, pull + .6 * c.cda * u * u / c.mass), 0, 1); this.load += (load - this.load) * Math.min(1, dt * 14); this.brake = C(-this.ax / 10 - .06, 0, 1); this.boost += ((c.turbo ? this.load * C((this.rpm - 1300) / 1500, 0, 1) : this.load) - this.boost) * Math.min(1, dt * (this.load > this.boost ? 3.4 : 8));
    if (this.shiftT > 0) { this.shiftT -= dt; this.rpm += (this.rpmAt(this.gear, this.v) - this.rpm) * Math.min(1, dt * (this.up ? 11 : 20)); }
    else { const r = this.rpmAt(this.gear, this.v), rd = this.gear > 1 ? this.rpmAt(this.gear - 1, this.v) : 1e9; this.rpm = Math.max(c.idle, r); const hi = c.redline * (this.load > .7 ? this.shiftAt : Math.min(this.shiftAt, .74)); if (r > hi && this.gear < 6) this.sh(1); else if (this.gear > 1 && rd < c.redline * (this.brake > .15 ? this.downAt : this.load > .85 ? .60 * this.shiftAt : .34)) this.sh(-1); }
    this.st(dt);
  }
  sh(d) { this.gear += d; this.up = d > 0; this.shiftT = this.c.shift * (d > 0 ? 1 : .9); this.shiftN++; }
  st(dt) { // visible pose
    const t = this.tr, c = this.c, hw = t.width / 2 - 1.0, D = s => C(this.prof(this.line.d, s) + this.bias, -hw, hw), d = D(this.s), p = t.point(this.s, d, this.p), h = p.h, g = p.g, bank = (t.cross(this.s, d + .8, p.bank) - t.cross(this.s, d - .8, p.bank)) / 1.6; const dd = (D(this.s + 3) - D(this.s - 3)) / 6; const k = this.prof(this.line.k, this.s), ay = k * this.v * this.v; this.ay += (ay - this.ay) * Math.min(1, dt * 7 + (dt < 1e-3 ? 1 : 0));
    this.d = d; this.x = p.x; this.y = p.y; this.z = p.z; const sl = C(this.ay * .0032, -.05, .05); this.yaw = h + Math.atan(dd) + sl; this.pitchG = g; this.bankG = bank; const st = Math.atan(c.wb * k) + this.ay * .0016 - sl; this.steer += (st - this.steer) * Math.min(1, dt * 9); this.rs = this.v < 14 ? -.1 * this.steer : .05 * this.steer;
    const rg = c.wing ? .0030 : .0042; this.roll += (C(this.ay * rg, -.06, .06) - this.roll) * Math.min(1, dt * 7); this.pitch += (C(-this.ax * (c.wing ? .0018 : .0027), -.04, .04) - this.pitch) * Math.min(1, dt * 7); for (let i = 0; i < 4; i++) this.spin[i] += this.v / (i < 2 ? c.Rf : c.Rr) * dt; this.w = this.v / c.Rr; this.heave = 0;
  }
  get mph() { return this.v * 2.23694; } get speed() { return this.v; } get shifting() { return this.shiftT > 0; } get slipping() { return Math.abs(this.ay) / (this.c.mu * 9.81); }
}
