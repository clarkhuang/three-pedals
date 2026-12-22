// The 911's outer skin: a control net measured off the configurator side view and published
// dimensions, interpolated with C2 cubic splines so reflections flow without kinks.
// Rows run nose -> tail, columns centreline -> sill. Half car (x >= 0), metres, +z forward.
import * as THREE from 'three';
const N = [
  [[0,.14,2.150],[.28,.14,2.142],[.50,.14,2.105],[.67,.14,2.03],[.77,.142,1.92],[.812,.145,1.83],[.828,.15,1.76],[.824,.15,1.71],[.80,.152,1.66]],
  [[0,.225,2.205],[.28,.225,2.196],[.50,.225,2.156],[.68,.225,2.078],[.788,.225,1.955],[.834,.22,1.85],[.850,.21,1.77],[.842,.19,1.71],[.806,.155,1.655]],
  [[0,.37,2.222],[.28,.37,2.212],[.50,.37,2.168],[.675,.37,2.085],[.785,.37,1.96],[.836,.362,1.848],[.858,.33,1.762],[.852,.26,1.70],[.81,.158,1.65]],
  [[0,.492,2.232],[.28,.492,2.219],[.50,.49,2.166],[.665,.49,2.076],[.774,.487,1.955],[.832,.473,1.842],[.862,.42,1.757],[.860,.31,1.692],[.815,.16,1.645]],
  [[0,.590,2.135],[.28,.592,2.122],[.49,.592,2.066],[.655,.603,1.972],[.765,.600,1.868],[.830,.575,1.785],[.866,.49,1.728],[.866,.34,1.68],[.82,.162,1.64]],
  [[0,.672,1.935],[.27,.674,1.925],[.47,.673,1.892],[.655,.712,1.812],[.778,.694,1.735],[.848,.635,1.69],[.880,.52,1.662],[.877,.35,1.642],[.825,.164,1.625]],
  [[0,.742,1.620],[.26,.744,1.612],[.46,.744,1.592],[.665,.803,1.560],[.795,.774,1.535],[.868,.690,1.520],[.898,.55,1.510],[.890,.36,1.505],[.835,.165,1.50]],
  [[0,.808,1.270],[.25,.811,1.265],[.45,.813,1.255],[.668,.864,1.240],[.803,.836,1.225],[.876,.748,1.215],[.905,.60,1.21],[.896,.38,1.205],[.840,.166,1.20]],
  [[0,.868,.960],[.25,.874,.945],[.45,.880,.915],[.670,.888,.890],[.806,.858,.900],[.873,.782,.895],[.902,.61,.89],[.894,.38,.885],[.845,.168,.88]],
  [[0,.985,.690],[.24,.985,.675],[.44,.975,.625],[.640,.935,.600],[.792,.862,.640],[.866,.788,.640],[.890,.61,.64],[.876,.37,.635],[.848,.170,.63]],
  [[0,1.118,.420],[.22,1.114,.402],[.41,1.095,.340],[.588,1.065,.330],[.776,.866,.360],[.856,.792,.360],[.879,.61,.36],[.862,.365,.355],[.848,.170,.35]],
  [[0,1.228,.130],[.21,1.222,.115],[.40,1.202,.070],[.545,1.172,.060],[.772,.876,.080],[.852,.797,.080],[.875,.61,.08],[.857,.362,.08],[.847,.170,.08]],
  [[0,1.281,-.250],[.21,1.274,-.255],[.40,1.249,-.262],[.537,1.206,-.265],[.772,.892,-.260],[.855,.803,-.26],[.877,.61,-.26],[.858,.362,-.26],[.847,.170,-.26]],
  [[0,1.252,-.640],[.21,1.246,-.643],[.40,1.222,-.650],[.552,1.172,-.655],[.774,.905,-.650],[.866,.806,-.645],[.892,.62,-.64],[.874,.365,-.635],[.850,.170,-.63]],
  [[0,1.160,-1.060],[.21,1.154,-1.062],[.41,1.128,-1.065],[.582,1.066,-1.060],[.772,.918,-1.040],[.886,.805,-1.025],[.921,.64,-1.02],[.910,.38,-1.015],[.856,.170,-1.01]],
  [[0,1.030,-1.500],[.22,1.024,-1.498],[.43,.998,-1.490],[.620,.938,-1.475],[.778,.868,-1.455],[.890,.782,-1.44],[.926,.63,-1.43],[.915,.39,-1.42],[.858,.172,-1.41]],
  [[0,.906,-1.890],[.23,.902,-1.885],[.46,.887,-1.865],[.650,.852,-1.830],[.785,.802,-1.800],[.876,.728,-1.775],[.913,.60,-1.76],[.903,.395,-1.74],[.848,.180,-1.72]],
  [[0,.822,-2.128],[.25,.821,-2.122],[.49,.814,-2.094],[.665,.798,-2.040],[.778,.768,-1.975],[.856,.714,-1.915],[.897,.59,-1.875],[.890,.40,-1.83],[.838,.19,-1.79]],
  [[0,.752,-2.182],[.26,.752,-2.176],[.50,.750,-2.148],[.670,.742,-2.092],[.778,.725,-2.022],[.848,.690,-1.952],[.889,.578,-1.905],[.884,.40,-1.85],[.832,.198,-1.80]],
  [[0,.655,-2.236],[.27,.655,-2.230],[.51,.655,-2.202],[.680,.654,-2.146],[.786,.650,-2.066],[.848,.630,-1.985],[.882,.552,-1.933],[.878,.40,-1.873],[.828,.206,-1.815]],
  [[0,.505,-2.284],[.27,.505,-2.278],[.52,.505,-2.250],[.685,.505,-2.194],[.786,.505,-2.108],[.842,.500,-2.020],[.872,.470,-1.957],[.870,.38,-1.893],[.822,.213,-1.83]],
  [[0,.345,-2.262],[.27,.345,-2.257],[.52,.345,-2.232],[.684,.345,-2.178],[.784,.345,-2.095],[.837,.342,-2.012],[.863,.33,-1.957],[.860,.295,-1.90],[.818,.215,-1.84]],
  [[0,.205,-2.150],[.27,.205,-2.146],[.52,.205,-2.126],[.678,.205,-2.085],[.770,.205,-2.020],[.816,.206,-1.960],[.838,.208,-1.920],[.836,.21,-1.885],[.812,.212,-1.85]],
];
// natural cubic spline through values at knots
function spline(k, v) {
  const n = k.length, M = new Float64Array(n), a = new Float64Array(n), b = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) { const h0 = k[i] - k[i - 1], h1 = k[i + 1] - k[i], d = 6 * ((v[i + 1] - v[i]) / h1 - (v[i] - v[i - 1]) / h0), p = 2 * (h0 + h1) - h0 * a[i - 1]; a[i] = h1 / p; b[i] = (d - h0 * b[i - 1]) / p; }
  for (let i = n - 2; i > 0; i--) M[i] = b[i] - a[i] * M[i + 1];
  return t => { let i = 0; while (i < n - 2 && t > k[i + 1]) i++; const h = k[i + 1] - k[i], A = (k[i + 1] - t) / h, B = 1 - A; return A * v[i] + B * v[i + 1] + ((A * A * A - A) * M[i] + (B * B * B - B) * M[i + 1]) * h * h / 6; };
}
export function skin(gt3) {
  const net = N.map(r => r.map(p => p.slice()));
  if (gt3) for (const [i, r] of net.entries()) for (const p of r) { p[1] -= .012; }
  if (gt3) { const up = [.088, .088, .084, .066, .030, .008, 0, 0, 0]; up.forEach((u, j) => { net[17][j][1] += u; net[17][j][2] -= u * .25; net[16][j][1] += u * .34; net[18][j][1] += u * .12; }); }
  const R = net.length, C = 9, rk = [0], ck = [0];
  for (let i = 1; i < R; i++) { let s = 0; for (let j = 0; j < C; j++) s += Math.hypot(...[0, 1, 2].map(q => net[i][j][q] - net[i - 1][j][q])); rk.push(rk[i - 1] + Math.sqrt(s / C)); }
  for (let j = 1; j < C; j++) { let s = 0; for (let i = 7; i < 16; i++) s += Math.hypot(...[0, 1, 2].map(q => net[i][j][q] - net[i][j - 1][q])); ck.push(ck[j - 1] + Math.sqrt(s / 9)); }
  // mirror columns so the surface is smooth over the centreline
  const ckm = [...ck.slice(1).reverse().map(v => -v), ...ck], sub = 9, csub = 11, RN = (R - 1) * sub + 1, CN = (C - 1) * csub + 1;
  const rows = []; // rows[ri][q] spline across columns
  const colS = Array.from({ length: C }, (_, j) => [0, 1, 2].map(q => spline(rk, net.map(r => r[j][q]))));
  const pos = new Float32Array(RN * CN * 3), at = [];
  for (let a = 0; a < RN; a++) {
    const i = Math.min(R - 2, Math.floor(a / sub)), t = rk[i] + (rk[i + 1] - rk[i]) * (a / sub - i), P = Array.from({ length: C }, (_, j) => colS[j].map(f => f(t)));
    const S = [0, 1, 2].map(q => spline(ckm, [...P.slice(1).reverse().map(p => q === 0 ? -p[q] : p[q]), ...P.map(p => p[q])]));
    for (let b = 0; b < CN; b++) { const j = Math.min(C - 2, Math.floor(b / csub)), u = ck[j] + (ck[j + 1] - ck[j]) * (b / csub - j), o = (a * CN + b) * 3; for (let q = 0; q < 3; q++) pos[o + q] = S[q](u); if (!b) pos[o] = 0; }
  }
  // gentle door scallop so the flanks are not a plain slab
  const nor = new Float32Array(pos.length), P = (a, b, o) => { const s = b < 0 ? -1 : 1, i = (Math.max(0, Math.min(RN - 1, a)) * CN + Math.min(CN - 1, Math.abs(b))) * 3; return o.set(pos[i] * s, pos[i + 1], pos[i + 2]); };
  const u = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3(), d1 = new THREE.Vector3(), d2 = new THREE.Vector3();
  for (let a = 0; a < RN; a++) for (let b = 0; b < CN; b++) { P(a + 1, b, u); P(a - 1, b, v); d1.subVectors(u, v); P(a, b + 1, u); P(a, b - 1, w); d2.subVectors(u, w); u.crossVectors(d2, d1).normalize(); if (!Number.isFinite(u.x)) u.set(0, 1, 0); const o = (a * CN + b) * 3; nor[o] = u.x; nor[o + 1] = u.y; nor[o + 2] = u.z; }
  if (nor[(Math.floor(RN / 2) * CN) * 3 + 1] < 0) for (let i = 0; i < nor.length; i++) nor[i] *= -1;
  // both halves in one buffer
  const n = RN * CN, pp = new Float32Array(n * 6), nn = new Float32Array(n * 6), idx = [];
  for (let i = 0; i < n; i++) for (const s of [0, 1]) { const o = (i + s * n) * 3, m = s ? -1 : 1; pp[o] = pos[i * 3] * m; pp[o + 1] = pos[i * 3 + 1]; pp[o + 2] = pos[i * 3 + 2]; nn[o] = nor[i * 3] * m; nn[o + 1] = nor[i * 3 + 1]; nn[o + 2] = nor[i * 3 + 2]; }
  for (let a = 0; a < RN - 1; a++) for (let b = 0; b < CN - 1; b++) { const i = a * CN + b, j = i + 1, k = i + CN, l = k + 1; idx.push(i, j, k, j, l, k); idx.push(i + n, k + n, j + n, j + n, k + n, l + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pp, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setIndex(idx);
  const A = idx.slice(0, 3).map(i => new THREE.Vector3().fromArray(pp, i * 3)), fn = A[1].clone().sub(A[0]).cross(A[2].clone().sub(A[0])); if (fn.dot(new THREE.Vector3().fromArray(nn, idx[0] * 3)) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } g.setIndex(idx); }
  // side depth lookup: x of the skin at (z, y)
  const DW = 480, DH = 150, D = new Float32Array(DW * DH);
  const put = (x, y, z) => { const i = Math.round((z + 2.4) / 4.8 * DW), j = Math.round(y / 1.5 * DH); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (j + b) * DW + i + a; if (k >= 0 && k < D.length && x > D[k]) D[k] = x; } };
  for (let i = 0; i < n; i++) put(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  for (let q = 0; q < 3; q++) { const E = D.slice(); for (let j = 1; j < DH - 1; j++) for (let i = 1; i < DW - 1; i++) { const o = j * DW + i; if (E[o] < .3) continue; let t = 0, k = 0; for (const e of [o, o - 1, o + 1, o - DW, o + DW]) if (Math.abs(E[e] - E[o]) < .06) { t += E[e]; k++; } D[o] = t / k; } }
  const sideX = (z, y) => { const i = (z + 2.4) / 4.8 * DW, j = y / 1.5 * DH, a = Math.floor(i), b = Math.floor(j), f = i - a, h = j - b, q = (c, d) => D[Math.max(0, Math.min(DH - 1, d)) * DW + Math.max(0, Math.min(DW - 1, c))]; return (q(a, b) * (1 - f) + q(a + 1, b) * f) * (1 - h) + (q(a, b + 1) * (1 - f) + q(a + 1, b + 1) * f) * h; };
  return { geo: g, sideX, RN, CN, pos };
}
