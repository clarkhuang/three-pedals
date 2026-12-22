// Three pedals as a desktop app: one window that serves the packed game files over app:// so nothing comes from the web.
const { app, BrowserWindow, Menu, protocol, shell } = require('electron'); const fs = require('fs/promises'), path = require('path');
const ROOT = path.join(__dirname, 'game'), TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2' };
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
let win;
function open() {
  win = new BrowserWindow({ width: 1440, height: 900, minWidth: 420, minHeight: 480, title: 'Three pedals', backgroundColor: '#101215', show: false });
  win.once('ready-to-show', () => win.show()); win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; }); // videos and reviews open in the normal browser
  win.loadURL('app://game/index.html' + (process.env.TP_QUERY ?? ''));
}
app.whenReady().then(() => {
  protocol.handle('app', async q => { const f = decodeURIComponent(new URL(q.url).pathname); try { return new Response(await fs.readFile(path.join(ROOT, f)), { headers: { 'content-type': TYPE[f.split('.').pop()] ?? 'application/octet-stream' } }); } catch { return new Response('', { status: 404 }); } });
  Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'Three pedals', submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }] }, { label: 'View', submenu: [{ role: 'togglefullscreen' }, { role: 'reload' }, { role: 'toggleDevTools' }] }, { role: 'windowMenu' }]));
  open(); app.on('activate', () => { if (!win) open(); });
});
app.on('window-all-closed', () => app.quit());
