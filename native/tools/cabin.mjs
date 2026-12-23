// node native/tools/cabin.mjs : the cockpit pictures of 1.x as PNG (the engine cannot read webp), and each car's redline
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { CARS } from '../../js/specs.js';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = ROOT + '/build/native/cabin'; fs.mkdirSync(OUT, { recursive: true });
const pics = ['cabin_t.webp', 'cabin_s.webp', 'cabin_g.webp', 'wheel_t.webp', 'wheel_s.webp', 'wheel_g.webp', 'cabin_mask.png'];
execFileSync('python3', ['-I', '-c', 'import sys\nfrom PIL import Image\nfor f in sys.argv[3:]: Image.open(sys.argv[1]+"/"+f).convert("RGBA").save(sys.argv[2]+"/"+f.rsplit(".",1)[0]+".png")', ROOT + '/assets', OUT, ...pics]);
fs.writeFileSync(OUT + '/redline.txt', ['t', 's', 'g'].map(c => CARS[c].redline).join(' ') + '\n'); console.log('cabin pictures in', OUT);
