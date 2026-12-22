// node dev/check.mjs : every script parses, no code file is over 1000 lines, no file is over 1 MB, every asset the game names exists
import { execFileSync } from 'child_process'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(import.meta.dirname, '..'); process.chdir(ROOT); let bad = 0; const no = m => { bad++; console.log('FAIL', m); };
const files = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (['node_modules', '.git', 'out', 'work', '__pycache__'].includes(e.name)) continue; const p = path.join(d, e.name); e.isDirectory() ? walk(p) : files.push(p); } })('.');
let ignored = new Set(); try { ignored = new Set(execFileSync('git', ['check-ignore', '--stdin'], { input: files.join('\n') }).toString().split('\n')); } catch {}
for (const f of files) { if (ignored.has(f)) continue; if (fs.statSync(f).size > 1e6) no(`${f} is over 1 MB`); if (/\.(m?js|cjs|py|sh|css|html)$/.test(f) && fs.readFileSync(f, 'utf8').split('\n').length > 1000) no(`${f} is over 1000 lines`); if (/\.(m?js|cjs)$/.test(f)) try { execFileSync('node', ['--check', f], { stdio: 'pipe' }); } catch (e) { no(`${f} does not parse: ${String(e.stderr).slice(0, 200)}`); } }
for (const id of ['t', 's', 'g']) for (const a of [`body_${id}.json`, `skin_${id}_a.webp`, `skin_${id}_m.webp`, `skin_${id}_r.webp`, `skin_${id}_l.webp`, `cabin_${id}.webp`, `wheel_${id}.webp`, `side_${id}.webp`]) if (!fs.existsSync('assets/' + a)) no(`assets/${a} is missing`);
console.log(bad ? `${bad} problems` : `ok, ${files.length} files`); process.exit(bad ? 1 : 0);
