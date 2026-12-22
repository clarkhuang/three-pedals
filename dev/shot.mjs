// node dev/shot.mjs car.html?c=t out.png "x,y,z|ox,oy,oz|fov" ...
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import http from 'http';
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { pw = createRequire('/opt/')('playwright'); }
export const ROOT = path.resolve(import.meta.dirname, '..'), OUT = path.join(ROOT, 'dev/out/'); const N = path.join(ROOT, 'node_modules/'); fs.mkdirSync(OUT, { recursive: true });
const MT = { html: 'text/html', js: 'text/javascript', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', css: 'text/css' };
export async function open(url, w = 960, h = 540, opt = {}) {
  const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MT[p.split('.').pop()] || 'application/octet-stream' }); r.end(d); } }); }); await new Promise(k => srv.listen(0, k)); const port = srv.address().port;
  const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), pg = await b.newPage({ viewport: { width: w, height: h }, ...opt });
  await pg.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', q => { const f = N + 'three/' + q.request().url().split('three@0.170.0/')[1]; q.fulfill({ path: f, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }); });
  pg.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|GL Driver/i.test(m.text())) console.log('[' + m.type() + ']', m.text().slice(0, 1500)); }); pg.on('pageerror', e => console.log('ERR', e.message, (e.stack || '').split('\n').slice(0, 4).join(' | ')));
  await pg.goto(`http://localhost:${port}/${url}`); return { pg, close: async () => { await b.close(); srv.close(); } };
}
if (process.argv[1].endsWith('shot.mjs')) { const [u, o, ...v] = process.argv.slice(2), { pg, close } = await open('dev/' + u, +(process.env.W || 960), +(process.env.H || 540)); try { await pg.waitForFunction('window.ready', null, { timeout: 60000 }); for (const [i, q] of (v.length ? v : ['']).entries()) { if (q) { const [p, t, f] = q.split('|'); await pg.evaluate(([p, t, f]) => go(p, t, f), [p.split(',').map(Number), t.split(',').map(Number), +f]); } await pg.screenshot({ path: o.replace('.png', i + '.png') }); } } catch (e) { console.log(e.message); } await close(); }
