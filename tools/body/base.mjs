// base.mjs : samples the first hand-made body (handmade-net.js) as the starting shape for the fit
import fs from 'fs';import {register} from 'module';
const src=fs.readFileSync('handmade-net.js','utf8').replace("'three'","'three'");fs.writeFileSync('./_net.mjs',src);const {skin}=await import('./_net.mjs');
for(const [n,g] of [['t',false],['g',true]]){const k=skin(g);fs.writeFileSync(`base_${n}.json`,JSON.stringify({R:k.RN,C:k.CN,p:Array.from(k.pos)}))}
