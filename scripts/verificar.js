// Verificacion local de la App de guitarra de Carlos (corre en la VM, sin PC).
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.join(__dirname, '..');

// Carga data.js con un window minimo.
global.window = {};
require(path.join(root, 'src', 'data.js'));
const DATA = global.window.GUITAR_DATA;
assert(DATA, 'data.js debe publicar GUITAR_DATA');
assert.strictEqual(DATA.lessons.length, 14, 'deben ser 14 lecciones');
assert.strictEqual(DATA.songs.length, 57, 'la biblioteca debe sembrar 57 canciones');
const byLevel = [1, 2, 3].map(n => DATA.songs.filter(s => s.routeLevel === n).length);
assert.deepStrictEqual(byLevel, [18, 18, 21], 'niveles 18/18/21, salio ' + byLevel.join('/'));
DATA.songs.forEach(s => {
  assert(/^https:\/\/open\.spotify\.com\/track\/[A-Za-z0-9]+$/.test(s.spotifyUrl), 'enlace Spotify valido en ' + s.title);
  assert(s.difficulty >= 1 && s.difficulty <= 5, 'dificultad valida en ' + s.title);
});
const withSheet = DATA.songs.filter(s => s.sections && s.sections.length);
assert.strictEqual(withSheet.length, 8, 'las primeras 8 traen ficha completa, salieron ' + withSheet.length);
withSheet.forEach(s => s.chords.forEach(c => assert(DATA.chords[c], 'diagrama existe para ' + c + ' en ' + s.title)));

// Logica de audio automatico: prioridad del cable, memoria y desconexion.
const audio = require(path.join(root, 'src', 'audio.js'));
const mic = { kind: 'audioinput', deviceId: 'mic1', label: 'Microfono Realtek' };
const cable = { kind: 'audioinput', deviceId: 'cable1', label: 'Rocksmith USB Guitar Adapter' };
const usb = { kind: 'audioinput', deviceId: 'usb1', label: 'USB Audio Device' };
assert.strictEqual(audio.chooseDevice([mic, cable], 'mic1').deviceId, 'cable1', 'el cable tiene prioridad sobre la entrada recordada');
assert.strictEqual(audio.chooseDevice([mic, usb], null).deviceId, 'usb1', 'sin cable de guitarra, prefiere USB');
assert.strictEqual(audio.chooseDevice([mic], 'mic1').deviceId, 'mic1', 'recuerda la ultima entrada elegida');
assert.strictEqual(audio.chooseDevice([mic], 'ya-no-existe').deviceId, 'mic1', 'si la recordada desaparece, cae a la disponible sin error');
assert.strictEqual(audio.chooseDevice([], null), null, 'sin entradas devuelve null para estado conecta el cable');
assert(audio.isCable({ label: 'Ubisoft Guitar Cable' }), 'reconoce cable Ubisoft por nombre');

// Pitch por autocorrelacion con tonos sinteticos.
function sine(freq, sampleRate = 48000, seconds = 0.12) {
  const n = Math.floor(sampleRate * seconds);
  const buf = new Float32Array(n);
  for (let i = 0; i < n; i++) buf[i] = 0.5 * Math.sin(2 * Math.PI * freq * i / sampleRate);
  return buf;
}
const e2 = audio.autoCorrelate(sine(82.41), 48000);
assert(Math.abs(e2.freq - 82.41) < 1.5, 'detecta E2 82.41 Hz, salio ' + e2.freq);
assert.strictEqual(audio.freqToNote(e2.freq).name, 'E', 'E2 se nombra E');
const a4 = audio.autoCorrelate(sine(440), 48000);
assert(Math.abs(a4.freq - 440) < 3, 'detecta A4 440 Hz, salio ' + a4.freq);
const silencio = audio.autoCorrelate(new Float32Array(4096), 48000);
assert.strictEqual(silencio.freq, -1, 'silencio no inventa nota');

// Cero em dashes en interfaz, instalador y README.
const files = [
  'src/index.html', 'src/styles.css', 'src/data.js', 'src/audio.js', 'src/app.js', 'src/main.js', 'src/preload.js',
  'installer/Instalar-AppGuitarraCarlos.ps1', 'installer/Instalar.bat',
  'installer/Actualizar-desde-GitHub.bat', 'installer/Poner-icono-GuitarCoach.bat',
  'assets/guitarcoach.svg', 'README.md'
];
files.forEach(rel => {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) return;
  const text = fs.readFileSync(full, 'utf8');
  assert(!text.includes('—'), 'em dash encontrado en ' + rel);
  assert(!/\bhumo\b/i.test(text), 'palabra prohibida encontrada en ' + rel);
});

console.log('OK: 14 lecciones, 57 canciones (18/18/21), 8 fichas completas.');
console.log('OK: audio automatico, prioridad del cable, memoria, caida con gracia y pitch E2/A4 verificados.');
console.log('OK: cero em dashes en interfaz, instalador y README.');

// 2.1: graficos en cada paso, perspectiva suave e icono propio.
const appJs = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');
assert(appJs.includes('function lessonVisual(lesson, step)'), 'existe lessonVisual');
[1, 2, 3, 4].forEach(id => assert(appJs.includes('if (id === ' + id + ')'), 'graficos para la leccion ' + id));
assert(appJs.includes("neckViewToggleHTML") && appJs.includes('En perspectiva'), 'interruptor de perspectiva presente');
assert(appJs.includes('guitarcoachNeckView'), 'la vista del mastil se recuerda');
const mainJs = fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8');
assert(mainJs.includes('ICON_PNG_BASE64') && mainJs.includes('icon: appIcon()'), 'la ventana usa el icono propio');
const version = JSON.parse(fs.readFileSync(path.join(root, 'src', 'version.json'), 'utf8'));
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
assert.strictEqual(version.version, pkg.version, 'version.json y package.json coinciden');
assert.strictEqual(version.files.length, 8, 'el actualizador sigue bajando los 8 archivos de src');
const ico = fs.readFileSync(path.join(root, 'assets', 'guitarcoach.ico'));
assert.strictEqual(ico.readUInt16LE(0), 0, 'ico: reservado en cero');
assert.strictEqual(ico.readUInt16LE(2), 1, 'ico: tipo icono');
const icoCount = ico.readUInt16LE(4);
const icoSizes = [];
for (let i = 0; i < icoCount; i++) icoSizes.push(ico[6 + i * 16] || 256);
assert.deepStrictEqual(icoSizes, [16, 24, 32, 48, 64, 128, 256], 'ico multi tamano 16 a 256, salio ' + icoSizes.join(','));
[16, 24, 32, 48, 64, 128, 256].forEach(size => {
  const png = fs.readFileSync(path.join(root, 'assets', 'guitarcoach-' + size + '.png'));
  assert.strictEqual(png.readUInt32BE(16), size, 'png ' + size + ' de ancho');
  assert.strictEqual(png.readUInt32BE(20), size, 'png ' + size + ' de alto');
});
assert(fs.existsSync(path.join(root, 'installer', 'Poner-icono-GuitarCoach.bat')), 'script de icono presente');
console.log('OK: graficos de leccion, perspectiva suave, icono multi tamano y version ' + version.version + ' verificados.');
