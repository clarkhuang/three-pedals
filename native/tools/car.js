// The measured car as plain meshes: its shader-made skin is baked to texture sheets, everything else is geometry already.
import * as THREE from 'three'; import { Pack, plain, post } from './pack.js'; import { REG, VERT } from '/js/carskin.js'; import { buildCar, PAINTS, FILM } from '/js/carbody.js'; import { loadBody, body as measured } from '/js/carnet.js'; import { CARS } from '/js/specs.js';
const S = 4096, enc = 'vec3 enc(vec3 c){ c=clamp(c,0.,1.); return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }';
async function sheet(r, K, tx, frag, file) {
  const t = new THREE.WebGLRenderTarget(S, S, { depthBuffer: false }), m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, uniforms: { kTA: { value: tx.a }, kTM: { value: tx.m }, kTR: { value: tx.r }, kTL: { value: tx.l }, kCrest: { value: tx.crest }, kKeep: { value: tx.keep }, kTip: { value: tx.tip } },
    vertexShader: `${VERT} void main(){ vL=position; vLN=normal; vK=uv; vSky=sky; float h=position.x<0.||(position.x==0.&&normal.x<0.)?1.:0.; h=float(gl_VertexID>=${K.geo.attributes.position.count / 2}); vec2 q=vec2(h>.5?1.-uv.x*.5:uv.x*.5,uv.y); gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.); }`,
    fragmentShader: `${REG} ${enc} void main(){ vec3 kC,kM; skin(kC,kM); float paint=smoothstep(.30,.72,kM.x), hole=max(kGl,kLa); vec4 o; ${frag} gl_FragColor=o; }` });
  const g = new THREE.Mesh(K.geo, m); g.frustumCulled = false; const s = new THREE.Scene(); s.add(g); r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); r.render(s, new THREE.Camera()); const b = new Uint8ClampedArray(S * S * 4); r.readRenderTargetPixels(t, 0, 0, S, S, b); r.setRenderTarget(null); t.dispose();
  // spread colour under the cut edges so filtering does not pull in black
  const c = new OffscreenCanvas(S, S), row = S * 4, f = new Uint8ClampedArray(b.length); for (let y = 0; y < S; y++) f.set(b.subarray((S - 1 - y) * row, (S - y) * row), y * row); c.getContext('2d').putImageData(new ImageData(f, S, S), 0, 0); if (file) await post(file, await c.convertToBlob({ type: 'image/png' })); return f;
}
// Cut the skin along the edges of lamps, glass and paint as geometry: a texture's cut edge tears when the picture is small. The sheet holds the distance to each edge.
// A triangle that an edge may cross is split to 9 mm first, then every piece is divided where the distance passes nought.
// the openings (arches, intakes, tailpipes) are simply missing from the sheet; blurred, their edge passes the half way mark as smoothly as a distance does
function soften(px, R = 5) { const a = new Float32Array(S * S); for (let y = 0; y < S; y++) { let s = 0; for (let x = -R; x < S; x++) { s += (x + R < S ? px[(y * S + x + R) * 4 + 3] : 0) - (x - R - 1 >= 0 ? px[(y * S + x - R - 1) * 4 + 3] : 0); if (x >= 0) a[y * S + x] = s / (2 * R + 1); } } for (let x = 0; x < S; x++) { let s = 0; for (let y = -R; y < S; y++) { s += (y + R < S ? a[(y + R) * S + x] : 0) - (y - R - 1 >= 0 ? a[(y - R - 1) * S + x] : 0); if (y >= 0) px[(y * S + x) * 4 + 3] = s / (2 * R + 1); } } return px; }
const LAYERS = ['lens', 'glass', 'paint', 'trim'];
function layers(geo, uv, px) {
  const ix = geo.index.array, P = geo.attributes.position.array, N = geo.attributes.normal.array, out = { whole: [], ...Object.fromEntries(LAYERS.map(n => [n, []])) };
  const at = (u, v) => { const x = Math.min(S - 1.001, Math.max(0, u * S - .5)), y = Math.min(S - 1.001, Math.max(0, v * S - .5)), i = x | 0, j = y | 0, f = x - i, g = y - j, o = (j * S + i) * 4; return [0, 1, 2, 3].map(k => ((px[o + k] * (1 - f) + px[o + 4 + k] * f) * (1 - g) + (px[o + S * 4 + k] * (1 - f) + px[o + S * 4 + 4 + k] * f) * g) - 127.5); };
  const vert = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], uv[i * 2], uv[i * 2 + 1]], mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), full = v => { const d = at(v[6], v[7]); return [...v.slice(0, 8), ...d]; };
  const split = (poly, k) => { const A = [], B = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], a = p[k], b = q[k]; (a > 0 ? A : B).push(p); if (a > 0 !== b > 0) { const m = mix(p, q, a / (a - b)); A.push(m); B.push(m); } } return [A, B]; };
  const emit = (n, poly) => { for (let i = 1; i + 1 < poly.length; i++) out[n].push(poly[0], poly[i], poly[i + 1]); };
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [vert(ix[t]), vert(ix[t + 1]), vert(ix[t + 2])], d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), n = Math.min(12, Math.max(1, Math.ceil(Math.max(d(a, b), d(b, c), d(c, a)) / .009))), G = [];
    for (let i = 0; i <= n; i++) { G[i] = []; for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n; G[i][j] = full(a.map((x, k) => x * (1 - u - v) + b[k] * u + c[k] * v)); } }
    const F = G.flat(), M = full(mix(mix(a, b, .5), c, 1 / 3)), kind = v => v[11] <= 0 ? 4 : v[9] > 0 ? 0 : v[8] > 0 ? 1 : v[10] > 0 ? 2 : 3, k0 = kind(F[0]); if (kind(F[0]) > 1 || kind(G[n][0]) > 1 || kind(G[0][n]) > 1) { let q = [F[0], G[n][0], G[0][n]]; if (Math.max(...q.map(v => v[8]), ...q.map(v => v[9])) > 0) { q = split(split(q, 9)[1], 8)[1]; } if (q.some(v => v[11] <= 0)) q = split(q, 11)[0]; /* the shading rays see this from both sides */ emit('whole', q); } if (F.every(v => kind(v) === k0)) { if (k0 < 4) emit(LAYERS[k0], [F[0], G[n][0], G[0][n]]); continue; }
    const one = poly => { [poly] = split(poly, 11); if (poly.length < 3) return; const [L, r] = split(poly, 9); if (L.length > 2) emit('lens', L); if (r.length < 3) return; const [g, s] = split(r, 8); if (g.length > 2) emit('glass', g); if (s.length < 3) return; const [p, q] = split(s, 10); if (p.length > 2) emit('paint', p); if (q.length > 2) emit('trim', q); };
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { one([G[i][j], G[i + 1][j], G[i][j + 1]]); if (j < n - i - 1) one([G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]]); }
  } return out;
}
// a list of corners as a mesh again, corners in the same place shared
function weld(L, keep = () => true) {
  const m = new Map(), P = [], N = [], U = [], I = []; for (let t = 0; t < L.length; t += 3) { if (!keep(L[t], L[t + 1], L[t + 2])) continue; const T = [L[t], L[t + 1], L[t + 2]].map(v => { const k = `${Math.round(v[0] * 2e5)},${Math.round(v[1] * 2e5)},${Math.round(v[2] * 2e5)},${Math.round(v[6] * 4e4)}`; let i = m.get(k); if (i === undefined) { m.set(k, i = P.length / 3); P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); U.push(v[6], v[7]); } return i; }); if (T[0] !== T[1] && T[1] !== T[2] && T[2] !== T[0]) I.push(...T); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); return g;
}
export async function car(r, id) {
  await loadBody(id, '/assets/'); const K = measured(id), root = buildCar(CARS[id]), ud = root.userData, p = new Pack(); p.dir = 'cars/'; p.prefix = id; root.updateMatrixWorld(true);
  const uvb = new Float32Array(K.geo.attributes.uv.array), half = uvb.length / 4; for (let i = 0; i < half * 2; i++) if (i >= half) uvb[i * 2] = 1 - uvb[i * 2] * .5; else uvb[i * 2] *= .5;
  const gap = 'float ln=1.-smoothstep(.0009,.0023,kGap), g1=min(mix(.18,1.,smoothstep(.45,.93,kM.x)),1.-.94*ln*step(.5,kM.x));';
  const F = await sheet(r, K, K.tx, `o=vec4(clamp(kGl/.024+.5,0.,1.),clamp(kLa/.024+.5,0.,1.),clamp(kM.x-.01,0.,1.),1.);`), L = layers(K.geo, uvb, soften(F));
  await sheet(r, K, K.tx, `${gap} o=vec4(enc(vec3(g1*mix(1.,shade,.8))),1.);`, `cars/${id}_paint.png`);
  await sheet(r, K, K.tx, `${gap} o=vec4(1.-.96*ln,1.,1.,1.);`, `cars/${id}_paint_s.png`);
  await sheet(r, K, K.tx, `o=vec4(enc(kC*(vL.y<.62?1.9:1.)*kPit),1.);`, `cars/${id}_trim.png`);
  await sheet(r, K, K.tx, `float gl=smoothstep(.2,.45,kM.z); o=vec4(1.,mix(.55,.14,gl),0.,1.);`, `cars/${id}_trim_s.png`);
  await sheet(r, K, K.tx, `o=vec4(enc(kC*smoothstep(.6,.95,kM.z)),1.);`, `cars/${id}_trim_e.png`);
  // height of the skin beside a gap, as a normal map: panels roll over into it
  await sheet(r, K, K.tx, `float h=-.0016*exp(-kGap*kGap/.000011)*paint; vec3 X=dFdx(vL),Y=dFdy(vL); vec2 g=vec2(dFdx(h),dFdy(h)); float lx=max(length(X),1e-6),ly=max(length(Y),1e-6); vec3 n=normalize(vec3(-g.x/lx,g.y/ly,1.)); o=vec4(n*.5+.5,1.);`, `cars/${id}_n.png`);
  const B = p.node('body'), W = [], Sp = [], Sc = [], Bl = []; ud.wheels.forEach((g, i) => { W[i] = p.node('wheel' + i, g.position.toArray()); Sp[i] = p.node('spin' + i, [0, 0, 0], [0, 0, 0, 1], W[i]); Sc[i] = p.node('cast' + i, [0, 0, 0], [0, 0, 0, 1], Sp[i]); Bl[i] = p.node('blur' + i, [0, 0, 0], [0, 0, 0, 1], W[i]); }); // cast: the spokes, which give way to a smear at speed
  const P = PAINTS[CARS[id].paint], front = (a, b, c) => a[2] + b[2] + c[2] > 0, skin = (name, o, keep) => p.mesh(name, weld(L[name], keep), p.mat(o), { node: B, tag: name });
  skin('paint', { c: [1, 1, 1], r: P.r, m: P.m, cc: 1, cr: .03, tx: `${id}_paint.png`, nx: `${id}_n.png`, sx: `${id}_paint_s.png`, tag: 'paint' }); for (const f of [1, 0]) skin('trim', { c: [1, 1, 1], r: 1, m: 0, tx: `${id}_trim.png`, sx: `${id}_trim_s.png`, ex: `${id}_trim_e.png`, e: [1, 1, 1, f ? 1.2 : 1.3], tag: f ? 'lampF' : 'lampR' }, f ? front : (a, b, c) => !front(a, b, c));
  skin('glass', { c: [.012, .018, .020], r: .03, m: 0, a: .62, tag: 'glass' }); skin('lens', { c: [.012, .013, .014], r: .02, m: 0, a: .10, tag: 'glass' });
  // the inside of the skin, near black, as in 1.x: without it daylight shows through the arches. Not behind the glass, so that the cabin can be seen
  p.mesh('inner', weld(L.whole), p.mat({ c: [.001, .001, .0014], r: 1, m: 0 }), { node: B, flip: true, m: new THREE.Matrix4().makeScale(.985, .985, .992).setPosition(0, .004, 0) });
  // 1.x lit wheels and discs with a brighter sky than it drew; here the light is the real one, so the metal has to be
  ud.M.rim.color.multiplyScalar(2.3); ud.M.rim.roughness = Math.max(ud.M.rim.roughness, .47); ud.wheels.forEach(g => g.userData.blur.material.color.multiplyScalar(2.3)); ud.M.disc.color.setScalar(.38);
  const skip = new Set([ud.shell, ud.glass, ud.contact]), inv = new THREE.Matrix4(), M = new THREE.Matrix4(), q0 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Vector3(), paint = ud.u.uPaint.value;
  // group the rest by where it hangs and what it is made of
  const G = new Map(); root.traverse(o => {
    if (!o.isMesh || skip.has(o) || o.geometry === K.geo) return; if (!o.visible && !ud.wheels.some(g => g.userData.blur === o)) return; let w = -1, sp = false; for (let q = o; q && q !== root; q = q.parent) { const i = ud.wheels.indexOf(q); if (i >= 0) w = i; if (w < 0 && ud.wheels.some(g => g.userData.spin === q)) sp = true; }
    const wu = ud.wheels[w]?.userData, smear = o === wu?.blur, cast = o === wu?.sp; if (!smear && (o.material.transparent && o.material.isMeshStandardMaterial && !o.material.isMeshPhysicalMaterial || o === ud.contact)) return;
    const base = w < 0 ? ud.body : sp ? ud.wheels[w].userData.spin : ud.wheels[w]; base.matrixWorld.decompose(q0, q1, q2); M.multiplyMatrices(inv.compose(q0, q1, q2.set(1, 1, 1)).invert(), o.matrixWorld); /* the right-hand wheels are mirrored by their group, which a node cannot carry */ const mt = plain(p, o.material, o.material.color === paint ? 'paint' : smear ? 'blur' + w : o.material === ud.M.rim ? 'rim' : o.material === ud.u.bar ? 'bar' : undefined); const key = `${w < 0 ? B : smear ? Bl[w] : cast ? Sc[w] : sp ? Sp[w] : W[w]}|${mt}`; (G.get(key) ?? G.set(key, []).get(key)).push([o.geometry, M.clone()]);
  });
  for (const [k, L] of G) { const [node, mt] = k.split('|').map(Number), n = L.reduce((a, [g]) => a + g.attributes.position.count, 0), geo = new THREE.BufferGeometry(), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), I = []; let o = 0; const v = new THREE.Vector3();
    for (const [g, m] of L) { const c = g.attributes.position.count, nm = new THREE.Matrix3().getNormalMatrix(m), neg = m.determinant() < 0; for (let i = 0; i < c; i++) { v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(m).toArray(P, (o + i) * 3); v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize().toArray(N, (o + i) * 3); if (g.attributes.uv) { U[(o + i) * 2] = g.attributes.uv.getX(i); U[(o + i) * 2 + 1] = 1 - g.attributes.uv.getY(i); } } const ix = g.index ? g.index.array : Array.from({ length: c }, (_, i) => i); for (let i = 0; i < ix.length; i += 3) neg ? I.push(ix[i] + o, ix[i + 2] + o, ix[i + 1] + o) : I.push(ix[i] + o, ix[i + 1] + o, ix[i + 2] + o); o += c; }
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.setIndex(I); p.mesh(p.nodes[node].name + '_' + mt, geo, mt, { node }); }
  const c = CARS[id]; return p.save(id, { id, paints: PAINTS, satin: FILM, paint: c.paint, Rf: c.Rf, Rr: c.Rr });
}
