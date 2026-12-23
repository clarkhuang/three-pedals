// Gathers three.js meshes into one binary and one JSON file that native/src/pack.cpp reads.
// Three.js is right handed, Wicked left handed: x changes sign, so the car's left is -x over there, and every triangle is turned round to keep facing out.
import * as THREE from 'three';
export const post = (f, body) => fetch('/save/' + f, { method: 'POST', body });
export class Pack {
  constructor() { this.bin = []; this.at = 0; this.meshes = []; this.mats = []; this.nodes = []; this.keys = new Map(); this.tex = new Map(); this.jobs = []; }
  put(a) { const o = this.at, u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); this.bin.push(u); this.at += u.length; const pad = (4 - u.length % 4) % 4; if (pad) { this.bin.push(new Uint8Array(pad)); this.at += pad; } return o; }
  node(name, pos = [0, 0, 0], quat = [0, 0, 0, 1], parent = -1) { this.nodes.push({ name, pos: [-pos[0], pos[1], pos[2]], quat: [quat[0], -quat[1], -quat[2], quat[3]], parent }); return this.nodes.length - 1; }
  mat(o) { const k = JSON.stringify(o); let i = this.keys.get(k); if (i === undefined) { this.keys.set(k, i = this.mats.length); this.mats.push(o); } return i; }
  image(img, name, flip) { if (this.tex.has(img)) return this.tex.get(img); const f = name + '.png', c = new OffscreenCanvas(img.width, img.height), g = c.getContext('2d'); if (flip) { g.translate(0, img.height); g.scale(1, -1); } g.drawImage(img, 0, 0); this.jobs.push(c.convertToBlob({ type: 'image/png' }).then(b => post(this.dir + f, b))); this.tex.set(img, f); return f; }
  // m: matrix into the node's space. col: Float32Array rgb, linear. inst: array of Matrix4 in world space
  mesh(name, geo, mat, { m, node = -1, uv, uv2, col, inst, tag, flip, turf, lift = 0 } = {}) {
    const p = geo.attributes.position, q = geo.attributes.normal, n = p.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), v = new THREE.Vector3(), nm = m && new THREE.Matrix3().getNormalMatrix(m), neg = !!(m && m.determinant() < 0) !== !!flip;
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); P[i * 3] = -v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; v.fromBufferAttribute(q, i); if (nm) v.applyMatrix3(nm); v.normalize(); N[i * 3] = -v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z; }
    if (name === 'verge') for (let i = 0; i < n; i++) if (N[i * 3 + 1] < 0) for (let c = 0; c < 3; c++) N[i * 3 + c] *= -1; // grass grows along these
    if (lift) for (let i = 0; i < n * 3; i++) P[i] += N[i] * lift;
    let ix = geo.index ? Uint32Array.from(geo.index.array) : Uint32Array.from({ length: n }, (_, i) => i); if (neg) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    // blocks share one big vertex buffer: keep only the points this one uses
    let UV = uv ?? (geo.attributes.uv && Float32Array.from(geo.attributes.uv.array)), C = col, V = uv2; const used = new Set(ix); if (used.size < n * .9) { const mp = new Int32Array(n).fill(-1); let k = 0; for (const i of [...used].sort((a, b) => a - b)) mp[i] = k++; const cut = (a, s) => { const o = new Float32Array(k * s); for (let i = 0; i < n; i++) if (mp[i] >= 0) for (let c = 0; c < s; c++) o[mp[i] * s + c] = a[i * s + c]; return o; }; const PP = cut(P, 3), NN = cut(N, 3); if (UV) UV = cut(UV, 2); if (C) C = cut(C, 3); if (V) V = cut(V, 2); if (turf) turf = cut(turf, 1); ix = ix.map(i => mp[i]); return this.raw(name, PP, NN, UV, C, ix, mat, node, inst, tag, V, turf); }
    return this.raw(name, P, N, UV, C, ix, mat, node, inst, tag, V, turf);
  }
  raw(name, P, N, UV, C, ix, mat, node, inst, tag, V, turf) {
    const o = { name, mat, node, nv: P.length / 3, ni: ix.length, p: this.put(P), n: this.put(N), i: this.put(ix) }; if (tag) o.tag = tag; if (UV) o.uv = this.put(UV); if (V) o.uv2 = this.put(V); if (turf?.some(v => v > 0)) o.turf = this.put(turf);
    if (C) { const b = new Uint8Array(C.length / 3 * 4); for (let i = 0; i < C.length / 3; i++) { for (let c = 0; c < 3; c++) b[i * 4 + c] = Math.round(255 * Math.min(1, Math.max(0, C[i * 3 + c]))); b[i * 4 + 3] = 255; } o.c = this.put(b); }
    if (inst) { const F = new THREE.Matrix4().makeScale(-1, 1, 1), t = new THREE.Vector3(), r = new THREE.Quaternion(), s = new THREE.Vector3(), a = new Float32Array(inst.length * 10); inst.forEach((M, i) => { new THREE.Matrix4().multiplyMatrices(F, M).multiply(F).decompose(t, r, s); a.set([t.x, t.y, t.z, r.x, r.y, r.z, r.w, s.x, s.y, s.z], i * 10); }); o.inst = [this.put(a), inst.length]; }
    this.meshes.push(o); return o;
  }
  async save(name, extra = {}) { await Promise.all(this.jobs); await post(`${this.dir}${name}.bin`, new Blob(this.bin)); await post(`${this.dir}${name}.json`, JSON.stringify({ ...extra, nodes: this.nodes, mats: this.mats, meshes: this.meshes })); return `${name}: ${this.meshes.length} meshes, ${this.mats.length} materials, ${(this.at / 1048576).toFixed(1)} MB, ${this.meshes.reduce((a, m) => a + m.ni / 3 * (m.inst?.[1] ?? 1), 0) | 0} triangles`; }
}
// a three.js standard material as plain numbers
export function plain(p, m, tag) {
  const c = m.color ?? { r: 1, g: 1, b: 1 }, e = m.emissive, basic = m.isMeshBasicMaterial, o = { c: [c.r, c.g, c.b].map(v => +v.toFixed(4)), r: +(basic ? 1 : m.roughness ?? .8).toFixed(3), m: +(basic ? 0 : m.metalness ?? 0).toFixed(3) };
  if (m.clearcoat) { o.cc = m.clearcoat; o.cr = +m.clearcoatRoughness.toFixed(3); } if (m.opacity < 1 || m.transparent) o.a = +m.opacity.toFixed(3); if (m.side === THREE.DoubleSide) o.d2 = 1; if (m.alphaTest) o.at = m.alphaTest;
  if (e && (e.r + e.g + e.b) * m.emissiveIntensity > 0) o.e = [e.r, e.g, e.b, m.emissiveIntensity].map(v => +v.toFixed(3)); if (basic) o.unlit = +(c.r + c.g + c.b > .1);
  const T = m.map ?? m.alphaMap; if (T?.image?.width) o.tx = p.image(T.image, `${p.prefix}_${p.tex.size}`, T.flipY); if (tag) o.tag = tag; return p.mat(o);
}
