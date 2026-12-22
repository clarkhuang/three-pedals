// Highway 1 at Big Sur: the Pacific, and the concrete bridges that carry the road over the creeks.
import * as THREE from 'three';
import { photoGLSL, photoUniforms } from './terrain.js';
const NS = 'float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}';
// near the shore the sea takes its colour from the aerial photo, surf and all; further out it is deep water. Moving foam and swell on top
export function buildSea(tr, ground, tex) {
  const o = ground.o, m = new THREE.MeshStandardMaterial({ roughness: .2, metalness: 0 }), uT = { value: 0 }; m.onBeforeCompile = s => {
    photoUniforms(s, o, tex); s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${photoGLSL(o)} uniform float uT; varying vec3 vW; ${NS} float gF,gD;
      float swell(vec2 p){ float t=uT; return .50*sin(dot(p,vec2(.060,.018))+t*.75+ns(p*.012)*5.)+.26*sin(dot(p,vec2(.11,-.07))+t*1.05)+.55*ns(p*.16+vec2(t*.35,t*.12))+.30*ns(p*.47-vec2(t*.5,-t*.3))+.13*ns(p*1.5+vec2(-t*.8,t*.6)); }`)
      .replace('#include <map_fragment>', `gD=distance(cameraPosition,vW); vec2 mu=(vW.xz-uO.xy)/uMk; float inn=step(0.,mu.x)*step(mu.x,1.)*step(0.,mu.y)*step(mu.y,1.), d=mix(500.,texture2D(tM,clamp(vec2(mu.x,1.-mu.y),0.,1.)).g*500.,inn); float n=ns(vW.xz*.045), n2=ns(vW.xz*.5+uT*.2), n3=ns(vW.xz*1.9-uT*.35);
        vec3 deep=mix(vec3(.004,.030,.055),vec3(.006,.048,.075),n), c=mix(vec3(.018,.155,.175),deep,smoothstep(10.,170.,d+n*60.)); vec3 ph=ortho(vW.xz); float wh=smoothstep(.22,.62,dot(ph,vec3(.33))); c=mix(c,ph*.72,(1.-smoothstep(90.,260.,d))*inn*.72);
        float w=sin(d*.115+uT*.55+n*6.); gF=smoothstep(.80,.99,w)*(1.-smoothstep(12.,62.,d))*smoothstep(.30,.62,n2*.6+n3*.45); gF=max(gF,(1.-smoothstep(1.,9.+5.*w,d))*smoothstep(.22,.55,n2*.5+n3*.6)); gF=max(gF,wh*(1.-smoothstep(90.,260.,d))*(.55+.45*smoothstep(.3,.7,n2)))*inn; c=mix(c,vec3(.72,.76,.76),gF*.86); diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.13,.38,smoothstep(80.,2600.,gD)),.85,gF);')
      .replace('#include <normal_fragment_maps>', '{ float e=max(.35,gD*.004), a=1.35*(1.-.72*smoothstep(60.,2200.,gD)); vec2 p=vW.xz; float q=swell(p); vec3 N=normalize(vec3((q-swell(p+vec2(e,0.)))/e*a,1.,(q-swell(p+vec2(0.,e)))/e*a)); normal=normalize((viewMatrix*vec4(N,0.)).xyz); }');
  }; m.customProgramCacheKey = () => 'sea' + tr.name;
  const T = tr.terrain, me = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000).rotateX(-Math.PI / 2), m); me.position.set(T.x0 + T.nx * T.cell / 2, tr.sea, T.z0 + T.nz * T.cell / 2); me.frustumCulled = false; me.receiveShadow = true; return { mesh: me, uT };
}
const concrete = () => { const m = new THREE.MeshStandardMaterial({ roughness: .92, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 q=vec4(position,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvW=(modelMatrix*q).xyz; }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; ${NS}`).replace('#include <map_fragment>', 'float a=ns(vW.xz*.35+vW.y*.21), b=ns(vec2(vW.x+vW.z,vW.y*.12)*2.3), g=smoothstep(.93,1.,abs(fract(vW.y/1.22)*2.-1.)); diffuseColor.rgb=vec3(.47,.435,.365)*(.74+.30*a+.16*b)*(1.-.16*g);'); }; m.customProgramCacheKey = () => 'concrete'; return m; };
// main arch of each bridge: half its length and its rise, in metres. Rocky Creek's 239 ft span is published; the other two spans and all three rises are by eye
const ARCH = { 'Bixby Creek Bridge': [48.8, 36.6], 'Rocky Creek Bridge': [36.4, 22], 'Garrapata Creek': [22.9, 13] };
export function bridges({ tr, ground, G, sweep, hw }) {
  const mat = concrete(), box = [], p = {}, yaw = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), e = hw + .95;
  const block = (s, d, y0, y1, along, across) => { if (y1 - y0 < .1) return; tr.point(s, d, p); box.push(M.compose(new THREE.Vector3(p.x, (y0 + y1) / 2, p.z), yaw.setFromAxisAngle(up, p.h), new THREE.Vector3(across, y1 - y0, along)).clone()); };
  const run = (a, b, st, prof) => { const n = Math.max(2, Math.ceil((b - a) / st) + 1); G.add(sweep(n, 0, null, null, mat, { prof, at: r => a + (b - a) * r / (n - 1) })); };
  const loop = q => q.flatMap((v, i) => [v, q[(i + 1) % q.length]]); // every corner twice, so the edges stay sharp
  const deck = s => tr.point(s, 0, p).y, floor = (s, d) => { tr.point(s, d, p); return ground.height(p.x, p.z) - 1.5; };
  for (const [a, b, name, arch] of tr.spans) {
    run(a - 3, b + 3, 2, () => loop([[-e, -.06], [e, -.06], [e, -.62], [e - 1.3, -1.35], [-e + 1.3, -1.35], [-e, -.62]]));
    for (const sd of [1, -1]) { const q = hw + .52; run(a - 3, b + 3, 2, () => loop([[sd * q, -.06], [sd * q, .24], [sd * (q + .36), .24], [sd * (q + .36), -.06]])); run(a - 3, b + 3, 2, () => loop([[sd * (q + .02), .66], [sd * (q + .02), .90], [sd * (q + .34), .90], [sd * (q + .34), .66]]));
      for (let s = a - 2.6; s < b + 3; s += 1.05) { const y = tr.point(s, sd * (q + .18), p).y; const big = Math.round((s - a + 2.6) / 1.05) % 8 === 0; block(s, sd * (q + .18), y + .1, y + (big ? 1.06 : .72), big ? .5 : .34, big ? .42 : .22); } }
    const A = ARCH[name]; let c = (a + b) / 2, lo = 1e9; for (let s = a + 10; s < b - 10; s += 4) { const y = floor(s, 0); if (y < lo) { lo = y; c = s; } }
    if (arch && A) { const h = Math.min(A[0], (b - a) / 2 - 8); c = Math.max(a + h + 6, Math.min(b - h - 6, c)); const rise = Math.min(A[1], deck(c) - lo - 6), top = s => { const u = (s - c) / h; return -1.75 - rise * u * u; }, d0 = hw - .75;
      for (const sd of [1, -1]) { run(c - h, c + h, 2, s => { const u = Math.abs(s - c) / h, y = top(s), t = 1.35 + 1.25 * u * u, i = sd * d0 - .72, o = sd * d0 + .72; return loop([[i, y], [o, y], [o, y - t], [i, y - t]]); });
        for (let s = c - h + 5.6; s < c + h - 4; s += 6.1) if (top(s) < -2.4) { const y = deck(s); block(s, sd * d0, y + top(s) - .4, y - 1.2, .75, .9); } }
      for (let s = c - h + 5.6; s < c + h - 4; s += 12.2) if (top(s) < -9) { const y = deck(s); block(s, 0, y + top(s) * .5 - .4, y + top(s) * .5 + .4, .5, d0 * 2); }
      for (const q of [c - h, c + h]) { const y = deck(q); for (const sd of [1, -1]) block(q, sd * d0, floor(q, sd * d0), y - 1.1, 3.1, 2.1); block(q, 0, y - 3.4, y - 1.1, 2.2, d0 * 2); }
      for (const [q, dir] of [[c - h, -1], [c + h, 1]]) for (let s = q + dir * 11; s > a + 4 && s < b - 4; s += dir * 11) for (const sd of [1, -1]) block(s, sd * d0, floor(s, sd * d0), deck(s) - 1.1, .95, 1.0);
    } else for (let s = a + 18; s < b - 8; s += 20) { const y = deck(s); for (const sd of [1, -1]) block(s, sd * 2.3, floor(s, sd * 2.3), y - 1.2, 1.1, 1.1); block(s, 0, y - 2.1, y - 1.2, 1.2, hw * 2); }
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, box.length); box.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); G.add(im);
}
