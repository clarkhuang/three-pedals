// Who works the pedals. Easy: the car takes gas, brakes and gears at the best pace the road allows and the player only steers. Manual with `lift`: letting off the gas brakes.
// No three.js here: tools/sim/easy.mjs drives whole laps with it.
import { torqueAt } from './specs.js'; import { speedProfile } from './track.js';
const C = (v, a, b) => v < a ? a : v > b ? b : v, G = 9.81;
const at = (t, a, s) => { const f = t.wrapS(s) / t.step, i = t.wrap(Math.floor(f)), j = t.wrap(i + 1), e = f - Math.floor(f); return a[i] + (a[j] - a[i]) * e; };
export class Easy {
  // line: the road's own racing line. On public roads `prof` is already a brisk legal-lane pace; on a circuit a person steering by keys needs a little in hand, which `flow` gives back. On a narrow public road the line keeps the wheels off the edge
  constructor(car, line, prof) {
    this.k = car; this.tr = car.tr; this.line = { ...line, d: car.tr.circuit ? line.d : line.d.map(v => Math.max(v, 1.75 - car.tr.width / 2)), v: new Float32Array(car.tr.n) }; this.flow = .5; this.clean = 0; this.t = 0; this.stuck = 0; this.p = {}; this.hot = 0; this.drift = false;
    if (this.tr.circuit) speedProfile(this.tr, car.c, this.line, torqueAt, this.tr.name === 'ring' ? { grip: .91, brake: .72 } : { grip: .96, brake: .78 }); else this.line.v = prof.v;
    this.push = { ...this.line, v: new Float32Array(car.tr.n) }; speedProfile(this.tr, car.c, this.push, torqueAt, this.tr.circuit ? { grip: this.tr.name === 'ring' ? .97 : 1, brake: .88 } : { grip: .82, brake: .72 }); // how fast holding the gas may go
  }
  // inp: what the player gave. near: the closest car ahead, { gap, lat, v }. Returns pedals plus the player's steering with a light hand on it
  drive(dt, inp, near) {
    const k = this.k, t = this.tr, l = this.line, u = Math.max(3, k.u), c = k.c, p = this.p, D = at(t, l.d, k.s), out = Math.abs(k.d - D), busy = near && near.gap < 16;
    // flow builds while the car is kept near the line, and buys speed
    this.hot = C(this.hot + dt * (inp.throttle > .3 && !(inp.brake > .05) ? 2.2 : -2.8), 0, 1); const good = !k.off && (out < 1.9 || busy && out < 4.5); this.flow = C(this.flow + dt * (k.off ? -.5 : good ? .085 : -.10 * C(out - 1.9, 0, 2)), 0, 1); this.t += dt; if (good) this.clean += dt;
    const look = 7 + u * .55; t.point(k.s + look, C(at(t, l.d, k.s + look) + (busy ? C(k.d - D, -3, 3) * .8 : 0), -t.width / 2 + 1.2, t.width / 2 - 1.2), p);
    const bt = Math.atan2(k.v, u), sw = Math.min(1, Math.abs(k.slide) / .05), dir = k.yaw + bt * sw; /* sliding, it is where the car goes that counts, not where it points */ const dx = p.x - k.x, dz = p.z - k.z, S = Math.sin(dir), Q = Math.cos(dir), fwd = dx * S + dz * Q, left = dx * Q - dz * S, kq = 2 * left / Math.max(9, fwd * fwd + left * left), mu = c.mu * G;
    // speed: what the line allows here, less if the car has to turn harder than that to get back to it
    const pace = t.circuit ? .95 + .09 * this.flow : .95 + (t.name === 'drag' ? .02 : .11) * this.flow, V = s => { const v = at(t, l.v, s) * pace; return this.hot ? v + Math.max(0, at(t, this.push.v, s) - v) * this.hot : v; }, need = fwd < 2 ? 7 : Math.sqrt(mu / Math.max(1e-4, Math.abs(kq) * .8)); let vt = Math.min(V(k.s + u * .05), V(k.s + u * .25) + 1.5, Math.max(7, need)); if (k.off) vt = Math.min(vt, 17);
    if (near && near.lat < 1.75 && near.gap > 0) vt = Math.min(vt, Math.max(4, near.v + (near.gap - 7) * .7)); // tucked in behind: steer out to pass
    const acc = (V(k.s + u * .35) ** 2 - V(k.s + u * .05) ** 2) / (2 * u * .3), e = vt - u, wide = Math.max(k.slip[0], k.slip[1]) > 1.05, lat = Math.min(1, Math.abs(k.ay) / mu); let g = 0, b = 0;
    if (e > 3 || e > -.3 && acc > -1.5) g = C(.4 + e * .5 + acc * .12, 0, 1) * (lat > .9 ? .8 : 1); else { b = C((-acc * .95 - e * 2.4) / c.brake, 0, 1); if (e > -.6 && acc > -2.5) b *= .3; } if (wide) { g *= .3; if (u > 12) b = Math.max(b, .10); }
    // the player's own pedals come first. Gas pushes to the car's limit, with the brakes still there for the bends; Brake slows, stops and holds; let go of both and the car carries on
    if (inp.throttle > .3 && e > .3) g = Math.max(g, inp.throttle * (wide ? .4 : 1)); if (inp.brake > .05) { g = 0; b = Math.max(b, inp.brake); }
    // a light hand on the wheel: it takes out wobble and leans into the bend, but will not take the bend for you, and lets go when you steer the other way
    // a held key asks for a bend a little tighter than the road's, not for full lock, so tapping left and right does not weave
    const kmax = mu * 1.05 / Math.max(25, u * u), dmax = Math.min(.6, Math.atan(c.wb * kmax) + c.apk * 1.25), W = q => (Math.atan(c.wb * q) + .0021 * q * u * u) / dmax, road = Math.max(Math.abs(at(t, l.k, k.s + 4)), Math.abs(at(t, l.k, k.s + 4 + u * .4))), full = Math.max(road * 1.55 + .004, Math.min(.030, mu * .62 / (u * u))), want = C(W(kq) + (kq * u - k.r) * .04 / dmax, -1, 1), agree = inp.steer * want >= 0 || Math.abs(inp.steer) < .08;
    // and more of it as the edge of the road comes near, for someone who is already steering away from it
    const hw = t.width / 2, soon = k.d + (k.v + u * Math.sin(k.yaw - t.at(k.s, p).h)) * .45, edge = C((Math.abs(soon) - hw + 1.25) / 1.3, 0, 1) * (want * soon < 0 && agree && Math.abs(inp.steer) > .08 ? 1 : 0); const steer = C(W(inp.steer * full) * (1 - .45 * edge) + want * ((agree ? .40 : .15) + .45 * edge), -1, 1);
    // Power Drift: hold the gas and steer into a bend taken near the limit, and the tail steps out by as much as a fast driver would let it, about the angle where the rear tyres still give nearly all they have. It is a slide on power, never on the brakes: slowing for a bend, the front tyres need every bit of grip. It ends with the bend, with the gas, or when the edge comes near
    const bend = at(t, l.k, k.s + u * .3), go = this.drift && !k.off && u > 9 && inp.steer * bend > 0 ? C((Math.abs(bend) * u * u / mu - .25) / .25, 0, 1) * C((this.hot - .5) / .4, 0, 1) * C(1 - (k.brk - .15) / .3, 0, 1) * C((Math.abs(inp.steer) - .15) / .5, 0, 1) * C((hw - .7 - Math.abs(soon)) / .9, 0, 1) * (busy ? .5 : 1) : 0, to = -Math.sign(bend) * go * c.apk * (t.name === 'ring' ? 1 : t.circuit ? 1.6 : 1.3);
    k.slide += C(to - k.slide, -dt * (to < k.slide === k.slide > 0 ? .7 : 1.2), dt * (to > k.slide === k.slide < 0 ? .7 : 1.2)); if (Math.abs(k.slide) < .002 && !go) k.slide = 0;
    let rel = k.yaw - t.h[k.i ?? 0]; rel = Math.abs(Math.atan2(Math.sin(rel), Math.cos(rel))); this.stuck = (k.speed < 1.5 && !(inp.brake > .05)) || rel > 1.9 ? this.stuck + dt : 0;
    return { throttle: g, brake: b, steer, raw: false, assist: .7 + .3 * sw, reverse: false };
  }
}
// Manual with brake-on-lift: a firm half of the brakes, and as much more as the next bend needs. prof is the car's own limit on this road
export function lift(k, inp, prof) {
  if (inp.throttle > .06 || inp.brake > .06 || k.rev) return inp; if (k.u < .6) return { ...inp, brake: .6, reverse: false }; // holds still on a hill
  const t = k.tr, u = k.u; let b = .38 + .4 * C((4 - u) / 3, 0, 1); // firmer at the end, or the idling engine keeps it creeping in a high gear
  for (let d = 12; d < u * u / 9 + 20; d += 8) { if (!t.closed && k.s + d > t.length) break; const v = at(t, prof.v, k.s + d) * .97; if (v < u) b = Math.max(b, (u * u - v * v) / (2 * Math.max(6, d - u * .15)) / k.c.brake); }
  return { ...inp, brake: Math.min(1, b), reverse: false };
}
