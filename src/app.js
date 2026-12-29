'use strict';
/* GuitarCoach 2.1: icono propio, graficos en cada paso de leccion y
   vista del mastil con perspectiva suave opcional. Rediseño 2.0:
   Una tarea por pantalla, cero scroll de pagina, dibujos grandes que se
   entienden sin manual. El contenido es el mismo: 14 lecciones, 57
   canciones, afinador, escucha, monitor y actualizador desde GitHub. */
const DATA = window.GUITAR_DATA;
const AE = window.AudioEngine;
const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const OPEN_MIDI = [40, 45, 50, 55, 59, 64]; // sexta a primera: E A D G B e
const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];
const STRING_DESC = [
  'la más gruesa', 'la segunda gruesa', 'la del medio gruesa',
  'la del medio fina', 'la segunda fina', 'la más fina'
];
const STRING_ORDINAL = ['sexta', 'quinta', 'cuarta', 'tercera', 'segunda', 'primera'];
const FINGER_NAMES = { 1: 'índice', 2: 'medio', 3: 'anular', 4: 'meñique' };
const FINGER_COLORS = { 1: '#f5b544', 2: '#2dd4bf', 3: '#f04df0', 4: '#7dd3fc' };
const midiFreq = m => 440 * Math.pow(2, (m - 69) / 12);
const midiName = m => NOTE_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

/* ---------- Estado guardado: misma clave de siempre, datos intactos ---------- */
const store = (() => {
  let state;
  try { state = JSON.parse(localStorage.getItem('guitarraCarlosV1') || 'null'); } catch (e) { state = null; }
  if (!state || typeof state !== 'object') {
    state = { lessons: {}, days: [], minutes: 0, sessions: 0, records: {}, songs: null };
  }
  if (!Array.isArray(state.songs) || !state.songs.length) {
    state.songs = JSON.parse(JSON.stringify(DATA.songs));
  }
  return {
    get state() { return state; },
    save() { try { localStorage.setItem('guitarraCarlosV1', JSON.stringify(state)); } catch (e) { /* lleno */ } },
    touchDay() {
      const today = new Date().toISOString().slice(0, 10);
      if (!state.days.includes(today)) state.days.push(today);
    },
    streak() {
      const days = new Set(state.days);
      let streak = 0;
      const d = new Date();
      if (!days.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
      while (days.has(d.toISOString().slice(0, 10))) { streak++; d.setDate(d.getDate() - 1); }
      return streak;
    }
  };
})();

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.add('hidden'), 3800);
}

/* ---------- Iconos simples en SVG, sin emojis ---------- */
const ICONS = {
  inicio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>',
  lecciones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h13"/></svg>',
  acordes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4v16M9.3 4v16M14.6 4v16M20 4v16"/><path d="M3 8h18M3 16h18"/><circle cx="9.3" cy="12" r="2.4" fill="currentColor" stroke="none"/></svg>',
  mastil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 8h20M2 12h20M2 16h20"/><path d="M7 5v14M12 5v14M17 5v14"/></svg>',
  canciones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  afinador: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 15a8 8 0 1 1 16 0"/><path d="M12 15l4.5-5.5"/><circle cx="12" cy="15" r="1.8" fill="currentColor" stroke="none"/></svg>',
  ritmo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6l3 18H6z"/><path d="M12 17L17 7"/><circle cx="12" cy="17" r="1.6" fill="currentColor" stroke="none"/></svg>',
  progreso: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4.5" height="16" rx="1.4"/><rect x="13.5" y="4" width="4.5" height="16" rx="1.4"/></svg>',
  ear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 9a6 6 0 1 1 12 0c0 4-3 5-3 8a3 3 0 0 1-6 0"/><path d="M9.5 9.5a2.8 2.8 0 1 1 5.6 0c0 2-1.6 2.6-1.6 4.5"/></svg>'
};

/* ============================================================
   EL DIBUJO CLAVE: el mastil como lo ve Carlos con la guitarra
   en las manos. Madera, trastes con espaciado realista, cuerdas
   de gruesa a fina con grosor distinto, dedos grandes numerados.
   ============================================================ */
function fretX(fret) {
  // Posicion real de cada traste: la distancia se acorta al subir.
  return 1 - Math.pow(2, -fret / 12);
}
let svgUid = 0;
let neckView = 'frente';
try { neckView = localStorage.getItem('guitarcoachNeckView') === 'perspectiva' ? 'perspectiva' : 'frente'; } catch (e) { /* sin guardado */ }
function setNeckView(v) {
  neckView = v === 'perspectiva' ? 'perspectiva' : 'frente';
  try { localStorage.setItem('guitarcoachNeckView', neckView); } catch (e) { /* sin guardado */ }
}
function neckViewToggleHTML() {
  return '<div class="view-toggle" role="group" aria-label="Vista del mástil">' +
    '<button class="view-btn' + (neckView === 'frente' ? ' sel' : '') + '" data-neck-view="frente" type="button">De frente</button>' +
    '<button class="view-btn' + (neckView === 'perspectiva' ? ' sel' : '') + '" data-neck-view="perspectiva" type="button">En perspectiva</button></div>';
}
function bindNeckViewToggle(rerender) {
  $$('[data-neck-view]').forEach(btn => btn.addEventListener('click', () => {
    setNeckView(btn.dataset.neckView);
    rerender();
  }));
}
function neckSVG(name, opts) {
  const o = Object.assign({ steps: false, compact: false }, opts || {});
  const chord = DATA.chords[name];
  if (!chord) return '<p style="color:var(--muted);font-size:16px">Todavía no hay dibujo para ' + esc(name) + '. Pídeselo a Jarvis y te lo agrega.</p>';
  const played = chord.frets.filter(f => f > 0);
  const hasOpen = chord.frets.some(f => f === 0);
  let startFret, endFret;
  if (hasOpen || !played.length || Math.min(...played) <= 2) {
    startFret = 0; endFret = Math.max(4, (played.length ? Math.max(...played) : 0) + 1);
  } else {
    startFret = Math.min(...played) - 1; endFret = Math.max(...played) + 1;
  }
  const uid = ++svgUid;
  const W = 850, H = o.compact ? 352 : 404;
  const gutL = 152;              // columna de X / O y nombre de cuerda
  const neckX = gutL, neckW = W - gutL - 86; // deja sitio a la flecha de ataque
  const neckY = 34, neckH = H - 108;
  const rowH = neckH / 6;
  const x0 = fretX(startFret), x1 = fretX(endFret);
  const fx = f => neckX + ((fretX(f) - x0) / (x1 - x0)) * neckW;
  const stringY = si => neckY + rowH * (si + 0.5);
  // Perspectiva suave: como mirar el mastil desde tu posicion al tocar.
  // El lado del clavijero se ve un poco mas lejos y angosto, el lado del
  // cuerpo un poco mas cerca y ancho. Las etiquetas no se deforman.
  const persp = (o.view || neckView) === 'perspectiva';
  const centerY = neckY + neckH / 2;
  const P = (x, y) => {
    if (!persp) return [x, y];
    const t = Math.max(0, Math.min(1.08, (x - neckX) / neckW));
    const scale = 0.84 + 0.27 * t;
    return [x, centerY + (y - centerY) * scale];
  };
  const pts = arr => arr.map(([x, y]) => P(x, y).join(',')).join(' ');
  const rootString = chord.frets.findIndex(f => f >= 0);
  const inlays = [3, 5, 7, 9, 15, 17, 19, 21];
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Dónde van los dedos en el acorde ' + esc(name) + '">';
  s += '<defs><linearGradient id="wood' + uid + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#8a5a33"/><stop offset="0.5" stop-color="#6f4525"/><stop offset="1" stop-color="#59371d"/></linearGradient>' +
    '<linearGradient id="woodEdge' + uid + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#a9743f"/><stop offset="1" stop-color="#7c5228"/></linearGradient></defs>';
  // Direccion: donde queda cada extremo
  s += '<text x="' + neckX + '" y="13" font-size="15" font-weight="700" fill="#b8b0c6">← hacia el clavijero</text>';
  s += '<text x="' + (neckX + neckW) + '" y="13" font-size="15" font-weight="700" fill="#b8b0c6" text-anchor="end">hacia el cuerpo →</text>';
  // Madera del mastil con borde. En perspectiva es un trapecio suave
  // con un canto inferior que da profundidad sin tapar trastes ni dedos.
  if (persp) {
    const bl = P(neckX - 7, neckY + neckH + 9), br = P(neckX + neckW + 7, neckY + neckH + 9);
    s += '<polygon points="' + bl.join(',') + ' ' + br.join(',') + ' ' + (br[0] - 10) + ',' + (br[1] + 16) + ' ' + (bl[0] - 10) + ',' + (bl[1] + 16) + '" fill="#4a2f18"/>';
    s += '<polygon points="' + pts([[neckX - 7, neckY - 9], [neckX + neckW + 7, neckY - 9], [neckX + neckW + 7, neckY + neckH + 9], [neckX - 7, neckY + neckH + 9]]) + '" fill="url(#woodEdge' + uid + ')"/>';
    s += '<polygon points="' + pts([[neckX, neckY], [neckX + neckW, neckY], [neckX + neckW, neckY + neckH], [neckX, neckY + neckH]]) + '" fill="url(#wood' + uid + ')"/>';
  } else {
    s += '<rect x="' + (neckX - 7) + '" y="' + (neckY - 9) + '" width="' + (neckW + 14) + '" height="' + (neckH + 18) + '" rx="14" fill="url(#woodEdge' + uid + ')"/>';
    s += '<rect x="' + neckX + '" y="' + neckY + '" width="' + neckW + '" height="' + neckH + '" rx="9" fill="url(#wood' + uid + ')"/>';
  }
  // Vetitas de madera
  for (let i = 0; i < 7; i++) {
    const y = neckY + 14 + i * (neckH - 28) / 6;
    const a = P(neckX, y), b = P(neckX + neckW, y);
    s += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="rgba(0,0,0,0.16)" stroke-width="3"/>';
  }
  // Marcadores de posicion entre trastes
  for (let f = startFret + 1; f <= endFret; f++) {
    const cx = (fx(f - 1) + fx(f)) / 2;
    if (inlays.includes(f)) {
      s += '<circle cx="' + cx + '" cy="' + P(cx, neckY + neckH / 2)[1] + '" r="11" fill="rgba(247,243,234,0.82)"/>';
    }
    if (f === 12) {
      s += '<circle cx="' + cx + '" cy="' + P(cx, neckY + neckH * 0.28)[1] + '" r="11" fill="rgba(247,243,234,0.82)"/>' +
           '<circle cx="' + cx + '" cy="' + P(cx, neckY + neckH * 0.72)[1] + '" r="11" fill="rgba(247,243,234,0.82)"/>';
    }
  }
  // Trastes: barras de metal. La cejuela (traste 0) es gruesa y clara.
  for (let f = startFret; f <= endFret; f++) {
    const x = fx(f);
    const top = P(x, neckY - 4), bot = P(x, neckY + neckH + 4);
    if (f === 0) {
      s += '<line x1="' + top[0] + '" y1="' + top[1] + '" x2="' + bot[0] + '" y2="' + bot[1] + '" stroke="#f3ead8" stroke-width="11" stroke-linecap="round"/>';
    } else {
      s += '<line x1="' + top[0] + '" y1="' + top[1] + '" x2="' + bot[0] + '" y2="' + bot[1] + '" stroke="#d9d4c8" stroke-width="5" stroke-linecap="round"/>' +
           '<line x1="' + (top[0] - 1.4) + '" y1="' + top[1] + '" x2="' + (bot[0] - 1.4) + '" y2="' + bot[1] + '" stroke="rgba(255,255,255,0.65)" stroke-width="2"/>';
    }
  }
  // Numeros de traste, grandes, debajo de cada espacio
  for (let f = Math.max(1, startFret + (startFret === 0 ? 1 : 0)); f <= endFret; f++) {
    if (f <= startFret) continue;
    const cx = (fx(f - 1) + fx(f)) / 2;
    s += '<text x="' + cx + '" y="' + (neckY + neckH + 47) + '" font-size="24" font-weight="850" fill="#f7f3ea" text-anchor="middle">' + f + '</text>';
  }
  s += '<text x="' + (neckX + neckW / 2) + '" y="' + (H - 6) + '" font-size="16" font-weight="700" fill="#b8b0c6" text-anchor="middle">Número de traste: cuenta desde la cejuela, la barrita clara de la izquierda</text>';
  // Cuerdas, de gruesa a fina, con su nombre y su X u O
  const stringWidths = [6.4, 5.4, 4.5, 3.4, 2.5, 1.8];
  chord.frets.forEach((fret, si) => {
    const y = stringY(si);
    const muted = fret < 0;
    s += '<text x="6" y="' + (y + 9) + '" font-size="27" font-weight="900" fill="' + (muted ? '#8d84a3' : '#f7f3ea') + '">' + STRING_NAMES[si] + '</text>';
    s += '<text x="40" y="' + (y + 7) + '" font-size="15" font-weight="650" fill="#8d84a3">' + STRING_ORDINAL[si] + '</text>';
    if (muted) {
      s += '<g stroke="#fb7185" stroke-width="6" stroke-linecap="round">' +
        '<line x1="' + (gutL - 42) + '" y1="' + (y - 13) + '" x2="' + (gutL - 16) + '" y2="' + (y + 13) + '"/>' +
        '<line x1="' + (gutL - 16) + '" y1="' + (y - 13) + '" x2="' + (gutL - 42) + '" y2="' + (y + 13) + '"/></g>';
    } else if (fret === 0) {
      s += '<circle cx="' + (gutL - 29) + '" cy="' + y + '" r="14" fill="none" stroke="#4ade80" stroke-width="5.5"/>';
    }
    const yL = P(neckX, y)[1], yR = P(neckX + neckW + 26, y)[1];
    s += '<line x1="' + neckX + '" y1="' + yL + '" x2="' + (neckX + neckW + 26) + '" y2="' + yR + '" ' +
      'stroke="' + (muted ? 'rgba(200,190,180,0.34)' : '#e8e2d2') + '" stroke-width="' + stringWidths[si] + '" stroke-linecap="round"/>';
    if (muted) {
      s += '<line x1="' + neckX + '" y1="' + yL + '" x2="' + (neckX + neckW) + '" y2="' + P(neckX + neckW, y)[1] + '" stroke="rgba(251,113,133,0.28)" stroke-width="' + (stringWidths[si] + 5) + '"/>';
    }
  });
  // Dedos: circulos grandes numerados, color por dedo
  chord.frets.forEach((fret, si) => {
    if (fret <= 0) return;
    const finger = chord.fingers[si] || 1;
    const cx = (fx(fret - 1) + fx(fret)) / 2;
    const cy = P(cx, stringY(si))[1];
    const isRoot = si === rootString;
    const fr = persp ? 25 + 5 * Math.max(0, Math.min(1, (cx - neckX) / neckW)) : 27;
    s += '<circle cx="' + cx + '" cy="' + (cy + 4) + '" r="' + fr + '" fill="rgba(0,0,0,0.38)"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + fr + '" fill="' + FINGER_COLORS[finger] + '" stroke="#ffffff" stroke-width="4"/>';
    if (isRoot) s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (fr + 6) + '" fill="none" stroke="#f5b544" stroke-width="3" stroke-dasharray="5 6"/>';
    s += '<text x="' + cx + '" y="' + (cy + 10) + '" font-size="29" font-weight="920" fill="#1d1206" text-anchor="middle">' + finger + '</text>';
  });
  // Flecha de ataque sobre las cuerdas que si suenan
  const sounding = chord.frets.map((f, si) => f >= 0 ? si : -1).filter(si => si >= 0);
  if (sounding.length) {
    const ax = neckX + neckW + 52;
    const ay1 = P(ax, stringY(Math.min(...sounding)) - 8)[1];
    const ay2 = P(ax, stringY(Math.max(...sounding)) + 8)[1];
    s += '<line x1="' + ax + '" y1="' + ay1 + '" x2="' + ax + '" y2="' + (ay2 - 14) + '" stroke="#2dd4bf" stroke-width="7" stroke-linecap="round"/>';
    s += '<path d="M' + (ax - 13) + ' ' + (ay2 - 20) + ' L' + ax + ' ' + (ay2 + 4) + ' L' + (ax + 13) + ' ' + (ay2 - 20) + ' Z" fill="#2dd4bf"/>';
    s += '<text x="' + ax + '" y="' + (ay1 - 16) + '" font-size="16" font-weight="800" fill="#2dd4bf" text-anchor="middle">ataca</text>';
  }
  s += '</svg>';
  return s;
}

/* Pasos de dedos en lenguaje de cero, una linea por dedo */
function fingerSteps(name, compact, part) {
  const chord = DATA.chords[name];
  if (!chord) return '';
  const steps = [];
  chord.frets.forEach((fret, si) => {
    if (fret > 0) {
      const finger = chord.fingers[si] || 1;
      steps.push({
        kind: 'finger', dot: finger, color: FINGER_COLORS[finger],
        html: '<b>Dedo ' + finger + ', ' + FINGER_NAMES[finger] + '</b>' +
          '<small>Cuerda ' + STRING_NAMES[si] + ', ' + STRING_DESC[si] + ' · traste ' + fret + '</small>'
      });
    }
  });
  const open = chord.frets.map((f, si) => f === 0 ? STRING_NAMES[si] : null).filter(Boolean);
  const muted = chord.frets.map((f, si) => f < 0 ? STRING_NAMES[si] : null).filter(Boolean);
  if (open.length) {
    steps.push({
      kind: 'meta', icon: 'O', cls: 'fs-o',
      html: '<b>Suena sin dedo: ' + open.join(', ') + '</b><small>Esas cuerdas van al aire, no las toques con la izquierda</small>'
    });
  }
  if (muted.length) {
    steps.push({
      kind: 'meta', icon: 'X', cls: 'fs-x',
      html: '<b>Esta no suena: ' + muted.join(', ') + '</b><small>No la ataques, o tápala suave con un dedo</small>'
    });
  }
  steps.push({
    kind: 'meta', icon: '↓', cls: '', color: '#2dd4bf',
    html: '<b>Rasguea hacia abajo</b><small>De la cuerda gruesa a la fina, como marca la flecha</small>'
  });
  const shown = part ? steps.filter(st => st.kind === part) : steps;
  return shown.map(st =>
    '<div class="finger-step">' +
    (st.dot
      ? '<span class="finger-dot" style="background:' + st.color + '">' + st.dot + '</span>'
      : '<span class="fs-icon ' + (st.cls || '') + '"' + (st.color ? ' style="color:' + st.color + '"' : '') + '>' + st.icon + '</span>') +
    '<span>' + st.html + '</span></div>'
  ).join('');
}

/* Diagrama de caja clasico, solo tras el boton secundario */
function bookDiagram(name) {
  const chord = DATA.chords[name];
  if (!chord) return '';
  const played = chord.frets.filter(f => f > 0);
  const start = played.length && Math.min(...played) > 2 ? Math.min(...played) : 1;
  const rows = Math.max(4, (played.length ? Math.max(...played) : 4) - start + 1);
  const W = 330, H = 430, gx = 46, gy = 64, gw = W - gx * 2, gh = H - gy - 58;
  const colW = gw / 5, rowH = gh / rows;
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Diagrama de libro del acorde ' + esc(name) + '">';
  s += '<text x="' + (W / 2) + '" y="26" font-size="17" font-weight="750" fill="#b8b0c6" text-anchor="middle">Así se ve en los libros: guitarra parada</text>';
  if (start > 1) s += '<text x="' + (gx + gw + 8) + '" y="' + (gy + rowH * 0.65) + '" font-size="18" font-weight="800" fill="#f5b544">traste ' + start + '</text>';
  chord.frets.forEach((f, si) => {
    const x = gx + colW * si;
    if (f < 0) s += '<text x="' + x + '" y="' + (gy - 14) + '" font-size="24" font-weight="900" fill="#fb7185" text-anchor="middle">X</text>';
    if (f === 0) s += '<text x="' + x + '" y="' + (gy - 14) + '" font-size="24" font-weight="900" fill="#4ade80" text-anchor="middle">O</text>';
    s += '<line x1="' + x + '" y1="' + gy + '" x2="' + x + '" y2="' + (gy + gh) + '" stroke="#e8e2d2" stroke-width="' + (4.6 - si * 0.55) + '"/>';
    s += '<text x="' + x + '" y="' + (gy + gh + 34) + '" font-size="20" font-weight="850" fill="#f7f3ea" text-anchor="middle">' + STRING_NAMES[si] + '</text>';
  });
  for (let r = 0; r <= rows; r++) {
    const y = gy + rowH * r;
    s += '<line x1="' + gx + '" y1="' + y + '" x2="' + (gx + gw) + '" y2="' + y + '" stroke="#d9d4c8" stroke-width="' + (r === 0 && start === 1 ? 9 : 3.4) + '"/>';
  }
  chord.frets.forEach((f, si) => {
    if (f <= 0) return;
    const finger = chord.fingers[si] || 1;
    const cx = gx + colW * si;
    const cy = gy + rowH * (f - start + 0.5);
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="21" fill="' + FINGER_COLORS[finger] + '" stroke="#fff" stroke-width="3.4"/>';
    s += '<text x="' + cx + '" y="' + (cy + 8) + '" font-size="23" font-weight="920" fill="#1d1206" text-anchor="middle">' + finger + '</text>';
  });
  s += '</svg>';
  return s;
}

function chordFreqs(name) {
  const chord = DATA.chords[name];
  if (!chord) return [];
  return chord.frets.map((fret, si) => fret < 0 ? null : midiFreq(OPEN_MIDI[si] + fret)).filter(Boolean);
}

/* ============================================================
   INICIO: conoce tu guitarra. Dibujo grande tipo Strat con
   etiquetas en espanol simple. Tocar una parte la explica.
   ============================================================ */
const PARTS = {
  mastil: {
    name: 'El mástil',
    text: 'Es el palo largo de madera. Ahí pones los dedos de tu mano izquierda para formar los acordes. Todo lo que vas a aprender pasa sobre este palo.',
    tip: 'Cuando la app dibuja un acorde, está dibujando este palo acostado, igual que lo ves con la guitarra en las manos.'
  },
  trastes: {
    name: 'Los trastes',
    text: 'Son las barritas de metal que cruzan el mástil y lo dividen en espacios numerados: traste 1, traste 2, traste 3 y así. Tu dedo pisa dentro del espacio, pegado a la barrita.',
    tip: 'Fíjate: los espacios se hacen más pequeños mientras te acercas al cuerpo. Es normal, así es toda guitarra.'
  },
  cuerdas: {
    name: 'Las 6 cuerdas',
    text: 'De la más gruesa a la más fina se llaman E, A, D, G, B, e. La gruesa E suena grave y profunda. La fina e suena aguda y brillante.',
    tip: 'En los dibujos de la app, la cuerda gruesa E siempre va arriba y la fina e siempre va abajo.'
  },
  clavijero: {
    name: 'El clavijero',
    text: 'Es la cabeza de la guitarra, al final del mástil. Ahí están las 6 clavijas que aprietan o aflojan cada cuerda para afinarla.',
    tip: 'Para afinar se gira de a poco, siempre subiendo hacia la nota. La pantalla Afinador te guía cuerda por cuerda.'
  },
  cejuela: {
    name: 'La cejuela',
    text: 'Es la barrita clara donde empiezan las cuerdas, justo antes del traste 1. Desde ahí se cuentan los trastes.',
    tip: 'En los dibujos de acordes abiertos, la cejuela es la línea gruesa y clara de la izquierda.'
  },
  cuerpo: {
    name: 'El cuerpo',
    text: 'Es la parte grande y ancha. Se apoya en tu pierna y contra tu pecho. Adentro vive la electrónica que manda el sonido al cable.',
    tip: 'Tu Strat es de cuerpo sólido: sin conectar suena bajito, y eso está bien. Con el cable y el monitor se escucha completa.'
  },
  pastillas: {
    name: 'Las pastillas',
    text: 'Son las tres barritas bajo las cuerdas en el cuerpo. Escuchan la vibración de las cuerdas y la convierten en señal para el cable.',
    tip: 'El selector de la guitarra elige qué pastilla suena: hacia el puente más brillante, hacia el mástil más cálido.'
  },
  puente: {
    name: 'El puente',
    text: 'Es la pieza de metal donde las cuerdas se agarran en el cuerpo. Tu mano derecha ataca las cuerdas justo encima de las pastillas, cerca del puente.',
    tip: 'Ahí va tu púa: rasgueas hacia abajo, de la cuerda gruesa a la fina, como marca la flecha en los acordes.'
  }
};
let selectedPart = 'mastil';

function guitarSVG() {
  const uid = ++svgUid;
  const label = (id, x, y, tx, ty, anchor, title, sub) => {
    const sel = selectedPart === id ? ' sel' : '';
    return '<g class="part-label' + sel + '" data-part="' + id + '">' +
      '<line x1="' + x + '" y1="' + y + '" x2="' + tx + '" y2="' + ty + '"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="7"/>' +
      '<text x="' + tx + '" y="' + (ty - 4) + '" text-anchor="' + anchor + '">' + title + '</text>' +
      (sub ? '<text class="part-sub" x="' + tx + '" y="' + (ty + 19) + '" text-anchor="' + anchor + '">' + sub + '</text>' : '') +
      '</g>';
  };
  let s = '<svg viewBox="0 34 1180 466" role="img" aria-label="Tu guitarra con cada parte señalada">';
  s += '<defs>' +
    '<linearGradient id="body' + uid + '" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#c93b4e"/><stop offset="0.55" stop-color="#a11f35"/><stop offset="1" stop-color="#701226"/></linearGradient>' +
    '<linearGradient id="neckw' + uid + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#e6c491"/><stop offset="1" stop-color="#c9a166"/></linearGradient>' +
    '<linearGradient id="board' + uid + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#7d5230"/><stop offset="1" stop-color="#5d3c21"/></linearGradient></defs>';
  // Cuerpo tipo Strat, a la derecha
  s += '<path d="M742 196 C700 150 760 108 838 122 C896 132 918 96 986 92 C1082 86 1152 150 1148 252 C1144 356 1078 430 972 434 C900 437 866 404 812 410 C742 418 690 372 700 306 C706 264 770 244 742 196 Z" fill="url(#body' + uid + ')" stroke="rgba(0,0,0,0.35)" stroke-width="3"/>';
  s += '<path d="M742 196 C700 150 760 108 838 122 C880 129 902 108 944 98 C900 140 896 190 918 236 C880 214 800 214 742 196 Z" fill="rgba(255,255,255,0.13)"/>';
  // Golpeador
  s += '<path d="M760 224 C800 200 880 196 946 214 C1006 230 1036 272 1024 330 C1012 386 952 406 884 398 C812 390 756 352 750 296 C747 264 742 238 760 224 Z" fill="#f3ead8" opacity="0.94"/>';
  // Mastil: palo largo desde el clavijero hasta el cuerpo
  s += '<path d="M168 236 L806 214 L806 300 L168 292 Z" fill="url(#neckw' + uid + ')"/>';
  s += '<path d="M196 240 L806 220 L806 294 L196 288 Z" fill="url(#board' + uid + ')"/>';
  // Trastes sobre el mastil
  for (let f = 1; f <= 21; f++) {
    const t = (fretX(f) - fretX(0)) / (fretX(21.6) - fretX(0));
    const x = 206 + t * 592;
    const yTop = 240 - (x - 196) * (20 / 610);
    const yBot = 288 + (x - 196) * (6 / 610);
    s += '<line x1="' + x + '" y1="' + yTop + '" x2="' + x + '" y2="' + yBot + '" stroke="#d9d4c8" stroke-width="2.6"/>';
    if ([3, 5, 7, 9, 15, 17, 19, 21].includes(f)) {
      const tPrev = (fretX(f - 1)) / fretX(21.6);
      const cx = 206 + ((t + tPrev) / 2) * 592;
      s += '<circle cx="' + cx + '" cy="258" r="5.5" fill="rgba(247,243,234,0.85)"/>';
    }
    if (f === 12) {
      const tPrev = fretX(11) / fretX(21.6);
      const cx = 206 + ((t + tPrev) / 2) * 592;
      s += '<circle cx="' + cx + '" cy="246" r="5.5" fill="rgba(247,243,234,0.85)"/><circle cx="' + cx + '" cy="272" r="5.5" fill="rgba(247,243,234,0.85)"/>';
    }
  }
  // Cejuela
  s += '<rect x="196" y="238" width="9" height="52" rx="2" fill="#f3ead8"/>';
  // Clavijero
  s += '<path d="M196 236 L92 224 C58 220 34 240 40 268 C45 294 74 306 108 302 L196 292 Z" fill="url(#neckw' + uid + ')" stroke="rgba(0,0,0,0.25)" stroke-width="2.5"/>';
  for (let i = 0; i < 6; i++) {
    const x = 66 + i * 21;
    s += '<circle cx="' + x + '" cy="' + (232 + i * 1.5) + '" r="8.5" fill="#e8e2d2" stroke="#9a917e" stroke-width="2"/>';
    s += '<circle cx="' + x + '" cy="' + (232 + i * 1.5) + '" r="3.2" fill="#6b6353"/>';
  }
  // Pastillas: tres barritas inclinadas
  [852, 922, 992].forEach((x, i) => {
    s += '<g transform="rotate(' + (i === 2 ? -9 : -3) + ' ' + x + ' 262)">' +
      '<rect x="' + (x - 15) + '" y="222" width="30" height="82" rx="9" fill="#f7f1e2" stroke="#cbbfa4" stroke-width="2"/>' +
      [0, 1, 2, 3, 4, 5].map(k => '<circle cx="' + x + '" cy="' + (234 + k * 12) + '" r="3.4" fill="#8d84a3"/>').join('') + '</g>';
  });
  // Puente
  s += '<rect x="1036" y="224" width="34" height="80" rx="7" fill="#cfc9ba" stroke="#9a917e" stroke-width="2"/>';
  for (let k = 0; k < 6; k++) s += '<rect x="1040" y="' + (231 + k * 12) + '" width="26" height="7" rx="2" fill="#8d8574"/>';
  s += '<path d="M1054 304 q 26 44 8 78" stroke="#cfc9ba" stroke-width="7" fill="none" stroke-linecap="round"/>';
  // Perillas y selector
  [[1006, 356], [1058, 378], [1104, 344]].forEach(([x, y]) => {
    s += '<circle cx="' + x + '" cy="' + y + '" r="17" fill="#f7f1e2" stroke="#cbbfa4" stroke-width="2"/><circle cx="' + x + '" cy="' + y + '" r="6" fill="#d8cdb2"/>';
  });
  s += '<rect x="952" y="330" width="52" height="11" rx="5.5" transform="rotate(24 978 335)" fill="#e8e2d2"/>';
  // Cuerdas de gruesa a fina
  const widths = [3.6, 3.1, 2.6, 2.1, 1.7, 1.35];
  for (let si = 0; si < 6; si++) {
    const yNut = 245 + si * 8.4;
    const yBridge = 234 + si * 12;
    s += '<line x1="58" y1="' + (236 + si * 2) + '" x2="205" y2="' + yNut + '" stroke="#e8e2d2" stroke-width="' + widths[si] + '" opacity="0.75"/>';
    s += '<line x1="205" y1="' + yNut + '" x2="1052" y2="' + yBridge + '" stroke="#f2ecdc" stroke-width="' + widths[si] + '"/>';
  }
  // Etiquetas con linea guia
  s += label('clavijero', 104, 250, 104, 128, 'middle', 'Clavijero', 'aquí afinas');
  s += label('cejuela', 200, 264, 252, 128, 'middle', 'Cejuela', 'desde aquí cuentas');
  s += label('mastil', 470, 252, 470, 96, 'middle', 'Mástil', 'el palo largo: ahí van tus dedos');
  s += label('trastes', 620, 264, 648, 392, 'middle', 'Trastes', 'espacios numerados 1, 2, 3...');
  s += label('cuerdas', 330, 282, 318, 420, 'middle', 'Cuerdas E A D G B e', 'de la gruesa a la fina');
  s += label('pastillas', 922, 262, 900, 78, 'middle', 'Pastillas', 'escuchan las cuerdas');
  s += label('puente', 1053, 264, 1052, 128, 'middle', 'Puente', 'aquí atacas con la púa');
  s += label('cuerpo', 820, 392, 820, 478, 'middle', 'Cuerpo', 'se apoya en tu pierna');
  s += '</svg>';
  return s;
}

function renderInicio() {
  const part = PARTS[selectedPart];
  const done = Object.keys(store.state.lessons).length;
  $('#screen').innerHTML =
    '<div class="home">' +
      '<div class="home-main">' +
        '<div class="card guitar-card">' +
          '<h2>Esta es tu guitarra, Carlos</h2>' +
          '<p class="guitar-sub">Toca cualquier nombre en el dibujo y te lo explico en simple. Sin prisa: primero el vocabulario, después los acordes.</p>' +
          '<div class="guitar-wrap">' + guitarSVG() + '</div>' +
        '</div>' +
        '<div class="card part-explain">' +
          '<div class="kicker">Parte de tu guitarra</div>' +
          '<h3>' + esc(part.name) + '</h3>' +
          '<p>' + esc(part.text) + '</p>' +
          '<div class="part-chips">' + Object.entries(PARTS).map(([id, p]) =>
            '<button class="part-chip' + (id === selectedPart ? ' sel' : '') + '" data-part-chip="' + id + '" type="button">' +
            esc(p.name.replace('El ', '').replace('La ', '').replace('Los ', '').replace('Las ', '')) + '</button>').join('') +
          '</div>' +
          '<div class="part-tip">' + esc(part.tip) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="home-actions">' +
        '<button class="card home-action" data-go="lecciones" type="button"><span class="ha-icon">' + ICONS.lecciones + '</span>' +
          '<span><b>' + (done ? 'Sigue tu ruta' : 'Empieza la lección 1') + '</b><span>' + done + ' de 14 lecciones listas, un paso por vez</span></span></button>' +
        '<button class="card home-action" data-go="afinador" type="button"><span class="ha-icon">' + ICONS.afinador + '</span>' +
          '<span><b>Afina tu guitarra</b><span>Con el cable conectado, cuerda por cuerda</span></span></button>' +
        '<button class="card home-action" data-go="canciones" type="button"><span class="ha-icon">' + ICONS.canciones + '</span>' +
          '<span><b>Toca una canción</b><span>Tus 57 canciones, de la más fácil a la meta</span></span></button>' +
      '</div>' +
    '</div>';
  $$('#screen [data-part], #screen [data-part-chip]').forEach(el => {
    el.addEventListener('click', () => {
      selectedPart = el.dataset.part || el.dataset.partChip;
      renderInicio();
    });
  });
  $$('#screen [data-go]').forEach(btn => btn.addEventListener('click', () => goScreen(btn.dataset.go)));
}

/* ============================================================
   LECCIONES: un paso por vez, dibujo grande cuando aplica
   ============================================================ */
/* ============================================================
   GRAFICOS DE LECCION: cada paso de las 14 lecciones trae un
   dibujo grande y util, no decoracion. Mismo lenguaje visual
   de la 2.0: madera, colores por dedo, texto simple y grande.
   ============================================================ */
function lvSvg(inner, label) {
  return '<svg viewBox="0 0 640 420" role="img" aria-label="' + esc(label) + '">' +
    '<rect x="4" y="4" width="632" height="412" rx="22" fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.09)"/>' +
    inner + '</svg>';
}
function lvText(x, y, text, size, fill, anchor, weight) {
  return '<text x="' + x + '" y="' + y + '" font-size="' + (size || 20) + '" font-weight="' + (weight || 750) +
    '" fill="' + (fill || '#f7f3ea') + '" text-anchor="' + (anchor || 'middle') + '">' + esc(text) + '</text>';
}
function lvStrings(highlight, title) {
  const widths = [8, 7, 6, 4.6, 3.6, 2.6];
  let s = lvText(320, 48, title || 'Las 6 cuerdas, de gruesa a fina', 25, '#f7f3ea', 'middle', 880);
  STRING_NAMES.forEach((n, i) => {
    const y = 96 + i * 48;
    const on = highlight === i || highlight === -1;
    s += '<text x="58" y="' + (y + 11) + '" font-size="32" font-weight="920" fill="' + (on ? '#f7f3ea' : '#6f6784') + '">' + n + '</text>';
    s += '<text x="102" y="' + (y + 8) + '" font-size="17" font-weight="700" fill="#8d84a3">' + STRING_ORDINAL[i] + '</text>';
    s += '<line x1="196" y1="' + y + '" x2="548" y2="' + y + '" stroke="' + (highlight === i ? '#f5b544' : on ? '#e8e2d2' : 'rgba(232,226,210,0.3)') +
      '" stroke-width="' + widths[i] + '" stroke-linecap="round"/>';
    if (highlight === i) s += '<circle cx="372" cy="' + y + '" r="17" fill="#f5b544" stroke="#fff" stroke-width="3.5"/>';
  });
  s += lvText(320, 402, 'Arriba la gruesa E, abajo la fina e. Así va en todos los dibujos.', 17, '#b8b0c6');
  return lvSvg(s, 'Las seis cuerdas de gruesa a fina');
}
function lvControls(kind) {
  let s = '';
  if (kind === 'selector') {
    s += lvText(320, 52, 'El selector elige el tono', 27, '#f7f3ea', 'middle', 880);
    s += '<path d="M120 330 C170 210 300 150 470 170 C560 182 585 280 520 345 C450 415 210 415 145 375 C110 353 108 360 120 330 Z" fill="#a11f35"/>';
    [245, 330, 415].forEach((x, i) => {
      s += '<rect x="' + (x - 20) + '" y="218" width="40" height="104" rx="12" fill="' + (i === 2 ? '#f5b544' : '#f7f1e2') + '"/>';
    });
    s += '<rect x="205" y="345" width="150" height="17" rx="8.5" transform="rotate(-18 280 353)" fill="#f7f1e2"/>';
    s += '<circle cx="218" cy="367" r="17" fill="#2dd4bf" stroke="#fff" stroke-width="4"/>';
    s += lvText(245, 200, 'mástil', 18, '#b8b0c6') + lvText(415, 200, 'puente', 18, '#f5b544');
    s += lvText(320, 402, 'Hacia el puente: brillante. Hacia el mástil: cálido.', 18, '#b8b0c6');
  } else if (kind === 'volumen') {
    s += lvText(320, 52, 'Volumen y tonos al máximo', 27, '#f7f3ea', 'middle', 880);
    [['Volumen', 170], ['Tono', 320], ['Tono', 470]].forEach(([label, x]) => {
      s += '<circle cx="' + x + '" cy="205" r="72" fill="#f7f1e2" stroke="#cbbfa4" stroke-width="5"/>';
      s += '<line x1="' + x + '" y1="205" x2="' + (x + 46) + '" y2="159" stroke="#a11f35" stroke-width="11" stroke-linecap="round"/>';
      s += '<circle cx="' + x + '" cy="205" r="15" fill="#d8cdb2"/>';
      s += lvText(x, 322, label, 21, '#f7f3ea', 'middle', 850);
      s += lvText(x, 350, 'al máximo', 17, '#4ade80');
    });
    s += lvText(320, 402, 'Así el cable escucha tu guitarra limpia y fuerte.', 18, '#b8b0c6');
  } else {
    s += lvText(320, 52, 'La palanca, quieta por ahora', 27, '#f7f3ea', 'middle', 880);
    s += '<rect x="150" y="150" width="250" height="120" rx="16" fill="#cfc9ba"/>';
    for (let k = 0; k < 6; k++) s += '<line x1="150" y1="' + (168 + k * 18) + '" x2="560" y2="' + (168 + k * 18) + '" stroke="#e8e2d2" stroke-width="' + (5 - k * 0.6) + '"/>';
    s += '<path d="M390 258 q90 26 118 96" stroke="#f7f1e2" stroke-width="17" fill="none" stroke-linecap="round"/>';
    s += '<circle cx="512" cy="360" r="22" fill="#f7f1e2"/>';
    s += '<g stroke="#fb7185" stroke-width="15" stroke-linecap="round"><line x1="430" y1="250" x2="560" y2="380"/><line x1="560" y1="250" x2="430" y2="380"/></g>';
    s += lvText(275, 330, 'puente', 20, '#b8b0c6');
    s += lvText(320, 402, 'Sin técnica, la palanca desafina. Hoy no la tocas.', 18, '#b8b0c6');
  }
  return lvSvg(s, 'Controles de tu Strat');
}
function lvPosture() {
  let s = lvText(320, 46, 'Postura sin tensión', 27, '#f7f3ea', 'middle', 880);
  // silla
  s += '<line x1="205" y1="332" x2="390" y2="332" stroke="#8d84a3" stroke-width="14" stroke-linecap="round"/>';
  s += '<line x1="232" y1="332" x2="218" y2="398" stroke="#8d84a3" stroke-width="11" stroke-linecap="round"/>';
  s += '<line x1="365" y1="332" x2="382" y2="398" stroke="#8d84a3" stroke-width="11" stroke-linecap="round"/>';
  // pierna derecha y torso recto
  s += '<path d="M318 268 L438 302 L444 392" stroke="#3b3550" stroke-width="32" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  s += '<path d="M315 150 L318 272" stroke="#2dd4bf" stroke-width="42" stroke-linecap="round"/>';
  s += '<circle cx="315" cy="108" r="37" fill="#f2c49b"/>';
  s += '<path d="M282 96 a37 37 0 0 1 66 0 l0 -8 a37 30 0 0 0 -66 0 Z" fill="#3b2a20"/>';
  // mastil hacia arriba a la izquierda, cuerpo sobre la pierna
  s += '<path d="M92 132 L392 252 L372 300 L72 180 Z" fill="#7d5230"/>';
  s += '<path d="M92 132 L70 118 C48 108 34 132 48 152 L72 180 Z" fill="#c9a166"/>';
  s += '<path d="M360 228 C425 205 512 240 520 310 C527 375 452 412 385 390 C322 370 306 262 360 228 Z" fill="#a11f35"/>';
  s += '<ellipse cx="435" cy="312" rx="62" ry="48" fill="#f3ead8"/>';
  for (let k = 0; k < 6; k++) s += '<line x1="' + (88 + k * 2) + '" y1="' + (146 + k * 8) + '" x2="500" y2="' + (292 + k * 9) + '" stroke="#f2ecdc" stroke-width="2.3"/>';
  // brazos: izquierdo al mastil, derecho sobre las pastillas
  s += '<path d="M306 185 L205 205" stroke="#f2c49b" stroke-width="25" stroke-linecap="round"/>';
  s += '<path d="M330 190 L438 282" stroke="#f2c49b" stroke-width="25" stroke-linecap="round"/>';
  s += '<circle cx="198" cy="207" r="17" fill="#f2c49b"/><circle cx="445" cy="288" r="17" fill="#f2c49b"/>';
  s += lvText(132, 92, 'mástil un poco arriba', 18, '#f5b544');
  s += lvText(505, 150, 'espalda recta', 18, '#2dd4bf');
  s += lvText(455, 405, 'cuerpo en tu pierna derecha', 17, '#b8b0c6');
  return lvSvg(s, 'Postura sentado con la guitarra');
}
function lvPick(kind) {
  let s = '';
  if (kind === 'grip') {
    s += lvText(320, 48, 'La púa entre pulgar e índice', 27, '#f7f3ea', 'middle', 880);
    // pua
    s += '<path d="M320 105 C430 105 485 205 440 300 C405 375 350 430 320 455 C290 430 235 375 200 300 C155 205 210 105 320 105 Z" transform="translate(0,-42) scale(0.92)" fill="#f5b544" stroke="#fff" stroke-width="6"/>';
    // pulgar e indice como formas suaves encima
    s += '<g transform="rotate(-14 300 215)"><rect x="150" y="178" width="285" height="76" rx="38" fill="#f2c49b"/><ellipse cx="392" cy="216" rx="30" ry="22" fill="#f7dcc2"/></g>';
    s += '<g transform="rotate(10 320 315)"><rect x="185" y="282" width="270" height="68" rx="34" fill="#e8b58c"/><ellipse cx="415" cy="316" rx="27" ry="20" fill="#f2d2b2"/></g>';
    s += lvText(320, 392, 'Solo asoma la puntita. Firme, sin apretar de más.', 19, '#b8b0c6');
    s += lvText(118, 150, 'pulgar', 18, '#f2c49b') + lvText(520, 330, 'índice', 18, '#e8b58c');
  } else if (kind === 'float') {
    s += lvText(320, 48, 'La mano derecha flota', 27, '#f7f3ea', 'middle', 880);
    s += '<path d="M90 300 C150 210 300 185 430 215 C540 240 575 330 500 380 C410 435 150 420 105 365 C82 337 78 332 90 300 Z" fill="#a11f35"/>';
    [250, 335, 420].forEach(x => { s += '<rect x="' + (x - 19) + '" y="238" width="38" height="96" rx="11" fill="#f7f1e2"/>'; });
    for (let k = 0; k < 6; k++) s += '<line x1="80" y1="' + (252 + k * 15) + '" x2="575" y2="' + (252 + k * 15) + '" stroke="#f2ecdc" stroke-width="' + (4.6 - k * 0.55) + '"/>';
    s += '<path d="M300 95 C370 80 440 125 448 185 C420 228 330 235 282 200 C245 172 252 108 300 95 Z" fill="#f2c49b"/>';
    s += '<path d="M360 205 L392 268 L340 268 Z" fill="#f5b544" stroke="#fff" stroke-width="4"/>';
    s += '<g stroke="#2dd4bf" stroke-width="7" stroke-linecap="round"><line x1="205" y1="150" x2="205" y2="205"/><path d="M188 188 L205 214 L222 188" fill="none"/></g>';
    s += lvText(320, 405, 'Sobre las pastillas, sin apoyarte fuerte en el puente.', 18, '#b8b0c6');
  } else {
    s += lvText(320, 48, 'Rasguea hacia abajo, parejo', 27, '#f7f3ea', 'middle', 880);
    const widths = [8, 7, 6, 4.6, 3.6, 2.6];
    STRING_NAMES.forEach((n, i) => {
      const y = 105 + i * 42;
      s += '<text x="70" y="' + (y + 10) + '" font-size="28" font-weight="920" fill="#f7f3ea">' + n + '</text>';
      s += '<line x1="130" y1="' + y + '" x2="500" y2="' + y + '" stroke="#e8e2d2" stroke-width="' + widths[i] + '" stroke-linecap="round"/>';
    });
    s += '<path d="M545 92 L545 322" stroke="#2dd4bf" stroke-width="12" stroke-linecap="round"/>';
    s += '<path d="M518 292 L545 340 L572 292 Z" fill="#2dd4bf"/>';
    s += lvText(320, 392, 'De la gruesa a la fina, despacio, 20 veces.', 19, '#b8b0c6');
  }
  return lvSvg(s, 'Cómo agarrar y usar la púa');
}
function lvCable() {
  let s = lvText(320, 48, 'Conecta el cable de Ubisoft', 27, '#f7f3ea', 'middle', 880);
  s += '<path d="M70 250 C120 185 235 180 285 235 C330 285 300 355 220 365 C140 375 55 320 70 250 Z" fill="#a11f35"/>';
  s += '<ellipse cx="185" cy="278" rx="62" ry="48" fill="#f3ead8"/>';
  s += '<circle cx="255" cy="330" r="17" fill="#cfc9ba" stroke="#fff" stroke-width="4"/>';
  s += '<path d="M270 338 C350 390 405 300 470 330" stroke="#f5b544" stroke-width="11" fill="none" stroke-linecap="round"/>';
  s += '<rect x="462" y="312" width="58" height="34" rx="7" fill="#cfc9ba"/>';
  s += '<rect x="520" y="185" width="92" height="170" rx="14" fill="#241f33" stroke="#8d84a3" stroke-width="4"/>';
  s += '<rect x="538" y="205" width="56" height="86" rx="8" fill="#2dd4bf" opacity="0.75"/>';
  s += lvText(180, 150, 'tu Strat', 20, '#f7f3ea') + lvText(566, 150, 'tu PC', 20, '#f7f3ea');
  s += '<circle cx="566" cy="330" r="24" fill="#4ade80"/><path d="M554 330 l9 9 l17 -19" stroke="#100e18" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  s += lvText(320, 405, 'La app lo detecta sola y dice: Cable detectado y listo.', 18, '#b8b0c6');
  return lvSvg(s, 'Cable de la guitarra a la computadora');
}
function lvTuner(si, mode) {
  const name = STRING_NAMES[si];
  let s = lvText(320, 48, 'Afina la cuerda ' + name + ', la ' + STRING_ORDINAL[si], 27, '#f7f3ea', 'middle', 880);
  s += '<circle cx="320" cy="205" r="105" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.14)" stroke-width="3"/>';
  s += lvText(320, 238, name, 104, mode === 'centro' ? '#4ade80' : '#f7f3ea', 'middle', 920);
  const needleX = mode === 'baja' ? 190 : mode === 'alta' ? 450 : 320;
  s += '<line x1="110" y1="345" x2="530" y2="345" stroke="#3b3550" stroke-width="16" stroke-linecap="round"/>';
  s += '<line x1="320" y1="326" x2="320" y2="364" stroke="#4ade80" stroke-width="8" stroke-linecap="round"/>';
  s += '<line x1="' + needleX + '" y1="318" x2="' + needleX + '" y2="372" stroke="' + (mode === 'centro' ? '#4ade80' : '#ffffff') + '" stroke-width="11" stroke-linecap="round"/>';
  s += lvText(145, 398, 'baja: aprieta', 17, '#b8b0c6') + lvText(320, 398, 'centro: afinada', 17, '#4ade80') + lvText(495, 398, 'alta: afloja', 17, '#b8b0c6');
  if (mode !== 'centro') {
    const dir = mode === 'baja' ? 1 : -1;
    s += '<path d="M' + (needleX + 44 * dir) + ' 300 q ' + (34 * dir) + ' -28 ' + (72 * dir) + ' -6" stroke="#f5b544" stroke-width="8" fill="none" stroke-linecap="round"/>';
    s += '<path d="M' + (needleX + 116 * dir) + ' 294 l ' + (-18 * dir) + ' -4 l ' + (6 * dir) + ' 18 Z" fill="#f5b544"/>';
  }
  return lvSvg(s, 'Afinador para la cuerda ' + name);
}
function lvMetronome(bpm, label) {
  let s = lvText(320, 48, label || 'Sigue el pulso, no lo persigas', 27, '#f7f3ea', 'middle', 880);
  s += '<path d="M255 105 L385 105 L425 350 L215 350 Z" fill="#241f33" stroke="#8d84a3" stroke-width="4"/>';
  s += '<line x1="320" y1="325" x2="398" y2="145" stroke="#f5b544" stroke-width="11" stroke-linecap="round"/>';
  s += '<circle cx="320" cy="325" r="17" fill="#f7f3ea"/>';
  s += '<rect x="382" y="128" width="42" height="30" rx="7" transform="rotate(24 403 143)" fill="#e028e0"/>';
  s += lvText(150, 205, String(bpm), 64, '#f7f3ea', 'middle', 920);
  s += lvText(150, 245, 'BPM', 20, '#b8b0c6');
  [0, 1, 2, 3].forEach(i => {
    s += '<circle cx="' + (470 + (i % 2) * 62) + '" cy="' + (165 + Math.floor(i / 2) * 72) + '" r="24" fill="' + (i === 0 ? '#f5b544' : '#3b3550') + '"/>';
    s += lvText(470 + (i % 2) * 62, 174 + Math.floor(i / 2) * 72, String(i + 1), 22, i === 0 ? '#1d1206' : '#f7f3ea', 'middle', 900);
  });
  s += lvText(320, 398, 'Un toque por golpe. El 1 suena más fuerte.', 18, '#b8b0c6');
  return lvSvg(s, 'Metrónomo en ' + bpm + ' BPM');
}
function lvProgression(chords, title, sub) {
  let s = lvText(320, 54, title, 27, '#f7f3ea', 'middle', 880);
  const n = chords.length;
  const w = Math.min(128, (560 - (n - 1) * 34) / n);
  const total = n * w + (n - 1) * 34;
  let x = 320 - total / 2;
  chords.forEach((c, i) => {
    const on = i === 0;
    s += '<rect x="' + x + '" y="140" width="' + w + '" height="118" rx="20" fill="' + (on ? 'rgba(224,40,224,0.22)' : 'rgba(255,255,255,0.05)') +
      '" stroke="' + (on ? '#e028e0' : '#3b3550') + '" stroke-width="4"/>';
    s += lvText(x + w / 2, 202, c, w > 100 ? 40 : 31, '#f7f3ea', 'middle', 920);
    s += lvText(x + w / 2, 234, on ? 'tocando' : i === 1 ? 'prepárate' : 'luego', 15, on ? '#f0a6f0' : '#8d84a3');
    if (i < n - 1) s += lvText(x + w + 17, 212, '→', 28, '#8d84a3', 'middle', 900);
    x += w + 34;
  });
  s += '<path d="M520 300 q40 34 -12 48 L150 348 q-44 -14 -8 -48" stroke="#2dd4bf" stroke-width="7" fill="none" stroke-linecap="round"/>';
  s += '<path d="M128 288 l14 20 l-24 2 Z" fill="#2dd4bf"/>';
  s += lvText(320, 398, sub || 'La mano derecha no para: la izquierda alcanza.', 18, '#b8b0c6');
  return lvSvg(s, title);
}
function lvStrum(arrows, title, sub) {
  let s = lvText(320, 54, title, 27, '#f7f3ea', 'middle', 880);
  const n = arrows.length;
  const gap = Math.min(86, 540 / n);
  const startX = 320 - gap * (n - 1) / 2;
  arrows.forEach((a, i) => {
    const x = startX + i * gap;
    const down = a === '↓';
    s += '<circle cx="' + x + '" cy="190" r="34" fill="' + (down ? 'rgba(245,181,68,0.18)' : 'rgba(45,212,191,0.16)') +
      '" stroke="' + (down ? '#f5b544' : '#2dd4bf') + '" stroke-width="4"/>';
    s += lvText(x, 207, a, 42, down ? '#f5b544' : '#2dd4bf', 'middle', 920);
    s += lvText(x, 258, down ? 'abajo' : 'arriba', 15, '#b8b0c6');
  });
  s += '<path d="M150 320 q170 52 340 0" stroke="#8d84a3" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="3 14"/>';
  s += lvText(320, 398, sub || 'Abajo: de la gruesa a la fina. Arriba: de vuelta.', 18, '#b8b0c6');
  return lvSvg(s, title);
}
function lvDynamics() {
  let s = lvText(320, 54, 'Suave y fuerte: eso es dinámica', 27, '#f7f3ea', 'middle', 880);
  s += lvText(175, 120, 'verso suave', 20, '#2dd4bf', 'middle', 850);
  s += lvText(465, 120, 'coro fuerte', 20, '#e028e0', 'middle', 850);
  [0, 1, 2, 3].forEach(i => {
    s += '<rect x="' + (105 + i * 38) + '" y="' + (275 - (18 + i * 7)) + '" width="24" height="' + (18 + i * 7) + '" rx="6" fill="#2dd4bf"/>';
    s += '<rect x="' + (395 + i * 38) + '" y="' + (275 - (62 + i * 24)) + '" width="24" height="' + (62 + i * 24) + '" rx="6" fill="#e028e0"/>';
  });
  s += '<line x1="80" y1="285" x2="560" y2="285" stroke="#3b3550" stroke-width="6" stroke-linecap="round"/>';
  s += lvText(320, 350, 'Mismos acordes, distinta fuerza de la mano derecha.', 19, '#f7f3ea');
  s += lvText(320, 398, 'Así vive Smells Like Teen Spirit.', 18, '#b8b0c6');
  return lvSvg(s, 'Dinámica suave y fuerte');
}
function lvPalmMute() {
  let s = lvText(320, 52, 'Palm mute: mano junto al puente', 27, '#f7f3ea', 'middle', 880);
  s += '<rect x="430" y="130" width="90" height="190" rx="14" fill="#cfc9ba"/>';
  s += lvText(475, 352, 'puente', 18, '#b8b0c6');
  for (let k = 0; k < 6; k++) {
    const y = 152 + k * 29;
    s += '<line x1="80" y1="' + y + '" x2="560" y2="' + y + '" stroke="#e8e2d2" stroke-width="' + (5.4 - k * 0.65) + '"/>';
  }
  s += '<path d="M300 105 C385 88 455 132 462 205 C438 262 330 275 272 228 C232 196 242 120 300 105 Z" fill="#f2c49b"/>';
  s += '<path d="M272 228 C330 262 420 258 462 205 L462 245 C400 300 300 292 252 252 Z" fill="#e8b58c"/>';
  s += lvText(250, 92, 'borde de la mano, sin apretar', 18, '#f2c49b');
  [0, 1, 2, 3].forEach(i => {
    s += '<rect x="' + (105 + i * 42) + '" y="352" width="28" height="26" rx="7" fill="#2dd4bf"/>';
    s += '<rect x="' + (330 + i * 42) + '" y="326" width="28" height="52" rx="7" fill="#e028e0"/>';
  });
  s += lvText(168, 405, 'con mute: corto', 16, '#2dd4bf') + lvText(392, 405, 'abierto: suena', 16, '#f0a6f0');
  return lvSvg(s, 'Palm mute junto al puente');
}
function lvPenta(mode) {
  let s = lvText(320, 50, mode === 'silencio' ? 'El silencio también toca' : 'Tu mapa para improvisar rock', 27, '#f7f3ea', 'middle', 880);
  const x0 = 105, y0 = 92, w = 430, h = 238;
  s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + h + '" rx="12" fill="#6f4525"/>';
  for (let f = 0; f <= 4; f++) {
    const x = x0 + f * w / 4;
    s += '<line x1="' + x + '" y1="' + y0 + '" x2="' + x + '" y2="' + (y0 + h) + '" stroke="#d9d4c8" stroke-width="5"/>';
    if (f > 0) s += lvText(x - w / 8, y0 + h + 34, String(f + 11), 19, '#f7f3ea', 'middle', 850);
  }
  const box = [[0, 0], [3, 0], [0, 1], [2, 1], [0, 2], [2, 2], [0, 3], [2, 3], [0, 4], [3, 4], [0, 5], [3, 5]];
  for (let si = 0; si < 6; si++) {
    const y = y0 + (si + 0.5) * h / 6;
    s += '<text x="62" y="' + (y + 8) + '" font-size="23" font-weight="920" fill="#f7f3ea">' + STRING_NAMES[si] + '</text>';
    s += '<line x1="' + x0 + '" y1="' + y + '" x2="' + (x0 + w) + '" y2="' + y + '" stroke="#e8e2d2" stroke-width="' + (5.6 - si * 0.65) + '"/>';
  }
  box.forEach(([f, si], i) => {
    const cx = x0 + (f + 0.5) * w / 4;
    const cy = y0 + (si + 0.5) * h / 6;
    const root = (OPEN_MIDI[si] + 12 + f) % 12 === 4;
    const dim = mode === 'silencio' && i % 3 === 1;
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="17" fill="' + (dim ? 'rgba(23,20,31,0.65)' : root ? '#f5b544' : '#2dd4bf') +
      '" stroke="#fff" stroke-width="3"/>';
    if (dim) s += lvText(cx, cy + 7, '·', 26, '#8d84a3', 'middle', 920);
  });
  s += lvText(320, 398, mode === 'silencio'
    ? 'Toca, deja espacio, vuelve a tocar. No llenes todo.'
    : 'Amarillo es E, tu casa. Verde es el mapa seguro.', 18, '#b8b0c6');
  return lvSvg(s, 'Pentatónica menor en E');
}
function lvRoutine(active) {
  const parts = [['Afina', '2 min', '#2dd4bf'], ['Cambios', '5 min', '#f5b544'], ['Rasgueo', '5 min', '#7dd3fc'], ['Canción', '8 min', '#e028e0']];
  let s = lvText(320, 54, 'Tu rutina de 20 minutos', 27, '#f7f3ea', 'middle', 880);
  let x = 62;
  const widths = [78, 128, 128, 182];
  parts.forEach(([label, mins, color], i) => {
    const on = i === active;
    s += '<rect x="' + x + '" y="150" width="' + widths[i] + '" height="112" rx="18" fill="' + (on ? color : 'rgba(255,255,255,0.06)') +
      '" stroke="' + color + '" stroke-width="4"/>';
    s += lvText(x + widths[i] / 2, 198, label, 21, on ? '#1d1206' : '#f7f3ea', 'middle', 900);
    s += lvText(x + widths[i] / 2, 230, mins, 17, on ? '#1d1206' : '#b8b0c6');
    x += widths[i] + 12;
  });
  s += '<line x1="62" y1="310" x2="578" y2="310" stroke="#3b3550" stroke-width="8" stroke-linecap="round"/>';
  s += lvText(320, 360, 'Poco cada día le gana a mucho un solo día.', 19, '#f7f3ea');
  s += lvText(320, 398, 'Registra la sesión en Progreso y cuida tu racha.', 18, '#b8b0c6');
  return lvSvg(s, 'Rutina de práctica de 20 minutos');
}
function lvSpeed() {
  let s = lvText(320, 54, 'Sube la velocidad por escalones', 27, '#f7f3ea', 'middle', 880);
  [['50%', 130, 250], ['75%', 320, 185], ['100%', 510, 120]].forEach(([label, x, y], i) => {
    s += '<rect x="' + (x - 78) + '" y="' + y + '" width="156" height="74" rx="18" fill="' + (i === 0 ? '#e028e0' : 'rgba(255,255,255,0.06)') +
      '" stroke="' + (i === 0 ? '#e028e0' : '#3b3550') + '" stroke-width="4"/>';
    s += lvText(x, y + 49, label, 34, '#f7f3ea', 'middle', 920);
  });
  s += '<path d="M205 250 L245 225 M395 185 L435 160" stroke="#2dd4bf" stroke-width="8" stroke-linecap="round"/>';
  s += lvText(320, 378, 'Sube solo cuando el loop salga limpio dos veces.', 19, '#f7f3ea');
  return lvSvg(s, 'Velocidades del modo tocar');
}
function lvTimer(title, sub) {
  let s = lvText(320, 54, title, 27, '#f7f3ea', 'middle', 880);
  s += '<circle cx="320" cy="215" r="105" fill="rgba(255,255,255,0.04)" stroke="#f5b544" stroke-width="9"/>';
  s += '<line x1="320" y1="215" x2="320" y2="140" stroke="#f7f3ea" stroke-width="11" stroke-linecap="round"/>';
  s += '<line x1="320" y1="215" x2="382" y2="248" stroke="#2dd4bf" stroke-width="11" stroke-linecap="round"/>';
  s += '<circle cx="320" cy="215" r="15" fill="#f7f3ea"/>';
  s += '<rect x="288" y="82" width="64" height="24" rx="10" fill="#f5b544"/>';
  s += lvText(320, 378, sub, 19, '#b8b0c6');
  return lvSvg(s, title);
}
function lessonVisual(lesson, step) {
  const id = lesson.id;
  const chord = name => ({ svg: neckSVG(name, { compact: true }), cap: 'El acorde ' + name + ' en tu mástil. El número es el dedo.' });
  const V = (svg, cap) => ({ svg, cap });
  if (id === 1) return [
    V(lvStrings(-1), 'Primero el mapa: 6 cuerdas con nombre, de gruesa a fina.'),
    V(lvControls('selector'), 'El selector cambia qué pastilla escucha tus cuerdas.'),
    V(lvControls('volumen'), 'Volumen y tonos abiertos: así practicas con la app.'),
    V(lvControls('tremolo'), 'La palanca espera. Hoy tu mano derecha solo rasguea.')
  ][step];
  if (id === 2) return [
    V(lvPosture(), 'Espalda recta, guitarra en la pierna derecha, mástil arriba.'),
    V(lvPick('grip'), 'La púa se agarra así: solo asoma la puntita.'),
    V(lvPick('float'), 'La mano derecha flota sobre las pastillas.'),
    V(lvPick('strum'), 'Rasgueo hacia abajo, despacio y parejo.')
  ][step];
  if (id === 3) return [
    V(lvCable(), 'Cable de la guitarra a la PC. La app lo detecta sola.'),
    V(lvTuner(0, 'centro'), 'Toca solo la sexta cuerda al aire: debe marcar E.'),
    V(lvTuner(0, 'baja'), 'Baja: aprieta de a poco. Alta: afloja y vuelve a subir.'),
    V(lvStrings(-1, 'Afina las 6, una por una'), 'E, A, D, G, B, e. Siempre subiendo hacia la nota.')
  ][step];
  if (id === 4) return [
    V(lvMetronome(60), 'Metrónomo en 60: un toque por golpe.'),
    V(lvStrings(0, 'Una cuerda por golpe'), 'De la sexta a la primera y de vuelta, sin apuro.'),
    V(lvMetronome(80, 'Sube a 80 cuando salga parejo'), 'Tres rondas limpias y recién ahí subes.'),
    V(lvTuner(5, 'centro'), 'La app te confirma cada nota por el cable.')
  ][step];
  if (id === 5) return [chord('Em'), chord('Em'),
    V(lvTimer('Pon, levanta, vuelve a poner', '20 veces. La forma se aprende repitiendo.'), 'Tus dedos aprenden el camino de memoria.'),
    V(lvMetronome(70, 'Em al pulso, 70 BPM'), 'Un rasgueo por compás, sin correr.')][step];
  if (id === 6) return [chord('Am'), chord('Am'),
    V(lvProgression(['Em', 'Am', 'Em', 'Am'], 'Em y Am sin parar'), 'Un compás cada uno, con metrónomo en 60.'),
    V(lvTimer('Un minuto de cambios', 'Cuenta tus cambios y guarda tu primer récord.'), 'En Ritmo está el entrenador de cambios.')][step];
  if (id === 7) return [chord('E'), chord('A'),
    V(lvProgression(['Em', 'Am', 'E', 'A'], 'Cuatro acordes en rueda'), 'Un compás cada uno, sin detener la mano derecha.'),
    V(lvStrum(['↓', '↓', '↓', '↓'], 'La mano derecha nunca para'), 'Si un cambio sale sucio, sigues. La izquierda alcanza.')][step];
  if (id === 8) return [chord('D'), chord('G'),
    V(lvProgression(['G', 'D', 'G', 'Em'], 'G con D, G con Em'), 'Son los cambios de Knockin On Heaven Door.'),
    V(lvTimer('G a D por un minuto', 'Guarda tu récord en el entrenador.'), 'Cambios limpios valen más que cambios rápidos.')][step];
  if (id === 9) return [chord('C'), chord('Bm7'),
    V(lvProgression(['A', 'Bm7', 'D', 'A'], "What's Up? en loop"), 'Modo tocar al 50 por ciento para empezar.'),
    V(lvSpeed(), '50, luego 75, luego 100. Sin saltar escalones.')][step];
  if (id === 10) return [
    V(lvStrum(['↓', '↓', '↑', '↑', '↓', '↑'], 'El patrón que suena a canción'), 'Primero con cuerdas tapadas, metrónomo en 70.'),
    V(lvStrum(['↓', '↑', '↓', '↑'], 'La mano es un péndulo', 'Baja en los tiempos, sube entre tiempos.'), 'El movimiento nunca se detiene.'),
    V(lvProgression(['Em7', 'G', 'Dsus4', 'A7sus4'], 'Wonderwall con ese patrón'), 'Capo en el traste 2 si tienes. Sin capo, igual la forma.'),
    V(lvProgression(['Am', 'F', 'Dm', 'G'], 'Mr. Jones en loop'), 'F simplificado al principio, completo después.')][step];
  if (id === 11) return [chord('A5'),
    V(lvProgression(['F5', 'G5', 'A5'], 'La misma forma se mueve', 'Traste 1 es F5, traste 3 es G5, traste 5 es A5.'), 'Una forma, todo el mástil.'),
    V(lvProgression(['C5', 'G5', 'A5', 'F5'], 'All The Small Things'), 'Golpes cortos hacia abajo, parejos.'),
    V(lvDynamics(), 'Verso suave, coro fuerte. Eso es la canción.')][step];
  if (id === 12) return [
    V(lvPalmMute(), 'El borde de la mano toca las cuerdas junto al puente.'),
    V(lvPalmMute(), 'Con mute suena corto y percusivo.'),
    V(lvStrum(['↓', '↓', '↓', '↓'], '4 con mute, 4 abiertos', 'Al metrónomo, sin perder el pulso.'), 'El contraste es el efecto.'),
    V(lvDynamics(), 'Ese motor mueve Self Esteem y Teen Spirit.')][step];
  if (id === 13) return [
    V(lvPenta('mapa'), 'La caja de la pentatónica menor en E.'),
    V(lvPenta('mapa'), 'Sube y baja la caja, una nota por golpe.'),
    V(lvPenta('mapa'), 'Notas del mapa sobre un loop: no hay nota mala.'),
    V(lvPenta('silencio'), 'Deja espacios. El silencio también toca.')][step];
  return [V(lvRoutine(0), 'Dos minutos de afinación y a tocar.'),
    V(lvRoutine(1), 'Cinco minutos con tu par de acordes más débil.'),
    V(lvRoutine(2), 'Cinco minutos de rasgueo subiendo de a poco.'),
    V(lvRoutine(3), 'Ocho minutos de canción. Registra tu sesión.')][step];
}

const LESSON_CHORD = { 5: 'Em', 6: 'Am', 7: 'E', 8: 'G', 9: 'C', 11: 'A5' };
let currentLesson = 1;
let currentStep = 0;
function renderLecciones() {
  const lesson = DATA.lessons.find(l => l.id === currentLesson) || DATA.lessons[0];
  const stars = store.state.lessons[lesson.id] || 0;
  const totalSteps = lesson.steps.length;
  const onLast = currentStep >= totalSteps;
  const visual = lessonVisual(lesson, Math.min(currentStep, totalSteps - 1));
  let body;
  if (!onLast) {
    body =
      '<div class="lesson-body">' +
        '<div><div class="lesson-step-label">Paso ' + (currentStep + 1) + ' de ' + totalSteps + '</div>' +
        '<p class="lesson-step-text">' + esc(lesson.steps[currentStep]) + '</p></div>' +
        '<div class="lesson-visual">' + visual.svg +
          '<div class="visual-cap">' + esc(visual.cap) + '</div></div>' +
      '</div>' +
      '<div class="lesson-nav">' +
        '<button class="btn btn-ghost" id="stepBack" type="button" ' + (currentStep === 0 ? 'disabled' : '') + '>Anterior</button>' +
        '<div class="step-dots">' + lesson.steps.map((_, i) =>
          '<span class="' + (i === currentStep ? 'on' : i < currentStep ? 'done' : '') + '"></span>').join('') + '</div>' +
        '<button class="btn btn-big" id="stepNext" type="button">' +
          (currentStep === totalSteps - 1 ? 'Terminar lección' : 'Siguiente paso') + '</button>' +
      '</div>';
  } else {
    body =
      '<div class="lesson-body"><div>' +
        '<div class="lesson-step-label">Lección completa</div>' +
        '<p class="lesson-step-text">Bien ahí, Carlos. ¿Cómo te salió?</p>' +
        '<div class="stars-row" style="margin-top:22px">' +
          [1, 2, 3].map(n => '<button class="star-btn' + (n <= stars ? ' on' : '') + '" data-stars="' + n + '" type="button" aria-label="' + n + ' estrellas">★</button>').join('') +
          '<span style="color:var(--muted);font-size:15px;font-weight:650">1 estrella: lo intenté · 2: salió · 3: salió limpio</span>' +
        '</div></div>' +
        '<div class="lesson-visual">' + visual.svg +
          '<div class="visual-cap">' + esc(visual.cap) + '</div></div>' +
      '</div>' +
      '<div class="lesson-nav">' +
        '<button class="btn btn-ghost" id="stepBack" type="button">Repasar pasos</button>' +
        '<div class="step-dots">' + lesson.steps.map(() => '<span class="done"></span>').join('') + '</div>' +
        (lesson.id < DATA.lessons.length
          ? '<button class="btn btn-big" id="nextLesson" type="button">Siguiente lección</button>'
          : '<button class="btn btn-big" data-go="canciones" type="button">A tocar canciones</button>') +
      '</div>';
  }
  $('#screen').innerHTML =
    '<div class="lessons">' +
      '<div class="card lesson-list scroll-panel">' + DATA.lessons.map(l => {
        const st = store.state.lessons[l.id] || 0;
        return '<button class="lesson-item' + (l.id === lesson.id ? ' sel' : '') + (st ? ' done' : '') + '" data-lesson="' + l.id + '" type="button">' +
          '<span class="lesson-num">' + (st ? '✓' : l.id) + '</span>' +
          '<span><span class="li-title">' + esc(l.title) + '</span>' +
          '<span class="li-meta" style="display:block">' + l.minutes + ' min · ' + l.steps.length + ' pasos</span></span>' +
          (st ? '<span class="li-stars">' + '★'.repeat(st) + '</span>' : '') +
          '</button>';
      }).join('') + '</div>' +
      '<div class="card lesson-stage">' +
        '<div class="lesson-kicker"><span class="chip amber">Lección ' + lesson.id + ' de 14</span>' +
        '<span class="chip">' + lesson.minutes + ' minutos</span>' +
        (stars ? '<span class="chip teal">Ya la hiciste: ' + '★'.repeat(stars) + '</span>' : '') + '</div>' +
        '<h2>' + esc(lesson.title) + '</h2>' +
        '<p class="lesson-goal">' + esc(lesson.goal) + '</p>' +
        body +
      '</div>' +
    '</div>';
  $$('#screen [data-lesson]').forEach(btn => btn.addEventListener('click', () => {
    currentLesson = Number(btn.dataset.lesson);
    currentStep = 0;
    renderLecciones();
  }));
  const next = $('#stepNext');
  if (next) next.addEventListener('click', () => { currentStep++; renderLecciones(); });
  const back = $('#stepBack');
  if (back) back.addEventListener('click', () => { currentStep = Math.max(0, currentStep - 1); renderLecciones(); });
  const nl = $('#nextLesson');
  if (nl) nl.addEventListener('click', () => { currentLesson++; currentStep = 0; renderLecciones(); });
  $$('#screen [data-stars]').forEach(btn => btn.addEventListener('click', () => {
    store.state.lessons[lesson.id] = Number(btn.dataset.stars);
    store.touchDay(); store.save();
    renderHeadStats();
    renderLecciones();
    toast('Lección guardada con ' + btn.dataset.stars + ' estrella(s). Bien ahí, Carlos.');
  }));
  $$('#screen [data-go]').forEach(btn => btn.addEventListener('click', () => goScreen(btn.dataset.go)));
}

/* ============================================================
   ACORDES: galeria a la izquierda, dibujo enorme a la derecha
   ============================================================ */
let selectedChord = 'Em';
let showBookDiagram = false;
let chordCheck = null;
function renderAcordes() {
  const names = Object.keys(DATA.chords);
  const chord = DATA.chords[selectedChord];
  $('#screen').innerHTML =
    '<div class="chords">' +
      '<div class="card chord-gallery">' +
        '<h3>Elige un acorde</h3>' +
        '<p>Empieza por Em, Am, E, A, D y G. Los que terminan en 5 son power chords de rock.</p>' +
        '<div class="chord-grid scroll-panel">' + names.map(n =>
          '<button class="chord-pick' + (n === selectedChord ? ' sel' : '') + '" data-chord="' + esc(n) + '" type="button">' + esc(n) + '</button>').join('') +
        '</div>' +
      '</div>' +
      '<div class="card chord-stage">' +
        '<div class="chord-head">' +
          '<div class="chord-name">' + esc(selectedChord) + '</div>' +
          '<div class="chord-note">' + esc(chord && chord.note ? chord.note : 'Pon los dedos como dice el dibujo y rasguea hacia abajo.') + '</div>' +
          '<div class="chord-head-actions">' +
            '<button class="btn btn-small" id="playArpeggio" type="button">Escuchar cuerda por cuerda</button>' +
            '<button class="btn btn-small btn-magenta" id="playStrum" type="button">Escuchar rasgueo</button>' +
            '<button class="btn btn-small btn-ghost" id="checkChord" type="button">Revisar mi acorde</button>' +
            '<button class="btn btn-small btn-ghost" id="bookToggle" type="button">' + (showBookDiagram ? 'Ver el mástil real' : 'Ver diagrama de libro') + '</button>' +
            (showBookDiagram ? '' : neckViewToggleHTML()) +
          '</div>' +
        '</div>' +
        '<div class="chord-main">' +
          (showBookDiagram
            ? '<div class="book-diagram">' + bookDiagram(selectedChord) + '</div>'
            : '<div class="neck-wrap">' + neckSVG(selectedChord) + '</div>') +
          '<div class="finger-steps">' +
            '<h4>Así van tus dedos</h4>' +
            fingerSteps(selectedChord) +
            (chordCheck ? '<div class="chord-check-msg">' + esc(chordCheck.message) + '</div>' : '') +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  $$('#screen [data-chord]').forEach(btn => btn.addEventListener('click', () => {
    selectedChord = btn.dataset.chord;
    chordCheck = null;
    renderAcordes();
  }));
  $('#playArpeggio').addEventListener('click', () => AE.playChord(chordFreqs(selectedChord), true));
  $('#playStrum').addEventListener('click', () => AE.playChord(chordFreqs(selectedChord), false));
  $('#bookToggle').addEventListener('click', () => { showBookDiagram = !showBookDiagram; renderAcordes(); });
  bindNeckViewToggle(renderAcordes);
  $('#checkChord').addEventListener('click', () => {
    const c = DATA.chords[selectedChord];
    const expected = c.frets.map((fret, si) => fret < 0 ? null : { string: STRING_NAMES[si], midi: OPEN_MIDI[si] + fret }).filter(Boolean);
    chordCheck = {
      expected, index: 0,
      message: 'Pon el acorde ' + selectedChord + ' y toca solo la cuerda ' + expected[0].string + '. Te escucho por el cable.'
    };
    renderAcordes();
  });
}

/* ============================================================
   EXPLORAR EL MASTIL: el palo completo, nota por nota
   ============================================================ */
let pentaOn = true;
let targetMidi = null;
let targetHits = 0;
function exploreNeckSVG() {
  const uid = ++svgUid;
  const W = 1240, H = 430;
  const gutL = 92, neckX = gutL, neckW = W - gutL - 30;
  const neckY = 42, neckH = H - 128, rowH = neckH / 6;
  const x1 = fretX(12.6);
  const fx = f => neckX + (fretX(f) / x1) * neckW;
  const stringY = si => neckY + rowH * (si + 0.5);
  const pentaClasses = new Set([4, 7, 9, 11, 2]);
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="El mástil completo, del traste 0 al 12">';
  s += '<defs><linearGradient id="xwood' + uid + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#8a5a33"/><stop offset="0.5" stop-color="#6f4525"/><stop offset="1" stop-color="#59371d"/></linearGradient></defs>';
  s += '<text x="' + neckX + '" y="26" font-size="16" font-weight="700" fill="#b8b0c6">← clavijero</text>';
  s += '<text x="' + (neckX + neckW) + '" y="26" font-size="16" font-weight="700" fill="#b8b0c6" text-anchor="end">cuerpo →</text>';
  s += '<rect x="' + (neckX - 6) + '" y="' + (neckY - 8) + '" width="' + (neckW + 12) + '" height="' + (neckH + 16) + '" rx="13" fill="#7c5228"/>';
  s += '<rect x="' + neckX + '" y="' + neckY + '" width="' + neckW + '" height="' + neckH + '" rx="9" fill="url(#xwood' + uid + ')"/>';
  for (let f = 1; f <= 12; f++) {
    const cx = (fx(f - 1) + fx(f)) / 2;
    if ([3, 5, 7, 9].includes(f)) s += '<circle cx="' + cx + '" cy="' + (neckY + neckH / 2) + '" r="10" fill="rgba(247,243,234,0.8)"/>';
    if (f === 12) {
      s += '<circle cx="' + cx + '" cy="' + (neckY + neckH * 0.28) + '" r="10" fill="rgba(247,243,234,0.8)"/>' +
           '<circle cx="' + cx + '" cy="' + (neckY + neckH * 0.72) + '" r="10" fill="rgba(247,243,234,0.8)"/>';
    }
  }
  for (let f = 0; f <= 12; f++) {
    const x = fx(f);
    if (f === 0) s += '<rect x="' + (x - 5) + '" y="' + (neckY - 4) + '" width="11" height="' + (neckH + 8) + '" rx="3" fill="#f3ead8"/>';
    else s += '<rect x="' + (x - 2.4) + '" y="' + neckY + '" width="4.8" height="' + neckH + '" rx="2" fill="#d9d4c8"/>';
  }
  for (let f = 0; f <= 12; f++) {
    const cx = f === 0 ? fx(0) - 2 : (fx(f - 1) + fx(f)) / 2;
    s += '<text x="' + cx + '" y="' + (neckY + neckH + 38) + '" font-size="21" font-weight="850" fill="#f7f3ea" text-anchor="middle">' + (f === 0 ? '0' : f) + '</text>';
  }
  s += '<text x="' + (neckX + neckW / 2) + '" y="' + (H - 8) + '" font-size="16" font-weight="700" fill="#b8b0c6" text-anchor="middle">Traste 0 es la cuerda al aire, sin dedos. Toca cualquier nota para escucharla.</text>';
  const widths = [6, 5.1, 4.3, 3.3, 2.5, 1.8];
  for (let si = 0; si < 6; si++) {
    const y = stringY(si);
    s += '<text x="6" y="' + (y + 9) + '" font-size="26" font-weight="900" fill="#f7f3ea">' + STRING_NAMES[si] + '</text>';
    s += '<line x1="' + neckX + '" y1="' + y + '" x2="' + (neckX + neckW) + '" y2="' + y + '" stroke="#e8e2d2" stroke-width="' + widths[si] + '" stroke-linecap="round"/>';
  }
  for (let si = 0; si < 6; si++) {
    for (let f = 0; f <= 12; f++) {
      const midi = OPEN_MIDI[si] + f;
      const pc = ((midi % 12) + 12) % 12;
      const isPenta = pentaOn && pentaClasses.has(pc);
      const isRoot = pentaOn && pc === 4;
      const isTarget = targetMidi === midi;
      const cx = f === 0 ? fx(0) + 19 : (fx(f - 1) + fx(f)) / 2;
      const cy = stringY(si);
      const r = isTarget ? 20 : 16;
      const fill = isTarget ? '#e028e0' : isRoot ? '#f5b544' : isPenta ? 'rgba(45,212,191,0.92)' : 'rgba(23,20,31,0.55)';
      const textFill = isTarget ? '#ffffff' : (isRoot || isPenta) ? '#1d1206' : 'rgba(247,243,234,0.75)';
      s += '<g class="note-hit" data-midi="' + midi + '">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="rgba(255,255,255,0.55)" stroke-width="1.6"/>' +
        '<text x="' + cx + '" y="' + (cy + 6) + '" font-size="16" font-weight="880" fill="' + textFill + '" text-anchor="middle" pointer-events="none">' + NOTE_NAMES[pc] + '</text></g>';
    }
  }
  s += '</svg>';
  return s;
}
function renderMastil() {
  $('#screen').innerHTML =
    '<div class="explore">' +
      '<div class="card explore-card" style="flex:1;min-height:0">' +
        '<h2>El mástil completo, sin miedo</h2>' +
        '<p>Este es el palo largo de tu guitarra acostado, igual que lo ves al tocar. La cuerda gruesa E va arriba, la fina e va abajo. ' +
        'Cada círculo es una nota: tócala en pantalla para escucharla, o tócala en tu guitarra y la app te confirma por el cable.</p>' +
        '<div class="explore-neck">' + exploreNeckSVG() + '</div>' +
        '<div class="explore-actions">' +
          '<button class="btn btn-small ' + (pentaOn ? '' : 'btn-ghost') + '" id="pentaToggle" type="button">Mapa para improvisar rock: ' + (pentaOn ? 'encendido' : 'apagado') + '</button>' +
          '<button class="btn btn-small btn-magenta" id="newTarget" type="button">Dame una nota para buscar</button>' +
          '<span style="font-size:16px;font-weight:700;color:var(--muted)">' +
            (targetMidi ? 'Busca esta nota en tu guitarra: <b style="color:var(--text);font-size:20px">' + midiName(targetMidi) + '</b> · Aciertos: ' + targetHits
                        : 'Aciertos: ' + targetHits + (pentaOn ? ' · Amarillo es E, la nota casa. Verde es el mapa.' : '')) +
          '</span>' +
        '</div>' +
      '</div>' +
    '</div>';
  $('#pentaToggle').addEventListener('click', () => { pentaOn = !pentaOn; renderMastil(); });
  $('#newTarget').addEventListener('click', () => {
    const options = [];
    OPEN_MIDI.forEach(open => { for (let f = 0; f <= 5; f++) options.push(open + f); });
    targetMidi = options[Math.floor(Math.random() * options.length)];
    renderMastil();
    toast('Toca ' + midiName(targetMidi) + ' en tu guitarra. La app te escucha por el cable.');
  });
  $$('#screen [data-midi]').forEach(el => el.addEventListener('click', () => {
    AE.playTone(midiFreq(Number(el.dataset.midi)), 0, 1.6);
  }));
}

/* ============================================================
   CANCIONES: cuadricula contenida y ficha a pantalla completa
   ============================================================ */
const songFilters = { q: '', level: 'todos', status: 'todos' };
let selectedSongId = null;
const STATUS_LABELS = { 'en-cola': 'Quiero aprenderla', 'en-practica': 'En práctica', 'dominada': 'Dominada' };
function sortedSongs() {
  return [...store.state.songs].sort((a, b) =>
    (a.routeLevel - b.routeLevel) || (a.difficulty - b.difficulty) || a.title.localeCompare(b.title));
}
function levelChip(s) {
  const cls = s.routeLevel === 1 ? 'teal' : s.routeLevel === 2 ? 'amber' : 'magenta';
  const label = s.routeLevel === 1 ? 'Nivel 1 · empieza ya' : s.routeLevel === 2 ? 'Nivel 2 · con base' : 'Nivel 3 · meta';
  return '<span class="chip ' + cls + '">' + label + '</span>';
}
function renderCanciones() {
  if (selectedSongId) {
    const s = store.state.songs.find(x => x.id === selectedSongId);
    if (s) { renderSongDetail(s); return; }
    selectedSongId = null;
  }
  const songs = sortedSongs().filter(s =>
    (songFilters.level === 'todos' || s.routeLevel === Number(songFilters.level)) &&
    (songFilters.status === 'todos' || s.status === songFilters.status) &&
    (!songFilters.q || (s.title + ' ' + s.artist).toLowerCase().includes(songFilters.q.toLowerCase())));
  $('#screen').innerHTML =
    '<div class="songs">' +
      '<div class="song-toolbar">' +
        '<input type="search" id="songSearch" placeholder="Buscar canción o artista" value="' + esc(songFilters.q) + '">' +
        '<div class="level-tabs" role="group" aria-label="Nivel">' +
          [['todos', 'Todas'], ['1', 'Nivel 1'], ['2', 'Nivel 2'], ['3', 'Nivel 3']].map(([v, l]) =>
            '<button class="level-tab' + (songFilters.level === v ? ' sel' : '') + '" data-level="' + v + '" type="button">' + l + '</button>').join('') +
        '</div>' +
        '<select id="songStatus" aria-label="Estado">' +
          '<option value="todos">Todos los estados</option>' +
          Object.entries(STATUS_LABELS).map(([v, l]) => '<option value="' + v + '"' + (songFilters.status === v ? ' selected' : '') + '>' + l + '</option>').join('') +
        '</select>' +
        '<button class="btn btn-small" id="addSong" type="button">Agregar canción</button>' +
        '<button class="btn btn-small btn-ghost" id="exportSongs" type="button">Exportar</button>' +
        '<label class="btn btn-small btn-ghost" style="cursor:pointer">Importar<input type="file" id="importSongs" accept="application/json" hidden></label>' +
        '<span class="song-count">' + songs.length + ' de ' + store.state.songs.length + ' canciones</span>' +
      '</div>' +
      '<div class="song-grid scroll-panel">' + (songs.length ? songs.map(s =>
        '<article class="card song-card" data-song="' + s.id + '">' +
          '<div class="sc-top">' + levelChip(s) +
            '<span class="chip">Dificultad ' + s.difficulty + '/5</span>' +
            (s.status !== 'en-cola' ? '<span class="chip amber">' + esc(STATUS_LABELS[s.status]) + '</span>' : '') +
          '</div>' +
          '<h3>' + esc(s.title) + '</h3>' +
          '<div class="sc-artist">' + esc(s.artist) + '</div>' +
          (s.chords && s.chords.length
            ? '<div class="sc-chords">' + esc(s.chords.join('  ·  ')) + '</div>'
            : '<div class="sc-queue">En cola: Jarvis te completa la ficha con acordes simplificados cuando llegues aquí.</div>') +
        '</article>').join('')
        : '<p style="color:var(--muted);font-size:17px;padding:20px">Ninguna canción calza con ese filtro. Prueba con otro nivel o limpia la búsqueda.</p>') +
      '</div>' +
    '</div>';
  $('#songSearch').addEventListener('input', e => {
    songFilters.q = e.target.value;
    renderCanciones();
    const el = $('#songSearch');
    el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  });
  $$('#screen [data-level]').forEach(btn => btn.addEventListener('click', () => {
    songFilters.level = btn.dataset.level;
    renderCanciones();
  }));
  $('#songStatus').addEventListener('change', e => { songFilters.status = e.target.value; renderCanciones(); });
  $('#addSong').addEventListener('click', () => openSongEditor(null));
  $('#exportSongs').addEventListener('click', exportSongs);
  $('#importSongs').addEventListener('change', importSongs);
  $$('#screen [data-song]').forEach(card => card.addEventListener('click', () => {
    selectedSongId = Number(card.dataset.song);
    renderCanciones();
  }));
}
function renderSongDetail(s) {
  const hasSheet = s.sections && s.sections.length;
  $('#screen').innerHTML =
    '<div class="card song-detail">' +
      '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
        '<button class="btn btn-small btn-ghost" id="backSongs" type="button">← Todas las canciones</button>' +
        levelChip(s) +
        '<span class="chip">Dificultad ' + s.difficulty + '/5</span>' +
        '<span class="chip">' + esc(STATUS_LABELS[s.status] || s.status) + '</span>' +
        '<span class="chip">Versión ' + esc(s.version || 'simplificada') + '</span>' +
      '</div>' +
      '<h2>' + esc(s.title) + '</h2>' +
      '<div class="sd-artist">' + esc(s.artist) + ' · ' + s.bpm + ' BPM' +
        (s.capo ? ' · Capo en el traste ' + s.capo : '') +
        (s.musicalKey ? ' · Tonalidad ' + esc(s.musicalKey) : '') +
        ' · Afinación ' + esc(s.tuning || 'E A D G B e') + '</div>' +
      '<div class="sd-grid">' +
        '<div>' +
          (hasSheet
            ? s.sections.map(sec =>
                '<div class="sd-section-label">' + esc(sec.name) + ': así va el loop</div>' +
                '<div class="sd-prog">' + sec.chords.map((c, i) =>
                  '<div class="prog-chord">' + esc(c) + '</div>' +
                  (i < sec.chords.length - 1 ? '<span class="prog-arrow">→</span>' : '<span class="prog-arrow">↺</span>')
                ).join('') + '</div>').join('')
            : '<div class="sd-section-label">Ficha en camino</div>' +
              '<p class="sd-text">Esta canción está en tu cola. Cuando llegues a su nivel, Jarvis te completa la ficha con acordes simplificados y modo tocar.</p>') +
          (s.strumming ? '<div class="sd-section-label">Rasgueo</div><p class="sd-text">' + esc(s.strumming) + '</p>' : '') +
          (s.jarvisNotes ? '<div class="sd-section-label">Nota de Jarvis</div><p class="sd-text">' + esc(s.jarvisNotes) + '</p>' : '') +
          (s.notes ? '<p class="sd-text" style="margin-top:12px;color:var(--muted)">' + esc(s.notes) + '</p>' : '') +
        '</div>' +
        '<div class="sd-side">' +
          (hasSheet ? '<button class="btn btn-big btn-magenta" id="playSong" type="button">' + ICONS.play + ' Modo tocar</button>' : '') +
          (s.chords && s.chords.length
            ? '<button class="btn btn-ghost" id="seeChords" type="button">Ver los acordes en el mástil</button>' : '') +
          (s.spotifyUrl ? '<a class="btn btn-ghost" href="' + esc(s.spotifyUrl) + '" target="_blank" rel="noreferrer">Escuchar en Spotify</a>' : '') +
          '<select id="detailStatus" class="plain-select" aria-label="Estado">' +
            Object.entries(STATUS_LABELS).map(([v, l]) => '<option value="' + v + '"' + (s.status === v ? ' selected' : '') + '>' + l + '</option>').join('') +
          '</select>' +
          '<div class="sd-row">' +
            '<button class="btn btn-small btn-ghost" id="editSong" type="button">Editar</button>' +
            '<button class="btn btn-small btn-ghost" id="dupSong" type="button">Duplicar</button>' +
            '<button class="btn btn-small btn-ghost" id="delSong" type="button">Borrar</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  $('#backSongs').addEventListener('click', () => { selectedSongId = null; renderCanciones(); });
  const play = $('#playSong');
  if (play) play.addEventListener('click', () => openPlayMode(s));
  const see = $('#seeChords');
  if (see) see.addEventListener('click', () => {
    if (s.chords && s.chords[0] && DATA.chords[s.chords[0]]) selectedChord = s.chords[0];
    goScreen('acordes');
  });
  $('#detailStatus').addEventListener('change', e => {
    s.status = e.target.value;
    if (s.status === 'dominada') s.progress = 100;
    store.touchDay(); store.save(); renderCanciones();
    toast('Estado guardado: ' + STATUS_LABELS[s.status] + '.');
  });
  $('#editSong').addEventListener('click', () => openSongEditor(s));
  $('#dupSong').addEventListener('click', () => {
    const copy = JSON.parse(JSON.stringify(s));
    copy.id = Math.max(0, ...store.state.songs.map(x => x.id)) + 1;
    copy.title = s.title + ' (copia)';
    store.state.songs.push(copy);
    selectedSongId = copy.id;
    store.save(); renderCanciones();
    toast('Canción duplicada. Edita la copia como quieras.');
  });
  $('#delSong').addEventListener('click', () => {
    if (!confirm('¿Borrar "' + s.title + '" de tu biblioteca?')) return;
    store.state.songs = store.state.songs.filter(x => x.id !== s.id);
    selectedSongId = null;
    store.save(); renderCanciones();
    toast('Canción borrada.');
  });
}
function sectionsToText(sections) {
  return (sections || []).map(sec => sec.name + ': ' + sec.chords.join(' ')).join('\n');
}
function textToSections(text) {
  return text.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
    const idx = line.indexOf(':');
    if (idx < 0) return { name: 'Sección', chords: line.split(/\s+/).filter(Boolean), barsPerChord: 1 };
    return { name: line.slice(0, idx).trim() || 'Sección', chords: line.slice(idx + 1).trim().split(/\s+/).filter(Boolean), barsPerChord: 1 };
  }).filter(sec => sec.chords.length);
}
function openSongEditor(song) {
  const s = song || { title: '', artist: '', bpm: 80, capo: 0, difficulty: 2, routeLevel: 1, status: 'en-cola', version: 'simplificada', musicalKey: '', tuning: 'E A D G B e', chords: [], sections: [], strumming: '', spotifyUrl: '', jarvisNotes: '', notes: '' };
  const overlay = $('#songEditor');
  overlay.innerHTML = '<div class="card editor-sheet"><h3>' + (song ? 'Editar canción' : 'Agregar canción') + '</h3>' +
    '<form id="songForm" style="display:flex;flex-direction:column;min-height:0">' +
    '<div class="form-grid scroll-panel">' +
    '<label>Título<input name="title" required value="' + esc(s.title) + '"></label>' +
    '<label>Artista<input name="artist" value="' + esc(s.artist) + '"></label>' +
    '<label>BPM<input name="bpm" type="number" min="30" max="240" value="' + s.bpm + '"></label>' +
    '<label>Capo (traste)<input name="capo" type="number" min="0" max="11" value="' + s.capo + '"></label>' +
    '<label>Dificultad 1 a 5<input name="difficulty" type="number" min="1" max="5" value="' + s.difficulty + '"></label>' +
    '<label>Nivel de ruta<select name="routeLevel">' + [1, 2, 3].map(n => '<option value="' + n + '"' + (s.routeLevel === n ? ' selected' : '') + '>Nivel ' + n + '</option>').join('') + '</select></label>' +
    '<label>Estado<select name="status">' + Object.entries(STATUS_LABELS).map(([v, l]) => '<option value="' + v + '"' + (s.status === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>' +
    '<label>Versión<select name="version"><option value="simplificada"' + (s.version === 'simplificada' ? ' selected' : '') + '>Simplificada</option><option value="original"' + (s.version === 'original' ? ' selected' : '') + '>Original</option></select></label>' +
    '<label>Tonalidad<input name="musicalKey" value="' + esc(s.musicalKey) + '"></label>' +
    '<label>Afinación<input name="tuning" value="' + esc(s.tuning) + '"></label>' +
    '<label class="wide">Acordes usados, separados por coma<input name="chords" value="' + esc((s.chords || []).join(', ')) + '" placeholder="Am, F, Dm, G"></label>' +
    '<label class="wide">Secciones, una por línea. Ejemplo: Verso: Am F Dm G<textarea name="sections" rows="3">' + esc(sectionsToText(s.sections)) + '</textarea></label>' +
    '<label class="wide">Patrón de rasgueo<input name="strumming" value="' + esc(s.strumming) + '"></label>' +
    '<label class="wide">Enlace de Spotify<input name="spotifyUrl" value="' + esc(s.spotifyUrl) + '"></label>' +
    '<label class="wide">Nota de Jarvis<textarea name="jarvisNotes" rows="2">' + esc(s.jarvisNotes) + '</textarea></label>' +
    '<label class="wide">Tus notas<textarea name="notes" rows="2">' + esc(s.notes) + '</textarea></label>' +
    '</div>' +
    '<div class="form-actions"><button class="btn" type="submit">Guardar canción</button>' +
    '<button class="btn btn-ghost" type="button" id="cancelEditor">Cancelar</button></div>' +
    '</form></div>';
  overlay.classList.remove('hidden');
  $('#cancelEditor').addEventListener('click', () => overlay.classList.add('hidden'));
  $('#songForm').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = {
      title: String(fd.get('title')).trim(),
      artist: String(fd.get('artist')).trim(),
      bpm: Number(fd.get('bpm')) || 80,
      capo: Number(fd.get('capo')) || 0,
      difficulty: Math.min(5, Math.max(1, Number(fd.get('difficulty')) || 2)),
      routeLevel: Number(fd.get('routeLevel')) || 1,
      status: String(fd.get('status')),
      version: String(fd.get('version')),
      musicalKey: String(fd.get('musicalKey')).trim(),
      tuning: String(fd.get('tuning')).trim() || 'E A D G B e',
      chords: String(fd.get('chords')).split(',').map(x => x.trim()).filter(Boolean),
      sections: textToSections(String(fd.get('sections'))),
      strumming: String(fd.get('strumming')).trim(),
      spotifyUrl: String(fd.get('spotifyUrl')).trim(),
      jarvisNotes: String(fd.get('jarvisNotes')).trim(),
      notes: String(fd.get('notes')).trim()
    };
    if (song) {
      Object.assign(song, data);
      selectedSongId = song.id;
    } else {
      data.id = Math.max(0, ...store.state.songs.map(x => x.id)) + 1;
      data.progress = 0;
      store.state.songs.push(data);
      selectedSongId = data.id;
    }
    store.save();
    overlay.classList.add('hidden');
    renderCanciones();
    toast('Canción guardada en tu biblioteca.');
  });
}
function exportSongs() {
  const blob = new Blob([JSON.stringify({ app: 'GuitarCoach de Carlos', exportado: new Date().toISOString(), songs: store.state.songs }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'biblioteca-guitarra-carlos.json';
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Biblioteca exportada. Guarda ese JSON como respaldo.');
}
function importSongs(e) {
  const file = e.target.files[0];
  if (!file) return;
  file.text().then(text => {
    const parsed = JSON.parse(text);
    const incoming = Array.isArray(parsed) ? parsed : parsed.songs;
    if (!Array.isArray(incoming)) throw new Error('formato');
    let nextId = Math.max(0, ...store.state.songs.map(x => x.id)) + 1;
    incoming.forEach(s => {
      if (!s || !s.title) return;
      store.state.songs.push(Object.assign({}, s, { id: nextId++ }));
    });
    store.save();
    renderCanciones();
    toast('Biblioteca importada: ahora tienes ' + store.state.songs.length + ' canciones.');
  }).catch(() => toast('Ese archivo no es un respaldo válido de la biblioteca.'));
}

/* ============================================================
   AFINADOR: nota enorme, aguja clara, cuerda por cuerda
   ============================================================ */
let tunerTarget = null;
const tunedStrings = new Set();
function renderAfinador() {
  $('#screen').innerHTML =
    '<div class="tuner">' +
      '<div class="card tuner-main">' +
        '<div style="font-size:13px;font-weight:850;letter-spacing:1.8px;text-transform:uppercase;color:var(--amber)">Toca una cuerda al aire, solo esa</div>' +
        '<div class="tuner-note" id="tunerNote">?</div>' +
        '<div class="tuner-msg" id="tunerMsg">Esperando señal. Conecta el cable y toca una cuerda.</div>' +
        '<div class="gauge">' +
          '<div class="gauge-track"></div><div class="gauge-center"></div>' +
          '<div class="gauge-needle" id="tunerNeedle" style="left:50%"></div>' +
          '<div class="gauge-labels"><span>Baja: aprieta la clavija</span><span>Centro: afinada</span><span>Alta: aflójala</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="card tuner-side">' +
        '<h3>Elige la cuerda</h3>' +
        '<p>De la gruesa a la fina. Toca el nombre y luego esa cuerda en tu guitarra. En Auto, la app adivina sola.</p>' +
        '<div class="string-list">' +
          OPEN_MIDI.map((midi, i) =>
            '<button class="string-pick' + (tunerTarget === midi ? ' sel' : '') + '" data-string="' + midi + '" type="button">' +
              '<span class="sp-note">' + STRING_NAMES[i] + '</span>' +
              '<span class="sp-desc">' + STRING_ORDINAL[i] + ' cuerda<small>' + STRING_DESC[i] + '</small></span>' +
              (tunedStrings.has(midi) ? '<span class="sp-check">✓</span>' : '') +
            '</button>').join('') +
          '<button class="string-pick' + (tunerTarget === null ? ' sel' : '') + '" data-string="auto" type="button">' +
            '<span class="sp-note" style="font-size:17px">Auto</span>' +
            '<span class="sp-desc">La app adivina<small>toca cualquier cuerda</small></span>' +
          '</button>' +
        '</div>' +
        '<p style="margin-top:auto;padding-top:16px">Regla de oro: afina siempre subiendo hacia la nota. Si te pasas, baja un poco y vuelve a subir.</p>' +
      '</div>' +
    '</div>';
  $$('#screen [data-string]').forEach(btn => btn.addEventListener('click', () => {
    tunerTarget = btn.dataset.string === 'auto' ? null : Number(btn.dataset.string);
    renderAfinador();
  }));
}
function updateTuner(freq, note) {
  const noteEl = $('#tunerNote');
  if (!noteEl) return;
  let cents = note.cents;
  let label = note.name;
  let octave = note.octave;
  let farMsg = null;
  if (tunerTarget !== null) {
    cents = Math.round(1200 * Math.log2(freq / midiFreq(tunerTarget)));
    label = NOTE_NAMES[((tunerTarget % 12) + 12) % 12];
    octave = Math.floor(tunerTarget / 12) - 1;
    if (Math.abs(cents) > 300) {
      farMsg = 'Suena ' + note.name + note.octave + ', lejos de ' + label + octave + '. Revisa que sea la cuerda correcta.';
    }
  }
  const clamped = Math.max(-50, Math.min(50, cents));
  const good = Math.abs(cents) <= 5;
  noteEl.innerHTML = esc(label) + '<small>' + octave + '</small>';
  noteEl.style.color = good ? 'var(--ok)' : 'var(--text)';
  const needle = $('#tunerNeedle');
  needle.style.left = (50 + clamped) + '%';
  needle.style.background = good ? 'var(--ok)' : '#ffffff';
  const msg = $('#tunerMsg');
  msg.classList.toggle('good', good);
  if (farMsg) msg.textContent = farMsg;
  else if (good) {
    msg.textContent = 'Afinada. Esa cuerda quedó perfecta.';
    const midi = tunerTarget !== null ? tunerTarget : note.midi;
    if (OPEN_MIDI.includes(midi) && !tunedStrings.has(midi)) {
      tunedStrings.add(midi);
      if (currentScreen === 'afinador') renderAfinador();
      if (tunedStrings.size === 6) toast('Las 6 cuerdas afinadas. A tocar, Carlos.');
    }
  } else if (cents < 0) {
    msg.textContent = 'Está baja. Aprieta la clavija de a poco y vuelve a tocar.';
  } else {
    msg.textContent = 'Está alta. Aflójala un poco y vuelve a subir hacia la nota.';
  }
}

/* ============================================================
   RITMO: metronomo, cambios y tempo en tres tarjetas
   ============================================================ */
const rhythm = { bpm: 80, timer: null, beat: 0, pattern: 'abajo-abajo-arriba' };
const PATTERNS = {
  'abajo': { label: 'Solo hacia abajo', arrows: ['↓', '↓', '↓', '↓'] },
  'abajo-abajo-arriba': { label: 'El clásico de fogata', arrows: ['↓', '↓', '↑', '↑', '↓', '↑'] },
  'rock': { label: 'Rock constante', arrows: ['↓', '↓', '↓', '↑', '↓', '↑'] },
  'power': { label: 'Power chords', arrows: ['↓', '↓', '↓', '↓', '↓', '↓', '↓', '↓'] }
};
const changeTrainer = { a: 'Em', b: 'Am', count: 0, endsAt: 0, timer: null };
const tempoTrainer = { bpm: 60, rounds: 0 };
function renderRitmo() {
  const chordOptions = sel => Object.keys(DATA.chords).map(n =>
    '<option value="' + esc(n) + '"' + (n === sel ? ' selected' : '') + '>' + esc(n) + '</option>').join('');
  $('#screen').innerHTML =
    '<div class="three-cols">' +
      '<div class="card tool-card">' +
        '<h3>Metrónomo y rasgueo</h3>' +
        '<p>El pulso que manda. Toca un rasgueo por golpe y no persigas el ritmo: síguelo.</p>' +
        '<div class="tool-big"><span id="bpmLabel">' + rhythm.bpm + '</span> <small>BPM</small></div>' +
        '<input type="range" id="bpmRange" min="40" max="180" value="' + rhythm.bpm + '" aria-label="Velocidad">' +
        '<div class="beat-dots" id="beatDots">' + '<span></span>'.repeat(4) + '</div>' +
        '<div class="tool-row"><select id="patternSelect" aria-label="Patrón de rasgueo">' +
          Object.entries(PATTERNS).map(([v, p]) => '<option value="' + v + '"' + (v === rhythm.pattern ? ' selected' : '') + '>' + p.label + '</option>').join('') +
        '</select></div>' +
        '<div class="strum-pattern">' + PATTERNS[rhythm.pattern].arrows.join('') + '</div>' +
        '<p style="margin-top:8px">↓ hacia abajo, de la gruesa a la fina. ↑ hacia arriba, de vuelta.</p>' +
        '<div class="tool-foot"><button class="btn btn-big" id="metroToggle" type="button">' +
          (rhythm.timer ? 'Parar metrónomo' : 'Arrancar metrónomo') + '</button></div>' +
      '</div>' +
      '<div class="card tool-card">' +
        '<h3>Cambios de acorde</h3>' +
        '<p>Un minuto cambiando entre dos acordes sin parar la mano derecha. Cuenta cada cambio con el botón o la tecla Espacio.</p>' +
        '<div class="tool-row"><select id="changeA" aria-label="Primer acorde">' + chordOptions(changeTrainer.a) + '</select>' +
        '<span style="font-size:20px;font-weight:800;color:var(--muted)">→</span>' +
        '<select id="changeB" aria-label="Segundo acorde">' + chordOptions(changeTrainer.b) + '</select></div>' +
        '<div class="tool-big" id="changeCount">' + changeTrainer.count + '</div>' +
        '<p id="changeStatus">Récord de este par: ' + (store.state.records['cambios-' + changeTrainer.a + '-' + changeTrainer.b] || 0) + ' cambios</p>' +
        '<div class="tool-foot">' +
          '<button class="btn btn-big" id="changeStart" type="button">Empezar 60 segundos</button>' +
          '<button class="btn btn-big btn-magenta" id="changeHit" type="button">¡Cambio! (+1)</button>' +
        '</div>' +
      '</div>' +
      '<div class="card tool-card">' +
        '<h3>Sube el tempo</h3>' +
        '<p>Toca tu patrón o tu loop al tempo actual. Cuando la ronda salga limpia, la app sube la velocidad sola.</p>' +
        '<div class="tool-big">' + tempoTrainer.bpm + ' <small>BPM</small></div>' +
        '<p>Rondas limpias seguidas: <b style="color:var(--text)">' + tempoTrainer.rounds + '</b><br>' +
        'Tu récord: <b style="color:var(--text)">' + (store.state.records['tempo-max'] || 0) + ' BPM</b></p>' +
        '<div class="tool-foot">' +
          '<button class="btn btn-big" id="tempoDone" type="button">Ronda limpia, sube</button>' +
          '<button class="btn btn-big btn-ghost" id="tempoFail" type="button">Se me cayó, baja 8</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  $('#bpmRange').addEventListener('input', e => {
    rhythm.bpm = Number(e.target.value);
    $('#bpmLabel').textContent = rhythm.bpm;
    if (rhythm.timer) { stopMetronome(); startMetronome(); }
  });
  $('#patternSelect').addEventListener('change', e => { rhythm.pattern = e.target.value; renderRitmo(); });
  $('#metroToggle').addEventListener('click', () => {
    if (rhythm.timer) stopMetronome(); else startMetronome();
    renderRitmo();
  });
  $('#changeA').addEventListener('change', e => { changeTrainer.a = e.target.value; renderRitmo(); });
  $('#changeB').addEventListener('change', e => { changeTrainer.b = e.target.value; renderRitmo(); });
  $('#changeStart').addEventListener('click', startChangeTrainer);
  $('#changeHit').addEventListener('click', hitChange);
  $('#tempoDone').addEventListener('click', () => {
    tempoTrainer.rounds++;
    tempoTrainer.bpm += 4;
    rhythm.bpm = tempoTrainer.bpm;
    if (tempoTrainer.bpm > (store.state.records['tempo-max'] || 0)) {
      store.state.records['tempo-max'] = tempoTrainer.bpm;
    }
    store.touchDay(); store.save();
    renderRitmo();
  });
  $('#tempoFail').addEventListener('click', () => {
    tempoTrainer.rounds = 0;
    tempoTrainer.bpm = Math.max(40, tempoTrainer.bpm - 8);
    rhythm.bpm = tempoTrainer.bpm;
    renderRitmo();
  });
}
function startMetronome() {
  stopMetronome();
  rhythm.beat = 0;
  const tick = () => {
    AE.click(rhythm.beat % 4 === 0);
    $$('#beatDots span').forEach((d, i) => d.classList.toggle('on', i === rhythm.beat % 4));
    rhythm.beat++;
  };
  tick();
  rhythm.timer = setInterval(tick, 60000 / rhythm.bpm);
}
function stopMetronome() {
  if (rhythm.timer) clearInterval(rhythm.timer);
  rhythm.timer = null;
}
function startChangeTrainer() {
  changeTrainer.count = 0;
  changeTrainer.endsAt = Date.now() + 60000;
  clearInterval(changeTrainer.timer);
  changeTrainer.timer = setInterval(() => {
    const left = Math.max(0, Math.ceil((changeTrainer.endsAt - Date.now()) / 1000));
    const el = $('#changeStatus');
    if (el) el.textContent = 'Quedan ' + left + ' segundos. Cambia entre ' + changeTrainer.a + ' y ' + changeTrainer.b + ' sin parar.';
    if (left <= 0) {
      clearInterval(changeTrainer.timer);
      changeTrainer.timer = null;
      const key = 'cambios-' + changeTrainer.a + '-' + changeTrainer.b;
      const record = store.state.records[key] || 0;
      if (changeTrainer.count > record) store.state.records[key] = changeTrainer.count;
      store.touchDay(); store.save();
      toast('Hiciste ' + changeTrainer.count + ' cambios. Récord del par: ' + Math.max(record, changeTrainer.count) + '.');
      if (currentScreen === 'ritmo') renderRitmo();
    }
  }, 250);
  renderRitmo();
  const el = $('#changeStatus');
  if (el) el.textContent = 'Quedan 60 segundos. Cambia entre ' + changeTrainer.a + ' y ' + changeTrainer.b + ' sin parar.';
}
function hitChange() {
  if (!changeTrainer.timer) { toast('Primero toca Empezar 60 segundos.'); return; }
  changeTrainer.count++;
  const el = $('#changeCount');
  if (el) el.textContent = changeTrainer.count;
}
document.addEventListener('keydown', e => {
  if (e.code === 'Space' && currentScreen === 'ritmo' && changeTrainer.timer) {
    e.preventDefault();
    hitChange();
  }
});

/* ============================================================
   PROGRESO
   ============================================================ */
function renderProgreso() {
  const done = Object.keys(store.state.lessons).length;
  const stars = Object.values(store.state.lessons).reduce((a, b) => a + b, 0);
  const mastered = store.state.songs.filter(s => s.status === 'dominada').length;
  const practicing = store.state.songs.filter(s => s.status === 'en-practica').length;
  const records = Object.entries(store.state.records);
  $('#screen').innerHTML =
    '<div class="progress-wrap">' +
      '<div class="stat-grid">' +
        '<div class="card stat-card"><b>' + done + '/14</b><span>Lecciones listas</span></div>' +
        '<div class="card stat-card"><b>' + stars + ' ★</b><span>Estrellas ganadas</span></div>' +
        '<div class="card stat-card"><b>' + store.streak() + '</b><span>Días de racha</span></div>' +
        '<div class="card stat-card"><b>' + store.state.minutes + '</b><span>Minutos practicados</span></div>' +
      '</div>' +
      '<div class="progress-cols">' +
        '<div class="card tool-card">' +
          '<h3>Registrar práctica</h3>' +
          '<p>Anota los minutos que practicaste hoy para cuidar tu racha. Veinte minutos diarios le ganan a tres horas el domingo.</p>' +
          '<div class="minutes-row"><input type="number" id="practiceMinutes" min="1" max="600" value="20" aria-label="Minutos">' +
          '<button class="btn" id="logPractice" type="button">Registrar</button></div>' +
          '<p style="margin-top:16px">Sesiones registradas: <b style="color:var(--text)">' + store.state.sessions + '</b></p>' +
        '</div>' +
        '<div class="card tool-card">' +
          '<h3>Tus récords</h3>' +
          (records.length
            ? records.map(([k, v]) => '<div class="record-line"><span>' + esc(k.replace('cambios-', 'Cambios ').replace('-', ' a ').replace('tempo-max', 'Tempo máximo')) + '</span><b>' + v + '</b></div>').join('')
            : '<p>Todavía sin récords. Pasa por Ritmo y deja el primero hoy.</p>') +
          '<p style="margin-top:16px">Canciones en práctica: <b style="color:var(--text)">' + practicing + '</b> · Dominadas: <b style="color:var(--text)">' + mastered + '</b> de ' + store.state.songs.length + '</p>' +
        '</div>' +
        '<div class="card tool-card">' +
          '<h3>Tu respaldo</h3>' +
          '<p>Tu progreso y tu biblioteca viven en la carpeta datos junto a la app, en tu disco G. Las actualizaciones nunca tocan esa carpeta.</p>' +
          '<p style="margin-top:12px">Desde Canciones puedes exportar la biblioteca en JSON cuando quieras un respaldo extra.</p>' +
          '<div class="tool-foot"><button class="btn btn-ghost" id="resetProgress" type="button">Reiniciar progreso del curso</button></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  $('#logPractice').addEventListener('click', () => {
    const minutes = Math.max(1, Number($('#practiceMinutes').value) || 0);
    store.state.minutes += minutes;
    store.state.sessions += 1;
    store.touchDay(); store.save();
    renderHeadStats();
    renderProgreso();
    toast('Registrados ' + minutes + ' minutos. Racha: ' + store.streak() + ' día(s).');
  });
  $('#resetProgress').addEventListener('click', () => {
    if (!confirm('¿Reiniciar lecciones, racha y minutos? Tu biblioteca de canciones no se toca.')) return;
    store.state.lessons = {};
    store.state.days = [];
    store.state.minutes = 0;
    store.state.sessions = 0;
    store.state.records = {};
    store.save();
    renderHeadStats();
    renderProgreso();
    toast('Progreso reiniciado. A empezar limpio, Carlos.');
  });
}

/* ============================================================
   MODO TOCAR: progresion arriba, acorde enorme, siguiente listo
   ============================================================ */
const play = { song: null, sectionIndex: 0, chordIndex: 0, timer: null, speed: 0.5, loop: false, countdown: 0 };
function openPlayMode(song) {
  play.song = song;
  play.sectionIndex = 0;
  play.chordIndex = 0;
  play.speed = 0.5;
  play.loop = false;
  renderPlay();
  $('#playOverlay').classList.remove('hidden');
}
function playSequence() {
  const sections = play.loop ? [play.song.sections[play.sectionIndex]] : play.song.sections;
  const seq = [];
  sections.forEach(sec => {
    const realIndex = play.song.sections.indexOf(sec);
    sec.chords.forEach((chord, i) => seq.push({ section: sec.name, sectionIndex: realIndex, indexInSection: i, sectionChords: sec.chords, chord }));
  });
  return seq;
}
function renderPlay() {
  const seq = playSequence();
  const pos = play.chordIndex % seq.length;
  const current = seq[pos];
  const next = seq[(pos + 1) % seq.length];
  const strip = current.sectionChords.map((chord, i) => {
    const cls = i === current.indexInSection ? 'now' : (next.sectionIndex === current.sectionIndex && i === next.indexInSection ? 'next' : '');
    const tag = cls === 'now' ? 'tocando' : cls === 'next' ? 'prepárate' : '&nbsp;';
    return '<div class="strip-chord ' + cls + '"><b>' + esc(chord) + '</b><small>' + tag + '</small></div>' +
      (i < current.sectionChords.length - 1 ? '<div class="strip-arrow">→</div>' : '<div class="strip-arrow" title="Y vuelve a empezar">↺</div>');
  }).join('');
  $('#playOverlay').innerHTML =
    '<div class="card play-sheet">' +
      '<div class="play-top">' +
        '<span class="pt-title">' + esc(play.song.title) + '</span>' +
        '<span class="pt-meta">' + esc(current.section) + ' · ' + Math.round(play.song.bpm * play.speed) + ' BPM · un acorde por compás de 4 golpes</span>' +
        '<span style="margin-left:auto"></span>' + neckViewToggleHTML() +
        '<button class="btn btn-small btn-ghost" id="playCloseTop" type="button">Salir</button>' +
      '</div>' +
      '<div class="play-strip" aria-label="Progresión de la sección">' + strip + '</div>' +
      '<div class="play-main">' +
        '<div class="play-now">' +
          '<div class="play-now-head"><span class="play-label">Ahora tocas</span>' +
          '<span class="play-chord-name">' + esc(current.chord) + '</span></div>' +
          '<div class="neck-wrap">' + neckSVG(current.chord, { compact: true }) + '</div>' +
        '</div>' +
        '<div class="play-next-card" id="playNextCard">' +
          '<div class="play-label next-label">Prepárate, sigue</div>' +
          '<div class="play-next-name">' + esc(next.chord) + '</div>' +
          '<div class="neck-wrap">' + neckSVG(next.chord, { compact: true }) + '</div>' +
          '<div class="play-next-hint">Ve poniendo los dedos en esta forma antes de que llegue el cambio.</div>' +
        '</div>' +
      '</div>' +
      '<div class="play-fingers">' +
        '<div class="finger-steps-row play-finger-row">' + fingerSteps(current.chord, true, 'finger') + '</div>' +
        '<div class="finger-steps-row play-meta-row">' + fingerSteps(current.chord, true, 'meta') + '</div>' +
      '</div>' +
      '<div class="beat-bar" id="playBeats">' + '<span></span>'.repeat(4) + '</div>' +
      '<div class="beat-label" id="playBeatLabel">' + (play.timer ? '' : 'Toca Tocar: cuenta de 4 golpes y arranca el primer acorde.') + '</div>' +
      '<div class="play-controls">' +
        '<button class="btn btn-big btn-magenta" id="playToggle" type="button">' + (play.timer ? ICONS.pause + ' Pausar' : ICONS.play + ' Tocar') + '</button>' +
        [0.5, 0.75, 1].map(v => '<button class="btn speed-btn' + (play.speed === v ? ' sel' : ' btn-ghost') + '" data-speed="' + v + '" type="button">' + Math.round(v * 100) + '%</button>').join('') +
        '<select id="playSection" aria-label="Sección">' + play.song.sections.map((sec, i) =>
          '<option value="' + i + '"' + (i === play.sectionIndex ? ' selected' : '') + '>' + esc(sec.name) + '</option>').join('') + '</select>' +
        '<button class="btn ' + (play.loop ? '' : 'btn-ghost') + '" id="playLoop" type="button">Repetir sección: ' + (play.loop ? 'sí' : 'no') + '</button>' +
      '</div>' +
    '</div>';
  const close = () => { stopPlay(false); $('#playOverlay').classList.add('hidden'); };
  $('#playCloseTop').addEventListener('click', close);
  bindNeckViewToggle(renderPlay);
  $('#playToggle').addEventListener('click', () => play.timer ? stopPlay() : startPlay());
  $$('#playOverlay [data-speed]').forEach(btn => btn.addEventListener('click', () => {
    play.speed = Number(btn.dataset.speed);
    if (play.timer) { stopPlay(false); startPlay(true); } else renderPlay();
  }));
  $('#playSection').addEventListener('change', e => {
    play.sectionIndex = Number(e.target.value);
    play.chordIndex = 0;
    if (play.timer) stopPlay(false);
    renderPlay();
  });
  $('#playLoop').addEventListener('click', () => {
    play.loop = !play.loop;
    play.chordIndex = 0;
    if (play.timer) stopPlay(false);
    renderPlay();
  });
}
function startPlay(skipCountdown) {
  const seqLength = playSequence().length;
  let beat = 0;
  let barBeat = -1;
  play.countdown = skipCountdown ? 0 : 4;
  const intervalMs = 60000 / (play.song.bpm * play.speed);
  const tick = () => {
    AE.click(beat % 4 === 0);
    if (play.countdown > 0) {
      const label = $('#playBeatLabel');
      if (label) label.textContent = 'Prepárate: ' + play.countdown;
      $$('#playBeats span').forEach((d, i) => d.classList.toggle('on', i < 4 - play.countdown + 1));
      play.countdown--;
    } else {
      barBeat++;
      if (barBeat > 0 && barBeat % 4 === 0) {
        play.chordIndex = (play.chordIndex + 1) % seqLength;
        renderPlay();
      }
      const beatInBar = barBeat % 4;
      $$('#playBeats span').forEach((d, i) => {
        d.classList.toggle('on', i <= beatInBar);
        d.classList.toggle('warn', beatInBar === 3 && i === 3);
      });
      const seq = playSequence();
      const next = seq[(play.chordIndex + 1) % seq.length];
      const label = $('#playBeatLabel');
      const card = $('#playNextCard');
      if (beatInBar === 3) {
        if (label) label.textContent = '¡Prepárate! En el próximo golpe cambias a ' + next.chord + '.';
        if (card) card.classList.add('warn');
      } else {
        if (label) label.textContent = 'Cambio a ' + next.chord + ' en ' + (4 - beatInBar) + ' golpes.';
        if (card) card.classList.remove('warn');
      }
    }
    beat++;
  };
  renderPlay();
  tick();
  play.timer = setInterval(tick, intervalMs);
  const btn = $('#playToggle');
  if (btn) btn.innerHTML = ICONS.pause + ' Pausar';
}
function stopPlay(rerender = true) {
  if (play.timer) clearInterval(play.timer);
  play.timer = null;
  if (rerender && !$('#playOverlay').classList.contains('hidden')) renderPlay();
}

/* ============================================================
   NAVEGACION: una tarea por pantalla
   ============================================================ */
const SCREENS = [
  { id: 'inicio', label: 'Inicio', title: 'Hola, Carlos', sub: 'Primero conoce tu guitarra. Toca cada parte del dibujo.', render: renderInicio },
  { id: 'lecciones', label: 'Lecciones', title: 'Tu ruta desde cero', sub: '14 lecciones cortas, un paso por vez. Sin prisa y sin saltos.', render: renderLecciones, badge: () => Object.keys(store.state.lessons).length + '/14' },
  { id: 'acordes', label: 'Acordes', title: 'Acordes dedo por dedo', sub: 'El dibujo es tu mástil acostado. El número dentro del círculo es el dedo.', render: renderAcordes },
  { id: 'mastil', label: 'El mástil', title: 'Explorar el mástil', sub: 'El palo largo completo, nota por nota, del traste 0 al 12.', render: renderMastil },
  { id: 'canciones', label: 'Canciones', title: 'Tus canciones', sub: 'Tu playlist ordenada de la más fácil a la meta. Toca una para abrirla.', render: renderCanciones, badge: () => String(store.state.songs.length) },
  { id: 'afinador', label: 'Afinador', title: 'Afina tu guitarra', sub: 'Una cuerda al aire por vez. Verde al centro es afinada.', render: renderAfinador },
  { id: 'ritmo', label: 'Ritmo', title: 'Ritmo y velocidad', sub: 'Metrónomo, cambios de acorde y tempo, en tres tarjetas.', render: renderRitmo },
  { id: 'progreso', label: 'Progreso', title: 'Tu progreso', sub: 'Lo que llevas, tu racha y tus récords.', render: renderProgreso }
];
let currentScreen = 'inicio';
function renderNav() {
  $('#mainNav').innerHTML = SCREENS.map(s =>
    '<button class="nav-btn' + (s.id === currentScreen ? ' active' : '') + '" data-screen="' + s.id + '" type="button">' +
    ICONS[s.id] + '<span>' + s.label + '</span>' +
    (s.badge ? '<span class="nav-badge">' + s.badge() + '</span>' : '') +
    '</button>').join('');
  $$('#mainNav [data-screen]').forEach(btn => btn.addEventListener('click', () => goScreen(btn.dataset.screen)));
}
function renderHeadStats() {
  const done = Object.keys(store.state.lessons).length;
  const stars = Object.values(store.state.lessons).reduce((a, b) => a + b, 0);
  $('#headStats').innerHTML =
    '<div class="head-stat"><b>' + done + '/14</b><span>Lecciones</span></div>' +
    '<div class="head-stat"><b>' + stars + ' ★</b><span>Estrellas</span></div>' +
    '<div class="head-stat"><b>' + store.streak() + '</b><span>Días de racha</span></div>';
  renderNav();
}
function goScreen(id) {
  const screen = SCREENS.find(s => s.id === id) || SCREENS[0];
  currentScreen = screen.id;
  stopPlay(false);
  $('#playOverlay').classList.add('hidden');
  $('#songEditor').classList.add('hidden');
  $('#screenTitle').textContent = screen.title;
  $('#screenSub').textContent = screen.sub;
  renderNav();
  screen.render();
}

/* ============================================================
   AUDIO: cable automatico, monitor y escucha
   ============================================================ */
function renderAudioHeader() {
  const select = $('#audioInput');
  const devices = AE.state.devices;
  const current = AE.state.selectedId;
  select.innerHTML = '';
  if (!devices.length) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = 'Esperando entradas... conecta el cable';
    select.appendChild(opt);
  }
  devices.forEach((d, i) => {
    const opt = document.createElement('option');
    opt.value = d.deviceId;
    const label = d.label || ('Entrada ' + (i + 1));
    opt.textContent = (AE.isCable(d) ? 'Cable guitarra: ' : '') + label;
    if (d.deviceId === current) opt.selected = true;
    select.appendChild(opt);
  });
  $('#toggleListenBtn').textContent = AE.state.paused ? 'Reanudar escucha' : 'Pausar escucha';
}
AE.onStatus((status, message, hint) => {
  const el = $('#audioStatus');
  el.textContent = message;
  el.className = 'audio-status ' + (status === 'cable-ready' || status === 'mic-ready' ? 'ok' : (status === 'permission' || status === 'busy' ? 'error' : 'waiting'));
  $('#audioHint').textContent = hint || '';
  renderAudioHeader();
});
$('#audioInput').addEventListener('change', e => {
  if (e.target.value) AE.selectManually(e.target.value);
});
$('#toggleListenBtn').addEventListener('click', () => AE.setPaused(!AE.state.paused));
$('#testInputBtn').addEventListener('click', async () => {
  toast('Probando entrada por 3 segundos: toca una cuerda.');
  const result = await AE.testInput();
  if (result.peak > 0.04) {
    toast('Entrada funcionando: ' + (result.label || 'audio') + (result.note ? ', nota detectada ' + result.note.name + result.note.octave : ', se escucha nivel'));
  } else if (result.status === 'permission') {
    toast('Windows tiene el micrófono bloqueado para esta app. Revisa Privacidad y seguridad, Micrófono.');
  } else {
    toast('No se escuchó señal. Sube el volumen de la guitarra y revisa que el cable esté bien conectado.');
  }
  renderAudioHeader();
});
setInterval(() => {
  $('#levelBar').style.width = Math.round((AE.state.level || 0) * 100) + '%';
}, 70);
renderAudioHeader();

let lastHitAt = 0;
AE.onPitch((freq, note) => {
  if (currentScreen === 'afinador') updateTuner(freq, note);
  const now = Date.now();
  if (now - lastHitAt < 900) return;
  if (currentScreen === 'mastil' && targetMidi !== null && note.midi === targetMidi && Math.abs(note.cents) <= 35) {
    lastHitAt = now;
    targetHits++;
    targetMidi = null;
    toast('¡Esa es! Nota correcta. Aciertos: ' + targetHits + '.');
    renderMastil();
    return;
  }
  if (currentScreen === 'acordes' && chordCheck && chordCheck.index < chordCheck.expected.length) {
    const expected = chordCheck.expected[chordCheck.index];
    if (note.midi === expected.midi && Math.abs(note.cents) <= 40) {
      lastHitAt = now;
      chordCheck.index++;
      if (chordCheck.index >= chordCheck.expected.length) {
        chordCheck.message = 'Acorde ' + selectedChord + ' completo y limpio, cuerda por cuerda. Así se toca.';
        toast('Acorde ' + selectedChord + ' revisado: todas las cuerdas suenan bien.');
        store.touchDay(); store.save();
      } else {
        const next = chordCheck.expected[chordCheck.index];
        chordCheck.message = 'Bien. Ahora toca solo la cuerda ' + next.string + '.';
      }
      renderAcordes();
    }
  }
});

/* Monitor: escuchar la guitarra por los speakers en tiempo real */
(function initMonitor() {
  const btn = $('#monitorBtn');
  const status = $('#monitorStatus');
  const cleanBtn = $('#toneCleanBtn');
  const rockBtn = $('#toneRockBtn');
  const volume = $('#monitorVolume');
  const output = $('#audioOutput');
  if (!btn || !AE.setMonitor) return;
  let on = false;
  async function fillOutputs() {
    const outs = await AE.listOutputs().catch(() => []);
    const current = output.value;
    output.innerHTML = '<option value="">Salida predeterminada de Windows</option>' +
      outs.filter(o => o.deviceId && o.deviceId !== 'default')
        .map(o => '<option value="' + esc(o.deviceId) + '">' + esc(o.label || 'Salida de audio') + '</option>').join('');
    output.value = current;
  }
  fillOutputs();
  if (navigator.mediaDevices) navigator.mediaDevices.addEventListener('devicechange', () => setTimeout(fillOutputs, 400));
  AE.onMonitor(info => {
    on = info.on;
    btn.textContent = on ? 'Dejar de escuchar' : 'Escuchar mi guitarra';
    btn.classList.toggle('on', on);
    cleanBtn.classList.toggle('active', info.tone === 'limpio');
    rockBtn.classList.toggle('active', info.tone === 'rock');
    status.textContent = on
      ? info.label + '. Toca una cuerda: suena al instante. Con speakers, volumen bajo.'
      : 'Apagado. Enciéndelo y te escuchas por tus speakers.';
  });
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    await AE.setMonitor(!on).catch(() => {});
    btn.disabled = false;
  });
  cleanBtn.addEventListener('click', () => AE.setMonitorTone('limpio'));
  rockBtn.addEventListener('click', () => AE.setMonitorTone('rock'));
  volume.addEventListener('input', () => AE.setMonitorVolume(Number(volume.value) / 100));
  output.addEventListener('change', () => AE.setOutput(output.value));
})();

/* Actualizacion desde GitHub con un toque */
(function initUpdate() {
  const btn = $('#updateBtn');
  const status = $('#updateStatus');
  if (!btn || !window.appUpdate) {
    if (status) status.textContent = '';
    if (btn) btn.classList.add('hidden');
    return;
  }
  window.appUpdate.check().then(r => {
    if (r.ok && r.available) {
      btn.textContent = 'Actualizar a v' + r.remote;
      btn.classList.add('ready');
      status.textContent = 'Hay una versión nueva. Tócala y listo, tu progreso no se toca.';
    } else if (r.ok) {
      status.textContent = 'Versión ' + r.local + '. Estás al día.';
    } else {
      status.textContent = 'Versión ' + r.local + '. Sin conexión para revisar.';
    }
  }).catch(() => { status.textContent = ''; });
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    status.textContent = 'Bajando la versión nueva desde GitHub...';
    const r = await window.appUpdate.apply().catch(e => ({ ok: false, error: e.message }));
    if (r.ok) {
      status.textContent = 'Actualizada a v' + r.version + '. Reiniciando...';
      setTimeout(() => window.appUpdate.restart(), 900);
    } else {
      btn.disabled = false;
      status.textContent = 'No se pudo actualizar: ' + r.error + '. Revisa tu conexión y toca otra vez.';
    }
  });
})();

/* ============================================================
   ARRANQUE: la primera pantalla ensena la guitarra.
   Las rutas con # sirven para verificar pantallas concretas.
   ============================================================ */
function applyHashRoute() {
  const hash = (location.hash || '').replace(/^#/, '');
  if (!hash) { goScreen('inicio'); return; }
  const [screen, arg, extra] = hash.split('/');
  if (extra === 'perspectiva' || extra === 'frente') setNeckView(extra);
  if (screen === 'acordes' && arg && DATA.chords[arg]) {
    selectedChord = arg;
    goScreen('acordes');
  } else if (screen === 'lecciones' && arg) {
    currentLesson = Math.min(14, Math.max(1, Number(arg) || 1));
    const lesson = DATA.lessons.find(l => l.id === currentLesson);
    currentStep = Math.min(lesson.steps.length - 1, Math.max(0, (Number(extra) || 1) - 1));
    goScreen('lecciones');
  } else if (screen === 'tocar' && arg) {
    goScreen('canciones');
    const song = store.state.songs.find(s => s.id === Number(arg));
    if (song && song.sections && song.sections.length) openPlayMode(song);
  } else if (SCREENS.some(s => s.id === screen)) {
    goScreen(screen);
  } else {
    goScreen('inicio');
  }
}
window.addEventListener('hashchange', applyHashRoute);
renderHeadStats();
applyHashRoute();
