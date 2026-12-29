const { app, BrowserWindow, session, shell, ipcMain } = require('electron');
const https = require('https');
const path = require('path');
const fs = require('fs');

// Datos persistentes junto a la app (en la instalacion final: G:\AppGuitarraCarlos\datos)
// para que Carlos pueda respaldar esa carpeta completa. Nada pesado en C.
const baseDir = app.isPackaged ? path.dirname(process.execPath) : path.join(__dirname, '..');
const dataDir = path.join(baseDir, 'datos');
try { fs.mkdirSync(dataDir, { recursive: true }); } catch (e) { /* si no se puede, Electron usa su ruta por defecto */ }
if (fs.existsSync(dataDir)) app.setPath('userData', dataDir);

function createWindow() {
  const win = new BrowserWindow({
    width: 1600,
    height: 960,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#100e14',
    title: 'GuitarCoach, tu guitarra paso a paso',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  // Permiso de audio: esta es la ventaja de la app propia frente al marco de Muse.
  // La app pide el microfono (o el cable USB, que Windows trata como microfono)
  // directamente a Windows, sin marco intermedio que lo bloquee.
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((webContents, permission, callback) => {
    callback(permission === 'media' || permission === 'audioCapture');
  });
  ses.setPermissionCheckHandler((webContents, permission) => {
    return permission === 'media' || permission === 'audioCapture';
  });
  if (typeof ses.setDevicePermissionHandler === 'function') {
    ses.setDevicePermissionHandler(() => true);
  }

  win.maximize();
  win.loadFile(path.join(__dirname, 'index.html'));

  // Enlaces externos (Spotify) se abren en el navegador de Carlos, no dentro de la app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
}


// ---------- Actualizacion desde GitHub, sin zip ----------
// Jarvis sube el codigo a github.com/Predz0rX/guitarcoach y Carlos
// toca Actualizar dentro de la app. Solo bajan los archivos de src que
// cambiaron, unos pocos KB. La carpeta datos nunca se toca: progreso,
// biblioteca y racha quedan intactos. El repo es publico a proposito para
// que la app baje los archivos sin pedir contrasenas ni tokens en su PC;
// en el repo solo va codigo, ningun dato personal de Carlos.
const UPDATE_REPO = 'Predz0rX/guitarcoach';
const UPDATE_BRANCH = 'main';
const UPDATE_FILES = ['src/app.js', 'src/audio.js', 'src/data.js', 'src/index.html', 'src/main.js', 'src/preload.js', 'src/styles.css', 'src/version.json'];

function fetchText(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'AppGuitarraCarlos' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        fetchText(res.headers.location).then(resolve, reject);
        return;
      }
      if (res.statusCode !== 200) { res.resume(); reject(new Error('GitHub respondio ' + res.statusCode)); return; }
      let body = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => resolve(body));
    });
    req.setTimeout(15000, () => req.destroy(new Error('La conexion tardo demasiado')));
    req.on('error', reject);
  });
}
function rawUrl(rel) {
  return 'https://raw.githubusercontent.com/' + UPDATE_REPO + '/' + UPDATE_BRANCH + '/' + rel;
}
function localVersion() {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'version.json'), 'utf8')).version; }
  catch (e) { return '0.0.0'; }
}
function isNewer(remote, local) {
  const a = String(remote).split('.').map(Number);
  const b = String(local).split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((a[i] || 0) > (b[i] || 0)) return true;
    if ((a[i] || 0) < (b[i] || 0)) return false;
  }
  return false;
}
ipcMain.handle('update:check', async () => {
  const local = localVersion();
  try {
    const remote = JSON.parse(await fetchText(rawUrl('src/version.json')));
    return { ok: true, local, remote: remote.version, available: isNewer(remote.version, local) };
  } catch (e) {
    return { ok: false, local, error: e.message };
  }
});
ipcMain.handle('update:apply', async () => {
  try {
    const remote = JSON.parse(await fetchText(rawUrl('src/version.json')));
    const files = Array.isArray(remote.files) && remote.files.length ? remote.files : UPDATE_FILES;
    // Baja todo primero y valida antes de escribir nada.
    const downloads = [];
    for (const rel of files) {
      if (!UPDATE_FILES.includes(rel)) continue;
      const content = await fetchText(rawUrl(rel));
      if (!content || content.length < 20) throw new Error('Archivo vacio o incompleto: ' + rel);
      downloads.push({ rel, content });
    }
    if (!downloads.length) throw new Error('No habia archivos para actualizar');
    const appRoot = path.join(__dirname, '..');
    for (const { rel, content } of downloads) {
      const dest = path.join(appRoot, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const tmp = dest + '.nuevo';
      fs.writeFileSync(tmp, content, 'utf8');
      fs.renameSync(tmp, dest);
    }
    return { ok: true, version: remote.version, files: downloads.length };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});
ipcMain.handle('update:restart', () => {
  app.relaunch();
  app.exit(0);
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
