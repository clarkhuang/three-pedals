// What a car can hit, from the same map that draws it: walls, tyre stacks, fences, buildings, bridge piers and tree trunks. native/tools/core-data.mjs writes it out for the driving.
// One row each: from x, z to x, z, half its thickness, and what it is
export const CONCRETE = 0, FENCE = 1, TYRES = 2, TREE = 3, BUILDING = 4;
// The map's walls start bare, some a metre or two from the tarmac, and a car with two wheels on the grass was led in behind them. So the end that meets the traffic is turned away from the road, as circuits build them: up to 18 m of it, out to 8 m from the tarmac, as far as there is room beside other walls, the pit lane and other stretches of road
export function flare(tr, w) {
  if (w.length < 5) return w; const hw = tr.width / 2, P = []; for (let k = 1; k + 1 < w.length; k += 2) P.push([w[k], w[k + 1]]); const n = P.length, near = (x, z) => tr.nearest(x, z), way = (p, q) => { const h = tr.h[near(...p).i]; return (q[0] - p[0]) * Math.sin(h) + (q[1] - p[1]) * Math.cos(h); };
  const back = way(P[0], P[1]) < 0; if (back) P.reverse(); if (way(P[0], P[1]) <= 0) return w; const [x, z] = P[0], r = near(x, z), d0 = Math.abs(r.d), sd = Math.sign(r.d), out = hw + 8 - d0; if (out < (w[0] === 2 ? 4 : 1)) return w;
  const gap = (px, pz) => { let m = 1e9; for (const o of tr.walls) { if (o === w || (o[0] === 2 && w[0] !== 2)) continue; for (let k = 1; k + 3 < o.length; k += 2) { const dx = o[k + 2] - o[k], dz = o[k + 3] - o[k + 1], t = Math.max(0, Math.min(1, ((px - o[k]) * dx + (pz - o[k + 1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(px - o[k] - dx * t, pz - o[k + 1] - dz * t)); } } return m; };
  if (gap(x, z) < 1.5) return w; const h = tr.h[r.i], F = []; for (let a = 2; a <= 18; a += 2) { const e = out * (a / 18) ** 1.5, px = x - Math.sin(h) * a + Math.cos(h) * sd * e, pz = z - Math.cos(h) * a - Math.sin(h) * sd * e, q = near(px, pz); if (q.dist < hw + 1 || Math.abs(q.d) < d0 - 1.5 || gap(px, pz) < 1.5 || (q.dist > hw + 3 && tr.paved?.(px, pz))) break; F.unshift([px, pz]); }
  if (F.length < 2) return w; const all = [...F, ...P]; if (back) all.reverse(); return [w[0], ...all.flat()];
}
// a wall from the map as points a step apart, each with its way across, how far it is from the road, and whether cars arrive hard there, which is where the tyres are. face: which side looks at the track
export function wallRun(tr, w, height) { w = flare(tr, w);
  const R = [], q = {}; let s = 0, face = 0, hot = 0; for (let k = 1; k + 1 < w.length; k += 2) { const x = w[k], z = w[k + 1], h = R.at(-1); if (h) { const d = Math.hypot(x - h.x, z - h.z); if (d < .4) continue; s += d; } R.push({ x, z, s, y: height(x, z) }); } if (R.length < 2) return null;
  R.forEach((v, i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; v.nx = (b.z - a.z) / l; v.nz = -(b.x - a.x) / l; const r = tr.nearest(v.x, v.z); v.d = Math.abs(r.d); const hd = tr.h[r.i], lx = Math.cos(hd) * -Math.sign(r.d), lz = -Math.sin(hd) * -Math.sign(r.d); face += v.nx * lx + v.nz * lz; let k0 = 0; for (let a = 0; a <= 70; a += 14) k0 = Math.max(k0, -tr.at(r.s - a, q).k * Math.sign(r.d)); v.hot = k0 > .013 && v.d < 60; hot += v.hot; });
  return { R, face: Math.sign(face) || 1, tyres: hot > 1 };
}
// where the piers of one bridge stand, clear of the tarmac: how far along the bridge from its middle, how tall, and the place
export function piers(tr, [s, a, len, wd, x, z], height) {
  const o = [], hw = tr.width / 2, y = tr.at(s, {}).y + (wd > 4 ? 5.6 : 5.2), c = Math.cos(a), sn = Math.sin(a); for (const e of [-1, 1]) for (let k = 0; k < 2; k++) { const u = e * (k ? len / 2 - .6 : Math.min(len / 2 - 1, hw + 7.5)), px = x + sn * u, pz = z + c * u, h = y - height(px, pz); if (Math.abs(tr.nearest(px, pz).d) >= hw + 3 && h >= .6) o.push({ u, h, x: px, z: pz }); } return o;
}
// both ends of an open road are closed off, or you could back off the beginning of it into nothing: how far along, and how far out to each side
export const gates = tr => tr.closed ? [] : [[12, tr.width / 2 + 2.4], [tr.length - 12, tr.width / 2 + 2.4]];
const TRUNK = { oak: .0195, maple: .0145, pine: .0125, fir: .0125 }; // half as thick as this much of its height, as native/tools/trees.js grows them. Bushes give way
export function solids(tr, ground, buildings, grove) {
  const o = [], H = (x, z) => ground.height(x, z), real = tr.look.real, hw = tr.width / 2, far = real ? 62 : hw + (tr.wall ?? 4.2) + 1; const add = (...v) => o.push(v), box = (x, z, ux, uz, a, b, k) => { const c = [[a, b], [a, -b], [-a, -b], [-a, b]].map(([u, v]) => [x + ux * u - uz * v, z + uz * u + ux * v]); c.forEach((q, i) => add(...q, ...c[(i + 1) % 4], .05, k)); };
  if (real) for (const w of tr.walls) { const q = wallRun(tr, w, H); if (!q) continue; const { R, face } = q; for (let i = 0; i + 1 < R.length; i++) { const a = R[i], b = R[i + 1]; add(a.x, a.z, b.x, b.z, w[0] === 2 ? .05 : .28, w[0] === 2 ? FENCE : CONCRETE); if (w[0] !== 2 && q.tyres && a.hot && b.hot) add(a.x + a.nx * .7 * face, a.z + a.nz * .7 * face, b.x + b.nx * .7 * face, b.z + b.nz * .7 * face, .33, TYRES); } }
  if (real) for (const [x, z, a, b, th] of buildings) { const r = tr.nearest(x, z); if (Math.abs(r.d) > far + Math.hypot(a, b) / 2) continue; box(x, z, Math.cos(th), Math.sin(th), a / 2, b / 2, BUILDING); }
  if (real) for (const b of tr.bridges) for (const v of piers(tr, b, H)) box(v.x, v.z, Math.cos(b[1]), -Math.sin(b[1]), b[3] < 4 ? .25 : b[3] * .35, .35, CONCRETE);
  for (const [x, z] of real ? tr.trees ?? [] : []) add(x, z, x, z, .2, TREE);
  for (const [s, e] of gates(tr)) { const a = tr.point(s, -e, {}), b = tr.point(s, e, {}); add(a.x, a.z, b.x, b.z, .25, FENCE); }
  const cells = new Map(); for (let i = 0; i < tr.n; i++) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const p = Math.floor(tr.x[i] / 64) + a, q = Math.floor(tr.z[i] / 64) + b; cells.set(p + ',' + q, [p, q]); }
  for (const [a, b] of cells.values()) { const T = grove.cell(a, b).o; for (let i = 0; i < T.length; i += 7) { const r = TRUNK[T[i]]; if (r && tr.nearest(T[i + 1], T[i + 3]).dist < far) add(T[i + 1], T[i + 3], T[i + 1], T[i + 3], Math.max(.14, r * T[i + 4] * 1.1), TREE); } }
  return Float32Array.from(o.flat());
}
