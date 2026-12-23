// node native/tools/export.mjs inv sebring t : lists what the 1.x scene is made of
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import http from 'http';
const ROOT = path.resolve(import.meta.dirname, '../..'), pw = createRequire(ROOT + '/dev/shot.mjs')('playwright'), [job, ...a] = process.argv.slice(2);
const MT = { html: 'text/html', js: 'text/javascript', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', css: 'text/css' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (q.method === 'POST') { const o = path.join(ROOT, 'build/native', path.normalize('/' + q.url.slice(6))); fs.mkdirSync(path.dirname(o), { recursive: true }); q.pipe(fs.createWriteStream(o)).on('finish', () => { r.end('ok'); }); return; } fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MT[p.split('.').pop()] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
await new Promise(k => srv.listen(0, '127.0.0.1', k)); const b = await pw.chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] }), pg = await b.newPage();
pg.on('console', m => { if (m.type() !== 'warning') console.log(m.text().slice(0, 600)); }); pg.on('pageerror', e => console.log('ERR', e.stack?.slice(0, 600)));
await pg.goto(`http://127.0.0.1:${srv.address().port}/native/tools/export.html`); await pg.waitForFunction('window.ready', null, { timeout: 30000 });
try { const v = await pg.evaluate(([j, a]) => window[j](...a), [job, a]); if (v) console.log(v); } catch (e) { console.log('FAIL', e.message.slice(0, 900)); process.exitCode = 1; } await b.close(); srv.close();
