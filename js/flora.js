// Forests, hedgerows and lone trees stand where the aerial photos show them. Each tree is an
// impostor lit through object-space normals, and casts a real shadow near the car.
import * as THREE from 'three'; import { GREEN } from './terrain.js';
const CELL = 64, hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const MIX = {
  ring: { gap: 5.2, clear: 6.4, 1: [['maple', .34, 17], ['oak', .52, 16], ['fir', .14, 20]], 2: [['fir', .74, 23], ['pine', .26, 22]], edge: .5 },
  drag: { gap: 5.0, clear: 2.6, 1: [['oak', .40, 18], ['maple', .36, 20], ['pine', .14, 23], ['shrub', .10, 3.2]], 2: [['pine', .6, 23], ['fir', .4, 21]], edge: .75 },
  bigsur: { gap: 4.8, clear: 3.4, 1: [['shrub', .93, 2.0], ['oak', .07, 5.5]], 2: [['oak', .46, 9.5], ['fir', .30, 19], ['pine', .14, 16], ['shrub', .10, 3]], edge: .3 },
  laguna: { gap: 5.6, clear: 9, 1: [['oak', .78, 8.5], ['shrub', .22, 3.4]], 2: [['oak', .62, 9.5], ['shrub', .38, 3.8]], edge: .2 },
  vir: { gap: 5.4, clear: 9, 1: [['oak', .46, 15], ['maple', .38, 15], ['pine', .16, 19]], 2: [['oak', .40, 18], ['maple', .32, 18], ['pine', .28, 22]], edge: .4 },
  roadamerica: { gap: 5.4, clear: 8, 1: [['maple', .50, 15], ['oak', .38, 15], ['fir', .12, 16]], 2: [['maple', .48, 18], ['oak', .36, 18], ['fir', .16, 20]], edge: .4 },
  sebring: { gap: 6.0, clear: 9, 1: [['oak', .66, 11], ['pine', .34, 15]], 2: [['oak', .5, 12], ['pine', .3, 16], ['shrub', .2, 4]], edge: .3 },
};
const VS = /* glsl */`
attribute vec4 iP; attribute vec3 iR; uniform vec3 uCam; uniform vec2 uSize; uniform float uCells; varying vec2 vUv; varying vec3 vW; varying float vCell; varying vec2 vRot; varying float vT; varying float vV; varying float vFade;
void main(){ vec3 p=iP.xyz; float s=iP.w; vec3 to=uCam-p; float dh=length(to.xz)+1e-4; vec2 f=to.xz/dh; vec3 rt=vec3(f.y,0.,-f.x); float el=atan(to.y-s*uSize.x*.5,dh); float tl=clamp(el,0.,1.1)*.62; vec3 up=vec3(-f.x*sin(tl),cos(tl),-f.y*sin(tl));
  float yaw=atan(f.x,f.y)-iR.x; float c=yaw/6.2831853*4.+.5+iR.z*.5-.25; vCell=mod(floor(c),4.); vRot=vec2(cos(iR.x),sin(iR.x));
  float h=uSize.x*s,w=h*uSize.y; vec3 q=p+rt*position.x*w+up*(position.y*h-.25); vUv=vec2((position.x+.5+vCell)*.25,position.y); vV=position.y; vT=iR.y; vW=q; vFade=dh; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`;
const FS = /* glsl */`
#include <packing>
uniform sampler2D tA,tN; uniform vec3 uSun,uSunC,uSky,uGnd,uTint; uniform float uDark; varying vec2 vUv; varying vec3 vW; varying float vCell; varying vec2 vRot; varying float vT,vV,vFade; uniform vec3 uCam;
void main(){ vec4 a=texture2D(tA,vUv); float lod=max(0.,.5*log2(max(dot(dFdx(vUv*vec2(2048.,1024.)),dFdx(vUv*vec2(2048.,1024.))),1.))); float al=a.a*(1.+lod*.16); 
  #ifdef CUT
  if(al<.42) discard; gl_FragColor=packDepthToRGBA(gl_FragCoord.z);
  #else
  al=clamp((al-.42)/max(fwidth(al),.0001)+.5,0.,1.); if(al<.05) discard;
  vec3 n=texture2D(tN,vUv).xyz*2.-1.; n=normalize(vec3(n.x*vRot.x+n.z*vRot.y,n.y,-n.x*vRot.y+n.z*vRot.x)); vec3 v=normalize(uCam-vW);
  float nl=dot(n,uSun), dif=clamp(nl*.75+.25,0.,1.); dif*=dif*.6+.4; float tr=pow(clamp(dot(-v,uSun),0.,1.),3.)*.42+.10; float ao=mix(.30,1.,smoothstep(0.,.75,vV)); vec3 al0=a.rgb*uTint*(.50+.26*vT); al0=mix(vec3(dot(al0,vec3(.3,.6,.1))),al0,.80)*vec3(.92,1.,.96); al0=mix(al0,al0*vec3(1.16,1.02,.70),step(.6,vT)*.5);
  vec3 amb=mix(uGnd,uSky,n.y*.5+.5)*ao; vec3 c=al0*(uSunC*(dif*mix(.45,1.,ao)+tr*vec3(.75,1.,.28)*ao*.55)+amb); gl_FragColor=vec4(c,al);
  #endif
}`;
// the same planting without the pictures, for js/solid.js
export const grove = ground => ({ g: ground, name: ground.tr.name, mix: MIX[ground.tr.name], cells: new Map(), cell: Flora.prototype.cell });
export class Flora {
  constructor(ground, tex, info, sky, q) {
    this.g = ground; this.name = ground.tr.name; this.mix = MIX[this.name]; this.cells = new Map(); this.group = new THREE.Group(); this.kinds = {}; this.R = q.treeR; this.max = q.trees; this.last = new THREE.Vector3(1e9, 0, 0); this.queue = [];
    const quad = new THREE.BufferGeometry(); quad.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.5, 1, 0, .5, 1, 0], 3)); quad.setIndex([0, 1, 2, 2, 1, 3]);
    const uCam = this.uCam = { value: new THREE.Vector3() }, uShCam = this.uShCam = { value: new THREE.Vector3() };
    for (const k of ['fir', 'pine', 'oak', 'maple', 'shrub']) {
      const cap = this.max, g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); const P = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), R = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); P.setUsage(THREE.DynamicDrawUsage); R.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', P); g.setAttribute('iR', R); g.instanceCount = 0;
      const i = info[k], tint = { fir: [.88, 1.02, .95], pine: [1.5, 1.6, 1.25], oak: [1.0, 1.16, .74], maple: [1.0, 1.05, .82], shrub: [.55, .60, .42] }[k], u = { tA: { value: tex[k].a }, tN: { value: tex[k].n }, uCam, uSize: { value: new THREE.Vector2(1, i.cellAspect) }, uCells: { value: 4 }, uSun: { value: sky.sun }, uSunC: { value: sky.sunC }, uSky: { value: sky.amb }, uGnd: { value: sky.gnd }, uTint: { value: new THREE.Color(...tint.map((v, i) => v * (ground.tr.look.leaf?.[i] ?? 1))) }, uDark: { value: 1 } };
      const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, side: THREE.DoubleSide, alphaToCoverage: true }), d = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, defines: { CUT: 1 }, uniforms: { ...u, uCam: uShCam }, side: THREE.DoubleSide });
      const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.castShadow = true; me.customDepthMaterial = d; me.renderOrder = 2; this.group.add(me); this.kinds[k] = { g, P, R, me };
    }
    this.sun = sky.sun;
  }
  cell(cx, cz) {
    const key = cx + ',' + cz; let c = this.cells.get(key); if (c) return c; const M = this.mix, G = this.g, gap = M.gap, n = Math.floor(CELL / gap), o = []; const hw = G.hw;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = cx * n + i, b = cz * n + j, x = cx * CELL + (i + hash(a, b, 1)) * gap * (CELL / gap / n), z = cz * CELL + (j + hash(a, b, 2)) * gap * (CELL / gap / n), cl = G.cls(x, z); if (cl !== 1 && cl !== 2) continue;
      const y = G.height(x, z), d = G.res.d; if (d < hw + M.clear) { if (d > hw + 2.4 && this.name === 'drag' && hash(a, b, 5) < .35) o.push('shrub', x, y, z, 1.6 + hash(a, b, 6) * 1.6, hash(a, b, 7) * 6.28, hash(a, b, 8)); continue; }
      const r = hash(a, b, 3); let q = 0, k = M[cl][0]; for (const e of M[cl]) { q += e[1]; if (r < q) { k = e; break; } } const edge = d < hw + 22;
      o.push(k[0], x, y, z, k[2] * (.72 + .5 * hash(a, b, 4)) * (edge && this.name === 'ring' ? .8 : 1), hash(a, b, 7) * 6.28, hash(a, b, 8)); if (edge && hash(a, b, 9) < M.edge * .5) o.push('shrub', x + 2, y, z + 1.5, 1.8 + 1.6 * hash(a, b, 10), a, hash(a, b, 11));
    }
    c = { o, x: (cx + .5) * CELL, z: (cz + .5) * CELL }; this.cells.set(key, c); if (this.cells.size > 1400) this.cells.delete(this.cells.keys().next().value); return c;
  }
  update(cam, budget = 3) {
    this.uCam.value.copy(cam); const R = this.R, cx = Math.floor(cam.x / CELL), cz = Math.floor(cam.z / CELL), n = Math.ceil(R / CELL); const moved = this.last.distanceTo(cam) > 24;
    if (moved || this.pending) {
      if (moved) { const L = []; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const x = (cx + a + .5) * CELL - cam.x, z = (cz + b + .5) * CELL - cam.z, d = Math.hypot(x, z); if (d < R) L.push([d, cx + a, cz + b]); } L.sort((a, b) => a[0] - b[0]); this.list = L; this.last.copy(cam); }
      const t0 = performance.now(); let miss = 0; for (const q of this.list) { if (!this.cells.has(q[1] + ',' + q[2])) { if (performance.now() - t0 < budget) this.cell(q[1], q[2]); else { miss = 1; break; } } }
      if (!moved && miss && (this.tick = (this.tick ?? 0) + 1) % 6) return; this.pending = miss; const N = {}; for (const k in this.kinds) N[k] = 0;
      for (const [d, a, b] of this.list) { const c = this.cells.get(a + ',' + b); if (!c) continue; const o = c.o, far = d > 300, st = d > 560 ? 4 : far ? 2 : 1, sc = st === 4 ? 1.35 : st === 2 ? 1.16 : 1; for (let i = 0; i < o.length; i += 7) { if (st > 1 && (i / 7 + a + b) % st) continue; const k = this.kinds[o[i]], j = N[o[i]]; if (j >= this.max || (far && o[i] === 'shrub')) continue; const P = k.P.array, r = k.R.array; P[j * 4] = o[i + 1]; P[j * 4 + 1] = o[i + 2]; P[j * 4 + 2] = o[i + 3]; P[j * 4 + 3] = o[i + 4] * sc; r[j * 3] = o[i + 5]; r[j * 3 + 1] = o[i + 6]; r[j * 3 + 2] = (o[i + 6] * 7.3) % 1; N[o[i]] = j + 1; } }
      for (const k in this.kinds) { const q = this.kinds[k]; q.g.instanceCount = N[k]; q.P.clearUpdateRanges(); q.R.clearUpdateRanges(); q.P.addUpdateRange(0, N[k] * 4); q.R.addUpdateRange(0, N[k] * 3); q.P.needsUpdate = q.R.needsUpdate = true; q.me.visible = N[k] > 0; }
      this.count = N;
    }
  }
}
// Verge grass: low, wide cards that overlap into turf, thickest close to the camera. Each takes its colour from the ground it grows on and its shade from the sun's shadow map
export class Grass {
  constructor(ground, tex, sky, q, light) {
    this.g = ground; this.tr = ground.tr; this.seg = 8; this.cache = new Map(); this.cap = q.grass; this.light = light; const nm = this.tr.name, lk = this.tr.look, real = !!lk.real, o = ground.o, wild = lk.photo > .5 || nm === 'drag'; this.many = q.grass > 4000 ? 2.2 : 1;
    const g = this.geo = new THREE.InstancedBufferGeometry(), pos = [], end = [], idx = []; for (const [a, ox, oz] of [[.2, 0, -.22], [1.35, .18, .1], [2.45, -.16, .14]]) { const c = Math.cos(a) * .5, s = Math.sin(a) * .5, o = end.length; pos.push(ox - c, 0, oz - s, ox + c, 0, oz + s, ox - c, 1, oz - s, ox + c, 1, oz + s); end.push(0, 1, 0, 1); idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(end, 1)); g.setIndex(idx); this.P = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); this.R = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 2), 2); this.P.setUsage(THREE.DynamicDrawUsage); this.R.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', this.P); g.setAttribute('iR', this.R); g.instanceCount = 0;
    this.u = { t: { value: tex.card }, uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uSun: { value: sky.sun }, uSunC: { value: sky.sunC }, uSky: { value: sky.amb }, uCol: { value: new THREE.Color(...lk.blade) }, uCar: { value: new THREE.Vector3() }, uWind: { value: 0 }, tSh: { value: null }, uSM: { value: light.shadow.matrix }, uShOn: { value: 0 }, uO: { value: new THREE.Vector4(o.x0, o.z0, o.px * o.size, 0) } }; if (real) tex.ortho.forEach((t, i) => this.u['oT' + i] = { value: t });
    // a: how wide a card is for its height. top: how much of the picture's height is used, so mown grass shows its thick base and not the seed heads. The shader ends each blade at its own height
    const a = wild ? 2.4 : 5.2, top = wild ? .95 : nm === 'ring' ? .62 : .46, pick = real ? tex.ortho.map((_, i) => `if(i==${i}) return textureLod(oT${i},f,l).rgb;`).join('') : '';
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: this.u, vertexShader: `#include <packing>
attribute vec4 iP; attribute vec2 iR; attribute float aU; uniform vec3 uCam,uCar,uCol; uniform float uT,uWind,uShOn; uniform sampler2D tSh; uniform mat4 uSM; uniform vec4 uO; ${real ? tex.ortho.map((_, i) => `uniform sampler2D oT${i};`).join('') : ''} varying vec2 vU; varying float vR,vA,vS,vE; varying vec3 vW,vG;
${real ? GREEN + `vec3 photo(vec2 w,float l){ vec2 g=clamp((w-uO.xy)/uO.z,vec2(0.),vec2(${o.nx}.,${o.ny}.)-.001),c=floor(g),f=g-c; f.y=1.-f.y; int i=int(c.x+c.y*${o.nx}.+.5); ${pick} return vec3(.1); }` : ''}
void main(){ float c=cos(iR.x),s=sin(iR.x); vec3 w=iP.xyz; float d=distance(uCam,w); vA=1.-smoothstep(34.,60.,d); float h=iP.w*(.35+.65*vA); vec3 p=vec3(position.x*c-position.z*s,position.y,position.x*s+position.z*c)*vec3(iP.w*${a.toFixed(1)},h,iP.w*${a.toFixed(1)}); vec3 dc=w-uCar; float g=exp(-dot(dc,dc)*.05)*uWind; p.xz+=position.y*position.y*h*(vec2(sin(uT*1.7+w.x*.4),cos(uT*1.3+w.z*.5))*.12+normalize(dc.xz+.01)*g*.7);
  vS=1.; if(uShOn>.5){ vec4 q=uSM*vec4(w+vec3(0.,.12,0.),1.); if(q.x>.01&&q.x<.99&&q.y>.01&&q.y<.99){ vS=0.; for(int i=0;i<4;i++) vS+=step(q.z-.0012,unpackRGBAToDepth(textureLod(tSh,q.xy+(vec2(i%2,i/2)-.5)*.0016,0.)))*.25; } }
  w+=p; ${real ? `vec3 oc=vec3(${lk.oc.map(v => v.toFixed(3)).join(',')}); vG=green(photo(iP.xz,1.)*oc,photo(iP.xz,5.)*oc); vG=mix(vG,uCol*dot(vG,vec3(.33))/max(dot(uCol,vec3(.33)),.01),.35);` : 'vG=uCol;'} vU=vec2(fract(iR.y*7.3)*.45+.06+aU*.43,position.y*${top.toFixed(2)}+.015); vR=iR.y; vE=aU; vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `uniform sampler2D t; uniform vec3 uSun,uSunC,uSky,uCam; varying vec2 vU; varying float vR,vA,vS,vE; varying vec3 vW,vG; void main(){ vec4 a=texture2D(t,vU); float hy=vU.y/${top.toFixed(2)}, al=a.a*vA*smoothstep(0.,.10,vE)*smoothstep(1.,.90,vE); { float x=vU.x*150., i=floor(x), b=fract(sin(i*12.9898+floor(vR*50.)*7.1)*43758.5453), b2=fract(sin((i+1.)*12.9898+floor(vR*50.)*7.1)*43758.5453), e=mix(b,b2,fract(x)); al*=1.-smoothstep(-.12,.12,hy-(.42+.58*e)); } al=clamp((al-.36)/max(fwidth(al),.0001)+.5,0.,1.); if(al<.05) discard; float l=dot(a.rgb,vec3(.33)); vec3 c=mix(vG*(l*${wild ? '6.' : '7.'}+${wild ? '.45' : '.32'}),a.rgb,.10)*(.84+.32*vR); float tr=pow(clamp(dot(normalize(vW-uCam),uSun),0.,1.),2.); c*=mix(.72,1.12,smoothstep(0.,.8,hy))*(uSunC*(.36*max(uSun.y,.25)+.28*tr*hy)*vS+uSky*.8); gl_FragColor=vec4(c,al); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.lastS = -1e9;
  }
  block(b) {
    let c = this.cache.get(b); if (c) return c; c = []; const t = this.tr, g = this.g, w = {}, nm = t.name, real = t.look.real, n = Math.round((t.look.tuft?.[0] ?? (t.circuit ? 84 : 62)) * this.many), up = (x, z) => { const y = g.height(x, z), i = g.res.i, d = g.res.d; return [y, d, i]; };
    for (const sd of [1, -1]) for (let i = 0; i < n; i++) { const r = hash(b, i, sd + 20), d = g.hw + (nm === 'ring' ? 1.0 : real ? 1.75 : 1.3) + Math.pow(r, 1.35) * 9.5, s = (b + hash(b, i, sd + 30)) * this.seg; t.point(s, sd * d, w); const [y, gd, gi] = up(w.x, w.z); if (gd < d - 1.5 || t.sp?.[gi] > 0 || g.bareAt(w.x, w.z) > 40) continue; const st = Math.abs(up(w.x + 1, w.z)[0] - y) + Math.abs(up(w.x, w.z + 1)[0] - y); if (st > .8) continue; // none on a rock face
      const h = (real ? .15 : nm === 'ring' ? (d < g.hw + 3.6 ? .15 : .30) : t.look.tuft?.[1] ?? .22) * (.6 + .8 * hash(b, i, sd + 40)); c.push(w.x, y - .03, w.z, h, hash(b, i, sd + 50) * 6.28, hash(b, i, sd + 60)); }
    this.cache.set(b, c); if (this.cache.size > 260) this.cache.delete(this.cache.keys().next().value); return c;
  }
  update(cam, s, T, car, spd) {
    const u = this.u, sm = this.light.shadow.map; u.uT.value = T; u.uCam.value.copy(cam); u.tSh.value = sm ? sm.texture : null; u.uShOn.value = sm ? 1 : 0; if (car) u.uCar.value.copy(car); u.uWind.value = Math.min(1, spd / 35); if (Math.abs(s - this.lastS) < this.seg) return; this.lastS = s; let j = 0; const b0 = Math.floor(s / this.seg), N = Math.floor(this.tr.length / this.seg);
    for (let k = 0; k <= 16; k++) { const b = b0 + (k % 2 ? (k + 1) / 2 : -k / 2), c = this.block(this.tr.closed ? ((b % N) + N) % N : b); for (let i = 0; i < c.length && j < this.cap; i += 6, j++) { for (let a = 0; a < 4; a++) this.P.array[j * 4 + a] = c[i + a]; this.R.array[j * 2] = c[i + 4]; this.R.array[j * 2 + 1] = c[i + 5]; } }
    this.geo.instanceCount = j; for (const a of [this.P, this.R]) { a.clearUpdateRanges(); a.addUpdateRange(0, j * a.itemSize); a.needsUpdate = true; }
  }
}
