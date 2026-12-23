// Runs in a browser page driven by export.mjs: builds the road and the cars with the 1.x code and hands their geometry over.
import * as THREE from 'three'; import { loadWorld } from '/js/world.js'; import { buildCar } from '/js/carbody.js'; import { loadBody } from '/js/carnet.js'; import { CARS } from '/js/specs.js';
const r = new THREE.WebGLRenderer({ antialias: false }), Q = { treeR: 900, trees: 14000, grass: 5000, shadow: 512, msaa: 0, taps: 4 };
window.inv = async (road, car) => {
  const out = [], see = (g, tag) => g.traverse(o => { if (!o.isMesh) return; const m = [o.material].flat()[0]; out.push([tag, o.name || '-', m.type.replace('Material', ''), (m.customProgramCacheKey?.() ?? '').slice(0, 24).replace(/\s+/g, ' '), Object.keys(o.geometry.attributes).join('+'), (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 | 0, o.isInstancedMesh ? 'x' + o.count : '', m.color?.getHexString?.() ?? '', m.map ? 'map' : '', m.alphaTest || '', m.transparent ? 'T' : ''].join(' ')); });
  const w = await loadWorld(road, r, Q); see(w.group, 'W'); await loadBody(car, '/assets/'); see(buildCar(CARS[car]), 'C'); const n = {}; for (const l of out) n[l] = (n[l] ?? 0) + 1; return Object.entries(n).map(([k, v]) => v + '  ' + k).join('\n');
};
import { car } from './car.js'; window.car = id => car(r, id);
import { world } from './world.js'; window.world = id => world(r, id);
import { trees } from './trees.js'; window.trees = () => trees();
window.ready = 1;
