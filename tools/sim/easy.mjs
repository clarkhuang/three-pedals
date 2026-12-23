// node tools/sim/easy.mjs [road,road] [cars] : Easy mode driven by a stand-in for a person: left and right keys only, a fifth of a second late, aiming at the painted line, with and without the gas held and with Power Drift. Then nobody steering at all, which must not give a clean drive.
import fs from 'fs'; import { Track, raceLine } from '../../js/track.js'; import { CARS } from '../../js/specs.js'; import { profiles } from '../../js/rail.js'; import { Car } from '../../js/physics.js'; import { Easy } from '../../js/easy.js';
const f = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`; let bad = 0;
for (const id of (process.argv[2] ?? 'bigsur,drag,ring,laguna,sebring,vir,roadamerica').split(',')) {
  const tr = new Track(JSON.parse(fs.readFileSync(new URL(`../../assets/geo/${id}.json`, import.meta.url)))), w = { id, track: tr, line: raceLine(tr, null, tr.circuit ? {} : { lane: id === 'drag' ? [-2.15, -.95] : [-2, -1.2] }) }, cars = (process.argv[3] ?? 't').split('').map(q => CARS[q]); profiles(w, cars);
  for (const c of cars) for (const [hands, gas, drift] of [[1, 0], [1, 1], [1, 1, 1], [0, 0]]) {
    const k = new Car(c, tr); k.place(tr.circuit ? 190 : 40, tr.circuit ? 0 : -tr.width / 4, 15); const e = new Easy(k, w.line, w.prof[c.id]), q = [], p = {}; e.drift = !!drift; let peak = 0, t = 0, off = 0, hits = 0, ph = 0, st = 0, resets = 0, vm = 0, where = {}; const end = tr.closed ? tr.length + 190 : tr.length - 160;
    while (k.dist < end && t < 900 && (hands || t < 60)) {
      const u = Math.max(5, k.u), L = 6 + u * .6; tr.point(k.s + L, e.line.d[tr.wrap(Math.round((k.s + L) / tr.step))], p); const dx = p.x - k.x, dz = p.z - k.z, S = Math.sin(k.yaw), C = Math.cos(k.yaw), a = Math.atan2(dx * C - dz * S, dx * S + dz * C) - Math.atan2(k.v, u) * .5 - (k.r - u * w.line.k[tr.wrap(Math.round(k.s / tr.step))]) * .25;
      q.push(a); const seen = q.length > 6 ? q.shift() : 0, key = !hands || Math.abs(seen) < .022 ? 0 : Math.sign(seen), rate = key === 0 ? 5.5 : Math.sign(key) !== Math.sign(st) ? 6.5 : 2.6 - Math.min(1, u / 70) * .9; st += Math.max(-rate / 30, Math.min(rate / 30, key - st));
      k.step(1 / 30, e.drive(1 / 30, { throttle: gas, brake: 0, steer: st }, null)); t += 1 / 30; vm = Math.max(vm, k.mph); if (k.speed > 8) peak = Math.max(peak, Math.abs(Math.atan2(k.v, Math.max(3, k.u))) * 57.3); if (k.off) { off += 1 / 30; where[Math.round(k.s / 50) * 50] = 1; } if (k.hit > 1.2 && ph <= 1.2) hits++; ph = k.hit; if (e.stuck > 1.6) { resets++; e.stuck = 0; k.reset(k.s, 0); }
    }
    const done = k.dist >= end, ok = hands ? done && (!drift || peak > 5 && peak < 20) && off < t * (gas ? .06 : .02) && resets < 1 + gas && hits < 3 + gas * 3 : off > 1 || hits > 0 || resets > 0 || e.clean < e.t * .6; if (!ok) bad++;
    console.log(ok ? 'ok  ' : 'FAIL', id, c.name, drift ? `Power Drift to ${peak.toFixed(0)} degrees,` : gas ? 'keys, gas held' : hands ? 'keys' : 'no hands', done ? f(t) : `stopped at ${k.dist | 0} m`, `(limit ${f(w.prof[c.id].time)})`, `off ${off.toFixed(1)} s, hits ${hits}, resets ${resets}, top ${vm | 0} mph, clean ${(e.clean / e.t * 100) | 0}%`, Object.keys(where).slice(0, 8).join(' '));
  }
}
process.exit(bad ? 1 : 0);
