// node native/tools/ui-data.mjs   Everything the native screens show that is data, read from js/ and written to build/native/data/ui.json.
// js/ stays the only place where a fact, quote, key or caption is written. Also writes roi-check.json: js/roi.js worked out for a grid of inputs, to test the Swift copy.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), O = R + '/build/native/data', js = f => import(R + '/js/' + f), src = f => fs.readFileSync(`${R}/js/${f}`, 'utf8');
// a few tables sit inside files that only run in a browser: take the literal itself
const table = (f, name) => { const s = src(f), m = s.match(new RegExp(`const ${name} = `)); if (!m) throw new Error(`${name} is no longer in js/${f}`); let i = m.index + m[0].length, d = 0, q = null, j = i; for (; j < s.length; j++) { const c = s[j]; if (q) { if (c === '\\') j++; else if (c === q) q = null; } else if (c === "'" || c === '"' || c === '`') q = c; else if (c === '/' && s[j + 1] === '/') j = s.indexOf('\n', j); else if ('[{('.includes(c)) d++; else if (']})'.includes(c) && !--d) break; } return Function(`return ${s.slice(i, j + 1)}`)(); };
const [S, E, V, K, F, L, T] = await Promise.all(['specs.js', 'evidence.js', 'roi.js', 'controls.js', 'film.js', 'outlines.js', 'track.js'].map(js));
const ROAD = ['bigsur', 'drag', 'ring', 'laguna', 'sebring', 'vir', 'roadamerica'], SC = table('world.js', 'SCENES'), PA = table('carbody.js', 'PAINTS'), CAMS = table('cameras.js', 'DRIVE_CAMS');
const lin = v => Math.min(1, Math.pow(v, 1 / 2.2));
const out = {
  order: S.ORDER,
  cars: S.ORDER.map(id => { const { torque, ...c } = S.CARS[id]; const { price, paint, has } = S.LOADED[id]; return { ...c, loaded: { price, paint, has }, second: Math.round(c.redline / 9.549 / (c.ratios[1] * c.final) * c.Rr * 2.23694), torque: torque.map(p => p.map(v => +v.toFixed(1))) }; }),
  paints: Object.entries(PA).map(([id, p]) => ({ id, name: p.name, rgb: p.c.map(v => +lin(v).toFixed(4)) })), // as the swatches show them; the index is the paint number in bridge.h
  roads: ROAD.map(id => { // the index is the road number in bridge.h
    const t = new T.Track(JSON.parse(fs.readFileSync(`${R}/assets/geo/${id}.json`))), n = t.n, k = Math.max(1, Math.round(n / 420)), line = []; for (let i = 0; i < n; i += k) line.push(Math.round(t.x[i]), Math.round(t.z[i])); if (!t.closed) line.push(Math.round(t.x[n - 1]), Math.round(t.z[n - 1]));
    return { id, name: SC[id].name, where: SC[id].where, kind: SC[id].kind, circuit: t.circuit, closed: t.closed, mapped: !!t.look.real, length: +t.length.toFixed(1), miles: L.OUTLINES[id].mi, sections: t.names, line }; // line: x, z, x, z in metres, evenly spaced along the road
  }),
  starts: table('ui.js', 'ROADS').map(([v, name, sub]) => { const [road, s] = v.split(':'); return { id: v, road, start: s ? +s : null, name, sub }; }), // the choices on the start screen, in order
  cameras: CAMS.map(c => c[1]),
  roi: { crit: V.CRIT, score: V.SCORE, def: V.DEF },
  quotes: E.QUOTES, videos: E.VIDEOS, laps: E.LAPS, logged: E.LOGGED, owners: E.OWNERS, sources: E.SOURCES, credits: E.CREDITS,
  photos: { views: table('photos.js', 'VIEWS'), links: table('photos.js', 'LINKS'), paint: table('photos.js', 'PAINT') },
  keys: { actions: K.ACTIONS, presets: Object.entries(K.PRESETS).map(([id, p]) => ({ id, ...p })) },
  film: (([c]) => ({ title: c.title, sub: c.sub, seconds: Math.round(F.seconds()), shots: c.segs[0].shots.map(q => ({ s: q.s ?? null, cam: q.c, car: q.f, cap: q.s === undefined ? ['{winner} wins', q.cap[1]] : q.cap ?? null })) }))(F.lap()),
};
fs.mkdirSync(O, { recursive: true }); fs.writeFileSync(O + '/ui.json', JSON.stringify(out));
fs.writeFileSync(O + '/film.json', JSON.stringify({ gaps: table('film.js', 'GAPS'), shots: F.lap()[0].segs[0].shots.map(({ cap, ...q }) => q) })); // what native/src/film.cpp plays
const G = []; for (const track of [0, 15, 50, 100]) for (const years of [2, 5, 7, 10]) for (const markup of [0, 20, 55, 80]) for (const keep of [70, 95, 125]) for (const money of [0, 2.5, 5, 8]) { const { r, order } = V.compute({ ...V.DEF, track, years, markup, keep, money }); G.push({ a: [track, years, markup, keep, money], order: order.join(''), r: S.ORDER.flatMap(i => [r[i].xp, r[i].cost, r[i].loss, r[i].cap, r[i].run, r[i].roi]) }); }
fs.writeFileSync(O + '/roi-check.json', JSON.stringify(G));
console.log(`ui.json ${(fs.statSync(O + '/ui.json').size / 1024).toFixed(0)} KB, roi-check.json ${G.length} cases ${(fs.statSync(O + '/roi-check.json').size / 1024).toFixed(0)} KB`);
