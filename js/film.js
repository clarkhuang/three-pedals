// Shot list. Each segment drops the cars on the real road; shots cut between seat, wheel, chase, drone and roadside.
import { CARS } from './specs.js'; import { compute } from './roi.js';
const name = id => CARS[id].name;
export function script() {
  const { order } = compute(), [w1, w2, w3] = order;
  return [
    { title: 'Old Frankfort Pike', sub: 'Kentucky, half an hour before sunset', w: 'pike', card: 0, segs: [
      { s: 1650, cars: { t: [0, 0] }, focus: 't', shiftAt: .80, v: 13, shots: [
        { c: 'track', d: 4.2, o: { ahead: 78, h: .7, sd: -1 }, cap: ['2027 911 Carrera T', '388 hp, 3.0-litre twin-turbo flat-six, six-speed manual'] }, { c: 'driver', d: 5.4 }, { c: 'wheel', d: 2.6 }, { c: 'chase', d: 4.2, o: { h: 1.5 } }, { c: 'drone', d: 4.6, o: { h: 11, d: 22, s: 7 } }] },
      { s: 4700, cars: { t: [0, 0], s: [-15, 0] }, focus: 't', shiftAt: .76, v: 26, shots: [
        { c: 'side', d: 4.4, o: { sd: 1, d: 4.7, f0: 3, f1: -1.4, dur: 4.4 } }, { c: 'cabin', d: 3.6 }, { c: 'front', d: 3.6, o: { s: 1.4, d: 7.2 }, cap: ['2027 911 Carrera S with MT Package', '473 hp from the same flat-six. 85 more than the T, and 11 lb heavier'], f: 's' }, { c: 'chase', d: 3.4, f: 's', o: { s: .6 } }] },
      { s: 6500, cars: { t: [0, 0], s: [1.5, 3.3], g: [-13, 0] }, focus: 't', shiftAt: .72, v: 27, shots: [
        { c: 'three', d: 5.2, o: { a0: .35, w: .09, d: 13.5, h: 2.6 }, cap: ['Side by side', 'Listen for the difference between turbo and naturally aspirated'] }, { c: 'driver', d: 4.2 }, { c: 'low', d: 3.4, f: 'g', o: { s: -1 }, cap: ['2027 911 GT3', '502 hp, 4.0 litres, no turbos, 9,000 rpm'] }, { c: 'driver', d: 4.4, f: 'g' }, { c: 'heli', d: 5, o: { h: 30, d: 58, a0: 2.3, w: .07 } }] }] },
    { title: 'Tail of the Dragon', sub: 'US 129, 318 curves in 11 miles', w: 'drag', card: 1, segs: [
      { s: 1500, cars: { t: [0, 0] }, focus: 't', shiftAt: .985, shots: [{ c: 'track', d: 4, o: { ahead: 44, h: .6 } }, { c: 'driver', d: 6, cap: ['Second and third all morning', 'Long gears: second runs to about 80 mph'] }, { c: 'rearwheel', d: 2.6 }, { c: 'low', d: 4 }, { c: 'track', d: 3.6, o: { ahead: 40, h: 1.5 } }] },
      { s: 4200, cars: { t: [0, 0], g: [-13, 0], s: [-26, 0] }, focus: 't', shiftAt: .985, shots: [{ c: 'lead', d: 4.2, o: { h: 1.3, d: 9 } }, { c: 'driver', d: 4.6, f: 'g', cap: ['GT3', 'Owners say its 9,000 rpm is hard to use on public roads'] }, { c: 'drone', d: 4.4, o: { h: 6.5, d: 13, s: 1.5, up: .1 } }, { c: 'cabin', d: 4 }, { c: 'track', d: 4.4, f: 'g', o: { ahead: 40, h: .8 } }, { c: 'chase', d: 3.8, f: 's' }] },
      { s: 7700, cars: { t: [0, 0], s: [-14, 0] }, focus: 't', shiftAt: .985, shots: [{ c: 'orbit', d: 7.5, o: { w: .84, d: 6.2 }, cap: ['Jet Black Metallic under satin film', 'Your build, $177,565 before the film'] }, { c: 'driver', d: 5 }] }] },
    { title: 'Nürburgring Nordschleife', sub: 'Track day, 12.9 miles, three cars', w: 'ring', card: 2, segs: [
      { s: 4180, cars: { t: [0, 0], s: [-22, .5], g: [-44, -.5] }, focus: 't', shots: [{ c: 'heli', d: 4.6, o: { h: 78, d: 46, w: .05, fov: 26 }, cap: ['A handicapped race', 'Each car starts with a head start earned by its value score'] }, { c: 'driver', d: 5.2 }, { c: 'track', d: 4, o: { ahead: 90, h: .8 } }, { c: 'low', d: 3.4, f: 's' }] },
      { s: 13960, cars: { t: [0, 0], s: [-14, 0], g: [-27, 0] }, focus: 't', shots: [{ c: 'track', d: 4.2, o: { ahead: 50, h: 1.5 }, cap: ['Karussell', 'Concrete banking, second gear'] }, { c: 'cabin', d: 4 }, { c: 'wheel', d: 2.6 }, { c: 'drone', d: 4.4, o: { h: 9, d: 18, s: 3 } }] },
      { s: 16300, cars: { g: [0, 0], s: [15, 0], t: [30, 0] }, focus: 'g', shots: [{ c: 'driver', d: 5.4, cap: ['GT3, 7:04.58', 'The quickest lap of the three by almost half a minute'] }, { c: 'low', d: 3.4 }, { c: 'track', d: 4, o: { ahead: 95, h: .7 } }, { c: 'chase', d: 3.4, f: 's', cap: ['Carrera S, 7:33.52', 'sport auto lap, tested with PDK'] }, { c: 'driver', d: 4.2, f: 't', cap: ['Carrera T, about 7:45', 'Simulated. Nobody has published a lap yet'] }] },
      { s: 19050, finish: order, cars: {}, focus: w1, shots: [{ c: 'heli', d: 4.6, o: { h: 80, d: 40, w: .06, a0: 2.7, fov: 27 } }, { c: 'driver', d: 5, cap: ['Döttinger Höhe', 'Flat out, six gears'] }, { c: 'side', d: 3.6, f: w2, o: { sd: 1, d: 5.2 } }, { c: 'chase', d: 3.6, f: w3 }, { c: 'low', d: 3.4 }, { c: 'finish', d: 9, slow: .42, cap: [name(w1) + ' wins', 'Most driving experience for the money'] }] }] },
  ];
}
export const seconds = () => script().reduce((a, c) => a + 4.5 + c.segs.reduce((b, g) => b + g.shots.reduce((d, q) => d + q.d, 0), 0), 0);
