// Parts that stand off the body: mirrors, wheel-arch liners, front lip, sills, tailpipes and the GT3's wing.
// Positions were read off the same studio renders as the body (metres; see docs/body-pipeline.md).
import * as THREE from 'three';
import { ARCH } from './carskin.js';
const geo = (v, id) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); g.computeVertexNormals(); return g; };
const plate = (pts, holes, depth, bevel = .003) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[1], p[0]))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[1], p[0])))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }); g.rotateY(-Math.PI / 2); return g; }; // points are [y, z]; the plate lies in the car's side plane
const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), true, 'centripetal').getSpacedPoints(n).slice(0, n);

export function addParts(c, K, M, paint, mk) {
  const bx = (w, h, d, m, x, y, z) => mk(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  // wheel-arch liners start just inside the skin, so the paint edge itself draws the arch
  const liner = new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: .95, side: THREE.DoubleSide });
  for (const [z, y, r0] of ARCH) for (const s of [1, -1]) {
    const n = 48, r = r0 - .004, X = [], v = [], id = []; for (let i = 0; i <= n; i++) { const a = -.30 + (Math.PI + .60) * i / n; X.push(K.sideX(z + Math.cos(a) * r, Math.max(.2, y + Math.sin(a) * r)) || .8); }
    for (let i = 0; i <= n; i++) { const a = -.30 + (Math.PI + .60) * i / n, w = X.slice(Math.max(0, i - 3), i + 4), x = Math.min(...w) - .022, Z = z + Math.cos(a) * r, Y = Math.max(.16, y + Math.sin(a) * r); v.push(x * s, Y, Z, .45 * s, Y, Z); if (i < n) { const o = i * 2; id.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
    mk(geo(v, id), liner).castShadow = false;
  }
  // front lip follows the nose in plan
  { const e = c.wing ? .055 : .018, half = []; for (let b = 0; b < K.CN; b++) { const o = b * 3; if (K.pos[o + 2] > 1.62) half.push([K.pos[o], K.pos[o + 2]]); } const all = [...half.slice(1).reverse().map(p => [-p[0], p[1]]), ...half], sh = new THREE.Shape(); all.forEach(([x, z], i) => sh[i ? 'lineTo' : 'moveTo'](x * (1 + e * .3), z + e)); sh.lineTo(.78, 1.60); sh.lineTo(-.78, 1.60);
    const g = new THREE.ExtrudeGeometry(sh, { depth: .014, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 }); g.rotateX(Math.PI / 2); mk(g, M.black, 0, c.wing ? .128 : .150, 0); }
  for (const s of [1, -1]) { bx(.05, .05, 1.60, M.black, s * .80, .165, .0); if (c.wing) bx(.07, .012, 1.62, M.black, s * .855, .140, .0); }
  // mirrors: the outline seen from behind, drawn forward into a rounded cap; dark band and foot underneath
  const ring = curve([[1.004, .925], [.985, .962], [.945, .981], [.880, .985], [.822, .980], [.797, .952], [.797, .900], [.815, .868], [.874, .853], [.940, .862], [.985, .886]], 44), N = 14;
  for (const s of [1, -1]) {
    const v = [], pi = [], bi = []; for (let j = 0; j <= N; j++) { const t = j / N, k = Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.6))), z = .222 + .205 * t; for (const p of ring) { const cx = .895 - .03 * t, cy = .918 - .006 * t; v.push((cx + (p.x - .900) * (.22 * (1 - t) + .78 * k + .001)) * s, cy + (p.y - .920) * (.10 * (1 - t) + .90 * k + .001), z); } }
    const n = ring.length; for (let j = 0; j < N; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, d = a + n, e = b + n, y = (v[a * 3 + 1] + v[e * 3 + 1]) / 2, x = Math.abs(v[a * 3]), q = s > 0 ? [a, b, d, b, e, d] : [a, d, b, b, d, e]; (y < .893 && j > 1 && x < .955 && y > .868 || (x < .84 && y < .893) ? bi : pi).push(...q); }
    mk(geo(v, pi), paint); mk(geo(v, bi), M.black);
    const rim = [], ri = [], gl = [s * .9, .92, .236], gi = []; ring.forEach((p, i) => { rim.push(p.x * s, p.y, .222, (.9 + (p.x - .9) * .90) * s, .92 + (p.y - .92) * .86, .230); gl.push((.9 + (p.x - .9) * .90) * s, .92 + (p.y - .92) * .86, .234); const a = i * 2, b = ((i + 1) % n) * 2, u = i + 1, w = (i + 1) % n + 1; ri.push(...(s > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); gi.push(...(s > 0 ? [0, w, u] : [0, u, w])); });
    mk(geo(rim, ri), M.gloss); mk(geo(gl, gi), M.mirror ??= new THREE.MeshPhysicalMaterial({ color: 0xcfd6dc, metalness: 1, roughness: .03 }));
    const X = K.sideX(.39, .80) - .012, f = [[.905, .885, .33], [.905, .885, .42], [.835, .872, .43], [.822, .882, .33], [X + .018, .802, .355], [X + .012, .800, .435], [X - .03, .835, .445], [X - .03, .845, .345]].flatMap(p => [p[0] * s, p[1], p[2]]), q = [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]; mk(geo(f, s > 0 ? q.flatMap((_, i) => i % 3 ? [] : [q[i], q[i + 2], q[i + 1]]) : q), M.black);
  }
  // tailpipes: only the bright rims stand proud, the bores are recessed into the bumper
  const bore = new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: .6, roughness: .55, side: THREE.BackSide });
  for (const s of [1, -1]) { const [x, y, z, rx, ry] = c.wing ? [.060, .253, -2.236, .043, .043] : [.417, .292, -2.212, .070, .046]; const o = mk(new THREE.TorusGeometry(1, .085, 10, 44), M.titan, s * x, y, z); o.scale.set(rx, ry, c.wing ? .055 : .06); const k = mk(new THREE.CircleGeometry(1, 36).rotateY(Math.PI), M.dark, s * x, y, z + .004); k.scale.set(rx * .97, ry * .97, 1); }
  if (!c.wing) return;
  // GT3: swan-neck wing. Blade painted on top, bare underneath; side plates lean outwards as they drop
  { const n = 30, sec = [[-.150, .022], [-.10, .008], [-.03, -.006], [.05, -.010], [.11, -.002], [.135, .010], [.132, .020], [.10, .022], [.03, .014], [-.05, .018], [-.11, .030], [-.150, .032]], v = [], up = [], dn = [], m = sec.length; // [z, y] from the trailing edge, underside first
    for (let i = 0; i <= n; i++) { const x = -.684 + 1.368 * i / n, u = Math.abs(x) / .684; for (const [z, y] of sec) v.push(x, 1.066 + y - .022 * u ** 3, -1.930 + z * (1 - .10 * u * u)); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, d = a + m, e = b + m; (j > 5 && j < 11 ? up : dn).push(a, b, d, b, e, d); } mk(geo(v, up), paint); mk(geo(v, dn), M.carbon); }
  for (const s of [1, -1]) {
    const ep = mk(plate([[1.048, -1.718], [1.085, -1.745], [1.106, -1.785], [1.108, -2.050], [1.090, -2.080], [1.046, -2.098], [.969, -2.050], [.969, -2.020], [1.003, -1.779], [1.022, -1.735]], [], .008), paint, s * .684 + .004, 0, 0); ep.position.set(s * .690 + .004, 0, 0); ep.rotation.z = s * .22; ep.position.x -= s * Math.sin(.22) * -1.06; ep.position.y += 1.06 * (1 - Math.cos(.22));
    mk(plate([[.940, -1.600], [1.075, -1.660], [1.120, -1.700], [1.134, -1.745], [1.136, -2.020], [1.110, -2.050], [1.085, -2.040], [1.080, -1.850], [1.000, -1.815], [.915, -1.812], [.905, -1.700]], [[[1.004, -1.708], [1.004, -1.756], [.950, -1.742], [.952, -1.690]], [[1.100, -1.725], [1.104, -1.800], [1.040, -1.770], [1.040, -1.712]]], .012), M.black, s * .455 + .006, 0, 0);
  }
  for (const x of [-.44, -.29, .29, .44]) bx(.010, .09, .24, M.black, x, .185, -2.06);
}
