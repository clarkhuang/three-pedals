// Ground: public elevation data, cut and filled to meet the road, coloured by real aerial photography.
import * as THREE from 'three';
// the aerial photo, tile by tile, mirrored past its edge
export function photoGLSL(o) {
  const N = o.nx * o.ny, pick = Array.from({ length: N }, (_, i) => `if(i==${i}) return textureGrad(oT${i},f,dx,dy).rgb;`).join('');
  return `${Array.from({ length: N }, (_, i) => `uniform sampler2D oT${i};`).join('')} uniform vec4 uO; uniform vec2 uMk; uniform sampler2D tM;
      vec3 ortho(vec2 w){ vec2 g=(w-uO.xy)/uO.z, n=vec2(${o.nx}.,${o.ny}.); vec2 dx=dFdx(g),dy=dFdy(g); g=n-abs(n-mod(abs(g),n*2.)); g=clamp(g,vec2(.0005),n-.0005); vec2 c=min(floor(g),n-1.); vec2 f=clamp(g-c,.0005,.9995); f.y=1.-f.y; dx.y*=-1.;dy.y*=-1.; int i=int(c.x+c.y*${o.nx}.+.5); ${pick} return vec3(.1); }
      vec3 orthoB(vec2 w){ vec2 g=clamp((w-uO.xy)/uO.z,vec2(0.),vec2(${o.nx}.,${o.ny}.)-.001),c=floor(g),f=clamp(g-c,.02,.98); f.y=1.-f.y; vec2 dx=vec2(.028,0.),dy=vec2(0.,.028); int i=int(c.x+c.y*${o.nx}.+.5); ${pick} return vec3(.1); }`;
}
export const photoUniforms = (s, o, tex) => { tex.ortho.forEach((t, i) => s.uniforms['oT' + i] = { value: t }); Object.assign(s.uniforms, { tM: { value: tex.mask }, uO: { value: new THREE.Vector4(o.x0, o.z0, o.px * o.size, 0) }, uMk: { value: new THREE.Vector2(o.mask.cell * o.mask.w, o.mask.cell * o.mask.h) } }); };
// ground at a real circuit: the photo's own colour, with sand, tarmac or grass laid over it to hold up close
// GREEN: fields bleached in the photo go back to the green of grass in sunlight; sand, tarmac and concrete are never greener than red, so they are left alone. B is the photo blurred: up close its colour is only compression blocks
export const GREEN = `vec3 green(vec3 O,vec3 B){ float mx=max(B.r,max(B.g,B.b)), l=dot(O,vec3(.3,.6,.1)), k=smoothstep(-.01,.10,(B.g-B.r)/max(mx,.01))*smoothstep(.07,.20,l); vec3 c=mix(B/max(dot(B,vec3(.3,.6,.1)),.01),vec3(.80,1.20,.44),.60); return mix(O,c*(.095+.26*max(l-.095,0.)),k); }`;
export const CIRCUIT_GROUND = GREEN + `
      vec3 circuit(vec3 O,vec3 B,float bare,vec2 w,float nr,out float b){ bare*=1.-smoothstep(.02,.10,(B.g-B.r)/max(max(B.r,B.g),.01)); O=green(O,B); float mx=max(O.r,max(O.g,O.b)), st=(mx-min(O.r,min(O.g,O.b)))/max(mx,.01); vec3 gr=det(tG,w*.31), gv=det(tV,w*.55), as=det(tV,w*1.3); as=vec3(mix(1.,dot(as,vec3(.33)),.4)); gv=mix(vec3(1.),gv,.62); gr=mix(vec3(dot(gr,vec3(.33))),gr,.4); gr=mix(vec3(1.),gr,.85);
        vec3 d=mix(gr,mix(as,gv,smoothstep(.10,.30,st)),bare); d=mix(vec3(1.),d,nr); b=dot(d,vec3(.33)); return O*d; }`;
// relief for woods and scrub too far off to stand as trees: rounded crowns, packed at random, repeating without a seam. rg: slope, b: height, a: one shade for each crown. Made once and shared by every road
let crowns; const N0 = 256, G0 = 7, rn = (i, j, k) => { const v = Math.sin(((i + G0) % G0) * 127.1 + ((j + G0) % G0) * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
export function crownTex() {
  if (crowns) return crowns; const H = new Float32Array(N0 * N0), S = new Float32Array(N0 * N0), d = new Uint8Array(N0 * N0 * 4);
  for (let y = 0; y < N0; y++) for (let x = 0; x < N0; x++) { const u = x / N0 * G0, v = y / N0 * G0, a = Math.floor(u), b = Math.floor(v); let h = 0, s = .5; for (let j = b - 1; j <= b + 1; j++) for (let i = a - 1; i <= a + 1; i++) { const dx = u - i - .15 - .7 * rn(i, j, 1), dy = v - j - .15 - .7 * rn(i, j, 2), R = .52 + .36 * rn(i, j, 3), w = .10 * Math.sin(Math.atan2(dy, dx) * 5 + rn(i, j, 5) * 6), q = 1 - (dx * dx + dy * dy) / (R * R) * (1 + w); if (q > 0) { const t = Math.sqrt(q) * (.62 + .38 * rn(i, j, 4)); if (t > h) { h = t; s = rn(i, j, 6); } } } H[y * N0 + x] = h; S[y * N0 + x] = s; }
  for (let y = 0; y < N0; y++) for (let x = 0; x < N0; x++) { const o = y * N0 + x, at = (i, j) => H[((y + j + N0) % N0) * N0 + (x + i + N0) % N0], q = o * 4, k = 6; d[q] = Math.max(0, Math.min(255, 127.5 + 127.5 * (at(-1, 0) - at(1, 0)) * k)); d[q + 1] = Math.max(0, Math.min(255, 127.5 + 127.5 * (at(0, -1) - at(0, 1)) * k)); d[q + 2] = H[o] * 255; d[q + 3] = S[o] * 255; }
  crowns = new THREE.DataTexture(d, N0, N0); crowns.wrapS = crowns.wrapT = THREE.RepeatWrapping; crowns.magFilter = THREE.LinearFilter; crowns.minFilter = THREE.LinearMipmapLinearFilter; crowns.generateMipmaps = true; crowns.anisotropy = 8; crowns.needsUpdate = true; return crowns;
}
// a photo taken from above smears down a steep face. There, keep only its colour c, and let rock seen from the side, bedding and gullies give the detail. Needs det, ns, tR and vW
export const CLIFF = `vec3 cliff(vec3 c,vec3 N,out float g){ vec2 a=pow(abs(N.xz),vec2(4.))+1e-4; a/=a.x+a.y; vec3 rk=det(tR,vW.zy*vec2(.10,.13))*a.x+det(tR,vW.xy*vec2(.10,.13))*a.y; float al=dot(vW.xz,a.x>a.y?vec2(.25,1.):vec2(1.,.25)), n=ns(vW.xz*.11), l=dot(rk,vec3(.33));
      float lg=dot(texture2D(tR,vec2(al,vW.y)*.031).rgb,vec3(4.4)); float bed=ns(vec2(vW.y*.42+n*3.,al*.05)), gul=ns(vec2(al*.30+n*1.6,vW.y*.040)), blk=ns(vec2(al*.85+n,vW.y*.60)), big=ns(vec2(al*.055,vW.y*.075)+9.);
      g=mix(1.,l*lg,.92)*(.30+.62*bed+.62*smoothstep(.18,.75,gul)+.36*blk); g=clamp(pow(g,1.55)*.92,.05,1.75);
      vec3 st=mix(vec3(.105,.092,.074),vec3(.205,.158,.104),smoothstep(.25,.75,big*.6+bed*.4)); st=mix(st,vec3(.125,.128,.120),smoothstep(.55,.85,ns(vec2(al*.11,vW.y*.16)+31.))*.7); vec3 r=mix(c,st,.80)*mix(vec3(1.),rk/max(l,.05),.7)*g*.62;
      float br=smoothstep(.50,.57,ns(vec2(al*.16,vW.y*.21)+50.)*.50+ns(vec2(al*.8,vW.y*.85)+3.)*.32+ns(vec2(al,vW.y)*2.9+7.)*.18+(N.y-.42)*.42); float lf=.22+2.1*ns(vec2(al,vW.y)*2.3)*(.35+.9*ns(vec2(al,vW.y)*9.3+2.)); g=mix(g,lf,br); return mix(r,vec3(.052,.060,.026)*lf,br*.88); }`;
// bunch grass on open hills: uneven clumps with gaps between. xy: slope, z: shade
export const TUSSOCK = `vec3 tussock(vec2 w){ vec4 a=texture2D(tK,w*.131+ns(w*.21)*.06), b=texture2D(tK,w.yx*.047+.21); float p=smoothstep(.40,.72,ns(w*.31)*.5+ns(w*.083+5.)*.5+(a.a-.5)*.5); return vec3((a.rg-.5)*.22*p,mix(1.,.60+.42*a.b+.10*a.a,p)*(.90+.18*b.b)); }`;
const v3 = a => `vec3(${a.map(v => v.toFixed(4)).join(',')})`;
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export class Ground {
  constructor(tr, ortho, mask, bare) { this.bare = bare; this.tr = tr; this.o = ortho; this.mask = mask; this.hw = tr.width / 2; this.res = { d: 0, i: 0 }; }
  cls(x, z) { const m = this.o.mask, i = Math.floor((x - this.o.x0) / m.cell), j = Math.floor((z - this.o.z0) / m.cell); return i < 0 || j < 0 || i >= m.w || j >= m.h ? 1 : this.mask[j * m.w + i]; }
  bareAt(x, z) { const m = this.o.mask, i = Math.floor((x - this.o.x0) / m.cell), j = Math.floor((z - this.o.z0) / m.cell); return !this.bare || i < 0 || j < 0 || i >= m.w || j >= m.h ? 0 : this.bare[j * m.w + i]; }
  // distance to the road centre and blended road height
  probe(x, z) {
    const t = this.tr, C = t.cell, cx = Math.floor(x / C), cz = Math.floor(z / C), r = this.res; let w = 0, wy = 0, dm = 1e9, bi = -1;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = t.hash.get((cx + a) * 73856093 ^ (cz + b) * 19349663); if (!l) continue; for (let q = 0; q < l.length; q++) { const i = l[q], dx = x - t.x[i], dz = z - t.z[i], d2 = dx * dx + dz * dz; if (d2 > 1700) continue; const h = t.h[i], ch = Math.cos(h), sh = Math.sin(h), al = dx * sh + dz * ch, la = dx * ch - dz * sh, d = Math.abs(al) < 2.6 ? Math.abs(la) : Math.sqrt(d2), k = 1 / ((d2 + 2) * (d2 + 2)); w += k; wy += k * (t.y[i] + t.g[i] * al - t.bank[i] * Math.max(-this.hw - 1, Math.min(this.hw + 1, la))); if (d < dm) { dm = d; bi = i; r.la = la; r.al = al; } } }
    r.d = dm; r.i = bi; r.y = w ? wy / w : 0; return r;
  }
  height(x, z) {
    const r = this.probe(x, z), D = this.tr.dem(x, z); if (r.d > 38) return D; const hw = this.hw, lk = this.tr.look, sp = this.tr.sp?.[r.i] ?? 0, k = ss(hw + 3, lk.fill ?? 37, r.d);
    const ditch = this.tr.look.real ? .02 * ss(hw + .5, hw + 3, r.d) : this.tr.circuit ? .10 * ss(hw + .5, hw + 3, r.d) : .30 * ss(hw + .7, hw + 2.2, r.d) * (1 - ss(hw + 2.2, hw + 5, r.d)) + .05, dip = this.tr.bowls.length && r.i >= 0 ? this.tr.dip(r.i * this.tr.step + r.al, r.la) : 0, y = (r.y - dip - ditch) * (1 - k) + D * k; return sp > 0 ? y * (1 - sp) + (D - Math.max(0, D - r.y + 2.5) * (1 - ss(hw + 3, hw + 12, r.d))) * sp : y;
  }
  build(tex, sun) {
    const T = this.tr.terrain, c = T.cell, nx = T.nx, nz = T.nz, near = new Uint8Array(nx * nz), t = this.tr, sea = t.sea === undefined ? -1e9 : t.sea - 1, can = (t.look.canopy ?? 13) / 13;
    const q = Math.min(24, c * .9), m0 = Math.ceil(48 / q); for (let i = 0; i < t.n; i++) for (let a = -m0; a <= m0; a++) for (let b = -m0; b <= m0; b++) { const x = t.x[i] + a * q, z = t.z[i] + b * q, u = Math.floor((x - T.x0) / c), v = Math.floor((z - T.z0) / c); if (u >= 0 && v >= 0 && u < nx - 1 && v < nz - 1) near[v * nx + u] = 1; }
    const mat = this.material(tex, sun), g = new THREE.Group();
    { // coarse sheet with a mirrored apron out to the horizon
      const pad = 14, W = nx + pad * 2, H = nz + pad * 2, pos = new Float32Array(W * H * 3), ext = new Float32Array(W * H * 2), idx = [];
      const m = (i, n) => { i = i < 0 ? -i : i; return i >= n ? 2 * n - 2 - i : i; }, off = q => q < 0 ? -Math.pow(-q, 1.75) * 1 : q;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = i - pad, v = j - pad, o = j * W + i, X = u < 0 ? -Math.pow(-u, 1.8) : u >= nx ? nx - 1 + Math.pow(u - nx + 1, 1.8) : u, Z = v < 0 ? -Math.pow(-v, 1.8) : v >= nz ? nz - 1 + Math.pow(v - nz + 1, 1.8) : v; const h = T.h[m(v, nz) * nx + m(u, nx)], x = T.x0 + X * c, z = T.z0 + Z * c; pos[o * 3] = x; pos[o * 3 + 1] = h + ((X !== u || Z !== v) && h > sea ? Math.sin(x * .0011) * 30 + Math.cos(z * .0013) * 26 : 0) * Math.min(1, Math.hypot(X - u, Z - v) / 30); pos[o * 3 + 2] = z; const f = this.cls(x, z); ext[o * 2] = 400; ext[o * 2 + 1] = h < sea ? 0 : f === 2 ? 1 : f === 1 ? can : 0; }
      for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const u = i - pad, v = j - pad; if (u >= 0 && v >= 0 && u < nx - 1 && v < nz - 1 && near[v * nx + u]) continue; const o = j * W + i; if (pos[o * 3 + 1] < sea && pos[o * 3 + 4] < sea && pos[(o + W) * 3 + 1] < sea && pos[(o + W) * 3 + 4] < sea) continue; idx.push(o, o + W, o + 1, o + 1, o + W, o + W + 1); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); q.setAttribute('aX', new THREE.BufferAttribute(ext, 2)); q.setIndex(idx); q.computeVertexNormals(); const me = new THREE.Mesh(q, mat); me.frustumCulled = false; me.receiveShadow = true; g.add(me);
    }
    // fine cells hugging the road, grouped in blocks for culling
    const S = c / 5, sub = 5, blk = new Map(); for (let v = 0; v < nz - 1; v++) for (let u = 0; u < nx - 1; u++) if (near[v * nx + u]) { const k = Math.floor(u / 8) + ',' + Math.floor(v / 8); (blk.get(k) ?? blk.set(k, []).get(k)).push([u, v]); }
    const nv = new THREE.Vector3();
    for (const cells of blk.values()) {
      const pos = [], nor = [], ext = [], idx = [], id = new Map(); const vert = (a, b) => { const k = a * 65536 + b; let q = id.get(k); if (q !== undefined) return q; const x = T.x0 + a * S, z = T.z0 + b * S, y = this.height(x, z), d = Math.min(400, this.res.d), y2 = this.height(x + 2, z), y3 = this.height(x, z + 2); nv.set((y - y2) / 2, 1, (y - y3) / 2).normalize(); q = pos.length / 3; pos.push(x, d < this.hw + 12.5 ? y - .35 - (d < this.hw + 2 ? .5 : 0) - (d < this.hw + 9 ? Math.min(2.2, Math.hypot(y - y2, y - y3) * .9) : 0) : y, z); nor.push(nv.x, nv.y, nv.z); ext.push(d, 0); id.set(k, q); return q; };
      for (const [u, v] of cells) for (let b = 0; b < sub; b++) for (let a = 0; a < sub; a++) { const i = u * sub + a, j = v * sub + b, A = vert(i, j), B = vert(i + 1, j), C = vert(i, j + 1), D = vert(i + 1, j + 1); idx.push(A, C, B, B, C, D); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('aX', new THREE.Float32BufferAttribute(ext, 2)); q.setIndex(idx); q.computeBoundingSphere(); const me = new THREE.Mesh(q, mat); me.receiveShadow = true; g.add(me);
    }
    this.mat = mat; return g;
  }
  material(tex) {
    const o = this.o, lk = this.tr.look, m = new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0 }), nm = this.tr.name;
    m.onBeforeCompile = s => {
      photoUniforms(s, o, tex); Object.assign(s.uniforms, { tG: { value: tex.grass }, tF: { value: tex.forest }, tR: { value: tex.rock }, tV: { value: tex.gravel }, tK: { value: crownTex() } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aX; varying vec3 vW; varying vec2 vX; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat cd=distance(cameraPosition.xz,position.xz); transformed.y+=aX.y*13.*smoothstep(620.,980.,cd); vW=transformed; vX=vec2(aX.x,cd); vWN=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${photoGLSL(o)} uniform sampler2D tG,tF,tR,tK${lk.real ? ',tV' : ''}; vec3 gR; const vec3 uOC=${v3(lk.oc)}; varying vec3 vW; varying vec2 vX; varying vec3 vWN; float gWater;
      float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
      vec3 det(sampler2D t,vec2 u){ vec3 a=texture2D(t,u).rgb, b=texture2D(t,u*.23+.37).rgb, m=textureLod(t,vec2(.5),9.).rgb; return mix(a,b,.42)/max(m,vec3(.01)); } ${CLIFF} ${TUSSOCK} ${lk.real ? CIRCUIT_GROUND : ''}`)
        .replace('#include <map_fragment>', `
      vec3 O=ortho(vW.xz)*uOC; vec2 mu=(vW.xz-uO.xy)/uMk; vec3 mk=texture2D(tM,vec2(mu.x,1.-mu.y)).rgb; float cl=mk.r*3.; gWater=smoothstep(2.6,2.95,cl)*step(.0,mu.x)*step(mu.x,1.)*step(0.,mu.y)*step(mu.y,1.); float fr=${nm === 'drag' ? '1.' : 'smoothstep(.4,.9,cl)'}*(1.-gWater);
      float nr=1.-smoothstep(90.,260.,vX.y), vg=1.-smoothstep(11.,24.,vX.x); float n1=ns(vW.xz*.11),n2=ns(vW.xz*.9);
      vec3 gr=det(tG,vW.xz*.23), fo=det(tF,vW.xz*.19), rk=det(tR,vW.xz*.12+vW.y*.05); vec3 oB=orthoB(vW.xz)*uOC;
      vec3 grass=${v3(lk.grass)}*(.72+.55*n1+.2*n2); O=max(O+(O-oB)*.45,O*.5); { vec3 b=oB; float lg=dot(grass,vec3(.3,.6,.1)); grass=mix(grass,b*(.8+.4*n1),${(lk.photo ?? 0).toFixed(2)}); } vec3 floorC=vec3(.070,.058,.032)*(.7+.6*n1);
      vec3 base=mix(O,mix(grass,floorC,fr*${nm === 'drag' ? '.72' : '.55'}),vg); vec3 dt=mix(gr,fo,fr); dt=mix(vec3(dot(dt,vec3(.33))),dt,.5); dt=mix(vec3(1.),dt,.72); base*=mix(vec3(1.),dt,mix(.25,1.,max(nr,vg*.8)));
      ${lk.real ? 'float gB; base=circuit(O,oB,mk.g*(1.-fr),vW.xz,nr,gB); dt=vec3(gB); ' + (lk.slabs ? '{ vec2 q=vW.xz/5.2, f=abs(fract(q)-.5), wd=fwidth(q)*1.2; float g=max(smoothstep(.5-wd.x-.004,.5,f.x),smoothstep(.5-wd.y-.004,.5,f.y))*smoothstep(.7,.95,mk.g)*nr; base*=(1.-.5*g)*mix(1.,.93+.12*hs(floor(q)),mk.g); }' : '') + ' base*=mix(1.,.86+.28*n1,1.-mk.g);' : ''}
      float st=${(lk.photo ?? 0) > .5 ? 'smoothstep(.74,.40,vWN.y+(n1-.5)*.34+(n2-.5)*.2)*smoothstep(58.,30.,vX.x)*.4' : 'smoothstep(.80,.62,vWN.y+(n2-.5)*.14)*step(vX.x,60.)'}${lk.real ? '*(1.-mk.g)' : ''}; base=mix(base,vec3(.155,.140,.118)*rk*(.7+.5*n1),st);
      // a photo taken from above smears down a steep face: there, keep only its colour and let rock seen from the side give the detail
      float cf=smoothstep(.86,.62,vWN.y+(n1-.5)*.12)*(1.-gWater)${lk.real ? '*(1.-mk.g)*.6' : lk.canopy ? '' : '*(1.-fr)*.8'}; { float rg; base=mix(base,cliff(oB,vWN,rg),cf*.9); dt=mix(dt,vec3(rg*1.6),cf); }
      // woods and scrub beyond the drawn trees
      vec4 k1=texture2D(tK,vW.xz*${lk.canopy ? '.047' : '.0185'}), k2=texture2D(tK,vW.zx*${lk.canopy ? '.0213' : '.0117'}+.37); float kw=fr*(1.-cf)*${lk.canopy ? 'smoothstep(14.,40.,vX.x)*.9' : 'smoothstep(240.,520.,vX.y)'}, kh=k1.b*.65+k2.b*.35; gR=vec3((k1.rg-.5)*1.3+(k2.rg-.5)*.9,kw); base*=mix(1.,(.34+1.02*kh)*(.80+.40*k1.a),kw);
      ${lk.real ? '' : '{ float gm=smoothstep(.0,.10,vWN.y-.55)*(1.-fr)*(1.-gWater)*smoothstep(60.,200.,vX.y); base*=mix(1.,(.80+.24*k2.b+.16*k1.a),gm); }'} ${(lk.photo ?? 0) > .5 ? '{ vec3 k3=tussock(vW.xz); float tw=(1.-fr)*(1.-cf)*(1.-gWater); base*=mix(1.,k3.z,tw); gR=mix(gR,vec3(k3.xy,1.),tw); }' : ''}
      base=mix(base,vec3(.012,.020,.022),gWater); diffuseColor.rgb=base;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.96,.08,gWater);')
        .replace('#include <normal_fragment_maps>', `{ float b=dot(dt,vec3(.33)); vec3 dp=dFdx(vViewPosition),dq=dFdy(vViewPosition); vec2 dh=vec2(dFdx(b),dFdy(b))*.014*nr; vec3 R1=cross(dq,normal),R2=cross(normal,dp); float D=dot(dp,R1); vec3 G=sign(D)*(dh.x*R1+dh.y*R2); normal=normalize(abs(D)*normal-G*(1.-gWater)); normal=normalize(normal+(viewMatrix*vec4(gR.x,0.,gR.y,0.)).xyz*1.5*gR.z); }`)
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=mix(1.,.62,fr*vg);reflectedLight.indirectSpecular*=mix(.3,1.,gWater);');
    }; m.customProgramCacheKey = () => 'ter' + nm; return m;
  }
}
