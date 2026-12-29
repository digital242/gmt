// The game as a program of its own: one window, everything on the disk, nothing asked of the internet.
const { app, BrowserWindow, Menu, protocol, net, session, shell } = require('electron'), path = require('node:path'), { pathToFileURL } = require('node:url');
const ROOT = path.join(__dirname, 'game');
protocol.registerSchemesAsPrivileged([{ scheme: 'redline', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (!app.requestSingleInstanceLock()) app.quit(); let win = null;
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('redline', (req) => { const file = path.normalize(path.join(ROOT, decodeURIComponent(new URL(req.url).pathname).replace(/^\/$/, '/index.html'))); if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return new Response('', { status: 404 }); return net.fetch(pathToFileURL(file).toString()).catch(() => new Response('', { status: 404 })); });
  session.defaultSession.setPermissionRequestHandler((_, what, ok) => ok(['pointerLock', 'fullscreen'].includes(what)));
  win = new BrowserWindow({ width: 1280, height: 720, minWidth: 800, minHeight: 450, fullscreen: !process.argv.includes('--window'), backgroundColor: '#0b0c0e', title: 'Return to Redline', autoHideMenuBar: true, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: true, spellcheck: false } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; }); win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('redline://')) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && (k.key === 'F11' || (k.key === 'Enter' && k.alt))) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.loadURL('redline://game/');
});
app.on('window-all-closed', () => app.quit());
