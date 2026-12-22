// node dev/serve.mjs [port] : serves the game at http://localhost:8080 (needs the internet for Three.js and the font)
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(import.meta.dirname, '..'), port = +(process.argv[2] || 8080), MT = { html: 'text/html', js: 'text/javascript', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', css: 'text/css' };
http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith(path.sep)) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': MT[p.split('.').pop()] || 'application/octet-stream' }); r.end(e ? '' : d); }); }).listen(port, () => console.log(`http://localhost:${port}/`));
