// Flat-six voice. Engine-order levels follow a spectrum measured from a real Carrera S under load
// (5,500-7,450 rpm); order 3 is the firing frequency. No recording is played back: every cycle is computed.
const g_ = (type, g, ts) => type === 'g' ? g : ts; // the GT3's short titanium pipes crack, the turbo cars' longer ones gurgle
class FlatSix {
  constructor(sr, type) {
    this.sr = sr; this.type = type; this.ph = 0; this.N = 1024; this.tabs = []; this.seed = type === 'g' ? 5 : type === 's' ? 3 : 1; this.lp = 0; this.nz = 0; this.jit = 1; this.jt = 1; this.whoosh = 0; this.bov = 0; this.w = [0, 0, 0, 0]; this.tph = 0; this.f = []; this.dc = 0; this.am = 1;
    const F = type === 'g' ? [[210, 1.6, .55], [520, 1.9, .95], [1150, 2.6, .85], [2300, 2.4, .55], [3900, 2.0, .28]] : [[95, 1.4, .70], [230, 1.5, .85], [430, 1.8, .80], [980, 2.2, .34], [2300, 2.0, .15]]; for (const [f, q, g] of F) { const w = 2 * Math.PI * f / sr, a = Math.sin(w) / (2 * q), c = Math.cos(w); this.f.push({ b0: a / (1 + a), a1: -2 * c / (1 + a), a2: (1 - a) / (1 + a), g, x1: 0, x2: 0, y1: 0, y2: 0 }); }
    this.ov = 0; this.cyl = 0; this.run1 = true; this.hA = this.hB = this.eB = this.eT = this.n1 = this.n2 = this.pl = this.pi = this.tail = 0; this.hT = -1; const k = t => Math.exp(-1 / (sr * t)), lp = f => 1 - Math.exp(-6.283 * f / sr); this.kB = k(g_(type, .0021, .0030)); this.kT = k(g_(type, .013, .021)); this.cB = lp(g_(type, 3800, 2600)); this.cT = lp(g_(type, 1300, 720)); this.pipe = new Float32Array(sr * g_(type, .0041, .0062) | 0);
    this.res = (type === 'g' ? [[118, .030, .42], [262, .020, .50], [610, .009, .34], [1240, .004, .20]] : [[82, .040, .34], [168, .030, .50], [330, .018, .62], [720, .0085, .50], [1450, .0035, .30]]).map(([f, t, a]) => { const w = 6.283 * f / sr, r = k(t); return { a1: 2 * r * Math.cos(w), a2: r * r, g: a * Math.sin(w), x: 0, y1: 0, y2: 0 }; });
    this.build();
  }
  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  build() { // wavetables: one engine cycle (two crank turns), rpm bands x load
    const g = this.type === 'g', R = g ? [900, 2500, 4500, 6500, 9000] : [780, 2200, 3800, 5600, 7500]; this.R = R; const ph = Array.from({ length: 80 }, () => this.rnd() * 6.283);
    const hi = { 1: -23, 2: -22, 3: -15, 4: -12, 5: -24, 6: 0, 7: -27, 8: -26, 9: -23, 10: -28, 11: -29, 12: -19, 13: -32, 14: -33, 15: -30, 16: -33, 18: -26, 21: -34, 24: -31, 27: -38, 30: -39, 36: -42, 42: -46, 48: -50 }, lo = { 1: -9, 2: -8, 3: -3, 4: -7, 5: -9, 6: 0, 7: -13, 8: -14, 9: -10, 10: -16, 11: -17, 12: -11, 13: -20, 14: -20, 15: -18, 16: -22, 18: -19, 21: -25, 24: -24, 30: -31, 36: -36 };
    for (let b = 0; b < R.length; b++) for (let l = 0; l < 2; l++) { const m = b / (R.length - 1), t = new Float32Array(this.N + 1); for (let h = 1; h < 64; h++) { let a = (hi[h] ?? -46 - h * .3) * m + (lo[h] ?? -34 - h * .35) * (1 - m); if (g) { if (h === 12) a += 9 * m; if (h === 18) a += 9 * m; if (h === 24) a += 9 * m; if (h === 9 || h === 15) a += 5 * m; if (h === 30 || h === 36) a += 8 * m; } else if (h < 5) a += 2 * (1 - m); if (!l) a -= h > 6 ? 7 + h * .12 : h === 6 ? 4 : 0; const A = Math.pow(10, a / 20); for (let i = 0; i <= this.N; i++) t[i] += A * Math.sin(2 * Math.PI * h * i / this.N + ph[h]); } this.tabs.push(t); }
  }
  // p: rpm, load 0..1, boost 0..1, lift impulse, pitch factor (Doppler)
  run(out, p, n) {
    const sr = this.sr, g = this.type === 'g', R = this.R, rpm = Math.max(300, p.rpm), ld = p.load, N = this.N; let b = 0; while (b < R.length - 2 && rpm > R[b + 1]) b++; const x = Math.max(0, Math.min(1, (rpm - R[b]) / (R[b + 1] - R[b]))), A = this.tabs[b * 2], B = this.tabs[b * 2 + 1], C = this.tabs[b * 2 + 2], D = this.tabs[b * 2 + 3], inc = rpm / 120 / sr * p.dop, rn = rpm / p.red;
    if (p.lift > .5 && rpm > 2600) { this.ov = Math.max(this.ov, Math.min(1, (rpm - 1800) / 3400)); this.bov = g ? 0 : Math.max(this.bov, p.boost); } const vol = (g ? .16 + .84 * Math.pow(rn, 1.25) : .24 + .76 * Math.pow(rn, .85)) * (.34 + .66 * ld), drive = 1.1 + 1.9 * ld, cut = 1;
    for (let i = 0; i < n; i++) {
      this.ph += inc * this.jit; if (this.ph >= 1) { this.ph -= 1; this.jt = 1 + (this.rnd() - .5) * (.010 + .03 * (1 - rn)); this.am = 1 + (this.rnd() - .5) * (.10 + .22 * (1 - rn)); } this.jit += (this.jt - this.jit) * .01;
      const q = this.ph * N, k = q | 0, f = q - k, a = A[k] + (A[k + 1] - A[k]) * f, bb = B[k] + (B[k + 1] - B[k]) * f, c = C[k] + (C[k + 1] - C[k]) * f, d = D[k] + (D[k + 1] - D[k]) * f; let s = (a + (bb - a) * ld) * (1 - x) + (c + (d - c) * ld) * x;
      const fire = (this.ph * 6) % 1, pulse = Math.exp(-fire * 5), w = this.rnd() * 2 - 1; this.nz += (w - this.nz) * .35; s = s * this.am + this.nz * pulse * (g ? .20 : .26) * (.25 + .75 * ld);
      s = Math.tanh(s * drive * .55) * 1.15; // blowdown edge
      let y = s * (g ? .30 : .42); for (const e of this.f) { const v = e.b0 * (s - e.x2) - e.a1 * e.y1 - e.a2 * e.y2; e.x2 = e.x1; e.x1 = s; e.y2 = e.y1; e.y1 = v; y += v * e.g; } y *= vol;
      // overrun: with the throttle shut, single cylinders light their leftover mixture in the hot exhaust. Each one is a pressure pulse on its
      // own firing stroke, so the gurgle follows the revs down. Strokes come in runs with gaps between, and now and then one goes off hard
      const cyl = this.ph * 6 | 0; if (cyl !== this.cyl) { this.cyl = cyl; if (this.ov > .02 && ld < .14 && rpm > 1500) { this.ov *= Math.exp(-20 / rpm / (g ? .75 : 1.25)); if (this.rnd() < (this.run1 ? .17 : .24)) this.run1 = !this.run1; const bang = this.rnd() < (g ? .030 : .042) * (.35 + this.ov); if (bang || this.rnd() < (this.run1 ? .82 : .06)) { const z = this.rnd(); this.hA = (bang ? .95 + .5 * z : .10 + .42 * z * z) * Math.sqrt(this.ov) * (cyl & 1 ? .82 : 1); this.hB = bang ? 1 : .16 + .2 * this.rnd(); this.hT = this.rnd() * .0016 * sr | 0; } } else if (ld >= .14) this.ov *= .80; }
      if (this.hT >= 0 && this.hT-- === 0) { for (const e of this.res) e.x += e.g * this.hA * (.8 + .4 * this.rnd()); this.eB = Math.max(this.eB, this.hA * this.hB); this.eT = Math.max(this.eT, this.hA * (.35 + .65 * this.hB)); }
      if (this.eT > 1e-4 || this.ov > .02 || this.tail > 0) { if (this.eT > 1e-4) this.tail = sr * .25 | 0; else this.tail--; this.eB *= this.kB; this.eT *= this.kT; this.n1 += (w - this.n1) * this.cB; this.n2 += (this.n1 - this.n2) * this.cT; let o = (w - this.n1 * .6) * this.eB * .85 + this.n2 * this.eT * 2.4;
        for (const e of this.res) { const v = e.x + e.a1 * e.y1 - e.a2 * e.y2; e.x = 0; e.y2 = e.y1; e.y1 = v; o += v; } // the silencer box rings
        const d = this.pipe[this.pi]; this.pl += (d - this.pl) * .42; const v = o - this.pl * .46; this.pipe[this.pi] = v; this.pi = (this.pi + 1) % this.pipe.length; y += Math.tanh(v * 1.25) * (g ? .50 : .58) * (.55 + .45 * Math.min(1, rn * 1.3)); } // and the tailpipe sends each pulse back upside down
      if (!g) { // compressor rush, spool note and the wastegate sigh on lift
        const bst = p.boost * ld; this.w[0] += (w - this.w[0]) * .55; this.w[1] += (this.w[0] - this.w[1]) * .14; const hp = this.w[0] - this.w[1]; this.tph += (1500 + 4300 * p.boost) / sr * p.dop; if (this.tph > 1) this.tph -= 1; y += hp * bst * bst * p.turbo * .085 + Math.sin(this.tph * 6.283) * bst * p.turbo * .0065; if (this.bov > .02) { this.bov *= Math.exp(-1 / (sr * .13)); y += hp * this.bov * p.turbo * .30 * (.6 + .4 * Math.sin(this.tph * 6.283 * .012)); } }
      else { this.w[0] += (w - this.w[0]) * .30; this.w[1] += (this.w[0] - this.w[1]) * .06; y += (this.w[0] - this.w[1]) * ld * rn * rn * .10 * (.5 + pulse); }
      this.dc += (y - this.dc) * .0008; out[i] = (y - this.dc) * .62;
    }
  }
}
if (typeof registerProcessor !== 'undefined') registerProcessor('flat-six', class extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [['rpm', 800], ['load', 0], ['boost', 0], ['dop', 1], ['turbo', 1]].map(([name, defaultValue]) => ({ name, defaultValue, automationRate: 'k-rate' })); }
  constructor(o) { super(); const { type, red } = o.processorOptions; this.v = new FlatSix(sampleRate, type); this.red = red; this.pl = 0; }
  process(i, o, p) { const l = p.load[0], lift = this.pl > .55 && l < .35 ? 1 : 0; this.pl = lift ? 0 : l > this.pl ? l : this.pl * .985 + l * .015; const q = o[0][0]; this.v.run(q, { rpm: p.rpm[0], load: l, boost: p.boost[0], dop: p.dop[0], turbo: p.turbo[0], lift, red: this.red }, q.length); return true; }
});
globalThis.FlatSix = FlatSix;
