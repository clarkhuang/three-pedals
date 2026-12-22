// The 911 bodies. Each surface was measured from the configurator's studio renders (see docs/body-pipeline.md):
// a grid of points, nose to tail and centreline to sill, for the +x half of the car. Metres, +z forward.
// assets/body_<id>.json  base64 of: Int16 rows, columns, crest height, 0; Int16 xyz in 0.1 mm; Uint8 sky visibility per point;
//   Int8 xyz of the smooth directions the paint reflects with
// assets/skin_<id>_a.webp  colour of everything that is not paint, laid out along (columns, rows)
// assets/skin_<id>_m.webp  R paint, G glass, B lens (0.5 glossy, 1 lit)
// assets/skin_<id>_r.webp  straight-on tiles: tail colour, tail mask, then crest colour and mask
// assets/skin_<id>_l.webp  distances, exact at any zoom: R to a panel gap, G into the window glass, B into a headlamp (tools/body/redraw.py)
import * as THREE from 'three';
const store = {};
const tex = (url, srgb) => new THREE.TextureLoader().loadAsync(url).then(t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.flipY = false; return t; });
export async function loadBody(id, root = 'assets/') {
  if (store[id]) return store[id];
  const [bin, a, m, r, l] = await Promise.all([fetch(root + `body_${id}.json`).then(q => q.json()).then(q => Uint8Array.from(atob(q.b64), c => c.charCodeAt(0)).buffer), tex(root + `skin_${id}_a.webp`, true), tex(root + `skin_${id}_m.webp`, false), tex(root + `skin_${id}_r.webp`, false), tex(root + `skin_${id}_l.webp`, false)]);
  const k = surface(bin); return store[id] = { ...k, tx: { a, m, r, l, crest: k.crest } };
}
export const body = id => store[id];
function surface(bin) {
  const [RN, CN, cy] = new Int16Array(bin, 0, 4), n = RN * CN, q = new Int16Array(bin, 8, n * 3), sky = new Uint8Array(bin, 8 + n * 6, n), pos = Float32Array.from(q, v => v / 1e4);
  // normals from the grid, mirrored over the centreline so the bonnet and roof have no ridge
  const nor = new Float32Array(n * 3), P = (a, b, o) => { const i = (Math.max(0, Math.min(RN - 1, a)) * CN + Math.min(CN - 1, Math.abs(b))) * 3; return o.set(b < 0 ? -pos[i] : pos[i], pos[i + 1], pos[i + 2]); };
  const u = new THREE.Vector3(), v = new THREE.Vector3(), d1 = new THREE.Vector3(), d2 = new THREE.Vector3();
  for (let a = 0; a < RN; a++) for (let b = 0; b < CN; b++) { d1.subVectors(P(a + 1, b, u), P(a - 1, b, v)); d2.subVectors(P(a, b + 1, u), P(a, b - 1, v)); d2.cross(d1).normalize().toArray(nor, (a * CN + b) * 3); }
  // where the file carries them, use the calmer directions made for reflections (tools/body/gloss.py)
  if (bin.byteLength >= 8 + n * 10) { const g = new Int8Array(bin, 8 + n * 7, n * 3); for (let i = 0; i < n; i++) u.set(g[i * 3], g[i * 3 + 1], g[i * 3 + 2]).normalize().toArray(nor, i * 3); }
  // both halves in one buffer
  const pp = new Float32Array(n * 6), nn = new Float32Array(n * 6), uv = new Float32Array(n * 4), ao = new Float32Array(n * 2), idx = [];
  for (let i = 0; i < n; i++) for (const s of [0, 1]) { const k = i + s * n, o = k * 3, m = s ? -1 : 1; for (let c = 0; c < 3; c++) { pp[o + c] = pos[i * 3 + c] * (c ? 1 : m); nn[o + c] = nor[i * 3 + c] * (c ? 1 : m); } uv[k * 2] = (i % CN) / (CN - 1); uv[k * 2 + 1] = Math.floor(i / CN) / (RN - 1); ao[k] = sky[i] / 255; }
  for (let a = 0; a < RN - 1; a++) for (let b = 0; b < CN - 1; b++) { const i = a * CN + b, j = i + 1, k = i + CN, l = k + 1; idx.push(i, j, k, j, l, k, i + n, k + n, j + n, j + n, k + n, l + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pp, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('sky', new THREE.BufferAttribute(ao, 1)); g.setIndex(idx);
  // half width of the car at a given length and height
  const DW = 480, DH = 150, D = new Float32Array(DW * DH);
  for (let i = 0; i < n; i++) { const x = pos[i * 3], c = Math.round((pos[i * 3 + 2] + 2.4) / 4.8 * DW), j = Math.round(pos[i * 3 + 1] / 1.5 * DH); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const k = (j + b) * DW + c + a; if (k >= 0 && k < D.length && x > D[k]) D[k] = x; } }
  const sideX = (z, y) => D[Math.max(0, Math.min(DH - 1, Math.round(y / 1.5 * DH))) * DW + Math.max(0, Math.min(DW - 1, Math.round((z + 2.4) / 4.8 * DW)))];
  // the point under a texel of the 1408 x 3072 sheets
  const at = (x, y) => { const p = Math.max(0, Math.min(CN - 1.001, x / 1408 * (CN - 1))), q = Math.max(0, Math.min(RN - 1.001, y / 3072 * (RN - 1))), i = q | 0, j = p | 0, f = p - j, h = q - i, o = (i * CN + j) * 3, w = CN * 3, c = k => (pos[o + k] * (1 - f) + pos[o + 3 + k] * f) * (1 - h) + (pos[o + w + k] * (1 - f) + pos[o + w + 3 + k] * f) * h; return new THREE.Vector3(c(0), c(1), c(2)); };
  return { geo: g, sideX, at, RN, CN, pos, crest: cy / 1e4 };
}
