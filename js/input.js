import { actionOf } from './controls.js';
const HELD = new Set(['left', 'right', 'gas', 'brake']);
const C = (v, a, b) => Math.max(a, Math.min(b, v));
export class Input {
  constructor(on) {
    this.t = { g: 0, b: 0 }; this.slide = null; this.steer = 0; this.thr = 0; this.brk = 0; this.on = on; this.pad = {}; this.active = false;
    this.dn = {}; // held keys, by what they do: { gas: Set of codes }
    addEventListener('keydown', e => { if (!this.active || e.metaKey || e.target.closest?.('input,select,textarea')) return; const a = e.code === 'Escape' ? 'menu' : actionOf(e.code); if (!a) return; e.preventDefault(); if (e.repeat) return; (this.dn[a] ??= new Set()).add(e.code); if (!HELD.has(a)) on(a); });
    addEventListener('keyup', e => { for (const a in this.dn) this.dn[a].delete(e.code); }); addEventListener('blur', () => { this.dn = {}; });
  }
  // the thumb steers from wherever it lands: slide to turn, lift to straighten. Past full lock the centre follows, so turning back is immediate
  slider(el) {
    const rail = el.querySelector('#rail'), R = () => C(el.clientWidth * (document.body.classList.contains('easy') ? .20 : .30), 56, 110); let id = null, x0 = 0;
    const set = v => { this.slide = v; rail.style.setProperty('--k', `${(v ?? 0) * R()}px`); el.setAttribute('aria-valuenow', Math.round((v ?? 0) * 100)); };
    el.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; x0 = e.clientX; const b = el.getBoundingClientRect(); el.style.setProperty('--x', `${e.clientX - b.left}px`); el.style.setProperty('--y', `${e.clientY - b.top}px`); el.style.setProperty('--r', `${R()}px`); el.classList.add('on', 'used'); set(0); try { el.setPointerCapture(id); } catch {} });
    el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const r = R(), d = e.clientX - x0; if (Math.abs(d) > r) { x0 += d - Math.sign(d) * r; el.style.setProperty('--x', `${x0 - el.getBoundingClientRect().left}px`); } set(C(d / r, -1, 1)); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, e => { if (e.pointerId !== id) return; id = null; el.classList.remove('on'); el.removeAttribute('style'); set(null); }); el.addEventListener('contextmenu', e => e.preventDefault());
  }
  touch(el) { this.slider(el.querySelector('#steer')); for (const b of el.querySelectorAll('[data-t]')) { const k = b.dataset.t, dn = e => { e.preventDefault(); if (k in this.t) this.t[k] = 1; else this.on(k); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch {} }, up = () => { if (k in this.t) this.t[k] = 0; b.classList.remove('on'); }; b.addEventListener('pointerdown', dn); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up); b.addEventListener('contextmenu', e => e.preventDefault()); } }
  read(dt, sp) {
    const t = this.t, on = a => this.dn[a]?.size > 0; let L = (on('left') ? 1 : 0) - (on('right') ? 1 : 0), g = on('gas') || t.g ? 1 : 0, b = on('brake') || t.b ? 1 : 0, an = false; if (this.slide !== null) { L = -Math.sign(this.slide) * Math.pow(Math.abs(this.slide), 1.4); an = true; } const gp = [...(navigator.getGamepads?.() ?? [])].find(p => p && p.connected);
    if (gp) { const ax = gp.axes[0] ?? 0, d = Math.abs(ax) < .08 ? 0 : (Math.abs(ax) - .08) / .92 * Math.sign(ax), rt = gp.buttons[7]?.value ?? 0, lt = gp.buttons[6]?.value ?? 0; if (d) { L = -Math.sign(d) * Math.pow(Math.abs(d), 1.4); an = true; } g = Math.max(g, rt); b = Math.max(b, lt); [[0, 'up'], [2, 'down'], [5, 'up'], [4, 'down'], [3, 'cam'], [1, 'reset'], [9, 'menu']].forEach(([i, a]) => { const p = !!gp.buttons[i]?.pressed; if (p && !this.pad[i]) this.on(a); this.pad[i] = p; }); }
    const rate = L === 0 ? 5.5 : Math.sign(L) !== Math.sign(this.steer) ? 6.5 : 2.6 - C(sp / 70, 0, 1) * .9; this.steer += an ? (L - this.steer) * Math.min(1, dt * 14) : C(L - this.steer, -rate * dt, rate * dt); this.thr += C(g - this.thr, -9 * dt, 6 * dt); this.brk += C(b - this.brk, -9 * dt, 5.5 * dt); return { throttle: this.thr, brake: this.brk, steer: this.steer, raw: false, assist: .55, reverse: true };
  }
}
