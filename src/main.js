const { app, BrowserWindow, session, shell, ipcMain, nativeImage } = require('electron');
const https = require('https');
const path = require('path');
const fs = require('fs');

// Datos persistentes junto a la app (en la instalacion final: G:\AppGuitarraCarlos\datos)
// para que Carlos pueda respaldar esa carpeta completa. Nada pesado en C.
const baseDir = app.isPackaged ? path.dirname(process.execPath) : path.join(__dirname, '..');
const dataDir = path.join(baseDir, 'datos');
try { fs.mkdirSync(dataDir, { recursive: true }); } catch (e) { /* si no se puede, Electron usa su ruta por defecto */ }
if (fs.existsSync(dataDir)) app.setPath('userData', dataDir);

// Icono propio de GuitarCoach: pua con mastil. Viaja dentro de main.js
// para que la actualizacion desde GitHub lo traiga sin archivos binarios
// nuevos. La ventana y la barra de tareas de Windows lo usan al abrir.
const ICON_PNG_BASE64 =
  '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';
function appIcon() {
  try {
    const img = nativeImage.createFromBuffer(Buffer.from(ICON_PNG_BASE64, 'base64'));
    return img.isEmpty() ? undefined : img;
  } catch (e) { return undefined; }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1600,
    height: 960,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#100e14',
    title: 'GuitarCoach, tu guitarra paso a paso',
    icon: appIcon(),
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
