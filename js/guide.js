// The painted line in Easy mode: dashes along the racing line ahead of the car, white where it is on the gas and amber to red where it will brake.
import * as THREE from 'three';
export class Guide {
  constructor(w, line) {
    this.w = w; const t = w.track, d = line.d, st = 2, N = Math.floor(t.length / st) - 1, pos = new Float32Array(N * 6), ex = new Float32Array(N * 4), idx = [], p = {}, at = (a, s) => { const f = t.wrapS(s) / t.step, i = t.wrap(Math.floor(f)); return a[i] + (a[t.wrap(i + 1)] - a[i]) * (f - Math.floor(f)); }, v = w.prof.t.v;
    for (let r = 0; r < N; r++) { const s = r * st, D = at(d, s), dv = (at(v, s + 10) ** 2 - at(v, s) ** 2) / 20; for (const e of [0, 1]) { t.point(s, D + (e - .5) * .34, p); pos.set([p.x, p.y + .025, p.z], (r * 2 + e) * 3); ex.set([s, Math.max(0, Math.min(1, -dv / 7))], (r * 2 + e) * 2); } if (r < N - 1) { const o = r * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aE', new THREE.BufferAttribute(ex, 2)); g.setIndex(idx);
    this.u = { uS: { value: 0 }, uL: { value: t.closed ? t.length : 1e9 }, uF: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: this.u, vertexShader: 'attribute vec2 aE; varying vec2 vE; void main(){ vE=aE; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float uS,uL,uF; varying vec2 vE; void main(){ float d=vE.x-uS; if(uL<1e8) d=mod(d+uL*.5,uL)-uL*.5; float a=smoothstep(3.,9.,d)*(1.-smoothstep(60.,150.,d))*step(fract(vE.x/6.),.62); if(a<.01) discard; vec3 c=mix(mix(vec3(.75,.80,.85),vec3(.35,.80,.95),uF),mix(vec3(.95,.55,.06),vec3(.90,.06,.03),smoothstep(.45,1.,vE.y)),smoothstep(.10,.32,vE.y)); gl_FragColor=vec4(c,a*.62); }' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; w.group.add(this.mesh);
  }
  update(st, easy) { this.u.uS.value = st.s; this.u.uF.value = easy?.flow ?? 0; }
}
