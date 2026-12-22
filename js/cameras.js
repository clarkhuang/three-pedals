import * as THREE from 'three'; import { VFOV, PITCH } from './cabin.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const hash = n => { const x = Math.sin(n * 91.17) * 47453.5; return x - Math.floor(x); }, wob = (t, s) => Math.sin(t * 1.3 + s) * .5 + Math.sin(t * 2.9 + s * 2.1) * .3 + Math.sin(t * 6.1 + s * .7) * .2;
export const DRIVE_CAMS = [['driver', 'Driver'], ['cabin', 'Cabin'], ['chase', 'Chase'], ['low', 'Low chase'], ['hood', 'Hood'], ['wheel', 'Wheel'], ['side', 'Side by side'], ['drone', 'Drone'], ['orbit', '360'], ['track', 'Roadside']];
export class Rig {
  constructor(cam) { this.cam = cam; this.p = V(0, 0, 0); this.l = V(0, 0, 0); this.kind = ''; this.t = 0; this.o = {}; this.ap = 0; this.fo = 8; this.vel = V(0, 0, 0); this.shake = 1; }
  cut(kind, o = {}) { this.kind = kind; this.o = o; this.t = 0; this.fresh = true; this.yaw = undefined; this.fix = null; this.inside = kind === 'driver' || kind === 'cabin'; }
  // st: focus car state, all: every car, w: world
  update(dt, st, all, w, W, H, time) {
    const cam = this.cam, o = this.o, t = this.t += dt, h = st.yaw, F = V(Math.sin(h), 0, Math.cos(h)), Lf = V(Math.cos(h), 0, -Math.sin(h)), pos = V(st.x, st.y, st.z), off = (l, u, f) => pos.clone().addScaledVector(Lf, l).addScaledVector(F, f).add(V(0, u + f * st.pitchG * (Math.abs(f) < 12 ? 1 : .6) - l * 0, 0)); let fov = o.fov ?? 45, p, l, roll = 0, ap = 0, fo = 8, cutNow = this.fresh; const sp = st.speed, k = 1 - Math.exp(-dt * 9), sk = this.shake; this.yaw = this.yaw === undefined ? h : this.yaw + Math.atan2(Math.sin(h - this.yaw), Math.cos(h - this.yaw)) * (1 - Math.exp(-dt * (o.lag ?? 5.5)));
    const yF = V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), yL = V(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), beh = (d, u, s = 0) => pos.clone().addScaledVector(yF, -d).addScaledVector(yL, s).add(V(0, u - d * st.pitchG * .8, 0)); cam.clearViewOffset(); cam.up.set(0, 1, 0);
    if (this.inside) {
      const f = this.cabFrame, S = Math.max(W / 1920, H / 1080); cam.fov = VFOV; cam.aspect = 1920 / 1080; if (f) cam.setViewOffset(1920, 1080, f.x, f.y, f.w, f.h); cam.near = .25; cam.updateProjectionMatrix();
      const e = V(.36, 1.13, -.22); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan(st.pitchG), h, Math.atan(st.bankG), 'YXZ')), qb = new THREE.Quaternion().setFromEuler(new THREE.Euler(st.pitch, 0, st.roll)); e.applyQuaternion(qb).applyQuaternion(q); cam.position.copy(pos).add(e); const look = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PITCH + sk * .0012 * wob(time * 9, 1) * C(sp / 40, 0, 1), Math.PI, 0, 'YXZ')); cam.quaternion.copy(q).multiply(qb).multiply(look); this.ap = 0; this.vel.copy(F).multiplyScalar(sp); this.fresh = false; return cutNow;
    }
    cam.aspect = W / H; const narrow = W / H < 1 ? 1.35 : 1;
    switch (this.kind) {
      case 'chase': p = beh((o.d ?? 6.3) + sp * .014, o.h ?? 1.62, (o.s ?? 0) + st.steer * -2); l = off(0, .82, 3.2); fov = 47 + sp * .20; break;
      case 'low': p = beh(4.9 + sp * .012, .52, (o.s ?? 1.0)); l = off(-.2, .72, 2.5); fov = 42 + sp * .22; break;
      case 'hood': p = off(0, 1.02, 1.02); l = off(0, .72, 14); fov = 58 + sp * .12; break;
      case 'wheel': { const sd = o.sd ?? 1; p = off(sd * 1.62, .50, -2.75); l = off(sd * .98, .46, .4); fov = 46; ap = .006; fo = 1.9; break; }
      case 'rearwheel': { const sd = o.sd ?? -1; p = off(sd * 1.66, .46, 2.75); l = off(sd * .98, .46, -.4); fov = 46; ap = .006; fo = 1.9; break; }
      case 'front': { const s = o.s ?? .9, d = (o.d ?? 6.2) + Math.sin(t * .35) * .6; p = off(s * (1 + t * .06), o.h ?? .62, d); l = off(0, .62, 0); fov = o.fov ?? 38; ap = .008; fo = d; break; }
      case 'nose': p = off(0, .52, 2.35); l = off(0, .55, 16); fov = 56 + sp * .10; break; // from the front bumper, at the cars ahead
      case 'tail': p = off(o.s ?? .3, 1.12, -2.45); l = off(0, .55, -15); fov = o.fov ?? 44; break; // from the engine lid, back at the cars behind
      case 'side': { const sd = o.sd ?? 1, d = o.d ?? 5.0; p = off(sd * d, o.h ?? .95, lerp(o.f0 ?? 1.6, o.f1 ?? -1.2, C(t / (o.dur ?? 6), 0, 1))); l = off(0, .60, o.lf ?? .1); fov = o.fov ?? 42; ap = .005; fo = d; break; }
      case 'three': { const c = all.reduce((a, q) => a.add(V(q.x, q.y, q.z)), V(0, 0, 0)).multiplyScalar(1 / all.length), a = h + (o.a0 ?? .5) + t * (o.w ?? .06); p = c.clone().add(V(Math.sin(a) * (o.d ?? 13), o.h ?? 3.2, Math.cos(a) * (o.d ?? 13))); l = c.add(V(0, .5, 0)); fov = o.fov ?? 42; break; }
      case 'orbit': { const a = h + (o.a0 ?? 2.4) + t * (o.w ?? .42), d = (o.d ?? 6.4) * narrow; p = pos.clone().add(V(Math.sin(a) * d, (o.h ?? 1.35) + .5 * Math.sin(t * .4), Math.cos(a) * d)); l = off(0, .58, 0); fov = o.fov ?? 38; ap = .006; fo = d; break; }
      case 'drone': { const d = o.d ?? 17, u = (o.h ?? 9) + t * (o.up ?? .25); p = beh(d, u, (o.s ?? 4) + Math.sin(t * .3) * 2); l = off(0, 0, 9); fov = o.fov ?? 48; roll = st.steer * .25; break; }
      case 'heli': { const a = h + (o.a0 ?? 2.6) + t * (o.w ?? .05), d = o.d ?? 55; p = pos.clone().add(V(Math.sin(a) * d, o.h ?? 34, Math.cos(a) * d)); l = off(0, 0, 4); fov = o.fov ?? 30; break; }
      case 'top': { const ac = o.across && W > H; p = ac ? off(-2, o.h ?? 26, 0) : off(0, o.h ?? 26, -1.5); l = ac ? off(.6, 0, 0) : off(0, 0, 2.5); fov = o.fov ?? 38; break; }
      case 'lead': { p = off(o.s ?? .1, o.h ?? 1.15, o.d ?? 9.5); l = off(0, .6, -2); fov = o.fov ?? 34; ap = .006; fo = 9.5; break; }
      default: { // a tripod by the road, panning and pulling focus as the car goes by
        if (!this.fix || (this.kind === 'track' && !o.once && this.fix.distanceTo(pos) > (o.far ?? 130))) { const tr = w.track, s = o.fs ?? tr.wrapS(st.s + (o.ahead ?? C(sp * 2.4, 24, 95))), sd = o.sd ?? (o.fs ? -Math.sign([-60, -40, -20, 0].reduce((a, e) => a + tr.at(s + e, {}).k, 0)) || 1 : hash(Math.floor(s)) > .5 ? 1 : -1), q = tr.point(s, sd * (tr.width / 2 + (o.off ?? Math.min(2.2, (tr.wall ?? 4.2) - .7)))); this.fix = V(q.x, Math.max(q.y, w.ground.height(q.x, q.z)) + (o.h ?? .75 + hash(s | 0) * 1.3), q.z); cutNow = true; } p = this.fix.clone(); l = off(0, .55, 0); const d = p.distanceTo(l); fov = C(2 * Math.atan(3.1 / d) * 57.3 * (o.zoom ?? 1), o.min ?? 9, 58); ap = d > 9 ? .012 : .005; fo = d; }
    }
    if (o.at) { const q = all.find(c => c.c.id === o.at); if (q) { l = V(q.x, q.y + .6, q.z); fo = p.distanceTo(l); } }
    const gy = w.ground.height(p.x, p.z) + .32, tr = w.track.nearest(p.x, p.z); let ry = -1e9; if (Math.abs(tr.d) < w.track.width / 2 + 1) ry = w.track.point(tr.s, tr.d, {}).y + .26; p.y = Math.max(p.y, gy, ry);
    const s2 = sk * C(sp / 60, 0, 1) * (this.kind === 'track' ? .25 : 1); l.x += wob(time * 3, 1) * .035 * s2; l.y += wob(time * 3.7, 4) * .035 * s2; if (this.kind === 'wheel' || this.kind === 'rearwheel' || this.kind === 'hood') p.y += wob(time * 9, 2) * .006 * s2;
    const far = cutNow || this.p.distanceTo(p) > 30; if (far) { this.p.copy(p); this.l.copy(l); if (!this.fresh && this.kind !== 'track') cutNow = true; } else { const e = this.kind === 'chase' || this.kind === 'low' ? 1 - Math.exp(-dt * 26) : 1; this.p.lerp(p, e); this.l.lerp(l, this.kind === 'track' ? k * 1.4 > 1 ? 1 : k * 1.4 : 1); }
    if (dt > 0) this.vel.copy(this.p).sub(cam.position).multiplyScalar(cutNow ? 0 : 1 / Math.max(dt, 1e-3)); cam.position.copy(this.p); cam.lookAt(this.l); if (roll) cam.rotateZ(roll); cam.near = .12; cam.fov = cutNow || !this.fv ? fov : lerp(this.fv, fov, 1 - Math.exp(-dt * 7)); this.fv = cam.fov; if (W / H < 1) cam.fov = Math.min(80, cam.fov * 1.35); cam.updateProjectionMatrix(); if (o.sx && (W > 760 || o.syN)) { const f = W > 760 ? W * o.sx : 0, g = H * (W > 760 ? o.sy : o.syN); cam.setViewOffset(W, H, f, g, W, H); } if (o.vx !== undefined) cam.setViewOffset(W, H, W * o.vx, H * o.vy, W, H); this.ap = ap; this.fo = fo; this.fresh = false; return cutNow;
  }
}
