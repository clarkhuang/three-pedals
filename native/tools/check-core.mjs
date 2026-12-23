// node native/tools/check-core.mjs [filter] : builds native/core/check.cpp, runs the same scenarios in the JS and in C++ and reports the largest differences.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFile } from 'child_process'; import { promisify } from 'util'; import * as THREE from 'three';
import { ROOT, ROADS, loadRoad, flatRoad, writeData } from './core-data.mjs';
import { Track, raceLine } from '../../js/track.js'; import { CARS, ORDER, torqueAt } from '../../js/specs.js'; import { Car, Driver } from '../../js/physics.js'; import { Easy, lift } from '../../js/easy.js'; import { Guide } from '../../js/guide.js'; import { profiles, Rail } from '../../js/rail.js';
// world.js does not export stops(): take it from the source so it is the same one
const stops = new Function(fs.readFileSync(path.join(ROOT, 'js/world.js'), 'utf8').match(/^function stops\(tr\).*$/m)[0] + '; return stops;')();
const out = [], put = (tag, ...v) => out.push(tag + ' ' + v.map(Number).join(' ')), cars = ORDER.map(i => CARS[i]), frac = v => v - Math.floor(v);
const plain = id => new Track(JSON.parse(fs.readFileSync(path.join(ROOT, `assets/geo/${id}.json`)))), worldLine = (id, tr) => raceLine(tr, null, tr.circuit ? {} : { lane: id === 'drag' ? [-2.15, -.95] : [-2.0, -1.2] });
const world = (id, tr) => { const w = { id, track: tr, line: worldLine(id, tr) }; profiles(w, cars); return w; };
function probe(id) {
  const { tr, g } = loadRoad(id);
  for (let i = 0; i < 3000; i++) {
    const s = frac(i * 0.6180339887) * tr.length * 1.02 - tr.length * .01, d = (frac(i * 0.7320508) - .5) * (i % 3 ? 16 : 120);
    const a = tr.at(s), p = tr.point(s, d), n = tr.nearest(p.x, p.z), h = tr.nearest(p.x + 3, p.z - 2, n.i + 5);
    put('at', a.x, a.z, a.y, a.s, a.h, a.k, a.bank, a.g, a.kv); put('pt', p.x, p.z, p.y, tr.cross(s, d, a.bank));
    put('near', n.i, n.s, n.d, n.dist, h.i, h.s, h.d, h.dist); put('gnd', tr.wallAt(n.i, d > 0), g.height(p.x, p.z), tr.dem(p.x, p.z), g.bareAt(p.x, p.z), tr.sectionAt(s).replace(/[^\x00-\x7f]/g, c => 'x'.repeat(Buffer.byteLength(c))).length);
  }
  const w = world(id, tr); for (let i = 0; i < tr.n; i++) put('line', w.line.d[i], w.line.k[i], w.line.ds[i]);
  for (const s of stops(tr)) put('stop', s);
  for (const c of cars) { const l = w.prof[c.id]; put('ptime', l.time, w.grip ?? 0); for (let i = 0; i < tr.n; i++) put('prof', l.v[i]); }
  for (const c of cars) {
    const e = new Easy(new Car(c, tr), w.line, w.prof[c.id]), G = new Guide({ track: tr, prof: w.prof, group: new THREE.Group() }, e.line), q = G.mesh.geometry, pos = q.attributes.position.array, ex = q.attributes.aE.array;
    for (let i = 0; i < pos.length; i += 21) put('guide', pos[i], pos[i + 1], pos[i + 2]); for (let i = 0; i < ex.length; i += 14) put('guidee', ex[i], ex[i + 1]); put('guiden', pos.length, q.index.count);
    for (let i = 0; i < tr.n; i += 7) put('eline', e.line.d[i], e.line.v[i], e.push.v[i]);
  }
}
const events = {};
function frame(k) { put('tr', k.x, k.y, k.z, k.s, k.d, k.u, k.v, k.speed, k.yaw, k.r, k.rpm, k.gear, k.boost, k.roll, k.pitch, k.pitchG, k.bankG, k.ax, k.ay, k.steer, k.dist, k.air, k.w[0], k.w[3], k.slip[2], k.off, k.hit, k.rev, k.lap); events.off = (events.off ?? 0) + +k.off; events.wall = (events.wall ?? 0) + (k.hit > 1 ? 1 : 0); events.rev = (events.rev ?? 0) + +k.rev; events.frames = (events.frames ?? 0) + 1; }
function trace(id) {
  const { tr } = loadRoad(id), w = world(id, tr), dt = 1 / 60;
  for (const c of cars) {
    const prof = w.prof[c.id];
    { const k = new Car(c, tr); k.place(200, 0, 20);
      for (let f = 0; f < 1200; f++) {
        const t = f * dt, inp = { throttle: 0, brake: 0, steer: 0 };
        if (t < 3) inp.throttle = 1; else if (t < 4.5) { inp.brake = 1; inp.steer = .3; } else if (t < 7) { inp.throttle = .8; inp.steer = 1; } else if (t < 9) { inp.throttle = 1; inp.steer = -1; inp.assist = 0; }
        else if (t < 15) { inp.brake = 1; inp.reverse = true; inp.steer = t > 13 ? .5 : 0; } else if (t < 17.5) { inp.throttle = 1; inp.steer = -.2; } else { inp.throttle = .7; inp.raw = true; inp.steer = .22; }
        if (f === 540) k.psm = 0; if (f === 900) { k.psm = .35; k.auto = false; } if (f === 960 || f === 990) k.shift(1); if (f === 1050) k.shift(-1); if (f === 1100) { k.auto = true; k.psm = 1; } if (f === 1150) k.reset(k.s - 30, 1);
        k.step(f % 97 === 5 ? 0.07 : dt, inp); frame(k);
      } }
    { const k = new Car(c, tr), s = tr.length * .37; k.place(s, Math.max(0, tr.wallAt(tr.nearest(tr.point(s, 0).x, tr.point(s, 0).z).i, true) - 6), 27); k.yaw += .7; k.psm = 0;
      for (let f = 0; f < 1200; f++) { const t = f * dt, inp = { throttle: t < 8 || t > 11 ? 1 : 0, brake: t >= 8 && t <= 11 ? .6 : 0, steer: t < 3 ? 0 : t < 8 ? -.8 : t < 14 ? .9 : -.5, grip: t > 14 ? .8 : 1 }; if (f === 700) { k.place(tr.length * .71, -tr.wallAt(0, false) + 3, 30); k.yaw -= .9; } k.step(dt, inp); frame(k); } }
    { const k = new Car(c, tr); k.place(400, tr.circuit ? 0 : -tr.width / 4, 18); const e = new Easy(k, w.line, prof);
      for (let f = 0; f < 1200; f++) {
        const t = f * dt, inp = { throttle: f % 300 < 90 ? 1 : 0, brake: f % 400 > 370 ? .5 : 0, steer: Math.floor(f / 70) % 5 === 1 ? 1 : Math.floor(f / 70) % 5 === 3 ? -1 : 0 }, a = { gap: 30 - 2.5 * t, lat: frac(t / 7) * 3, v: 14 };
        if (t < 13) { const o = e.drive(dt, inp, t < 12 ? a : null); k.step(dt, o); put('easy', o.throttle, o.brake, o.steer, e.flow, e.clean, e.stuck, e.hot); }
        else { const o = lift(k, { ...inp, throttle: f % 120 < 50 ? 1 : 0, assist: .55 }, prof); k.step(dt, o); put('lift', o.throttle, o.brake, o.steer); }
        frame(k);
      } }
    { const k = new Car(c, tr), s0 = tr.length * .2; k.place(s0, 0, 24); const e = new Easy(k, w.line, prof); e.drift = true;
      for (let f = 0; f < 2400; f++) {
        const bend = w.line.k[tr.wrap(Math.round((k.s + k.u * .3) / tr.step))], inp = { throttle: f % 500 < 460 ? 1 : 0, brake: 0, steer: Math.max(-1, Math.min(1, bend * 90 - k.d * .05)) };
        if (f < 1500) { const o = e.drive(dt, inp, null); k.step(dt, o); put('drift', o.throttle, o.brake, o.steer, k.slide); }
        else { if (f === 1500) { k.slide = 0; k.psm = .35; } if (f === 1950) k.psm = 0; k.step(dt, { ...inp, assist: .8 }); }
        frame(k);
      } }
    { const r = new Rail(c, w).place(100, 1.5);
      for (let f = 0; f < 1200; f++) { if (f === 200) r.want = -2.4; if (f === 400) r.hold = 14; if (f === 600) { r.hold = null; r.pace = 1.2; r.want = 0; } if (f === 900) { r.pace = .8; r.shiftAt = .5; } r.step(dt); put('rail', r.x, r.y, r.z, r.s, r.d, r.v, r.yaw, r.rpm, r.gear, r.load, r.boost, r.brake, r.roll, r.pitch, r.steer, r.ax, r.ay, r.rs, r.spin[0]); } }
  }
}
function straight() {
  const flat = flatRoad();
  for (const sp of cars) {
    const c = new Car(sp, flat); c.place(10, 0, 0); c.stage(); let t = 0, s60, q, vq, z0 = c.z; const inp = { throttle: 1, brake: 0, steer: 0, raw: true };
    let g = 1; while (t < 90 && c.z < 11500) { c.step(1 / 120, inp); if (c.z - z0 > 0.305) t += 1 / 120; if (!s60 && c.mph >= 60) s60 = t; if (c.gear !== g) { put('shift', c.gear, c.mph); g = c.gear; } if (!q && c.z - z0 > 402.3) { q = t; vq = c.mph; } }
    const vt = c.mph; c.place(10, 0, 26.82); const zb = c.z; t = 0; while (c.u > 0.3 && t < 9) { c.step(1 / 120, { throttle: 0, brake: 1, steer: 0, raw: true }); t += 1 / 120; }
    put('straight', s60 ?? 0, q ?? 0, vq ?? 0, vt, (c.z - zb) * 3.281);
  }
}
function lap(road, id) { // tools/sim/validate.mjs
  const tr = plain(road), C = CARS[id]; put('qss', raceLine(tr, C, { torqueAt }).time);
  const l = raceLine(tr, C, { torqueAt, grip: 0.95, brake: 0.92, margin: 1.35 }), c = new Car(C, tr), d = new Driver(c, l, { pace: 1 }); c.place(0, l.d[0], l.v[0] * 0.95); let t = 0, off = 0, hits = 0, air = 0, ph = 0, vm = 0, f = 0;
  while (c.dist < tr.length && t < 640) { c.step(1 / 120, d.drive(1 / 120)); t += 1 / 120; vm = Math.max(vm, c.mph); if (c.off) off += 1 / 120; if (c.hit > 1 && ph <= 1) hits++; ph = c.hit; air = Math.max(air, c.air); if (++f % 120 === 0) put('lapat', c.x, c.y, c.z, c.s, c.u, c.v); }
  put('laptime', t); put('lapsum', l.time, vm, off, hits, air);
}
function rails(id) { // tools/sim/lap.mjs
  const tr = plain(id), w = world(id, tr);
  for (const c of cars) {
    const r = new Rail(c, w); r.place(tr.circuit ? 0 : 5); let t = 0, m = 0, g = 0, f = 0;
    while ((tr.circuit ? r.lap < 1 : r.s < tr.length - 80) && t < 900) { r.step(1 / 60); t += 1 / 60; m = Math.max(m, r.mph); g |= 1 << r.gear; if (++f % 60 === 0) put('railat', r.x, r.y, r.z, r.s, r.v, r.rpm); }
    put('laptime', t); put('railsum', w.prof[c.id].time, m, g, r.shiftN, w.grips?.[c.id] ?? 0);
  }
}
function easies(id) { // tools/sim/easy.mjs
  const tr = plain(id), w = world(id, tr);
  for (const c of cars) for (const [hands, gas] of [[1, 0], [1, 1], [0, 0]]) {
    const k = new Car(c, tr); k.place(tr.circuit ? 190 : 40, tr.circuit ? 0 : -tr.width / 4, 15); const e = new Easy(k, w.line, w.prof[c.id]), q = [], p = {}; let t = 0, off = 0, hits = 0, ph = 0, st = 0, resets = 0, vm = 0, f = 0; const end = tr.closed ? tr.length + 190 : tr.length - 160;
    while (k.dist < end && t < 900 && (hands || t < 60)) {
      const u = Math.max(5, k.u), L = 6 + u * .6; tr.point(k.s + L, e.line.d[tr.wrap(Math.round((k.s + L) / tr.step))], p); const dx = p.x - k.x, dz = p.z - k.z, S = Math.sin(k.yaw), C = Math.cos(k.yaw), a = Math.atan2(dx * C - dz * S, dx * S + dz * C) - Math.atan2(k.v, u) * .5 - (k.r - u * w.line.k[tr.wrap(Math.round(k.s / tr.step))]) * .25;
      q.push(a); const seen = q.length > 6 ? q.shift() : 0, key = !hands || Math.abs(seen) < .022 ? 0 : Math.sign(seen), rate = key === 0 ? 5.5 : Math.sign(key) !== Math.sign(st) ? 6.5 : 2.6 - Math.min(1, u / 70) * .9; st += Math.max(-rate / 30, Math.min(rate / 30, key - st));
      k.step(1 / 30, e.drive(1 / 30, { throttle: gas, brake: 0, steer: st }, null)); t += 1 / 30; vm = Math.max(vm, k.mph); if (k.off) off += 1 / 30; if (k.hit > 1.2 && ph <= 1.2) hits++; ph = k.hit; if (e.stuck > 1.6) { resets++; e.stuck = 0; k.reset(k.s, 0); }
      if (++f % 30 === 0) put('easyat', k.x, k.y, k.z, k.s, k.u, k.v);
    }
    put('laptime', t); put('easysum', k.dist >= end, w.prof[c.id].time, off, hits, resets, vm, (e.clean / e.t * 100) | 0);
  }
}
// what each column is, for the report: p metres, v m/s, t seconds of lap time, o anything else
const KIND = { at: 'pppp', pt: 'ppp', near: 'oppp' + 'oppp', line: 'p', tr: 'ppppp' + 'vvv', rail: 'ppppp' + 'v', lapat: 'ppppvv', easyat: 'ppppvv', railat: 'ppppv', laptime: 't', prof: 'v', guide: 'ppp', eline: 'pvv' };
function compare(a, b) {
  const r = { lines: a.length, same: 0, p: 0, v: 0, t: 0, o: 0, first: null, early: 0, shape: a.length === b.length };
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const x = a[i].split(' '), y = b[i].split(' '); if (x[0] !== y[0] || x.length !== y.length) { r.shape = false; r.first ??= `${i}: ${x[0]} / ${y[0]}`; break; }
    let same = true, worst = 0; for (let j = 1; j < x.length; j++) { const p = Number(x[j]), q = Number(y[j]); if (p === q || Object.is(p, q)) continue; same = false; const d = Number.isFinite(p - q) ? Math.abs(p - q) : Infinity, k = KIND[x[0]]?.[j - 1] ?? 'o'; if (d > r[k]) r[k] = d; worst = Math.max(worst, d); }
    if (same) r.same++; else if (worst > 1e-6) r.first ??= `line ${i} (${x[0]})`;
  }
  return r;
}
const RUN = { probe, trace, straight, lap, rail: rails, easy: easies }, dir = path.join(ROOT, 'build/native/check');
if (process.argv[2] === '--job') { const [kind, ...a] = process.argv[3].split(':'); RUN[kind](...a); let t = out.join('\n') + '\n'; if (kind === 'trace') fs.writeFileSync(path.join(dir, `${process.argv[3].replaceAll(':', '-')}.events.json`), JSON.stringify(events)); fs.writeFileSync(process.argv[4], t); }
else {
  const t0 = Date.now(), run = promisify(execFile), env = { DEVELOPER_DIR: '/Applications/Xcode.app/Contents/Developer', ...process.env }, core = path.join(ROOT, 'native/core'), bin = path.join(dir, 'check'), N = os.cpus().length;
  fs.mkdirSync(path.join(dir, 'out'), { recursive: true }); writeData();
  const src = fs.readdirSync(core).filter(f => f.endsWith('.cpp')), flags = ['-std=c++20', '-O2', '-fno-rtti', '-fno-exceptions', '-Wall'];
  await Promise.all(src.map(f => run('xcrun', ['clang++', ...flags, '-c', path.join(core, f), '-o', path.join(dir, f + '.o')], { env }).then(r => r.stderr && console.log(r.stderr))));
  await run('xcrun', ['clang++', ...src.map(f => path.join(dir, f + '.o')), '-o', bin], { env }); console.log(`data and build ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  const closed = ['ring', 'laguna', 'sebring', 'vir', 'roadamerica'], jobs = [...ROADS.map(r => `easy:${r}`), ...closed.flatMap(r => ORDER.map(c => `lap:${r}:${c}`)), ...ROADS.flatMap(r => [`trace:${r}`, `probe:${r}`, `rail:${r}`]), 'straight'].filter(j => j.includes(process.argv[2] ?? ''));
  const res = {}, queue = [...jobs];
  await Promise.all(Array.from({ length: N }, async () => { for (let j; (j = queue.shift());) {
    const f = path.join(dir, 'out', j.replaceAll(':', '-')), big = { maxBuffer: 1 << 28 };
    const [, c] = await Promise.all([run(process.execPath, [process.argv[1], '--job', j, f + '.js.txt'], big), run(bin, [path.join(ROOT, 'build/native'), j], big)]); fs.writeFileSync(f + '.cpp.txt', c.stdout);
    const a = fs.readFileSync(f + '.js.txt', 'utf8').trim().split('\n'), b = c.stdout.trim().split('\n'); res[j] = compare(a, b); res[j].a = a.filter(l => /^(laptime|qss|straight|lapsum|easysum|railsum) /.test(l)); res[j].b = b.filter(l => /^(laptime|qss|straight|lapsum|easysum|railsum) /.test(l));
  } }));
  const e = x => x === 0 ? '0' : x.toExponential(1);
  console.log('\njobs      identical lines          max position m  max speed m/s  max lap time s  max other');
  let ok = true;
  for (const kind of ['probe', 'trace', 'straight', 'lap', 'rail', 'easy']) {
    const L = jobs.filter(j => j.split(':')[0] === kind).map(j => res[j]); if (!L.length) continue; const m = k => Math.max(...L.map(r => r[k])), s = k => L.reduce((a, r) => a + r[k], 0);
    console.log(kind.padEnd(10), `${s('same')}/${s('lines')}`.padEnd(24), e(m('p')).padEnd(15), e(m('v')).padEnd(14), e(m('t')).padEnd(15), e(m('o')));
  }
  for (const j of jobs) if (!res[j].shape || res[j].first) { ok = false; console.log('  differs:', j, res[j].shape ? '' : '(line count or order)', 'first over 1e-6 at', res[j].first); }
  const F = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`, nums = l => l.split(' ').slice(1).map(Number);
  console.log('\nlaps (JS | C++)');
  for (const j of jobs) {
    const [kind, road, car] = j.split(':'), r = res[j], pick = (L, tag) => L.filter(l => l.startsWith(tag + ' ')).map(nums);
    if (kind === 'lap') console.log(' driver', road, car, F(pick(r.a, 'laptime')[0][0]), '|', F(pick(r.b, 'laptime')[0][0]), `QSS ${F(pick(r.a, 'qss')[0][0])}`);
    if (kind === 'rail' || kind === 'easy') console.log(` ${kind.padEnd(6)}`, road, pick(r.a, 'laptime').map(v => F(v[0])).join(' '), '|', pick(r.b, 'laptime').map(v => F(v[0])).join(' '));
    if (kind === 'straight') pick(r.a, 'straight').forEach((v, i) => { const w = pick(r.b, 'straight')[i]; console.log(' straight', ORDER[i], `0-60 ${v[0].toFixed(2)}|${w[0].toFixed(2)} 1/4 ${v[1].toFixed(2)}@${v[2].toFixed(0)}|${w[1].toFixed(2)}@${w[2].toFixed(0)} top ${v[3].toFixed(0)}|${w[3].toFixed(0)} 60-0 ${v[4].toFixed(0)}|${w[4].toFixed(0)} ft`); });
  }
  const ev = {}; for (const j of jobs) if (j.startsWith('trace')) for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(dir, j.replaceAll(':', '-') + '.events.json'))))) ev[k] = (ev[k] ?? 0) + v;
  console.log('\ntraces covered (frames):', JSON.stringify(ev)); console.log(`${jobs.length} jobs, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(ok ? 0 : 1);
}
