import fs from 'fs'; import { Track, raceLine } from '../../js/track.js'; import { CARS, ORDER, torqueAt } from '../../js/specs.js';
const load = n => new Track(JSON.parse(fs.readFileSync(new URL(`../../assets/geo/${n}.json`, import.meta.url))));
const f = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const ring = load('ring'); console.log('ring length', ring.length.toFixed(0), 'bowls', ring.bowls.map(b => [b.s | 0, b.side]));
for (const id of ORDER) { const c = CARS[id], t0 = Date.now(), l = raceLine(ring, c, { torqueAt }); let mx = 0, mn = 99; l.v.forEach(v => { mx = Math.max(mx, v); mn = Math.min(mn, v); }); console.log(c.name, f(l.time), 'vmax mph', (mx * 2.237).toFixed(0), 'vmin', (mn * 2.237).toFixed(0), Date.now() - t0, 'ms'); }
import { Car, Driver } from '../../js/physics.js';
// straight-line tests on a synthetic flat road
const flat = new Track({ name: 'flat', closed: false, width: 12, base: 0, names: [], step: 4, x: Array(3000).fill(0), z: Array.from({ length: 3000 }, (_, i) => i * 80), y: Array(3000).fill(0) });
for (const id of ORDER) {
  const c = new Car(CARS[id], flat); c.place(10, 0, 0); c.stage(); let t = 0, s60, q, vq, z0 = c.z, tr = []; const inp = { throttle: 1, brake: 0, steer: 0, raw: true };
  let g = 1; while (t < 90 && c.z < 11500) { c.step(1 / 120, inp); if (c.z - z0 > 0.305) t += 1 / 120; if (!s60 && c.mph >= 60) s60 = t; if (c.gear !== g) { tr.push(`${c.gear}@${c.mph.toFixed(0)}`); g = c.gear; } if (!q && c.z - z0 > 402.3) { q = t; vq = c.mph; } }
  const vt = c.mph; c.place(10, 0, 26.82); const zb = c.z; t = 0; while (c.u > 0.3 && t < 9) { c.step(1 / 120, { throttle: 0, brake: 1, steer: 0, raw: true }); t += 1 / 120; }
  console.log(`${CARS[id].name}: 0-60 ${s60?.toFixed(2)} (${CARS[id].sixty})  1/4 ${q?.toFixed(2)}@${vq?.toFixed(0)} (${CARS[id].quarter})  top ${vt.toFixed(0)} (${CARS[id].top})  60-0 ${((c.z - zb) * 3.281).toFixed(0)}ft  shifts ${tr.join(' ')}`);
}
const road = process.argv[4] ? load(process.argv[4]) : ring; // node validate.mjs tsg .95 laguna
if (!process.argv.includes('--nolap')) for (const id of (process.argv[2] || 'tsg').split('')) {
  const l = raceLine(road, CARS[id], { torqueAt, grip: +(process.argv[3] || 0.95), brake: 0.92, margin: 1.35 }), c = new Car(CARS[id], road), d = new Driver(c, l, { pace: 1 }); c.place(0, l.d[0], l.v[0] * 0.95); let t = 0, off = 0, hits = 0, air = 0, whr = {}, ph = 0, vm = 0;
  while (c.dist < road.length && t < 640) { c.step(1 / 120, d.drive(1 / 120)); t += 1 / 120; vm = Math.max(vm, c.mph); if (c.off) { off += 1 / 120; whr[road.sectionAt(c.s) + '@' + Math.round(c.s / 50) * 50] = 1; } if (c.hit > 1 && ph <= 1) hits++; ph = c.hit; air = Math.max(air, c.air); }
  console.log(`${CARS[id].name}: QSS ${f(l.time)} physics ${f(t)} vmax ${vm | 0} off ${off.toFixed(1)}s hits ${hits} air ${air.toFixed(2)}s`, Object.keys(whr).slice(0, 8).join(' '));
}
