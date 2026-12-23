// The wheel face as one casting: spokes, hub and rim flow into each other with fillets and a chamfered edge.
// Spoke paths are [radius, degrees, width] in units of the rim's radius, read off Porsche's wheel close-ups
// flattened to a straight-on view (tools/body/wheelref.py). Each design is one half sector, mirrored and turned five times.
import * as THREE from 'three';
const D = Math.PI / 180, CAST = {
  spyder: { hub: .285, k: .034, L: [[[.34, 6, .062], [.42, 10, .062], [.52, 14.2, .063], [.63, 18.6, .066]], [[.62, 18.2, .050], [.80, 13, .041], [1.0, 9.0, .036]], [[.62, 19, .050], [.80, 24, .041], [1.0, 28.4, .036]], [[.385, 0, .060], [.385, 11, .060]], [[.31, 0, .11], [.31, 7, .11]]], pit: [.238, .068] },
  gts: { hub: .215, k: .040, L: [[[.20, 3, .10], [.29, 6.5, .070], [.36, 11, .050], [.47, 16.2, .043], [.62, 20.4, .040], [1.0, 24.6, .035]], [[.275, 0, .085], [.275, 5, .085]]] },
  cs: { hub: .22, k: .020, L: [[[.47, 0, .075], [.60, 7.5, .058], [.80, 13.6, .048], [1.0, 17.6, .042]], [[.20, 36, .16], [.30, 20, .055], [.40, 9.5, .050], [.47, 1, .060]]], pit: [.262, .058] }, // 20/21-inch Carrera S wheel
  mag: { hub: .30, k: .050, L: [[[.28, 0, .26], [.40, 0, .20], [.50, 0, .17]], [[.44, 4, .11], [.55, 8.5, .075], [.75, 14, .055], [1.0, 19.5, .040]]] }, // the GT3's forged magnesium wheel
  gt3: { hub: .215, k: .030, L: [[[.20, 13, .05], [.30, 8.4, .040], [.42, 5.2, .042]], [[.43, 0, .050], [.43, 4, .050], [.52, 10, .046], [.70, 15.2, .041], [1.0, 18.2, .037]]] },
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
// distance to the metal's edge, negative inside; y up, z across, in rim radii
function field(W) {
  const S = []; let n = 0; for (const p of W.L) for (const s of [1, -1]) for (const t of [0, 72]) { n++; for (let i = 0; i < p.length - 1; i++) { const [r0, a0, w0] = p[i], [r1, a1, w1] = p[i + 1], A = (s * a0 + t) * D, B = (s * a1 + t) * D; S.push([r0 * Math.cos(A), r0 * Math.sin(A), r1 * Math.cos(B), r1 * Math.sin(B), w0 / 2, w1 / 2, n]); } }
  return (y, z) => { const r = Math.hypot(y, z); let d = smin(r - W.hub, .955 - r, W.k), e = 9, g = 9, was = 1; for (const [ay, az, by, bz, w0, w1, n] of S) { if (n !== was) { e = smin(e, g, .018); g = 9; was = n; } const uy = by - ay, uz = bz - az, t = Math.min(1, Math.max(0, ((y - ay) * uy + (z - az) * uz) / (uy * uy + uz * uz))), q = Math.hypot(y - ay - uy * t, z - az - uz * t) - w0 - (w1 - w0) * t; g = Math.min(g, q); } d = smin(d, smin(e, g, .018), W.k); if (W.pit) d = Math.max(d, W.pit[1] - Math.hypot(y - W.pit[0], z)); return d; };
}
export function castWheel(kind, R, dep = .036) {
  const W = CAST[kind], f = field(W), dish = r => .010 - .034 * Math.sin(Math.min(1, r) * Math.PI) * (.72 + .24 * r) + .006 * Math.max(0, r - .94) / .06, H = (y, z) => dish(Math.hypot(y, z)), BV = .0055; // the bevel's width in rim radii
  const NR = 56, NA = 36, r0 = .10, rad = j => r0 + (1 - r0) * Math.pow(j / NR, .9), pos = [], nor = [], idx = [], side = [], F = []; const at = (i, j) => { const r = rad(j), a = i / NA * 36 * D; return [r * Math.cos(a), r * Math.sin(a)]; };
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) F.push(f(...at(i, j)) + BV);
  const key = new Map(), put = (k, y, z) => { let v = key.get(k); if (v !== undefined) return v; v = pos.length / 3; const e = .003, gy = (H(y + e, z) - H(y - e, z)) / (2 * e * R), gz = (H(y, z + e) - H(y, z - e)) / (2 * e * R), l = Math.hypot(1, gy, gz); pos.push(H(y, z), y * R, z * R); nor.push(1 / l, -gy / l, -gz / l); key.set(k, v); return v; };
  const id = (i, j) => j * (NA + 1) + i, cut = (a, b, pa, pb) => { let lo = 0, hi = 1, t = F[a] / (F[a] - F[b]), q; const sg = F[a] < 0; for (let n = 0; n < 5; n++) { q = [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t]; if ((f(...q) + BV < 0) === sg) lo = t; else hi = t; t = (lo + hi) / 2; } return q; };
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], P = c.map(q => at(...q)), K = c.map(q => id(...q)), poly = [], rimd = [];
    for (let q = 0; q < 4; q++) { const n = (q + 1) % 4, ia = F[K[q]] < 0, ib = F[K[n]] < 0; if (ia) poly.push(put(K[q], ...P[q])); if (ia !== ib) { const x = cut(K[q], K[n], P[q], P[n]), v = put(K[q] < K[n] ? K[q] + '_' + K[n] : K[n] + '_' + K[q], ...x); poly.push(v); rimd.push([x, ia]); } }
    for (let q = 1; q < poly.length - 1; q++) idx.push(poly[0], poly[q + 1], poly[q]);
    if (rimd.length === 2) { // the flank, leaning out as it goes back so it catches light
      if (!rimd[0][1]) rimd.reverse(); const b0 = pos.length / 3; for (const [[y, z]] of rimd) { const e = .002, gy = f(y + e, z) - f(y - e, z), gz = f(y, z + e) - f(y, z - e), l = Math.hypot(gy, gz) || 1, ny = gy / l, nz = gz / l, x = H(y, z), Y = (y + ny * BV) * R, Z = (z + nz * BV) * R, x1 = x - BV * R * .75, back = x - dep * (.65 + .35 * Math.min(1, Math.hypot(y, z)));
        pos.push(x, y * R, z * R, x1, Y, Z, x1, Y, Z, back, Y + ny * .0055, Z + nz * .0055); nor.push(.92, ny * .39, nz * .39, .45, ny * .89, nz * .89, .16, ny * .987, nz * .987, .16, ny * .987, nz * .987); }
      for (const o of [0, 2]) side.push(b0 + o, b0 + o + 4, b0 + o + 1, b0 + o + 4, b0 + o + 5, b0 + o + 1);
    }
  }
  const n = pos.length / 3, PP = new Float32Array(n * 30), NN = new Float32Array(n * 30), II = []; for (let k = 0; k < 10; k++) { const m = k & 1 ? -1 : 1, a = (k >> 1) * 72 * D, c = Math.cos(a), s = Math.sin(a); for (let v = 0; v < n; v++) { const o = (k * n + v) * 3; for (const [src, dst] of [[pos, PP], [nor, NN]]) { const y = src[v * 3 + 1], z = src[v * 3 + 2] * m; dst[o] = src[v * 3]; dst[o + 1] = y * c - z * s; dst[o + 2] = y * s + z * c; } } }
  const turn = L => { for (let k = 0; k < 10; k++) for (let q = 0; q < L.length; q += 3) II.push(k * n + L[q], k * n + L[q + (k & 1 ? 2 : 1)], k * n + L[q + (k & 1 ? 1 : 2)]); }; turn(idx); const nf = II.length; turn(side);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(PP, 3)); g.setAttribute('normal', new THREE.BufferAttribute(NN, 3)); g.setIndex(II); g.addGroup(0, nf, 0); g.addGroup(nf, II.length - nf, 1); return g; // the face, which some wheels have machined bright, then the flanks
}
// caliper: a flat face for the name, ribs over the pistons behind it, rounded ends. x out, arc centred on +z
export function castCaliper(ri, ro, half, dep) {
  const NU = 72, NV = 16, v = [], id = [], sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let i = 0; i <= NU; i++) for (let j = -1; j <= NV + 1; j++) { const u = i / NU * 2 - 1, t = Math.min(1, Math.max(0, j / NV)), e = Math.pow(Math.abs(u), 5), lo = ri + .012 * e, hi = ro - .016 * e - .004 * (1 - Math.abs(Math.cos(u * 7.5))) * (Math.abs(u) < .8 ? 1 : 0), r = lo + (hi - lo) * t, a = u * half, out = j < 0 || j > NV; const rib = sm(.50, .60, t) * (.012 - .009 * Math.pow(Math.abs(Math.sin(u * 6.6)), .7) * (Math.abs(u) < .78 ? 1 : 0)), edge = sm(0, .14, t) * sm(0, .16, 1 - t) * sm(0, .10, 1 - Math.abs(u)), end = .006 * sm(.74, .80, Math.abs(u)); const h = out ? -dep : (.010 + rib * .9 - end - .010 * sm(.62, 1, t)) * edge - .006 * (1 - edge); v.push(h, Math.sin(a) * r, Math.cos(a) * r); }
  const m = NV + 3; for (let i = 0; i < NU; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; id.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); g.computeVertexNormals(); return g;
}
