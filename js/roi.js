// Value model: experience points per $10,000 of five-year cost. Scores are editorial, each tied to a cited source;
// every money assumption is adjustable on the page.
import { CARS, ORDER } from './specs.js';
export const CRIT = [
  { k: 'eng', n: 'Fun at road speeds', w: .28, why: 'How much of the car you can use at legal-ish speeds.' }, { k: 'box', n: 'Gearshift and pedals', w: .18, why: 'All three are six-speed manuals.' }, { k: 'snd', n: 'Sound', w: .16, why: 'Sport exhaust, heard from the seat.' },
  { k: 'str', n: 'Steering and feel', w: .14, why: 'Reviewer comments on steering and body control.' }, { k: 'use', n: 'Comfort and daily use', w: .14, why: 'Ride, cabin noise, range of use.' }, { k: 'pac', n: 'Road pace', w: .10, why: '0-60 mph and in-gear shove.' },
];
export const SCORE = { t: { eng: 9.3, box: 9.4, snd: 8.0, str: 9.0, use: 8.6, pac: 8.0, trk: 7.6 }, s: { eng: 8.2, box: 9.2, snd: 7.8, str: 8.8, use: 8.6, pac: 9.0, trk: 8.1 }, g: { eng: 8.3, box: 9.7, snd: 10, str: 9.7, use: 6.3, pac: 9.2, trk: 10 } };
export const DEF = { track: 15, years: 5, markup: 20, keep: 95, money: 5, run: { t: 4600, s: 4900, g: 6400 } };
export const A = structuredClone(DEF);
export function compute(a = A) {
  const r = {}; for (const id of ORDER) { const c = CARS[id], q = SCORE[id]; let road = 0; for (const k of CRIT) road += q[k.k] * k.w; const f = a.track / 100, xp = road * (1 - f) + q.trk * f; const paid = c.price + (id === 'g' ? a.markup * 1000 : 0), kept = id === 'g' ? c.price * a.keep / 100 : c.price * (1 - .111 * a.years / 5), loss = paid - kept, cap = paid * a.money / 100 * a.years, run = a.run[id] * a.years, cost = Math.max(8000, loss + cap + run); r[id] = { id, xp, road, paid, kept, loss, cap, run, cost, perYear: cost / a.years, roi: xp / (cost / 10000) }; }
  const order = ORDER.slice().sort((x, y) => r[y].roi - r[x].roi); return { r, order };
}
