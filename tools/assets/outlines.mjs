// node tools/assets/outlines.mjs : js/outlines.js, a small drawing and the length of every road for the start screen, from the same survey data the game drives on
import fs from 'fs'; const out = {};
for (const id of ['bigsur', 'drag', 'ring', 'laguna', 'sebring', 'vir', 'roadamerica']) {
  const d = JSON.parse(fs.readFileSync(new URL(`../../assets/geo/${id}.json`, import.meta.url))), sum = q => { let a = 0; return q.map(v => a = v); }, X = sum(d.x), Z = sum(d.z), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Z), e = Math.max(...Z), k = 44 / Math.max(b - a, e - c), n = Math.min(150, X.length), P = [];
  for (let i = 0; i < n; i++) { const j = Math.round(i / (d.closed ? n : n - 1) * (X.length - (d.closed ? 0 : 1))); P.push(`${(24 + (X[j] - (a + b) / 2) * k).toFixed(1)} ${(24 + (Z[j] - (c + e) / 2) * k).toFixed(1)}`); }
  out[id] = { d: 'M' + P.join('L') + (d.closed ? 'Z' : ''), mi: +(X.length * d.step / 1609.344).toFixed(1) };
}
fs.writeFileSync(new URL('../../js/outlines.js', import.meta.url), `// made by tools/assets/outlines.mjs from assets/geo: a 48 x 48 drawing and the length in miles of each road\nexport const OUTLINES = {\n${Object.entries(out).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
