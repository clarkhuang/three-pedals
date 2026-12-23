// node native/tools/check-sound.mjs : the same scripted 20 s through the JavaScript sound and through native/sound, compared. Nothing is played.
// engines: js/audio.js in node with a stand-in context and the real worklet processor, against the C++ voices before the mix
// mix:     js/audio.js in headless Chromium's OfflineAudioContext (the real Web Audio nodes, Math.random seeded), against the C++ output
// At 48 kHz Chromium's clock rounds some calls into the next 128 frames, so the engines' random draws part company and the mix only
// agrees statistically. At 65536 Hz every block time is exact in binary, so the "-exact" runs compare the graph itself.
// PASS is the engines within 1 dB a band, and no allocation in render. The mix figures are printed to be read.
import { execFile } from 'child_process'; import { promisify } from 'util'; import fs from 'fs'; import path from 'path'; import { open } from '../../dev/shot.mjs';
const run = promisify(execFile), ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(ROOT, 'dev/out/n/sound'), Q = 128, t0 = Date.now(); fs.mkdirSync(OUT, { recursive: true });
const SPECS = [{ id: 't', redline: 7500 }, { id: 's', redline: 7500 }, { id: 'g', redline: 9000 }], RUNS = [...'tsg'].flatMap(c => [[c, c, 48000], [c + '-exact', c, 65536]]);
// idle, pulls through the gears (outside, then from the seat), lift-off, braking with blips, squeal and grass, then cabin, trackside pass and volume
function script(car, sr) {
  const red = SPECS.find(c => c.id === car).redline, ev = [], others = SPECS.filter(c => c.id !== car); let z = 0, rpm = 850, speed = 0, gear = 1, boost = 0, hold = 0;
  const at = (t, type, ...a) => ev.push({ q: Math.round(t * sr / Q), type, a });
  for (let i = 0; i < 1200; i++) { const t = i / 60; let load = 0, slip = 0, off = false;
    if (t < 2) rpm = 850 + 25 * Math.sin(t * 9);
    else if (t < 9) { if (t < 2.02) rpm = 3000; load = 1; speed += (7 - gear) / 60 * 1.5; rpm += (red - 2500) / (60 * (.6 + gear * .45)); if (hold > 0) { hold--; load = 0; rpm -= 220; } else if (rpm > red - 150 && gear < 5) { gear++; hold = 7; at(t, 'C', 1, t > 4 && t < 6 ? 1 : 0); } }
    else if (t < 12) rpm = Math.max(2200, rpm - 30);
    else if (t < 14) { speed = Math.max(18, speed - 12 / 60); rpm -= 25; if (i === 750 || i === 810) { gear--; rpm += 1500; at(t, 'C', 0, 0); } if ((i >= 750 && i < 759) || (i >= 810 && i < 819)) load = .75; }
    else if (t < 16) { speed = 30; load = .45; rpm = 4200 + 400 * Math.sin(t * 7); slip = 1.05 + .4 * Math.min(1, (t - 14) * 2); off = t > 15.5; }
    else { speed = 45; load = t < 17.5 ? .7 : 1; rpm = t < 17.5 ? 3800 + (t - 16) * 900 : 5000 + (t - 17.5) * 800; }
    boost += ((car === 'g' ? 0 : load * Math.min(1, rpm / 4000)) - boost) * .06; z += speed / 60;
    const inside = (t > 4 && t < 6) || (t > 10.5 && t < 11.5) || (t > 16 && t < 17.5), pass = t >= 17.5, pz = pass ? z - speed * (t - 18.5) : 0;
    const ear = inside ? { pos: { x: .35, y: 1.15, z: z - .2 }, vel: { x: 0, z: speed }, right: { x: -1, z: 0 } } : pass ? { pos: { x: 7, y: 1.2, z: pz }, vel: { x: 0, z: 0 }, right: { x: 0, z: 1 } } : { pos: { x: -1.5, y: 1.6, z: z - 6.5 }, vel: { x: 0, z: speed }, right: { x: -1, z: 0 } };
    const cars = [{ id: car, rpm, load, boost, pos: { x: 0, y: .5, z }, vel: { x: 0, z: speed } }, ...others.map((o, j) => ({ id: o.id, rpm: 3000 + 1800 * Math.sin(t * (.7 + j * .4)), load: Math.sin(t * (1.3 + j)) > 0 ? 1 : .1, boost: .5, pos: { x: j ? 3 : -3, y: .5, z: z - 14 - j * 12 + 8 * Math.sin(t * .6) }, vel: { x: 0, z: speed } }))];
    if (i < 1188) at(t, 'U', i > 1140 ? cars.slice(0, 2) : cars, car, inside, ear, { speed, slip, off });
    if (i === 780) at(t, 'T', 2); if (i === 1110) at(t, 'T', 5); if (i === 1140) at(t, 'V', .5); if (i === 1170) at(t, 'Q');
  }
  return { sr, quanta: Math.ceil(20 * sr / Q), ev: ev.sort((a, b) => a.q - b.q) };
}
const line = ({ q, type, a }) => { if (type !== 'U') return [q, type, ...a].join(' '); const [cars, focus, inside, e, m] = a; return [q, type, focus, +inside, cars.length, ...cars.flatMap(c => [c.id, c.rpm, c.load, c.boost, c.pos.x, c.pos.y, c.pos.z, c.vel.x, c.vel.z]), e.pos.x, e.pos.y, e.pos.z, e.vel.x, e.vel.z, e.right.x, e.right.z, m.speed, m.slip, +m.off].join(' '); };
const call = (s, { type, a }) => type === 'U' ? s.update(...a, 1 / 60) : type === 'C' ? s.clunk(!!a[0], !!a[1]) : type === 'T' ? s.thud(a[0]) : type === 'V' ? s.volume(a[0]) : s.quiet();

// --- child process: the engines in node
if (process.argv[2] === 'stems') {
  const [name, car, sr] = process.argv.slice(3), S = script(car, +sr), procs = {}, voices = [];
  class Param { constructor(v) { this.v = this.target = this.value = v; this.kq = this.cap = this.age = 0; } setTargetAtTime(v, t, tau) { this.arrive(); this.target = Math.fround(v); this.kq = 1 - Math.exp(-Q / (tau * S.sr)); this.cap = 10 * tau * S.sr; this.age = 0; } setValueAtTime() {} linearRampToValueAtTime() {} exponentialRampToValueAtTime() {}
    arrive() { const e = 4.539992975e-05, t = this.target; if (this.v !== t && (this.age > this.cap || (t === 0 ? Math.abs(this.v) < e : Math.abs(t - this.v) < e * Math.abs(t)))) this.v = t; }
    block() { this.arrive(); const r = this.v, t = this.target; if (r !== t) { this.v = Math.fround(r + (t - r) * this.kq); this.age += Q; } return r; } } // k-rate setTargetAtTime as Blink plays it
  const node = () => new Proxy({ connect: n => n, start() {}, stop() {} }, { get: (o, k) => k in o ? o[k] : typeof k === 'string' && k !== 'then' ? (o[k] = new Param(0)) : undefined });
  globalThis.sampleRate = S.sr; globalThis.AudioWorkletProcessor = class {}; globalThis.registerProcessor = (n, C) => { procs[n] = C; };
  globalThis.window = { AudioContext: class { constructor() { this.sampleRate = S.sr; this.currentTime = 0; this.audioWorklet = { addModule: async () => {} }; for (const n of ['Gain', 'BiquadFilter', 'DynamicsCompressor', 'Convolver', 'BufferSource', 'StereoPanner']) this['create' + n] = node; } resume() { return Promise.resolve(); } createBuffer(c, n) { const d = Array.from({ length: c }, () => new Float32Array(n)); return { getChannelData: i => d[i] }; } } };
  globalThis.AudioWorkletNode = class { constructor(x, n, o) { const p = new procs[n](o), params = new Map(procs[n].parameterDescriptors.map(d => [d.name, new Param(d.defaultValue)])); voices.push({ p, params }); this.parameters = params; this.connect = m => m; } };
  const { Sound } = await import('../../js/audio.js'), s = new Sound(); await s.start(SPECS);
  const out = voices.map(() => new Float32Array(S.quanta * Q)), vals = {}; for (const [k] of voices[0].params) vals[k] = new Float32Array(1); let at = 0;
  for (let q = 0; q < S.quanta; q++) { while (at < S.ev.length && S.ev[at].q <= q) call(s, S.ev[at++]); voices.forEach((v, c) => { for (const [k, p] of v.params) vals[k][0] = p.block(); v.p.process(null, [[out[c].subarray(q * Q, (q + 1) * Q)]], vals); }); }
  SPECS.forEach((c, i) => fs.writeFileSync(`${OUT}/${name}.js.${c.id}.f32`, out[i])); process.exit(0);
}

// --- the mix in Chromium
async function browser(S) {
  const { pg, close } = await open('js/specs.js');
  try { const b64 = await pg.evaluate(async ({ S, SPECS, call }) => {
    let a = 1; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, a | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const x = new OfflineAudioContext(2, S.quanta * 128, S.sr); window.AudioContext = function () { return x; }; const { Sound } = await import('/js/audio.js'), s = new Sound(); await s.start(SPECS); const f = eval(call);
    const by = new Map(); for (const e of S.ev) (by.get(e.q) ?? by.set(e.q, []).get(e.q)).push(e);
    for (const [q, list] of by) if (q) x.suspend((q * 128 - 1) / S.sr).then(() => { for (const e of list) f(s, e); x.resume(); }); for (const e of by.get(0) ?? []) f(s, e);
    const r = await x.startRendering(), L = r.getChannelData(0), R = r.getChannelData(1), m = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { m[2 * i] = L[i]; m[2 * i + 1] = R[i]; }
    return await new Promise(k => { const rd = new FileReader(); rd.onload = () => k(rd.result.split(',')[1]); rd.readAsDataURL(new Blob([m])); });
  }, { S, SPECS, call: `(${call})` });
    const b = Buffer.from(b64, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  } finally { await close(); }
}

// --- comparison: 0.1 s windows, loudness and 1/3 octaves
const NF = 8192; const fft = (re, im) => { for (let i = 1, j = 0; i < NF; i++) { let b = NF >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const a = re[i]; re[i] = re[j]; re[j] = a; } } for (let len = 2; len <= NF; len <<= 1) { const wr = Math.cos(-2 * Math.PI / len), wi = Math.sin(-2 * Math.PI / len); for (let s = 0; s < NF; s += len) for (let j = 0, cr = 1, ci = 0; j < len / 2; j++) { const a = s + j, b = a + len / 2, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; const n = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = n; } } };
const BANDS = Array.from({ length: 31 }, (_, i) => 1000 * 2 ** ((i - 17) / 3)), db = x => 10 * Math.log10(x + 1e-20);
function analyse(x, sr) {
  const W = Math.round(sr / 10), bin = BANDS.map(f => [Math.ceil(f * 2 ** (-1 / 6) * NF / sr), Math.min(NF / 2, Math.ceil(f * 2 ** (1 / 6) * NF / sr))]), out = [];
  for (let s = 0; s + W <= x.length; s += W) { const re = new Float64Array(NF), im = new Float64Array(NF); let ms = 0; for (let i = 0; i < W; i++) { ms += x[s + i] ** 2; re[i] = x[s + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / W)); } fft(re, im); out.push({ loud: db(ms / W), bands: bin.map(([a, b]) => { let e = 0; for (let k = a; k < b; k++) e += re[k] ** 2 + im[k] ** 2; return e; }) }); }
  return out;
}
function compare(a, b, sr, st) {
  const A = analyse(a, sr), B = analyse(b, sr), tot = [BANDS.map(() => 0), BANDS.map(() => 0)];
  A.forEach((w, i) => { w.bands.forEach((e, k) => { tot[0][k] += e; tot[1][k] += B[i].bands[k]; }); if (w.loud < -70) return; st.loud.push([Math.abs(B[i].loud - w.loud), i / 10]); const top = Math.max(...w.bands); w.bands.forEach((e, k) => { if (e > top * 1e-4) st.win.push(Math.abs(db(B[i].bands[k]) - db(e))); }); }); // bands within 40 dB of the window's loudest
  const top = Math.max(...tot[0]); tot[0].forEach((e, k) => { if (e > top * 1e-6) st.long.push([Math.abs(db(tot[1][k]) - db(e)), Math.round(BANDS[k])]); });
  for (let i = 0; i < a.length; i++) { st.err += (a[i] - b[i]) ** 2; st.sig += a[i] ** 2; }
}
const stats = () => ({ loud: [], win: [], long: [], err: 0, sig: 0 });
function report(label, st) {
  const loud = st.loud.map(v => v[0]), worst = l => l.reduce((m, v) => v[0] > m[0] ? v : m, [0, 0]), win = st.win.sort((a, b) => a - b), mean = l => l.reduce((s, v) => s + v, 0) / (l.length || 1), pc = p => win[Math.floor((win.length - 1) * p)] ?? 0, L = worst(st.loud), B = worst(st.long);
  console.log(`  ${label.padEnd(8)} loudness/0.1s mean ${mean(loud).toFixed(3)} max ${L[0].toFixed(2)} dB (${L[1]}s) | 1/3 oct whole run max ${B[0].toFixed(3)} dB (${B[1]} Hz) | per 0.1s mean ${mean(win).toFixed(3)} p99 ${pc(.99).toFixed(2)} max ${pc(1).toFixed(2)} dB | difference ${db(st.err / (st.sig + 1e-20)).toFixed(0)} dB`);
  return B[0] <= 1 && pc(.99) <= 1;
}
function wav(file, x, ch, sr) { const h = Buffer.alloc(44), d = new Int16Array(x.length); for (let i = 0; i < x.length; i++) d[i] = Math.round(Math.max(-1, Math.min(1, x[i])) * 32767); h.write('RIFF'); h.writeUInt32LE(36 + d.byteLength, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(ch, 22); h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * ch * 2, 28); h.writeUInt16LE(ch * 2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.byteLength, 40); fs.writeFileSync(file, Buffer.concat([h, Buffer.from(d.buffer)])); }
const f32 = f => { const b = fs.readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };

const env = { ...process.env, DEVELOPER_DIR: process.env.DEVELOPER_DIR || '/Applications/Xcode.app/Contents/Developer' }, cc = (...a) => run('xcrun', ['clang++', '-std=c++20', '-O3', ...a], { env, cwd: path.join(ROOT, 'native/sound') });
await Promise.all(['synth', 'flat6', 'check'].map(n => cc('-c', n + '.cpp', '-o', `${OUT}/${n}.o`))); await cc(`${OUT}/synth.o`, `${OUT}/flat6.o`, `${OUT}/check.o`, '-o', `${OUT}/check`);
const speed = []; for (const [name, car, sr] of RUNS) { const S = script(car, sr); fs.writeFileSync(`${OUT}/${name}.script`, `${sr} ${S.quanta}\n${S.ev.map(line).join('\n')}\n`); speed.push([name, JSON.parse((await run(`${OUT}/check`, [`${OUT}/${name}.script`, OUT, name])).stdout)]); } // one at a time, for an honest clock
const mixes = await Promise.all(RUNS.map(async ([name, car, sr]) => (await Promise.all([browser(script(car, sr)), run(process.execPath, [process.argv[1], 'stems', name, car, sr])]))[0]));
let ok = true;
RUNS.forEach(([name, car, sr], r) => {
  console.log(`${name}: car ${car} at ${sr} Hz`); const js = mixes[r], cpp = f32(`${OUT}/${name}.mix.f32`), eng = stats(), mix = stats();
  for (const c of SPECS) compare(f32(`${OUT}/${name}.js.${c.id}.f32`), f32(`${OUT}/${name}.${c.id}.f32`), sr, eng);
  for (const ch of [0, 1]) compare(js.filter((_, i) => i % 2 === ch), cpp.filter((_, i) => i % 2 === ch), sr, mix);
  ok = report('engines', eng) && ok; report('mix', mix);
  if (sr === 48000) { wav(`${OUT}/${name}-js.wav`, js, 2, sr); wav(`${OUT}/${name}-cpp.wav`, cpp, 2, sr); wav(`${OUT}/${name}-engine-js.wav`, f32(`${OUT}/${name}.js.${car}.f32`), 1, sr); wav(`${OUT}/${name}-engine-cpp.wav`, f32(`${OUT}/${name}.${car}.f32`), 1, sr); }
});
for (const [name, s] of speed) console.log(`speed ${name.padEnd(8)}: ${(s.seconds / s.wall).toFixed(0)} seconds of audio per second (${(100 * s.wall / s.seconds).toFixed(2)}% of one core), allocations in render: ${s.allocs}`);
for (const f of fs.readdirSync(OUT)) if (/\.(f32|o|script)$/.test(f) || f === 'check') fs.rmSync(path.join(OUT, f));
ok = ok && speed.every(([, s]) => !s.allocs); console.log(`${ok ? 'PASS' : 'FAIL'} in ${((Date.now() - t0) / 1000).toFixed(0)} s. Sound in ${OUT}`); process.exit(ok ? 0 : 1);
