const { app, BrowserWindow, shell, ipcMain, Menu, dialog } = require('electron');
const path = require('path');
const { createLicense } = require('./license.cjs');

// ---------- EDIT THESE TWO LINES ----------
const PORTAL_URL = 'https://YOUR-APP.up.railway.app'; // your Railway address, no trailing slash
const START_PATH = '/admin/login';
// ------------------------------------------

let win = null;      // the portal window
let actWin = null;   // the license window
let license = null;
let lastStatus = null;

const configured = () => { try { new URL(PORTAL_URL); return !PORTAL_URL.includes('YOUR-APP'); } catch { return false; } };
const ORIGIN = () => new URL(PORTAL_URL).origin;
const isWeb = (u) => { try { return /^https?:$/.test(new URL(u).protocol); } catch { return false; } };
const sameOrigin = (u) => { try { return new URL(u).origin === ORIGIN(); } catch { return false; } };

const suffix = () => (lastStatus && lastStatus.state === 'trial' ? ` · Trial: ${lastStatus.daysLeft} day${lastStatus.daysLeft === 1 ? '' : 's'} left` : '');
const refreshTitle = () => { if (win) win.setTitle(win.getTitle().replace(/ · Trial:.*$/, '') + suffix()); };

function openMain() {
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 900, minHeight: 600, backgroundColor: '#F4F7FA', autoHideMenuBar: true,
    // 'persist:' keeps the admin signed in between launches, like a normal browser profile
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, partition: 'persist:portal' },
  });
  win.on('page-title-updated', (e, title) => { e.preventDefault(); win.setTitle(title + suffix()); });
  win.on('closed', () => { win = null; });
  // The window may only show the portal itself. Anything else opens in the normal browser.
  win.webContents.on('will-navigate', (e, url) => {
    if (url.startsWith('file:') || sameOrigin(url)) return;
    e.preventDefault();
    if (isWeb(url)) shell.openExternal(url);
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (sameOrigin(url)) return { action: 'allow' };
    if (isWeb(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('did-fail-load', (_e, code, _desc, url, isMainFrame) => {
    if (isMainFrame && code !== -3 && isWeb(url)) win.loadFile(path.join(__dirname, 'offline.html'), { query: { retry: PORTAL_URL + START_PATH } });
  });
  win.loadURL(PORTAL_URL + START_PATH);
}

function showActivation() {
  if (actWin) { actWin.focus(); return; }
  actWin = new BrowserWindow({
    width: 540, height: 540, resizable: false, minimizable: false, autoHideMenuBar: true, backgroundColor: '#F4F7FA',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  actWin.loadFile(path.join(__dirname, 'license.html'));
  actWin.on('closed', () => { actWin = null; if (!win) app.quit(); }); // closing it while locked quits
}

// Re-check the license; if it has run out, swap the portal window for the license window.
function enforce() {
  lastStatus = license.status();
  if (lastStatus.state === 'locked') {
    showActivation();
    if (win) { const w = win; win = null; w.destroy(); }
  } else refreshTitle();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const w = win || actWin;
    if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
  });

  app.whenReady().then(() => {
    if (!configured()) {
      dialog.showErrorBox('Not set up yet', 'Open electron/main.cjs and set PORTAL_URL to your deployed portal address, then rebuild.');
      app.quit();
      return;
    }
    license = createLicense({ dirs: [app.getPath('userData'), path.join(app.getPath('appData'), 'StudentPortalLicense')] });

    ipcMain.handle('license:status', () => { lastStatus = license.status(); return lastStatus; });
    ipcMain.handle('license:activate', (_e, key) => {
      if (typeof key !== 'string' || key.length > 2000) return { ok: false, reason: 'format' };
      const res = license.activate(key);
      if (!res.ok) return res;
      lastStatus = res.status;
      if (lastStatus.state === 'locked') return { ok: false, reason: lastStatus.reason };
      if (!win) openMain(); else refreshTitle();
      if (actWin) actWin.close();
      return res;
    });
    ipcMain.handle('license:quit', () => app.quit());

    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'File', submenu: [{ role: 'quit' }] },
      { role: 'editMenu' },
      { label: 'View', submenu: [{ role: 'reload' }, { role: 'togglefullscreen' }] },
      { label: 'License', submenu: [{ label: 'License status / enter key…', click: showActivation }] },
    ]));

    lastStatus = license.status();
    if (lastStatus.state === 'locked') showActivation(); else openMain();
    setInterval(enforce, 60 * 1000);
    app.on('activate', () => { if (!win && !actWin) enforce(); });
  });

  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
