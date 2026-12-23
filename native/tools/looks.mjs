// node native/tools/looks.mjs : each road's colours from js/looks.js as a table the shaders can read -> native/shaders/tpLooks.hlsli
import fs from 'fs'; import { LOOK } from '../../js/looks.js'; export const ROADS = Object.keys(LOOK);
const f = v => Number(v).toFixed(4), v = (a, d) => `float3(${(a ?? d).map(f).join(',')})`, z = [0, 0, 0];
const row = k => { const l = LOOK[k]; return `	{ ${v(l.grass)}, ${v(l.tar, l.circuit ? [.076, .075, .074] : [.072, .071, .070])}, ${v(l.kerb?.[0], [.60, .59, .56])}, ${v(l.kerb?.[1], [.46, .022, .018])}, ${v(l.strip, z)}, ${v(l.tyre?.[0], z)}, ${v(l.tyre?.[1], z)}, ${v(l.blade, z)}, float2(${(l.tone ?? [0, 0]).map(f)}), ${f(l.photo ?? 0)}, ${l.real ? 1 : 0}, ${l.circuit ? 1 : 0}, ${l.slabs ? 1 : 0}, ${l.canopy ? 1 : 0}, ${k === 'drag' ? 1 : 0}, ${l.strip ? 1 : 0} }, // ${k}`; };
fs.writeFileSync(new URL('../shaders/tpLooks.hlsli', import.meta.url), `// Written by native/tools/looks.mjs from js/looks.js. Do not edit by hand.
struct TpLook { float3 grass, tar, kerb0, kerb1, strip, tyre0, tyre1, blade; float2 tone; float photo; bool real, circuit, slabs, open, woods, striped; };
static const TpLook TP_LOOK[] = {\n${ROADS.map(row).join('\n')}\n};\n`);
