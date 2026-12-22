import fs from 'fs'; import { Track, raceLine, speedProfile } from '../../js/track.js'; import { CARS, ORDER, torqueAt } from '../../js/specs.js';
const load = n => new Track(JSON.parse(fs.readFileSync(new URL(`../../assets/geo/${n}.json`, import.meta.url))));
const f = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const r = load('ring'); let t0 = Date.now(); const l = raceLine(r, null, {}); console.log('line ms', Date.now() - t0);
let kvm = 0; r.kv.forEach(k => kvm = Math.max(kvm, Math.abs(k))); console.log('len', r.length, 'max kv', kvm);
for (const g of [.95, 1, 1.05]) for (const id of ORDER) { t0 = Date.now(); speedProfile(r, CARS[id], l, torqueAt, { grip: g }); console.log(g, id, f(l.time), Math.max(...l.v) * 2.237 | 0, Date.now() - t0, 'ms'); }
