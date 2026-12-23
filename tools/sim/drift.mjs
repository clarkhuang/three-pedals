// node tools/sim/drift.mjs [cars] : how each car slides on a flat pad. Bends taken near the limit, then gas, a lift or the brakes, with stability control on, sport and off, by someone who only holds the wheel and by someone who catches it a fifth of a second late.
import { Track } from '../../js/track.js'; import { CARS } from '../../js/specs.js'; import { Car } from '../../js/physics.js';
export const pad = () => new Track({ name: 'flat', closed: false, width: 900, base: 0, names: [], step: 4, x: Array(300).fill(0), z: Array.from({ length: 300 }, (_, i) => i * 80), y: Array(300).fill(0) });
const deg = r => r * 180 / Math.PI, MOVES = { gas: { throttle: 1, brake: 0 }, lift: { throttle: 0, brake: 0 }, trail: { throttle: 0, brake: .35 } }, tr = pad();
export function run(c, psm, move, catches, o = {}) {
  const k = new Car(c, tr); k.place(8000, 0, o.v ?? 23); k.psm = psm; k.auto = false; k.gear = k.shiftTo = o.gear ?? 2; const dt = 1 / 60, R = o.R ?? 50, q = []; let t = 0, st = 0, peak = 0, held = 0, spin = 0, wide = 0, bs = [], v0 = 0;
  while (t < 7) {
    const beta = Math.atan2(k.v, Math.max(3, k.u)), hot = t > 2.5, want = 1 / R; let steer;
    const need = (want * k.u - k.r) * 1.1 + .55; q.push([k.r, beta]); const [r, b] = q.length > 12 ? q.shift() : [0, 0];
    if (!hot) steer = need; else { v0 ||= k.speed; steer = catches ? st0 + (want * k.u - r) * 1.0 + b * 1.6 : st0; }
    if (!hot) var st0 = st; steer = Math.max(-1, Math.min(1, steer)); st += Math.max(-dt * 6.5, Math.min(dt * 6.5, steer - st));
    const inp = hot && t < 2.5 + (o.dur ?? 9) ? { ...MOVES[move] } : hot ? { throttle: .3, brake: 0 } : { throttle: Math.max(0, Math.min(1, ((o.v ?? 23) - k.u) * .6 + .25)), brake: 0 };
    k.step(dt, { ...inp, steer: st, assist: o.assist ?? (psm >= 1 ? .55 : .8) }); t += dt;
    if (hot) { const B = Math.abs(deg(Math.atan2(k.v, Math.abs(k.u)))); peak = Math.max(peak, B); if (B > 6 && B < 35) held += dt; if (B > 70 || k.u < 0) { spin = t - 2.5; break; } bs.push(B); if (k.speed < 6) break; }
  }
  return { peak, held, spin, ay: Math.abs(k.ay) / 9.81, v0, v: k.speed };
}
if (process.argv[1].endsWith('drift.mjs')) for (const id of (process.argv[2] ?? 'tsg').split('')) for (const move of ['gas', 'lift', 'trail']) {
  const cell = (p, h) => { const r = run(CARS[id], p, move, h); return `${r.peak.toFixed(0).padStart(3)}° held ${r.held.toFixed(1)}s ${r.spin ? 'SPIN@' + r.spin.toFixed(1) : '        '}`; };
  console.log(CARS[id].name.padEnd(13), move.padEnd(6), [['on', 1], ['.35', .35], ['off', 0]].map(([n, p]) => `${n}: ${cell(p, 0)} | catch ${cell(p, 1)}`).join('   '));
}
