// Published figures for the three cars. Sources are listed in js/evidence.js.
// Units: SI unless the key says otherwise. torque = [rpm, Nm] points at full load.
// How a car rides on its wheels (native/core/stance.cpp). kf, kr: the spring as the wheel feels it, N/m, front and rear. bf, br: what the anti-roll bar adds when the two wheels of an axle move apart. rcf, rcr: how high the links carry the side force, metres. dive, lift, squat: the share of the weight thrown about that the links carry themselves, at the front under braking, at the rear under braking, at the rear on power. damp: the dampers, as a share of what would stop the body dead. ix, iy: how hard the body is to roll and to pitch, kg m2.
// Porsche publishes none of these. The springs start from rates quoted by owners (45 and 125 N/mm for the lowered Carrera S, 100 and 160 for the GT3), the rest is our judgement: docs/research/cars.md.
// stop: what the pedal asks for flat to the floor, m/s2, more than the tyres can give. brake: what a driver plans on. bias: the front brakes' share. gf, gr: grip of the front and rear tyres carrying the car's own weight, against mu
const NM = 1.35582;
const T_CURVE = [[900, 190], [1400, 300], [2000, 331 * NM], [5000, 331 * NM], [5600, 330 * NM], [6500, 313.5 * NM], [7000, 283 * NM], [7500, 245 * NM]];
const S_CURVE = [[900, 200], [1500, 330], [2200, 390 * NM], [6000, 390 * NM], [6500, 382 * NM], [7000, 346 * NM], [7500, 305 * NM]];
const G_CURVE = [[900, 190], [2000, 215 * NM], [3000, 243 * NM], [4000, 276 * NM], [5000, 309 * NM], [5600, 318 * NM], [6250, 331 * NM], [7000, 327 * NM], [8000, 318 * NM], [8500, 310 * NM], [9000, 287 * NM]];

// rev: reverse gear. The T's and the GT3's are in Porsche's technical sheets (docs/research/cars.md). The S's is not published; it shares the T's gearbox
export const CARS = {
  t: {
    id: 't', name: 'Carrera T', full: '2027 911 Carrera T', badge: '911 Carrera T', code: 'PVF34RL1',
    engine: '3.0 L twin-turbo flat-six', hp: 388, hpRpm: 6500, tq: 331, tqRpm: '2,000–5,000', redline: 7500, idle: 780,
    lb: 3316, sixty: 4.3, quarter: 12.7, top: 183, price: 182745, base: 148000,
    mass: 1504 + 75, wdf: 0.385, wb: 2.45, tf: 1.602, tr: 1.555, h: 0.46,
    ratios: [3.90, 2.28, 1.57, 1.18, 0.94, 0.78], rev: 3.09, final: 3.39, torque: T_CURVE, turbo: true, lag: 0.28,
    Rf: 0.338, Rr: 0.352, mu: 1.18, apk: 0.118, cda: 0.685, clf: 0.02, clr: 0.08,
    brake: 11.2, stop: 14, bias: .65, gf: 1.08, gr: 1.02, shift: 0.34, inertia: 2150, Ie: 0.17, eff: 0.885, launch: 4600, lsd: 260, lockOn: .22, lockOff: .22, // lock: share of the torque the differential can move across the axle, on power and off it. Porsche publishes it for the GT3 only
    kf: 41000, kr: 80000, bf: 30000, br: 7000, rcf: .07, rcr: .12, dive: .15, lift: .35, squat: .30, damp: .52, ix: 520, iy: 1950,
    paint: 'vanadium', film: false, wheel: 'spyder', rim: { color: 0x596470, metalness: .62, roughness: .42 }, /* Vanadium Grey like the body, a shade darker in the photos */ caliper: 0x17181a, wing: false, sport: true, /* SportDesign Package: painted front, skirts and tail */ tips: 'oval', roofGlass: true, tyres: '245/35 ZR20 · 305/30 ZR21 Pirelli P Zero',
  },
  s: {
    id: 's', name: 'Carrera S MT', full: '2027 911 Carrera S with MT Package', badge: '911 Carrera S', code: 'model 9921A2',
    engine: '3.0 L twin-turbo flat-six', hp: 473, hpRpm: 6500, tq: 390, tqRpm: '2,200–6,000', redline: 7500, idle: 780,
    lb: 3327, sixty: 3.9, quarter: 12.1, top: 191, price: 193040, base: 167100,
    mass: 1509 + 75, wdf: 0.385, wb: 2.45, tf: 1.602, tr: 1.555, h: 0.46,
    ratios: [3.90, 2.28, 1.57, 1.18, 0.94, 0.78], rev: 3.09, final: 3.39, torque: S_CURVE, turbo: true, lag: 0.32,
    Rf: 0.338, Rr: 0.352, mu: 1.19, apk: 0.116, cda: 0.755, clf: 0.02, clr: 0.10,
    brake: 11.6, stop: 14, bias: .65, gf: 1.08, gr: 1.02, shift: 0.34, inertia: 2160, Ie: 0.17, eff: 0.885, launch: 4700, lsd: 280, lockOn: .22, lockOff: .22,
    kf: 41000, kr: 80000, bf: 30000, br: 7000, rcf: .07, rcr: .12, dive: .15, lift: .35, squat: .30, damp: .52, ix: 520, iy: 1950,
    paint: 'gentian', film: false, wheel: 'gts', caliper: 0xb3121a, wing: false, tips: 'oval', roofGlass: true, tyres: '245/35 ZR20 · 305/30 ZR21',
  },
  g: {
    id: 'g', name: 'GT3', full: '2027 911 GT3, six-speed manual', badge: '911 GT3', code: 'PVKA5UT6',
    engine: '4.0 L naturally aspirated flat-six', hp: 502, hpRpm: 8500, tq: 331, tqRpm: '6,250', redline: 9000, idle: 900,
    lb: 3243, sixty: 3.7, quarter: null, top: 194, price: 268270, base: 235800,
    mass: 1471 + 75, wdf: 0.40, wb: 2.457, tf: 1.601, tr: 1.553, h: 0.44,
    ratios: [3.75, 2.381, 1.72, 1.344, 1.08, 0.88], rev: 3.42, final: 4.3, torque: G_CURVE, turbo: false, lag: 0.05,
    Rf: 0.343, Rr: 0.361, mu: 1.34, apk: 0.100, cda: 0.785, clf: 0.34, clr: 0.66,
    brake: 13.2, stop: 16, bias: .64, gf: 1.035, gr: .985, shift: 0.26, inertia: 2080, Ie: 0.11, eff: 0.885, launch: 6200, lsd: 420, lockOn: .30, lockOff: .37,
    kf: 64000, kr: 102000, bf: 36000, br: 16000, rcf: .05, rcr: .10, dive: .30, lift: .35, squat: .32, damp: .60, ix: 500, iy: 1880,
    paint: 'ice', film: false, wheel: 'gt3', caliper: 0xc01820, wing: true, tips: 'centre', roofGlass: false, tyres: '255/35 ZR20 · 315/30 ZR21 Michelin Cup 2',
  },
};
// The same three cars with nearly every option, as Porsche's US configurator priced them on 23 December 2026 (the T again on the 24th, with the SportDesign Package): docs/research/builds.md.
// They look and cost different. They drive the same: Porsche gives no separate figures for them.
export const LOADED = {
  t: { price: 198550, paint: 'vanadium', film: false, wheel: 'cs', rim: { color: 0x24427e, metalness: .6, roughness: .32, clearcoat: 1 }, face: { color: 0xc9cdd2, metalness: .95, roughness: .34 }, caliper: 0x17181a, tip: 0x8f8a84,
    has: ['SportDesign Package', 'T Exterior Package in Gentian Blue', 'Carrera S wheels in blue', 'Front axle lift', 'Titanium tailpipes', 'Glass roof', 'Dark HD-Matrix headlights', 'Porsche Design Subsecond Clock', 'Burmester sound', 'Night vision'] },
  s: { price: 217600, paint: 'gentian', film: false, wheel: 'gts', caliper: 0xe8b800, ceramic: true, tip: 0x17181a,
    has: ['Carrera GTS wheels', 'Ceramic brakes, yellow calipers', 'Front axle lift', 'Sport exhaust, black tips', 'Glass roof', 'Dark HD-Matrix headlights', 'Race-Tex and carbon steering wheel', 'Burmester sound', 'Night vision'] },
  g: { price: 321020, paint: 'ice', film: false, wheel: 'mag', rim: { color: 0xa89274, metalness: .7, roughness: .38 }, caliper: 0xe8b800, ceramic: true, carbon: true, tip: 0x8f8a84,
    has: ['Weissach Package', 'Forged magnesium wheels', 'Ceramic brakes, yellow calipers', 'Folding bucket seats', 'Front axle lift', 'Titanium tailpipes', 'Dark HD-Matrix headlights', 'BOSE sound'] },
};
export const ORDER = ['t', 's', 'g'];

export function torqueAt(car, rpm) {
  const c = car.torque;
  if (rpm <= c[0][0]) return c[0][1] * Math.max(0, rpm / c[0][0]);
  for (let i = 1; i < c.length; i++) {
    if (rpm <= c[i][0]) { const [a, p] = c[i - 1], [b, q] = c[i]; return p + (q - p) * (rpm - a) / (b - a); }
  }
  return 0;
}
