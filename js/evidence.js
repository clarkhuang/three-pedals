export const QUOTES = [
  { c: 't', q: 'Every movement is short, weighty, and satisfying', by: 'Matt Bird, PistonHeads, on the T’s gearshift', u: 'https://www.pistonheads.com/news/ph-driven/2025-porsche-911-carrera-t-992-2--uk-review/49701' },
  { c: 't', q: 'The shifter feels like it was built just for your hand', by: 'Jeff Glucker, Motor1', u: 'https://www.motor1.com/reviews/800122/porsche-911-carrera-t-review/' },
  { c: 't', q: 'From the driver’s seat, the car never feels anything close to slow.', by: 'Jeff Glucker, Motor1', u: 'https://www.motor1.com/reviews/800122/porsche-911-carrera-t-review/' },
  { c: 't', q: 'In the Normal drive mode with the sports exhaust on, the T is a joy.', by: 'Matt Bird, PistonHeads', u: 'https://www.pistonheads.com/news/ph-driven/2025-porsche-911-carrera-t-992-2--uk-review/49701' },
  { c: 's', q: 'The steering is similarly perfect—linear with a weighty effort curve', by: 'Chris Rosales, Motor1, on the Carrera S', u: 'https://www.motor1.com/reviews/755189/2025-porsche-911-carrera-s-first-drive/' },
  { c: 's', q: 'The biggest con is that it is not cheap.', by: 'Chris Rosales, Motor1, on the Carrera S', u: 'https://www.motor1.com/reviews/755189/2025-porsche-911-carrera-s-first-drive/' },
  { c: 'g', p: 'Top Gear singles out the GT3’s noise and throttle response, and ranks its six-speed among the best in any road car.', by: 'Top Gear, paraphrased', u: 'https://www.topgear.com/car-reviews/porsche/911-gt3-9922' },
];
const yt = id => 'https://www.youtube.com/watch?v=' + id;
export const VIDEOS = {
  t: [['GT3 and T together, your pick', yt('RU914eq_qmM')], ['Point of view, binaural sound', yt('395IuF7mbNk')], ['0-100 and road drive', yt('lanMylR5vzA')], ['Engine and exhaust', yt('jaHC0vUpSBg')], ['Autobahn run', yt('yD8jO89XjoI')], ['savagegeese review', yt('khSKFPe45ww')], ['Nürburgring, previous 991.2 T, 8:33 public session', yt('Oi7JmCAVA2c')]],
  s: [['S or T, both manual: which one?', yt('qaNGHAakoJg')], ['“The $20,000 problem”', yt('6Gvjy_zdAyw')], ['Manual S review', yt('SIsUIWMyi18')], ['WasteGate drive', yt('rdE6Rf-WgHc')], ['Nürburgring 7:33.52, sport auto (PDK)', yt('U_X4eBa3HnM')]],
  g: [['GT3 and T together, your pick', yt('RU914eq_qmM')], ['Nürburgring 7:04.58, sport auto, manual', yt('C2MVaUmoru4')], ['Nürburgring 6:56.294, factory lap, manual', yt('NyukX0GQZ6A')], ['Point of view drive', yt('rmT_jYk5C4k')], ['savagegeese: GT3 and T together', yt('oXrT7K-YsJg')]],
};
export const LAPS = { t: { t: null, n: 'No published lap exists for this T. This time is simulated with the grip that makes the S match its real lap. As a check, savagegeese lapped a Carrera T and a manual GT3 on the same day at Autobahn Country Club: 1:32.96 and 1:25.95, an 8% gap. The simulated gap here is 9%.' }, s: { t: '7:33.52', n: 'sport auto, tested with PDK. A manual would likely be a little slower.' }, g: { t: '7:04.58', n: 'sport auto, six-speed manual. Porsche’s own lap is 6:56.294.' } };
// the four American circuits: no magazine lap of these exact cars was found, so the game says what it simulates and what owners have logged
export const LOGGED = {
  laguna: { g: '1:32.07', n: 'the best GT3 lap (992.1) logged at Laguna Seca on Lapmeta', u: 'https://www.lapmeta.com/pt/model/470/track/2' },
  sebring: { g: '2:10.56', n: 'the best GT3 lap (992.1) logged at Sebring on Lapmeta', u: 'https://www.lapmeta.com/it/model/470/track/43' },
  roadamerica: { g: '2:13.8', n: 'the lap record for production cars that a 2023 GT3 RS set here, on stickier tyres and with more downforce', u: 'https://newsroom.porsche.com/en_US/2023/products/porsche-911-gt3-rs-production-car-lap-record-road-america-usa-33070.html' },
};
export const OWNERS = [
  ['An owner who traded a 992 GT3 for a 992.2 T called the GT3’s suspension a compromise on the street.', 'https://rennlist.com/forums/992/1500626-traded-my-992-gt3-for-a-992-2-t.html'], ['Owners say the GT3’s 9,000 rpm is hard to use on public roads, and that the T is easier to enjoy at normal speeds.', 'https://rennlist.com/forums/992/1498670-carrera-t-gts-or-gt3-touring.html'], ['Not everyone loves the T’s sport exhaust, and its gearing is long: second runs to about 80 mph.', 'https://rennlist.com/forums/992/1486703-992-2-carrera-t-long-gearing-discussion.html'],
];
export const SOURCES = [
  ['Your Carrera T build', 'https://porsche-code.com/PVHL67U0'], ['Your GT3 build', 'https://porsche-code.com/PVKA5UT6'], ['Carrera S with MT Package, specced to match', 'https://configurator.porsche.com/en-US/mode/model/9921A2?options=1H.Q1J.4D3.3FE.8IU.FZ1.2UH.0I2.KA6.7Y8.QK3.9VL.AX.3UG.G0W.6RD.00480.'],
  ['Edmunds: Carrera T tested', 'https://www.edmunds.com/car-news/2025-porsche-911-carrera-t-tested.html'], ['Edmunds: GT3 Touring tested', 'https://www.edmunds.com/car-news/2026-porsche-gt3-touring-track-tested.html'], ['iSeeCars: five-year depreciation', 'https://www.iseecars.com/cars-that-hold-their-value-study'], ['Motor16: Carrera T and manual GT3 lapped the same day', 'https://www.motor16.com/las-ultimas-noticias/porsche-911-gt3-manual-vs-carrera-t/'], ['Classic.com: GT3 market', 'https://www.classic.com/m/porsche/911/992/9922/gt3/'],
  ['Lapmeta: GT3 laps at Laguna Seca, logged by drivers', LOGGED.laguna.u], ['Lapmeta: GT3 laps at Sebring, logged by drivers', LOGGED.sebring.u], ['Porsche: GT3 RS lap record at Road America, 2023', LOGGED.roadamerica.u],
];
export const CREDITS = 'Road geometry © OpenStreetMap contributors (ODbL). Aerial photos: USGS National Map (public domain) and © GeoBasis-DE / LVermGeoRP, dl-de/by-2-0, edited. Elevation: Mapzen/AWS Terrain Tiles, and USGS 3DEP lidar for Big Sur, Laguna Seca, Sebring, VIR and Road America (public domain). Skies, trees and surfaces: Poly Haven (CC0). Cabin and side pictures: Porsche configurator renders from your own build PDFs.';
