// node native/tools/core-data.mjs : what native/core reads. Facts stay in js/; this computes the arrays the way the game does and writes them out.
// build/native/data/cars.json, build/native/roads/<id>/track.{json,bin}
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { fileURLToPath } from 'url';
import { Track } from '../../js/track.js'; import { Ground } from '../../js/terrain.js'; import { CARS, ORDER } from '../../js/specs.js'; import { GRIP, REF } from '../../js/rail.js'; import { grove } from '../../js/flora.js'; import { solids } from '../../js/solid.js';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const ROADS = ['bigsur', 'drag', 'ring', 'laguna', 'sebring', 'vir', 'roadamerica'];
const read = f => fs.readFileSync(path.join(ROOT, 'assets', f)), json = f => JSON.parse(read(f));
// 8-bit, non-interlaced PNG to its raw samples, with no colour conversion, as the game reads the mask
function png(b) {
  let p = 8, w, h, ch; const idat = [];
  while (p < b.length) { const n = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n); if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = { 0: 1, 2: 3, 4: 2, 6: 4 }[d[9]]; if (d[8] !== 8 || !ch || d[12]) throw new Error('unexpected PNG kind'); } if (type === 'IDAT') idat.push(d); p += n + 12; }
  const raw = zlib.inflateSync(Buffer.concat(idat)), s = w * ch, out = Buffer.alloc(s * h);
  for (let y = 0; y < h; y++) { const f = raw[y * (s + 1)]; for (let x = 0; x < s; x++) { const a = x >= ch ? out[y * s + x - ch] : 0, u = y ? out[(y - 1) * s + x] : 0, c = x >= ch && y ? out[(y - 1) * s + x - ch] : 0; let v = raw[y * (s + 1) + 1 + x]; if (f === 1) v += a; else if (f === 2) v += u; else if (f === 3) v += (a + u) >> 1; else if (f === 4) { const q = a + u - c, qa = Math.abs(q - a), qu = Math.abs(q - u), qc = Math.abs(q - c); v += qa <= qu && qa <= qc ? a : qu <= qc ? u : c; } out[y * s + x] = v & 255; } }
  return { w, h, ch, data: out };
}
// the Track and Ground that world.js loadWorld makes, with tr.paved and tr.land at the real circuits
export function loadRoad(id) {
  const tr = new Track(json(`geo/${id}.json`)), oj = json(`ortho_${id}.json`), px = png(read(`mask_${id}.png`));
  const m = new Uint8Array(oj.mask.w * oj.mask.h); for (let i = 0; i < m.length; i++) m[i] = Math.round(px.data[i * px.ch] / 85);
  const bare = tr.look.real ? Uint8Array.from(m, (_, i) => px.data[i * px.ch + 1]) : null, g = new Ground(tr, oj, m, bare); if (bare) { tr.paved = (x, z) => g.bareAt(x, z) > 110; tr.land = (x, z) => g.height(x, z); }
  return { id, tr, g, oj, bare };
}
// a straight flat road for the straight-line figures
export const flatRoad = () => new Track({ name: 'flat', closed: false, width: 12, base: 0, names: [], step: 4, x: Array(3000).fill(0), z: Array.from({ length: 3000 }, (_, i) => i * 80), y: Array(3000).fill(0) });
function writeTrack(dir, id, tr, oj, bare, solid) {
  const T = tr.terrain, arrays = {}, parts = []; let at = 0;
  const put = (name, a) => { if (!a) return; const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4; arrays[name] = [at, a.length]; parts.push(b, Buffer.alloc(pad)); at += b.length + pad; };
  for (const k of ['x', 'z', 'y', 'h', 'k', 'bank', 'g', 'kv', 'sp', 'ap']) put(k, tr[k]);
  if (tr.wl) { put('wl0', tr.wl[0]); put('wl1', tr.wl[1]); } put('terrain', T?.h); put('bare', bare); put('solid', solid);
  const head = { id, name: tr.name, closed: !!tr.closed, width: tr.width, step: tr.step, length: tr.length, n: tr.n, names: tr.names, walls: tr.walls, spans: tr.spans, bowls: tr.bowls, look: tr.look, sea: tr.sea, tone: tr.tone, terrain: T && { x0: T.x0, z0: T.z0, cell: T.cell, nx: T.nx, nz: T.nz }, ground: oj && { x0: oj.x0, z0: oj.z0, cell: oj.mask.cell, w: oj.mask.w, h: oj.mask.h }, arrays };
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'track.json'), JSON.stringify(head)); fs.writeFileSync(path.join(dir, 'track.bin'), Buffer.concat(parts)); return at;
}
export function writeData(out = path.join(ROOT, 'build/native')) {
  fs.mkdirSync(path.join(out, 'data'), { recursive: true }); fs.writeFileSync(path.join(out, 'data/cars.json'), JSON.stringify({ order: ORDER, cars: CARS, grip: GRIP, ref: REF }));
  const sizes = {}; for (const id of ROADS) { const r = loadRoad(id); sizes[id] = writeTrack(path.join(out, 'roads', id), id, r.tr, r.oj, r.bare, solids(r.tr, r.g, json(`buildings_${id}.json`), grove(r.g))); }
  writeTrack(path.join(out, 'check/flat'), 'flat', flatRoad()); return sizes;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log('track.bin bytes', writeData());
