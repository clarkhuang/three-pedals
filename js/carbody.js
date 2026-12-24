import * as THREE from 'three';
import { body as measured } from './carnet.js'; import { REG, VERT, VSET } from './carskin.js'; import { addParts } from './carparts.js'; import { buildWheel } from './wheels.js'; import { addDetail, addCabin } from './cardetail.js';
// Porsche's Shades, then its Dreams, as the US configurator offered them for the 2027 Carrera T on 24 December 2026, in its order. Measured on its own pictures against the same car in white and in black, in the studio and in the sun: docs/data-sources.md
export const PAINTS = {
  black: { name: 'Jet Black Metallic', set: 'Shades', c: [.012, .013, .015], m: .6, r: .35 }, vanadium: { name: 'Vanadium Grey Metallic', set: 'Shades', c: [.128, .164, .218], m: .62, r: .42 }, silver: { name: 'GT Silver Metallic', set: 'Shades', c: [.37, .38, .43], m: .6, r: .40 }, ice: { name: 'Ice Grey Metallic', set: 'Shades', c: [.52, .54, .59], m: .25, r: .42 },
  guards: { name: 'Guards Red', set: 'Dreams', c: [.52, .004, .012], m: 0, r: .5 }, gentian: { name: 'Gentian Blue Metallic', set: 'Dreams', c: [.006, .024, .105], m: .6, r: .35 }, cartagena: { name: 'Cartagena Yellow Metallic', set: 'Dreams', c: [.80, .67, .24], m: .2, r: .42 }, provence: { name: 'Provence', set: 'Dreams', c: [.25, .205, .240], m: 0, r: .5 }, lugano: { name: 'Lugano Blue', set: 'Dreams', c: [.004, .125, .31], m: 0, r: .5 },
};
// satin paint protection film: a clear layer whose surface scatters. r: its roughness, base: what the metallic below looks like through it, haze: light it scatters back on its own, dim: how much darker the paint reads, coat: strength of its own sheen
export const FILM = { r: .47, base: .56, haze: .003, dim: .76, coat: .62 };
export const shared = { cube: { value: null }, cubeOn: { value: 0 }, amb: { value: 1 }, cubeGain: { value: 1 } };
// reflections come from a live cube of the scenery around the car, so trees and sky sweep over the paint
export function reflective(m, extra = {}) {
  const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r); s.uniforms.uCube = shared.cube; s.uniforms.uCubeOn = shared.cubeOn; s.uniforms.uCG = shared.cubeGain;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform samplerCube uCube; uniform float uCubeOn,uCG; float uCubeS;').replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
    if(uCubeOn>.5){ uCubeS=log2(float(textureSize(uCube,0).x)); vec3 rv=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix); float sp=material.roughness*material.roughness*2., lod=clamp(uCubeS+log2(max(sp,.004))-1.6,0.,uCubeS-2.5); vec3 rc=textureLod(uCube,rv,lod).rgb;
      if(sp>.06){ vec3 a=normalize(cross(rv,abs(rv.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))), b=cross(rv,a); for(int i=0;i<9;i++){ float t=float(i)*2.4, q=sp*sqrt((float(i)+.5)/9.)*1.15; rc+=textureLod(uCube,rv+(a*cos(t)+b*sin(t))*q,lod).rgb; } rc*=.1; } // a satin metal spreads each reflection over tens of degrees
      radiance=mix(radiance,rc*uCG,.85);
      #ifdef USE_CLEARCOAT
      { vec3 cv=inverseTransformDirection(reflect(-geometryViewDir,geometryClearcoatNormal),viewMatrix); float cp=material.clearcoatRoughness*material.clearcoatRoughness*2.; clearcoatRadiance=textureLod(uCube,cv,0.).rgb;
        if(cp>.06){ float cl=clamp(uCubeS+log2(cp)-1.6,0.,uCubeS-2.5); vec3 a=normalize(cross(cv,abs(cv.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))), b=cross(cv,a); clearcoatRadiance=textureLod(uCube,cv,cl).rgb; for(int i=0;i<9;i++){ float t=float(i)*2.4, q=cp*sqrt((float(i)+.5)/9.)*1.15; clearcoatRadiance+=textureLod(uCube,cv+(a*cos(t)+b*sin(t))*q,cl).rgb; } clearcoatRadiance*=.1; }
        clearcoatRadiance*=uCG; }
      #endif
    }`);
  }; m.customProgramCacheKey = () => 'refl' + (extra.key ?? ''); return m;
}
const sheets = (s, tx) => { s.uniforms.kTA = { value: tx.a }; s.uniforms.kTM = { value: tx.m }; s.uniforms.kTR = { value: tx.r }; s.uniforms.kTL = { value: tx.l }; s.uniforms.kCrest = { value: tx.crest }; s.uniforms.kKeep = { value: tx.keep }; s.uniforms.kTip = { value: tx.tip }; s.uniforms.kSport = { value: tx.sport }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VSET); };
function skinMaterial(tx, u, glass) {
  const m = new THREE.MeshPhysicalMaterial(glass ? { color: 0x05080a, roughness: .04, metalness: 0, transparent: true, opacity: .5, depthWrite: false, clearcoat: 1, clearcoatRoughness: .02, side: THREE.FrontSide } : { color: 0xffffff, roughness: .4, metalness: .5, clearcoat: 1, clearcoatRoughness: .03, alphaToCoverage: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); sheets(s, tx);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${REG}\nuniform vec3 uPaint; uniform vec2 uPM; uniform float uTail,uDrl,uFilm; vec3 kC,kM; float kPaint,kGloss,kOcc=1.;`)
      .replace('#include <map_fragment>', `skin(kC,kM); kPaint=smoothstep(.30,.72,kM.x); kGloss=max(kPaint,smoothstep(.2,.45,kM.z));
        ${glass ? 'if(kGl<-.002&&kLa<-.001) discard; float kLamp=step(-.001,kLa), kEdge=(1.-kLamp)*(1.-smoothstep(.003,.0045,kGl)); if(kEdge>.5) diffuseColor.rgb=vec3(.004);' : 'float hole=max(kGl,kLa), hf=max(fwidth(hole),1e-5), solid=clamp(.5-hole/hf,0.,1.); if(solid<=0.) discard; float fp=min(length(dFdx(vL)),length(dFdy(vL))), fw=max(fwidth(kGap),fp*.8), wd=.0017, aa=max(fw*.75,.0002), line=(1.-smoothstep(wd-aa,wd+aa,kGap))*min(1.,2.6*wd/max(fw,1e-5)); float gap=min(mix(.18,1.,smoothstep(.45,.93,kM.x)),1.-.94*line*step(.5,kM.x)); kOcc=mix(1.,gap*mix(1.,shade,.8),kPaint); kC*=vL.y<.62?1.9:1.25; kC=mix(kC,min(kC,uPaint*1.2+.004),smoothstep(.01,.2,kM.x)*(1.-smoothstep(.2,.5,kM.z))); diffuseColor.rgb=mix(kC,uPaint*kOcc,kPaint); // where paint fades into trim, no rim of the lighter studio paint'}`)
      .replace('#include <roughnessmap_fragment>', glass ? 'float roughnessFactor=roughness;' : 'float roughnessFactor=mix(mix(.55,.14,kGloss),uPM.y,kPaint); if(vL.z<-1.2&&vL.y>.66&&vL.y<.80) roughnessFactor=mix(.30,roughnessFactor,kPaint);')
      .replace('#include <metalnessmap_fragment>', glass ? 'float metalnessFactor=0.;' : 'float metalnessFactor=uPM.x*kPaint;')
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n' + (glass ? '' : `{ // panels roll over into their gaps, so each edge catches its own light
        float hw=max(length(dFdx(vL)),length(dFdy(vL))), h=-.0032*exp(-kGap*kGap/.0000130)*kPaint*(1.-smoothstep(.0012,.0045,hw)); vec3 X=dFdx(-vViewPosition), Y=dFdy(-vViewPosition), r1=cross(Y,normal), r2=cross(normal,X); float dt=dot(X,r1); vec3 g=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2); normal=normalize(abs(dt)*normal-g); clearcoatNormal=normal; }`))
      .replace('#include <emissivemap_fragment>', glass ? '' : 'totalEmissiveRadiance+=kC*smoothstep(.6,.95,kM.z)*(1.-kPaint)*(vL.z>0.?uDrl:uTail);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=smoothstep(.02,.35,kGloss);' + (glass ? '' : ' material.clearcoatRoughness=mix(material.clearcoatRoughness,' + FILM.r + ',uFilm*kPaint); material.clearcoat*=mix(1.,' + FILM.coat + ',uFilm*kPaint);'))
      .replace('#include <aomap_fragment>', `float occ=mix(.22,1.,smoothstep(.15,.98,vSky))*mix(.62,1.,smoothstep(-.9,.2,vLN.y)); occ*=min(kOcc,1.); clearcoatSpecularIndirect*=mix(1.,kOcc,.7); reflectedLight.indirectDiffuse*=occ; reflectedLight.indirectSpecular*=mix(occ,1.,.60);`)
      .replace('#include <opaque_fragment>', glass ? `float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),4.); diffuseColor.a=mix(max(kEdge,.62),1.,fr); outgoingLight/=max(diffuseColor.a,.3); if(kLamp>.5){ diffuseColor.a=mix(.10,.85,fr); outgoingLight=outgoingLight/.62*max(.62,.3)*mix(.9,1.,fr)/max(diffuseColor.a,.10)*.62; }\n#include <opaque_fragment>` : 'diffuseColor.a=solid; outgoingLight*=kPit;\n#include <opaque_fragment>');
  };
  return reflective(m, { key: glass ? 'g' : 'b' });
}
export function buildCar(c) {
  const K = measured(c.id); // loadBody(id) must have finished
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const P = PAINTS[c.paint];
  const u = { uPaint: { value: new THREE.Color(...P.c) }, uPM: { value: new THREE.Vector2(P.m, P.r) }, uFilm: { value: 0 }, uTail: { value: 1.2 }, uDrl: { value: 5 }, uLed: { value: new THREE.Color(5, 5.2, 5.6) } }; K.tx.keep = new THREE.Vector2(...(c.wing ? [.436, 9] : [9, 9])); K.tx.sport = c.sport ? 1 : 0; K.tx.tip = new THREE.Vector4(...(c.wing ? [.0594, .2536, .0445, .0445] : [.4150, .2940, .0720, .0475]));
  const std = (o) => reflective(new THREE.MeshPhysicalMaterial({ roughness: .5, metalness: 0, ...o }), { key: 's' + (o.clearcoat ? 1 : 0) });
  const M = { tyre: {}, sheet: K.tx.r.image, rim: std(c.rim ? c.rim : c.wheel === 'spyder' ? { color: 0x666d77, metalness: .88, roughness: .40 } : c.wheel === 'gt3' ? { color: 0x15171a, metalness: .5, roughness: .44 } : { color: 0xc3c6ca, metalness: .95, roughness: .30 }), face: c.face && std(c.face), cap: std({ color: 0x7d8288, metalness: .8, roughness: .4 }), black: std({ color: 0x0b0c0d, roughness: .55 }), gloss: std({ color: 0x070809, roughness: .2, clearcoat: 1 }), steel: new THREE.MeshStandardMaterial({ color: 0x8b8e92, metalness: .8, roughness: .5 }), caliper: std({ color: c.caliper, roughness: .35, clearcoat: 1 }), titan: std({ color: c.tip ?? (c.id === 's' ? 0xd4d7da : 0x17181a), metalness: 1, roughness: .25 }), dark: new THREE.MeshBasicMaterial({ color: 0x020203 }), carbon: std({ color: 0x15171a, roughness: .35, clearcoat: 1 }) };
  const paint = std({ color: 0xffffff, clearcoat: 1, clearcoatRoughness: .03 }); paint.color = u.uPaint.value; paint.metalness = P.m; paint.roughness = P.r;
  const mk = (geo, mat, x = 0, y = 0, z = 0, p = body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
  const shell = mk(K.geo, skinMaterial(K.tx, u, false)); const inner = mk(K.geo, new THREE.MeshBasicMaterial({ color: 0x030304, side: THREE.BackSide })); inner.scale.set(.985, .985, .992); inner.position.y = .004; inner.castShadow = false;
  inner.material.onBeforeCompile = s => { sheets(s, K.tx); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + REG).replace('#include <map_fragment>', 'vec3 kC,kM; skin(kC,kM); if(kGl>-.004||kLa>-.004) discard;'); };
  const glass = mk(K.geo, skinMaterial(K.tx, u, true)); glass.renderOrder = 5; glass.castShadow = false;
  const bx = (w, h, d, mat, x, y, z, p) => mk(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
  bx(1.50, .05, 1.75, M.black, 0, .150, .0); bx(1.0, .05, 3.9, M.black, 0, .165, -.05); bx(.96, .34, 1.0, M.dark, 0, .38, 1.35); bx(.96, .5, 1.1, M.dark, 0, .42, -1.35);
  addParts(c, K, M, paint, mk); addDetail(c, K, M, u, mk, std);
  bx(1.30, .03, .30, M.dark, 0, .200, -1.90).rotation.x = -.10;
  addCabin(c, mk, body, root.userData);
  // wheels
  const wh = []; for (const [f, l] of [[1, 1], [1, 0], [0, 1], [0, 0]]) { const g = buildWheel(c, !!f, !!l, M), W = f ? (c.wing ? .255 : .245) : (c.wing ? .315 : .305), x = (f ? .912 : .926) - W / 2; g.position.set(l ? x : -x, f ? c.Rf : c.Rr, f ? 1.225 : -1.225); root.add(g); wh.push(g); }
  const shut = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 5.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0x000000, map: contact() })); shut.position.y = .012; shut.renderOrder = 1; root.add(shut);
  const ud = Object.assign(root.userData, { body, wheels: wh, u, M, shell, glass, contact: shut, spec: c, setPaint(k, film) { const p = PAINTS[k], r = film ? Math.max(p.r, FILM.base) : p.r; u.uPaint.value.setRGB(...(film ? p.c.map(v => v * FILM.dim + FILM.haze) : p.c)); u.uPM.value.set(p.m, r); u.uFilm.value = film ? 1 : 0; paint.metalness = p.m; paint.roughness = r; paint.clearcoatRoughness = film ? FILM.r : .03; paint.clearcoat = 1; } }); // the shader applies FILM.coat, once
  // st: {x,y,z,yaw,roll,pitch,pitchG,bankG,steer,rs,spin[4],brake}
  ud.pose = st => {
    root.position.set(st.x, st.y, st.z); root.rotation.set(-Math.atan(st.pitchG ?? 0), st.yaw, Math.atan(st.bankG ?? 0), 'YXZ'); body.rotation.set(st.pitch ?? 0, 0, st.roll ?? 0); body.position.y = -(Math.abs(st.roll ?? 0) * .12) + (st.heave ?? 0);
    wh.forEach((g, i) => { const l = i % 2 === 0, w = st.w ?? 0; g.rotation.y = i < 2 ? st.steer : st.rs ?? 0; g.userData.spin.rotation.x = st.spin[i] % (Math.PI * 2); const b = Math.min(1, Math.max(0, (w - 55) / 70)) * .8; g.userData.blur.visible = b > 0; g.userData.blur.material.opacity = b; g.userData.sp.visible = w < 130; });
    u.uTail.value = st.brake > .04 ? 7 : 1.3; u.bar.emissiveIntensity = st.brake > .04 ? 9 : 2.4; ud.sw.rotation.z = st.steer * 5;
  };
  return root;
}
let ct; function contact() { if (ct) return ct; const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.filter = 'blur(9px)'; g.fillStyle = 'rgba(0,0,0,.80)'; g.beginPath(); g.roundRect(20, 20, 88, 216, 26); g.fill(); g.filter = 'blur(3px)'; g.fillStyle = 'rgba(0,0,0,.75)'; for (const x of [20, 95]) for (const y of [60, 180]) g.fillRect(x, y, 13, 14); ct = new THREE.CanvasTexture(c); return ct; }
