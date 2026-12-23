// Wheels, tyres, discs and calipers. Local axes: x = outward, y up, z forward; built for the left side.
import * as THREE from 'three';
import { castWheel, castCaliper } from './wheelcast.js';
const V2 = THREE.Vector2;
function tyreTex(brand) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#5f5f5f'; g.fillRect(0, 0, 2048, 256);
  // v: 0..0.42 sidewall, 0.42..1 tread
  g.fillStyle = '#6a6a6a'; g.fillRect(0, 150, 2048, 106); g.fillStyle = '#343434';
  for (const y of [172, 196, 222]) g.fillRect(0, y, 2048, 7); for (let x = 0; x < 2048; x += 32) { g.save(); g.translate(x, 150); g.transform(1, 0, -.5, 1, 0, 0); g.fillRect(0, 0, 4, 20); g.fillRect(14, 82, 4, 26); g.restore(); }
  g.fillStyle = '#5c5c5c'; for (let x = 0; x < 2048; x += 6) g.fillRect(x, 132, 2, 14);
  g.fillStyle = '#a8a8a8'; g.font = 'italic 900 50px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [512, 1536]) { g.save(); g.translate(x, 84); g.scale(1.5, 1); g.fillText(brand, 0, 0); g.restore(); }
  g.font = '700 22px Arial'; g.fillStyle = '#8c8c8c'; for (const x of [0, 1024, 2048]) g.fillText(brand === 'MICHELIN' ? 'PILOT SPORT CUP 2   315/30 ZR21' : '305/30 ZR21 (104Y)  NA', x, 84);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function discTex(ceramic) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = ceramic ? '#6d7073' : '#9a9da0'; g.fillRect(0, 0, 512, 512); if (ceramic) for (let i = 0; i < 5200; i++) { const q = 70 + Math.random() * 75 | 0; g.fillStyle = `rgba(${q},${q + 2},${q + 5},.6)`; g.fillRect(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 7, 2 + Math.random() * 4); } g.strokeStyle = 'rgba(60,62,66,.25)'; for (let r = 90; r < 256; r += 2.5) { g.lineWidth = Math.random() * 1.6; g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); }
  g.fillStyle = '#1c1d1f'; for (let i = 0; i < 48; i++) for (let k = 0; k < 4; k++) { const a = (i + k * .33) / 48 * Math.PI * 2, r = 165 + k * 24; g.beginPath(); g.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 3.4, 0, 7); g.fill(); }
  g.fillStyle = '#26282a'; g.beginPath(); g.arc(256, 256, 138, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// centre caps: the T's silver crest, the S's centre lock with the crest, the GT3's with its name
const five = k => k === 'spyder' || k === 'cs'; // five bolts; the others have one centre lock
function capTex(kind, sheet) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); const crest = (h, grey) => { if (!sheet) return; const w = sheet.width * .16931, y = sheet.height * .8552, q = sheet.height * .1448; g.save(); g.beginPath(); g.moveTo(-h * .40, -h * .44); g.quadraticCurveTo(0, -h * .56, h * .40, -h * .44); g.bezierCurveTo(h * .44, h * .10, h * .30, h * .36, 0, h * .54); g.bezierCurveTo(-h * .30, h * .36, -h * .44, h * .10, -h * .40, -h * .44); g.clip(); if (grey) g.filter = 'grayscale(1) brightness(1.5)'; g.drawImage(sheet, w * .14, y + q * .06, w * .72, q * .88, -h * .5, -h * .62, h, h * 1.24); g.restore(); };
  if (five(kind)) { g.fillStyle = '#93a0ae'; g.fillRect(-128, -128, 256, 256); g.strokeStyle = '#6b7784'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.stroke(); crest(128, true); }
  else { g.fillStyle = '#0d0e0f'; g.fillRect(-128, -128, 256, 256); g.strokeStyle = '#2b2d30'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 88, 0, 7); g.stroke(); g.fillStyle = '#26282b'; for (let k = 0; k < 20; k++) { g.save(); g.rotate(k * Math.PI / 10); g.fillRect(-7, -84, 14, 13); g.restore(); } g.fillStyle = '#c9cbcd'; g.font = '600 13px Arial'; g.textAlign = 'center'; const arc = (t, a0, d) => [...t].forEach((q, i) => { g.save(); g.rotate(a0 + d * (i - (t.length - 1) / 2) * .088); g.fillText(q, 0, d > 0 ? -103 : 112); g.restore(); }); arc('LÖSEN / REMOVE', 0, 1); arc('ANZIEHEN / TIGHTEN', 0, -1);
    if (kind !== 'gts') { g.fillStyle = '#f1f1ef'; g.font = 'italic 900 38px Arial'; g.textBaseline = 'middle'; g.scale(1.25, 1); g.fillText('GT3', 0, 2); } else { g.fillStyle = '#101112'; g.beginPath(); g.arc(0, 0, 66, 0, 7); g.fill(); crest(96); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const shared = {};
export function buildWheel(c, front, left, M) {
  const R = front ? c.Rf : c.Rr, rim = front ? .268 : .281, W = front ? (c.wing ? .255 : .245) : (c.wing ? .315 : .305), g = new THREE.Group(), spin = new THREE.Group(), brand = c.wing ? 'MICHELIN' : 'P ZERO';
  const T = shared[brand] ??= tyreTex(brand), D = shared[c.ceramic ? 'ceramic' : 'disc'] ??= discTex(c.ceramic);
  const hw = W / 2, tp = [[rim - .004, hw - .022], [rim + .008, hw - .006], [rim + .03, hw + .001], [(rim + R) / 2 + .005, hw + .002], [R - .024, hw - .006], [R - .009, hw - .018], [R - .002, hw - .038], [R, hw * .5], [R, 0], [R, -hw * .5], [R - .002, -hw + .038], [R - .012, -hw + .014], [rim + .02, -hw + .002], [rim - .004, -hw + .02]].map(p => new V2(p[0], p[1])).reverse();
  const tyre = new THREE.LatheGeometry(tp, 72); const uv = tyre.attributes.uv, vs = [0, .06, .2, .42, .5, .55, .6, .75, .82, .75, .6, .5, .2, 0]; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - vs[tp.length - 1 - i % tp.length]);
  const lathe = geo => { geo.rotateZ(-Math.PI / 2); return geo; };
  M.tyre[brand] ??= new THREE.MeshStandardMaterial({ map: T, color: 0x34363a, roughness: .86, metalness: 0, bumpMap: T, bumpScale: 1.2 });
  const add = (geo, mat, p = spin) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; p.add(m); return m; };
  add(lathe(tyre), M.tyre[brand]);
  const bp = [[rim - .004, hw - .020], [rim + .004, hw - .010], [rim + .002, hw - .004], [rim - .010, hw - .008], [rim - .016, hw - .03], [rim - .030, hw - .07], [rim - .034, -hw + .05], [rim - .012, -hw + .02], [rim - .002, -hw + .018]].map(p => new V2(p[0], p[1])).reverse(); add(lathe(new THREE.LatheGeometry(bp, 64)), M.rim);
  const kind = c.wheel, sp = add(shared[kind + rim] ??= castWheel(kind, rim - .001), M.rim), cx = hw - .012, y3 = five(kind) ? .049 : .053; sp.position.x = cx; // the casting's face sits just inside the tyre wall
  const hub = add(new THREE.CylinderGeometry(.056, .070, .060, 40).rotateZ(-Math.PI / 2), M.black); hub.position.x = cx - .044;
  const face = x => { const q = new THREE.Mesh(new THREE.CircleGeometry(y3, 48).rotateY(Math.PI / 2), M.cap2 ??= new THREE.MeshPhysicalMaterial({ map: shared['cap' + kind] ??= capTex(kind, M.sheet), roughness: .38, metalness: five(kind) ? .6 : .1 })); q.position.x = x; if (!left) q.scale.z = -1; spin.add(q); return q; };
  const rise = five(kind) ? .004 : .010, cap = add(new THREE.CylinderGeometry(y3 - .002, y3 + .001, .016, 40, 1, true).rotateZ(-Math.PI / 2), five(kind) ? M.face ?? M.rim : M.black); cap.position.x = cx - .004 + rise - .008; face(cx - .004 + rise);
  if (five(kind)) for (let k = 0; k < 5; k++) { const a = k * Math.PI * .4, R1 = (kind === 'cs' ? .262 : .238) * rim, b = add(new THREE.CylinderGeometry(.0165, .0165, .003, 20).rotateZ(-Math.PI / 2), M.black), n = add(new THREE.CylinderGeometry(.0095, .0105, .016, 6).rotateZ(-Math.PI / 2), M.steel); b.position.set(cx - .030, Math.cos(a) * R1, Math.sin(a) * R1); n.position.set(cx - .022, Math.cos(a) * R1, Math.sin(a) * R1); }
  const dr = (c.wing ? (front ? .205 : .195) : c.id === 's' ? (front ? .204 : .190) : .175), disc = add(new THREE.CylinderGeometry(dr, dr, .034, 56).rotateZ(-Math.PI / 2), [M.steel, M.disc ??= new THREE.MeshStandardMaterial({ map: D, metalness: .75, roughness: .42 }), M.disc]); disc.position.x = hw - .125;
  g.add(spin);
  // fast-spinning wheels read as a soft radial smear
  const bc = document.createElement('canvas'); bc.width = bc.height = 256; const x = bc.getContext('2d'), gr = x.createRadialGradient(128, 128, 0, 128, 128, 128); const al = five(kind) ? [[0, 1], [.24, 1], [.3, .62], [.55, .40], [.8, .34], [.97, .36], [1, .9]] : [[0, 1], [.22, 1], [.3, .62], [.6, .34], [.9, .24], [1, .9]]; al.forEach(([p, a]) => gr.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = gr; x.beginPath(); x.arc(128, 128, 127, 0, 7); x.fill();
  const bm = M.rim.clone(); bm.transparent = true; bm.map = bm.alphaMap = null; bm.map = new THREE.CanvasTexture(bc); bm.depthWrite = false; const blur = new THREE.Mesh(new THREE.CircleGeometry(rim - .004, 48).rotateY(Math.PI / 2), bm); blur.position.x = hw - .042; blur.visible = false; g.add(blur);
  // caliper sits still, behind the hub on the front axle and ahead of it at the rear
  const ri = dr - .048, ro = Math.min(dr + .034, rim - .040), hA = c.id === 't' ? .54 : front ? .64 : .55, cal = new THREE.Mesh(castCaliper(ri, ro, hA, .085), M.caliper), up = c.id === 's' ? .30 : c.id === 't' ? .16 : -.06, hold = new THREE.Group(); cal.position.x = hw - .098; hold.add(cal); hold.rotation.x = front ? Math.PI + up : -up; cal.castShadow = true; g.add(hold);
  for (const q of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .0065, .006, 6).rotateZ(-Math.PI / 2), M.steel), a = q * hA * .86; b.position.set(hw - .092, Math.sin(a) * (ri + .028), Math.cos(a) * (ri + .028)); hold.add(b); }
  const word = shared.word ??= (() => { const w = document.createElement('canvas'); w.width = 512; w.height = 80; const q = w.getContext('2d'); q.fillStyle = '#f2f2f0'; q.font = '800 62px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.scale(1.2, 1); q.fillText('PORSCHE', 213, 42); const t = new THREE.CanvasTexture(w); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }); })();
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(.125, .0195).rotateZ(-Math.PI / 2).rotateY(Math.PI / 2), word); badge.position.set(hw - .0865, 0, ri + .0195); badge.scale.set(1, front ? -1 : 1, left === front ? -1 : 1); hold.add(badge);
  if (!left) g.scale.x = -1; sp.material = M.face ? [M.face, M.rim] : M.rim; g.userData = { spin, sp, blur, cal }; g.traverse(m => { if (m.isMesh) m.receiveShadow = true; }); return g;
}
