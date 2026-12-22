// Wheels, tyres, discs and calipers. Local axes: x = outward, y up, z forward; built for the left side.
import * as THREE from 'three';
const V2 = THREE.Vector2;
function tyreTex(brand) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#777'; g.fillRect(0, 0, 2048, 256);
  // v: 0..0.42 sidewall, 0.42..1 tread
  g.fillStyle = '#6a6a6a'; g.fillRect(0, 150, 2048, 106); g.fillStyle = '#343434';
  for (const y of [172, 196, 222]) g.fillRect(0, y, 2048, 7); for (let x = 0; x < 2048; x += 32) { g.save(); g.translate(x, 150); g.transform(1, 0, -.5, 1, 0, 0); g.fillRect(0, 0, 4, 20); g.fillRect(14, 82, 4, 26); g.restore(); }
  g.fillStyle = '#5c5c5c'; for (let x = 0; x < 2048; x += 6) g.fillRect(x, 132, 2, 14);
  g.fillStyle = '#8f8f8f'; g.font = 'italic 900 50px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [512, 1536]) { g.save(); g.translate(x, 84); g.scale(1.5, 1); g.fillText(brand, 0, 0); g.restore(); }
  g.font = '700 22px Arial'; g.fillStyle = '#828282'; for (const x of [0, 1024, 2048]) g.fillText(brand === 'MICHELIN' ? 'PILOT SPORT CUP 2   315/30 ZR21' : '305/30 ZR21 (104Y)  NA', x, 84);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function discTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#9a9da0'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(60,62,66,.25)'; for (let r = 90; r < 256; r += 2.5) { g.lineWidth = Math.random() * 1.6; g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); }
  g.fillStyle = '#1c1d1f'; for (let i = 0; i < 48; i++) for (let k = 0; k < 4; k++) { const a = (i + k * .33) / 48 * Math.PI * 2, r = 165 + k * 24; g.beginPath(); g.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 3.4, 0, 7); g.fill(); }
  g.fillStyle = '#26282a'; g.beginPath(); g.arc(256, 256, 138, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// one spoke segment as a tapered, chamfered bar from (r0,a0) to (r1,a1); face height follows a dish curve
function bar(P, w0, w1, dep, out) { // P: [[y,z,x]...] centreline points in the wheel plane with face height x
  const n = P.length, v = out.v, id = out.i, b0 = v.length / 3, prof = [[-1, -1], [-1, -.22], [-.66, 0], [.66, 0], [1, -.22], [1, -1]];
  for (let k = 0; k < n; k++) { const a = P[Math.max(0, k - 1)], b = P[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ty = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, w = (w0 + (w1 - w0) * k / (n - 1)) / 2; for (const [s, h] of prof) v.push(P[k][2] + h * dep, P[k][0] - tz * s * w, P[k][1] + ty * s * w); }
  const m = prof.length; for (let k = 0; k < n - 1; k++) for (let j = 0; j < m - 1; j++) { const a = b0 + k * m + j; id.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
}
const dish = (r, R) => .012 - .030 * Math.sin(Math.min(1, r / R) * Math.PI) * .9; // concave centre
function spokes(kind, R) {
  const o = { v: [], i: [] }, pt = (r, a, lift = 0) => [Math.cos(a) * r, Math.sin(a) * r, dish(r, R) + lift], T = Math.PI * 2;
  // spoke paths in rim radii and degrees, read off the flattened configurator wheel photos; every design repeats five times
  const D = Math.PI / 180, run = (q, w0, w1, dep) => { const P = []; for (let k = 0; k < q.length - 1; k++) for (let j = k ? 1 : 0; j <= 5; j++) { const t = j / 5, [r0, a0] = q[k], [r1, a1] = q[k + 1], y = r0 * Math.cos(a0) + (r1 * Math.cos(a1) - r0 * Math.cos(a0)) * t, z = r0 * Math.sin(a0) + (r1 * Math.sin(a1) - r0 * Math.sin(a0)) * t; P.push(pt(Math.hypot(y, z) * R, Math.atan2(z, y))); } bar(P, w0, w1, dep, o); };
  const W = { spyder: [[[[.26, 8], [.44, 9], [.66, 17.4]], .027, .021, .034], [[[.64, 17.0], [.99, 11]], .017, .012, .030], [[[.64, 17.6], [.99, 28]], .017, .012, .030]], gts: [[[[.20, 9], [.30, 7.5], [.985, 23.6]], .030, .010, .040]], gt3: [[[[.20, 11], [.34, 8.2], [.46, 5.6], [.985, 18.6]], .024, .013, .038], [[[.44, 0], [.52, 0]], .030, .012, .030]] }[kind];
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) for (const [q, w0, w1, dep] of W) run(q.map(([r, a]) => [r, k * T / 5 + s * a * D]), w0, w1, dep);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.v, 3)); g.setIndex(o.i); const h = g.toNonIndexed(); h.computeVertexNormals(); return h;
}
const shared = {};
export function buildWheel(c, front, left, M) {
  const R = front ? c.Rf : c.Rr, rim = front ? .262 : .275, W = front ? (c.wing ? .255 : .245) : (c.wing ? .315 : .305), g = new THREE.Group(), spin = new THREE.Group(), brand = c.wing ? 'MICHELIN' : 'P ZERO';
  const T = shared[brand] ??= tyreTex(brand), D = shared.disc ??= discTex();
  const hw = W / 2, tp = [[rim - .004, hw - .022], [rim + .008, hw - .006], [rim + .03, hw + .001], [(rim + R) / 2 + .005, hw + .002], [R - .024, hw - .006], [R - .009, hw - .018], [R - .002, hw - .038], [R, hw * .5], [R, 0], [R, -hw * .5], [R - .002, -hw + .038], [R - .012, -hw + .014], [rim + .02, -hw + .002], [rim - .004, -hw + .02]].map(p => new V2(p[0], p[1])).reverse();
  const tyre = new THREE.LatheGeometry(tp, 72); const uv = tyre.attributes.uv, vs = [0, .06, .2, .42, .5, .55, .6, .75, .82, .75, .6, .5, .2, 0]; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - vs[tp.length - 1 - i % tp.length]);
  const lathe = geo => { geo.rotateZ(-Math.PI / 2); return geo; };
  M.tyre[brand] ??= new THREE.MeshStandardMaterial({ map: T, color: 0x34363a, roughness: .86, metalness: 0, bumpMap: T, bumpScale: 1.2 });
  const add = (geo, mat, p = spin) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; p.add(m); return m; };
  add(lathe(tyre), M.tyre[brand]);
  const bp = [[rim - .004, hw - .020], [rim + .004, hw - .010], [rim + .002, hw - .004], [rim - .010, hw - .008], [rim - .016, hw - .03], [rim - .030, hw - .07], [rim - .034, -hw + .05], [rim - .012, -hw + .02], [rim - .002, -hw + .018]].map(p => new V2(p[0], p[1])).reverse(); add(lathe(new THREE.LatheGeometry(bp, 64)), M.rim);
  const sp = add(spokes(c.wheel, rim - .006), M.rim); sp.position.x = hw - .030; 
  const hub = add(new THREE.CylinderGeometry(c.wheel === 'spyder' ? .080 : .062, .080, .034, c.wheel === 'spyder' ? 10 : 40).rotateZ(-Math.PI / 2), M.rim); hub.position.x = hw - .034;
  const cap = add(new THREE.CylinderGeometry(c.wheel === 'spyder' ? .034 : .050, c.wheel === 'spyder' ? .036 : .053, .012, 36).rotateZ(-Math.PI / 2), c.wheel === 'spyder' ? M.cap : M.black); cap.position.x = hw - .010;
  if (c.wheel === 'spyder') for (let k = 0; k < 5; k++) { const b = add(new THREE.CylinderGeometry(.0125, .0125, .008, 16).rotateZ(-Math.PI / 2), M.black), a = k * Math.PI * .4; b.position.set(hw - .0145, Math.cos(a) * .060, Math.sin(a) * .060); }
  const dr = (c.wing ? (front ? .205 : .195) : c.id === 's' ? (front ? .204 : .190) : .175), disc = add(new THREE.CylinderGeometry(dr, dr, .034, 56).rotateZ(-Math.PI / 2), [M.steel, M.disc ??= new THREE.MeshStandardMaterial({ map: D, metalness: .75, roughness: .42 }), M.disc]); disc.position.x = hw - .125;
  g.add(spin);
  // fast-spinning wheels read as a soft radial smear
  const bc = document.createElement('canvas'); bc.width = bc.height = 256; const x = bc.getContext('2d'), gr = x.createRadialGradient(128, 128, 0, 128, 128, 128); const al = c.wheel === 'spyder' ? [[0, 1], [.24, 1], [.3, .62], [.55, .40], [.8, .34], [.97, .36], [1, .9]] : [[0, 1], [.22, 1], [.3, .62], [.6, .34], [.9, .24], [1, .9]]; al.forEach(([p, a]) => gr.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = gr; x.beginPath(); x.arc(128, 128, 127, 0, 7); x.fill();
  const bm = M.rim.clone(); bm.transparent = true; bm.map = bm.alphaMap = null; bm.map = new THREE.CanvasTexture(bc); bm.depthWrite = false; const blur = new THREE.Mesh(new THREE.CircleGeometry(rim - .004, 48).rotateY(Math.PI / 2), bm); blur.position.x = hw - .042; blur.visible = false; g.add(blur);
  // caliper sits still, behind the hub on the front axle and ahead of it at the rear
  const sh = new THREE.Shape(), a0 = -.62, a1 = .62, ri = dr - .075, ro = dr + .020; sh.absarc(0, 0, ro, a0, a1, false); sh.absarc(0, 0, ri, a1, a0, true); const cg = new THREE.ExtrudeGeometry(sh, { depth: .085, bevelEnabled: true, bevelSize: .007, bevelThickness: .008, bevelSegments: 3, curveSegments: 14 }); cg.rotateY(Math.PI / 2); cg.translate(hw - .172, 0, 0); if (front) cg.rotateX(0); const cal = new THREE.Mesh(cg, M.caliper); cal.rotation.x = front ? 0 : Math.PI; cal.castShadow = true; g.add(cal);
  const word = shared.word ??= (() => { const w = document.createElement('canvas'); w.width = 512; w.height = 80; const q = w.getContext('2d'); q.fillStyle = '#f2f2f0'; q.font = '800 62px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.scale(1.2, 1); q.fillText('PORSCHE', 213, 42); const t = new THREE.CanvasTexture(w); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }); })();
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(.135, .021).rotateZ(-Math.PI / 2).rotateY(Math.PI / 2), word); badge.position.set(hw - .172 + .0945, 0, (front ? -1 : 1) * (dr - .026)); badge.scale.z = left ? 1 : -1; g.add(badge);
  if (!left) g.scale.x = -1; sp.material = M.rim; g.userData = { spin, sp, blur, cal }; g.traverse(m => { if (m.isMesh) m.receiveShadow = true; }); return g;
}
