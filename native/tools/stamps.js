// Stripes, lettering and bare carbon of the fully optioned cars: a thin sheet over the car's own paint, cut to shape by its picture.
import * as THREE from 'three'; import { NAME } from '/js/cardetail.js';
const pic = (w, h, f) => { const c = new OffscreenCanvas(w, h); f(c.getContext('2d'), w, h); return c; };
// the lettering measured for the rear badges, drawn flat. x, y: where its middle and its foot go, in pixels; k: pixels per unit
function word(g, id, x, y, k, w = 1.25) { /* figures are straight bars with square ends, the script is a pen */ const N = NAME[id]; g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#08090a'; for (const s of [...N.main, ...N.tail]) { const bar = id === 't' && s.length === 3 && s.every(p => p[0] < 420); g.lineCap = bar ? 'butt' : 'round'; g.lineWidth = (s[0][2] ?? 17) * (bar ? .92 : w); g.beginPath(); g.moveTo(s[0][0] - N.mid, s[0][1] - N.base); for (let i = 1; i < s.length - 1; i++) { const [a, b] = [s[i], s[i + 1]], e = i === s.length - 2; g.quadraticCurveTo(a[0] - N.mid, a[1] - N.base, (e ? b[0] : (a[0] + b[0]) / 2) - N.mid, (e ? b[1] : (a[1] + b[1]) / 2) - N.base); } if (s.length === 2) g.lineTo(s[1][0] - N.mid, s[1][1] - N.base); g.stroke(); } g.restore(); }
const weave = g => { const c = pic(16, 16, q => { q.fillStyle = '#17191c'; q.fillRect(0, 0, 16, 16); q.fillStyle = '#2b2f34'; q.fillRect(0, 0, 8, 8); q.fillRect(8, 8, 8, 8); }); g.fillStyle = g.createPattern(c, 'repeat'); };
const BLUE = '#2f74bd';
// at: the part of the car it covers, [from, to] along the picture's width and its height, in metres. side: 1 the car's left, -1 its right, 0 seen from above
const S = {
  t: [1, -1].map(side => ({ name: 'stripe', side, z: [.95, -.70], y: [.42, .18], w: 3072, h: 448, m: { r: .42, m: 0, cc: 1, cr: .05 }, draw(g, w, h) {
    const X = z => (.95 - z) / 1.65 * w, Y = y => (.42 - y) / .24 * h; g.fillStyle = BLUE; g.beginPath(); g.moveTo(X(.755), Y(.255)); g.lineTo(X(.665), Y(.325)); g.lineTo(X(-.513), Y(.348)); g.lineTo(X(-.420), Y(.280)); g.closePath(); g.fill();
    g.save(); if (side < 0) { g.translate(X(.262), 0); g.scale(-1, 1); g.translate(-X(.262), 0); } g.translate(X(.262), Y(.300)); g.rotate(side * -.019); word(g, 't', 0, 0, .666 / 1708 / 1.65 * w); g.restore(); } })).concat({ name: 'stripe', side: 0, z: [2.20, .80], x: .12, w: 384, h: 2240, m: { r: .42, m: 0, cc: 1, cr: .05 }, draw(g, w, h) {
    const Y = z => (2.20 - z) / 1.40 * h, X = x => (x + .12) / .24 * w; g.fillStyle = BLUE; g.beginPath(); g.roundRect(X(-.046), Y(2.115), X(.046) - X(-.046), h, [X(.046) - X(0), X(.046) - X(0), 0, 0]); g.fill(); g.translate(X(.004), Y(1.17)); g.rotate(-Math.PI / 2); word(g, 't', 0, 0, .34 / 1708 / 1.40 * h); } }),
  g: [1, -1].map(side => ({ name: 'script', side, z: [.90, .40], y: [.42, .20], w: 1024, h: 448, m: { r: .4, m: 0 }, draw(g, w, h) { g.translate(w * (.90 - .605) / .5, h * .5); word(g, 'g', 0, 0, .165 / 790 / .5 * w, 1.1); } })).concat({ name: 'carbon', side: 0, z: [.40, -1.00], x: .55, w: 1408, h: 1792, m: { r: .30, m: .25, cc: 1, cr: .02 }, draw(g, w, h) { weave(g); g.beginPath(); g.roundRect(w * .075, 0, w * .85, h, 40); g.fill(); } }),
};
export function stamps(p, id, paint, weld, node) {
  for (const q of S[id] ?? []) {
    const uv = v => q.side ? [(q.z[0] - v[2]) / (q.z[0] - q.z[1]), (q.y[0] - v[1]) / (q.y[0] - q.y[1])] : [(q.x - v[0]) / (2 * q.x), (q.z[0] - v[2]) / (q.z[0] - q.z[1])], on = v => { const [a, b] = uv(v); return a > 0 && a < 1 && b > 0 && b < 1 && (q.side ? v[3] * q.side > .5 : v[4] > .3) && (q.name !== 'carbon' || v[1] > 1.08); };
    const c = pic(q.w, q.h, q.draw), L = []; for (let i = 0; i < paint.length; i += 3) if (on(paint[i]) && on(paint[i + 1]) && on(paint[i + 2])) for (let k = 0; k < 3; k++) { const v = paint[i + k], [a, b] = uv(v); L.push([...v.slice(0, 6), a, b]); }
    const f = p.image(c, `${p.prefix}_x${p.tex.size}`), g = weld(L); p.mesh(q.name, g, p.mat({ c: [1, 1, 1], ...q.m, tx: f, at: .5, d2: 1, tag: 'stamp' }), { node, lift: .0011 }).b = 1; console.log(id, q.name, q.side, g.index.count / 3, 'triangles');
  }
}
