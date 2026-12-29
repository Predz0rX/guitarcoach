'use strict';
const DATA = window.GUITAR_DATA;
const AE = window.AudioEngine;
const $ = sel => document.querySelector(sel);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const OPEN_MIDI = [40, 45, 50, 55, 59, 64]; // sexta a primera: E A D G B e
const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];
const midiFreq = m => 440 * Math.pow(2, (m - 69) / 12);
const midiName = m => NOTE_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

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
  toast.timer = setTimeout(() => el.classList.add('hidden'), 3400);
}

// ---------- Encabezado de audio automatico ----------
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
    const label = d.label || ('Entrada ' + (i + 1) + ' (permite el micrófono para ver el nombre)');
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

// ---------- Pestañas ----------
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t === tab));
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tab.dataset.tab));
  });
});
function goTab(name) {
  document.querySelector('.tab[data-tab="' + name + '"]').click();
}

// ---------- Ruta de lecciones ----------
function renderRuta() {
  const done = Object.keys(store.state.lessons).length;
  $('#tab-ruta').innerHTML =
    '<div class="stats">' +
    '<div class="stat"><b>' + done + ' de ' + DATA.lessons.length + '</b><span>Lecciones listas</span></div>' +
    '<div class="stat"><b>' + Object.values(store.state.lessons).reduce((a, b) => a + b, 0) + ' ★</b><span>Estrellas</span></div>' +
    '<div class="stat"><b>' + store.streak() + '</b><span>Días de racha</span></div>' +
    '<div class="stat"><b>' + store.state.minutes + '</b><span>Minutos practicados</span></div>' +
    '</div><div class="grid">' +
    DATA.lessons.map(lesson => {
      const stars = store.state.lessons[lesson.id] || 0;
      return '<article class="card"><div class="meta">Lección ' + lesson.id + ' · ' + lesson.minutes + ' min</div>' +
        '<h3>' + esc(lesson.title) + '</h3><p>' + esc(lesson.goal) + '</p>' +
        '<ol>' + lesson.steps.map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>' +
        '<div class="row"><span class="stars">' + '★'.repeat(stars) + '☆'.repeat(3 - stars) + '</span>' +
        [1, 2, 3].map(n => '<button class="btn small ghost" data-lesson="' + lesson.id + '" data-stars="' + n + '" type="button">' + n + ' ★</button>').join('') +
        '</div></article>';
    }).join('') + '</div>';
  document.querySelectorAll('[data-lesson]').forEach(btn => {
    btn.addEventListener('click', () => {
      store.state.lessons[btn.dataset.lesson] = Number(btn.dataset.stars);
      store.touchDay();
      store.save();
      renderRuta();
      toast('Lección guardada con ' + btn.dataset.stars + ' estrella(s). Bien ahí, Carlos.');
    });
  });
}

// ---------- Mastil visual ----------
let pentaOn = true;
let targetMidi = null;
let targetHits = 0;
function renderMastil() {
  const rows = [5, 4, 3, 2, 1, 0]; // primera cuerda arriba
  const pentaClasses = new Set([4, 7, 9, 11, 2]); // E G A B D
  let html = '<div class="card" style="margin-bottom:16px"><h3>Mástil visual</h3>' +
    '<p>Toca cualquier posición para escucharla. Con la pentatónica menor en E encendida ves tu mapa para improvisar sobre rock.</p>' +
    '<div class="row"><button class="btn small ' + (pentaOn ? 'magenta' : 'ghost') + '" id="pentaToggle" type="button">Pentatónica menor en E: ' + (pentaOn ? 'sí' : 'no') + '</button>' +
    '<button class="btn small" id="newTarget" type="button">Practicar con escucha: dame una nota</button>' +
    '<span id="targetLabel">' + (targetMidi ? 'Toca esta nota en tu guitarra: <b>' + midiName(targetMidi) + '</b> · Aciertos: ' + targetHits : 'Aciertos: ' + targetHits) + '</span></div></div>';
  html += '<div class="fretboard"><table><tr><th>Cuerda</th>' +
    Array.from({ length: 13 }, (_, f) => '<th>' + (f === 0 ? 'Al aire' : f) + '</th>').join('') + '</tr>';
  rows.forEach(si => {
    html += '<tr><th>' + STRING_NAMES[si] + '</th>';
    for (let fret = 0; fret <= 12; fret++) {
      const midi = OPEN_MIDI[si] + fret;
      const pc = ((midi % 12) + 12) % 12;
      const cls = [pentaOn && pentaClasses.has(pc) ? 'penta' : '', pentaOn && pc === 4 ? 'root' : '', targetMidi === midi ? 'target' : ''].join(' ');
      html += '<td><button type="button" class="' + cls + '" data-midi="' + midi + '">' + NOTE_NAMES[pc] + '</button></td>';
    }
    html += '</tr>';
  });
  html += '</table></div>';
  $('#tab-mastil').innerHTML = html;
  $('#pentaToggle').addEventListener('click', () => { pentaOn = !pentaOn; renderMastil(); });
  $('#newTarget').addEventListener('click', () => {
    const options = [];
    OPEN_MIDI.forEach(open => { for (let f = 0; f <= 5; f++) options.push(open + f); });
    targetMidi = options[Math.floor(Math.random() * options.length)];
    renderMastil();
    toast('Toca ' + midiName(targetMidi) + ' en tu guitarra. La app te escucha por el cable.');
  });
  document.querySelectorAll('#tab-mastil [data-midi]').forEach(btn => {
    btn.addEventListener('click', () => AE.playTone(midiFreq(Number(btn.dataset.midi)), 0, 1.6));
  });
}

// ---------- Acordes ----------
let selectedChord = 'Em';
let chordCheck = null;
function chordFreqs(name) {
  const chord = DATA.chords[name];
  if (!chord) return [];
  return chord.frets.map((fret, si) => fret < 0 ? null : midiFreq(OPEN_MIDI[si] + fret)).filter(Boolean);
}
function chordDiagram(name, mini) {
  const chord = DATA.chords[name];
  if (!chord) return '<p>Sin diagrama para ' + esc(name) + ' todavía. Pídeselo a Jarvis y te lo agrega.</p>';
  const maxFret = Math.max(4, ...chord.frets);
  let html = '<div class="chord-diagram' + (mini ? ' mini' : '') + '"><table><tr class="marks">' +
    chord.frets.map(f => '<td>' + (f < 0 ? 'X' : f === 0 ? 'O' : '') + '</td>').join('') + '</tr>';
  for (let fret = 1; fret <= maxFret; fret++) {
    html += '<tr>' + chord.frets.map((f, si) =>
      '<td>' + (f === fret ? '<span class="dot">' + (chord.fingers[si] || '') + '</span>' : '') + '</td>').join('') + '</tr>';
  }
  html += '<tr class="marks">' + STRING_NAMES.map(n => '<td>' + n + '</td>').join('') + '</tr></table></div>';
  if (chord.note && !mini) html += '<p>' + esc(chord.note) + '</p>';
  return html;
}

// Vista principal para Carlos: mastil horizontal como lo ve con la guitarra en
// las manos, mástil a la izquierda y cuerpo a la derecha. El diagrama de caja
// clasico queda como vista secundaria con el interruptor Mastil / Diagrama.
let chordViewMode = 'mastil';
try { chordViewMode = localStorage.getItem('chordViewMode') || 'mastil'; } catch (e) { /* sin almacenamiento, queda mastil */ }
function setChordViewMode(mode) {
  chordViewMode = mode;
  try { localStorage.setItem('chordViewMode', mode); } catch (e) { /* igual cambia en pantalla */ }
}
function fretboardChord(name, mini) {
  const chord = DATA.chords[name];
  if (!chord) return '<p>Sin diagrama para ' + esc(name) + ' todavía. Pídeselo a Jarvis y te lo agrega.</p>';
  const played = chord.frets.filter(f => f > 0);
  const hasOpen = chord.frets.some(f => f === 0);
  let startFret, endFret;
  if (hasOpen || Math.min(...played) <= 2) { startFret = 0; endFret = Math.max(3, Math.max(...played) + 1); }
  else { startFret = Math.min(...played) - 1; endFret = Math.max(...played) + 1; }
  const rootString = chord.frets.findIndex(f => f >= 0);
  let html = '<div class="fretboard-chord' + (mini ? ' mini' : '') + '">';
  html += '<div class="fb-head"><span class="fb-side">mástil</span><span class="fb-attack" title="Ataque: rasguea de la cuerda gruesa a la fina">&#8595; ataque</span><span class="fb-side">cuerpo</span></div>';
  html += '<table>';
  chord.frets.forEach((fret, si) => {
    html += '<tr><td class="fb-string">' + STRING_NAMES[si] + '</td>';
    html += '<td class="fb-mark">' + (fret < 0 ? '<span class="fb-x">X</span>' : fret === 0 ? '<span class="fb-open' + (si === rootString ? ' root' : '') + '">O</span>' : '') + '</td>';
    for (let f = Math.max(1, startFret); f <= endFret; f++) {
      const isDot = fret === f;
      const isRoot = isDot && si === rootString;
      html += '<td class="fb-cell' + (startFret === 0 && f === 1 ? ' nut' : '') + '">' +
        (isDot ? '<span class="dot' + (isRoot ? ' root' : '') + '">' + (chord.fingers[si] || '') + '</span>' : '') + '</td>';
    }
    html += '</tr>';
  });
  html += '<tr class="fb-frets"><td></td><td></td>';
  for (let f = Math.max(1, startFret); f <= endFret; f++) html += '<td>traste ' + f + '</td>';
  html += '</tr></table>';
  if (!mini) html += '<p class="fb-legend">Número dentro del punto: dedo que pisa. Punto amarillo: raíz del acorde. X: esa cuerda no suena. O: suena al aire.</p>';
  html += '</div>';
  return html;
}
function chordView(name, mini) {
  return chordViewMode === 'diagrama' ? chordDiagram(name, mini) : fretboardChord(name, mini);
}
function chordViewToggle() {
  return '<div class="view-toggle" role="group" aria-label="Vista del acorde">' +
    '<button class="btn small ' + (chordViewMode === 'mastil' ? '' : 'ghost') + '" data-chordview="mastil" type="button">Mástil</button>' +
    '<button class="btn small ' + (chordViewMode === 'diagrama' ? '' : 'ghost') + '" data-chordview="diagrama" type="button">Diagrama</button></div>';
}
function wireChordViewToggle(rerender) {
  document.querySelectorAll('[data-chordview]').forEach(btn => btn.addEventListener('click', () => {
    setChordViewMode(btn.dataset.chordview);
    rerender();
  }));
}
function renderAcordes() {
  const names = Object.keys(DATA.chords);
  $('#tab-acordes').innerHTML =
    '<div class="card"><h3>Acordes dedo por dedo</h3><p>El número dentro del punto es el dedo: 1 índice, 2 medio, 3 anular, 4 meñique. X no suena, O suena al aire.</p>' +
    '<div class="row">' + names.map(n =>
      '<button class="btn small ' + (n === selectedChord ? 'magenta' : 'ghost') + '" data-chord="' + esc(n) + '" type="button">' + esc(n) + '</button>').join('') + '</div>' +
    '<div class="row" style="align-items:flex-start;margin-top:18px"><div>' + chordViewToggle() + chordView(selectedChord) + '</div>' +
    '<div><h3 style="font-size:42px;margin:0">' + esc(selectedChord) + '</h3>' +
    '<div class="row" style="margin-top:12px">' +
    '<button class="btn" id="playArpeggio" type="button">Escuchar cuerda por cuerda</button>' +
    '<button class="btn magenta" id="playStrum" type="button">Escuchar rasgueo</button>' +
    '<button class="btn ghost" id="checkChord" type="button">Revisar mi acorde con escucha</button></div>' +
    '<p id="chordCheckLabel">' + (chordCheck ? chordCheck.message : 'La revisión te pide cada cuerda en orden y confirma con el cable si sonó la nota correcta.') + '</p>' +
    '</div></div></div>';
  wireChordViewToggle(renderAcordes);
  document.querySelectorAll('[data-chord]').forEach(btn => {
    btn.addEventListener('click', () => { selectedChord = btn.dataset.chord; chordCheck = null; renderAcordes(); });
  });
  $('#playArpeggio').addEventListener('click', () => AE.playChord(chordFreqs(selectedChord), true));
  $('#playStrum').addEventListener('click', () => AE.playChord(chordFreqs(selectedChord), false));
  $('#checkChord').addEventListener('click', () => {
    const chord = DATA.chords[selectedChord];
    const expected = chord.frets.map((fret, si) => fret < 0 ? null : { string: STRING_NAMES[si], midi: OPEN_MIDI[si] + fret }).filter(Boolean);
    chordCheck = { expected, index: 0, message: 'Toca la cuerda ' + expected[0].string + ' de tu ' + selectedChord + ', solo esa.' };
    renderAcordes();
  });
}

// ---------- Afinador ----------
let tunerTarget = null; // midi objetivo o null automatico
let lastPitch = null;
function renderAfinador() {
  $('#tab-afinador').innerHTML =
    '<div class="card" style="text-align:center"><h3>Afinador</h3>' +
    '<p id="tunerHint">Conecta el cable y toca una cuerda al aire, solo esa. La app detecta la entrada sola.</p>' +
    '<div class="big-note" id="tunerNote">--</div>' +
    '<div id="tunerCents" style="font-size:20px;color:var(--muted)">Esperando señal...</div>' +
    '<div class="cents-wrap"><div class="cents-center"></div><div class="cents-needle" id="tunerNeedle"></div></div>' +
    '<div class="string-btns">' +
    OPEN_MIDI.map((midi, i) => '<button class="btn ghost ' + (tunerTarget === midi ? 'active' : '') + '" data-string="' + midi + '" type="button">' + STRING_NAMES[i] + '</button>').join('') +
    '<button class="btn ghost ' + (tunerTarget === null ? 'active' : '') + '" data-string="auto" type="button" style="width:auto;border-radius:99px;padding:0 18px">Auto</button>' +
    '</div><p>Verde al centro es afinado. Si la aguja va a la izquierda, la cuerda está baja: aprieta la clavija de a poco. A la derecha está alta: aflójala y vuelve a subir.</p></div>';
  document.querySelectorAll('[data-string]').forEach(btn => {
    btn.addEventListener('click', () => {
      tunerTarget = btn.dataset.string === 'auto' ? null : Number(btn.dataset.string);
      renderAfinador();
    });
  });
}
function updateTuner(freq, note) {
  const noteEl = $('#tunerNote');
  if (!noteEl) return;
  let cents = note.cents;
  let label = note.name + note.octave;
  if (tunerTarget !== null) {
    const targetFreq = midiFreq(tunerTarget);
    cents = Math.round(1200 * Math.log2(freq / targetFreq));
    label = midiName(tunerTarget);
    if (Math.abs(cents) > 300) {
      $('#tunerCents').textContent = 'Suena ' + note.name + note.octave + ', lejos de ' + label + '. Revisa que sea la cuerda correcta.';
    }
  }
  const clamped = Math.max(-50, Math.min(50, cents));
  noteEl.textContent = label;
  noteEl.style.color = Math.abs(cents) <= 5 ? 'var(--ok)' : 'var(--text)';
  $('#tunerNeedle').style.left = 'calc(' + (50 + clamped) + '% - 5px)';
  $('#tunerNeedle').style.background = Math.abs(cents) <= 5 ? 'var(--ok)' : 'var(--accent2)';
  if (tunerTarget === null || Math.abs(cents) <= 300) {
    $('#tunerCents').textContent = Math.abs(cents) <= 5 ? 'Afinada. Esa cuerda quedó.' :
      (cents < 0 ? Math.abs(cents) + ' cents baja: aprieta la clavija de a poco.' : cents + ' cents alta: aflójala y vuelve a subir.');
  }
}

// ---------- Ritmo y entrenadores ----------
const rhythm = { bpm: 80, timer: null, beat: 0, pattern: 'abajo-abajo-arriba' };
const PATTERNS = {
  'abajo': ['↓', '↓', '↓', '↓'],
  'abajo-abajo-arriba': ['↓', '↓', '↑', '↑', '↓', '↑'],
  'rock': ['↓', '↓', '↓', '↑', '↓', '↑'],
  'power': ['↓', '↓', '↓', '↓', '↓', '↓', '↓', '↓']
};
const changeTrainer = { a: 'Em', b: 'Am', count: 0, endsAt: 0, timer: null };
const tempoTrainer = { bpm: 60, rounds: 0 };
function renderRitmo() {
  const chordOptions = Object.keys(DATA.chords).map(n => '<option value="' + esc(n) + '">' + esc(n) + '</option>').join('');
  $('#tab-ritmo').innerHTML =
    '<div class="grid">' +
    '<div class="card"><h3>Metrónomo y rasgueos</h3>' +
    '<p><b id="bpmLabel">' + rhythm.bpm + ' BPM</b></p>' +
    '<input type="range" id="bpmRange" min="40" max="180" value="' + rhythm.bpm + '">' +
    '<div class="beat-dots" id="beatDots">' + '<span></span>'.repeat(4) + '</div>' +
    '<div class="row"><select id="patternSelect">' +
    Object.keys(PATTERNS).map(p => '<option value="' + p + '" ' + (p === rhythm.pattern ? 'selected' : '') + '>' + p + '</option>').join('') +
    '</select><span style="font-size:26px">' + PATTERNS[rhythm.pattern].join(' ') + '</span></div>' +
    '<div class="row" style="margin-top:14px"><button class="btn" id="metroToggle" type="button">' + (rhythm.timer ? 'Parar metrónomo' : 'Arrancar metrónomo') + '</button></div></div>' +

    '<div class="card"><h3>Entrenador de cambios de acorde</h3>' +
    '<p>Un minuto cambiando entre dos acordes, un rasgueo por cambio. Cuenta con el botón o con la tecla <span class="kbd">Espacio</span>.</p>' +
    '<div class="row"><select id="changeA">' + chordOptions + '</select><span>a</span><select id="changeB">' + chordOptions + '</select></div>' +
    '<p style="font-size:44px;font-weight:900;margin:12px 0" id="changeCount">' + changeTrainer.count + '</p>' +
    '<p id="changeStatus">Récord de este par: ' + (store.state.records['cambios-' + changeTrainer.a + '-' + changeTrainer.b] || 0) + '</p>' +
    '<div class="row"><button class="btn" id="changeStart" type="button">Empezar 60 segundos</button>' +
    '<button class="btn magenta" id="changeHit" type="button">¡Cambio! (+1)</button></div></div>' +

    '<div class="card"><h3>Entrenador de tempo</h3>' +
    '<p>Toca tu patrón o tu loop al tempo actual. Cuando completes la ronda limpio, la app sube el tempo sola.</p>' +
    '<p style="font-size:44px;font-weight:900;margin:12px 0">' + tempoTrainer.bpm + ' BPM</p>' +
    '<p>Rondas limpias seguidas: ' + tempoTrainer.rounds + ' · Récord: ' + (store.state.records['tempo-max'] || 0) + ' BPM</p>' +
    '<div class="row"><button class="btn" id="tempoDone" type="button">Ronda limpia, sube el tempo</button>' +
    '<button class="btn ghost" id="tempoFail" type="button">Se me cayó, baja 8 BPM</button></div></div>' +
    '</div>';
  $('#changeA').value = changeTrainer.a;
  $('#changeB').value = changeTrainer.b;
  $('#bpmRange').addEventListener('input', e => {
    rhythm.bpm = Number(e.target.value);
    $('#bpmLabel').textContent = rhythm.bpm + ' BPM';
    if (rhythm.timer) { stopMetronome(); startMetronome(); }
  });
  $('#patternSelect').addEventListener('change', e => { rhythm.pattern = e.target.value; renderRitmo(); });
  $('#metroToggle').addEventListener('click', () => rhythm.timer ? (stopMetronome(), renderRitmo()) : (startMetronome(), renderRitmo()));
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
      store.save();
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
    const dots = document.querySelectorAll('#beatDots span');
    dots.forEach((d, i) => d.classList.toggle('on', i === rhythm.beat % 4));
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
      renderRitmo();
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
  if (e.code === 'Space' && $('#tab-ritmo').classList.contains('active') && changeTrainer.timer) {
    e.preventDefault();
    hitChange();
  }
});

// ---------- Canciones ----------
const songFilters = { q: '', level: 'todos', status: 'todos' };
let selectedSongId = null;
const STATUS_LABELS = { 'en-cola': 'Quiero aprenderla', 'en-practica': 'En práctica', 'dominada': 'Dominada' };
function sortedSongs() {
  return [...store.state.songs].sort((a, b) =>
    (a.routeLevel - b.routeLevel) || (a.difficulty - b.difficulty) || a.title.localeCompare(b.title));
}
function renderCanciones() {
  const songs = sortedSongs().filter(s =>
    (songFilters.level === 'todos' || s.routeLevel === Number(songFilters.level)) &&
    (songFilters.status === 'todos' || s.status === songFilters.status) &&
    (!songFilters.q || (s.title + ' ' + s.artist).toLowerCase().includes(songFilters.q.toLowerCase())));
  const selected = store.state.songs.find(s => s.id === selectedSongId);
  $('#tab-canciones').innerHTML =
    '<div class="filters">' +
    '<input type="search" id="songSearch" placeholder="Buscar canción o artista" value="' + esc(songFilters.q) + '">' +
    '<select id="songLevel"><option value="todos">Todos los niveles</option>' +
    [1, 2, 3].map(n => '<option value="' + n + '" ' + (songFilters.level === String(n) ? 'selected' : '') + '>Nivel ' + n + '</option>').join('') + '</select>' +
    '<select id="songStatus"><option value="todos">Todos los estados</option>' +
    Object.entries(STATUS_LABELS).map(([v, l]) => '<option value="' + v + '" ' + (songFilters.status === v ? 'selected' : '') + '>' + l + '</option>').join('') + '</select>' +
    '<button class="btn small" id="addSong" type="button">Agregar canción</button>' +
    '<button class="btn small ghost" id="exportSongs" type="button">Exportar biblioteca JSON</button>' +
    '<label class="btn small ghost" style="cursor:pointer">Importar JSON<input type="file" id="importSongs" accept="application/json" hidden></label>' +
    '<span style="color:var(--muted)">' + songs.length + ' de ' + store.state.songs.length + ' canciones</span></div>' +
    (selected ? songDetail(selected) : '') +
    '<div class="song-list">' + songs.map(s =>
      '<article class="card song-card" data-song="' + s.id + '">' +
      '<span class="badge l' + s.routeLevel + '">Nivel ' + s.routeLevel + '</span>' +
      '<span class="badge">Dificultad ' + s.difficulty + '/5</span>' +
      '<span class="badge">' + esc(STATUS_LABELS[s.status] || s.status) + '</span>' +
      '<h3>' + esc(s.title) + '</h3><p>' + esc(s.artist) + '</p>' +
      (s.chords && s.chords.length ? '<p><b>' + esc(s.chords.join(' · ')) + '</b>' + (s.capo ? ' · Capo traste ' + s.capo : '') + ' · ' + s.bpm + ' BPM</p>' : '<p>En cola: Jarvis te completa la ficha cuando llegues aquí.</p>') +
      '</article>').join('') + '</div>';
  $('#songSearch').addEventListener('input', e => { songFilters.q = e.target.value; renderCanciones(); const el = $('#songSearch'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); });
  $('#songLevel').addEventListener('change', e => { songFilters.level = e.target.value; renderCanciones(); });
  $('#songStatus').addEventListener('change', e => { songFilters.status = e.target.value; renderCanciones(); });
  $('#addSong').addEventListener('click', () => openSongEditor(null));
  $('#exportSongs').addEventListener('click', exportSongs);
  $('#importSongs').addEventListener('change', importSongs);
  document.querySelectorAll('[data-song]').forEach(card => {
    card.addEventListener('click', () => { selectedSongId = Number(card.dataset.song); renderCanciones(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  });
  bindSongDetail(selected);
}
function songDetail(s) {
  return '<div class="card" style="margin-bottom:16px;border-color:var(--accent)">' +
    '<span class="badge l' + s.routeLevel + '">Nivel ' + s.routeLevel + '</span><span class="badge">Dificultad ' + s.difficulty + '/5</span>' +
    '<span class="badge">' + esc(STATUS_LABELS[s.status] || s.status) + '</span><span class="badge">' + esc(s.version || 'simplificada') + '</span>' +
    '<h3 style="font-size:32px">' + esc(s.title) + '</h3><p>' + esc(s.artist) + ' · ' + s.bpm + ' BPM' +
    (s.capo ? ' · Capo en el traste ' + s.capo : '') + (s.musicalKey ? ' · Tonalidad ' + esc(s.musicalKey) : '') + ' · Afinación ' + esc(s.tuning || 'E A D G B e') + '</p>' +
    (s.chords && s.chords.length ? '<div class="row" style="align-items:flex-start">' + s.chords.map(c =>
      '<div style="text-align:center"><b>' + esc(c) + '</b><br>' + chordDiagram(c) + '</div>').join('') + '</div>' : '') +
    (s.sections && s.sections.length ? '<p>' + s.sections.map(sec => '<b>' + esc(sec.name) + ':</b> ' + esc(sec.chords.join(' · '))).join('<br>') + '</p>' : '') +
    (s.strumming ? '<p><b>Rasgueo:</b> ' + esc(s.strumming) + '</p>' : '') +
    (s.jarvisNotes ? '<p><b>Nota de Jarvis:</b> ' + esc(s.jarvisNotes) + '</p>' : '') +
    (s.notes ? '<p>' + esc(s.notes) + '</p>' : '') +
    '<div class="row">' +
    (s.sections && s.sections.length ? '<button class="btn magenta" id="playSong" type="button">Modo tocar</button>' : '') +
    (s.spotifyUrl ? '<a class="btn ghost" style="text-decoration:none" href="' + esc(s.spotifyUrl) + '" target="_blank" rel="noreferrer">Escuchar en Spotify</a>' : '') +
    '<select id="detailStatus">' + Object.entries(STATUS_LABELS).map(([v, l]) => '<option value="' + v + '" ' + (s.status === v ? 'selected' : '') + '>' + l + '</option>').join('') + '</select>' +
    '<button class="btn small ghost" id="editSong" type="button">Editar</button>' +
    '<button class="btn small ghost" id="dupSong" type="button">Duplicar</button>' +
    '<button class="btn small danger" id="delSong" type="button">Borrar</button>' +
    '<button class="btn small ghost" id="closeSong" type="button">Cerrar ficha</button>' +
    '</div></div>';
}
function bindSongDetail(s) {
  if (!s) return;
  const play = $('#playSong');
  if (play) play.addEventListener('click', () => openPlayMode(s));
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
  $('#closeSong').addEventListener('click', () => { selectedSongId = null; renderCanciones(); });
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
  overlay.innerHTML = '<div class="sheet"><h3 style="font-size:28px;margin-top:0">' + (song ? 'Editar canción' : 'Agregar canción') + '</h3>' +
    '<form id="songForm" class="form-grid">' +
    '<label>Título<input name="title" required value="' + esc(s.title) + '"></label>' +
    '<label>Artista<input name="artist" value="' + esc(s.artist) + '"></label>' +
    '<label>BPM<input name="bpm" type="number" min="30" max="240" value="' + s.bpm + '"></label>' +
    '<label>Capo (traste)<input name="capo" type="number" min="0" max="11" value="' + s.capo + '"></label>' +
    '<label>Dificultad 1 a 5<input name="difficulty" type="number" min="1" max="5" value="' + s.difficulty + '"></label>' +
    '<label>Nivel de ruta<select name="routeLevel">' + [1, 2, 3].map(n => '<option value="' + n + '" ' + (s.routeLevel === n ? 'selected' : '') + '>Nivel ' + n + '</option>').join('') + '</select></label>' +
    '<label>Estado<select name="status">' + Object.entries(STATUS_LABELS).map(([v, l]) => '<option value="' + v + '" ' + (s.status === v ? 'selected' : '') + '>' + l + '</option>').join('') + '</select></label>' +
    '<label>Versión<select name="version"><option value="simplificada" ' + (s.version === 'simplificada' ? 'selected' : '') + '>Simplificada</option><option value="original" ' + (s.version === 'original' ? 'selected' : '') + '>Original</option></select></label>' +
    '<label>Tonalidad<input name="musicalKey" value="' + esc(s.musicalKey) + '"></label>' +
    '<label>Afinación<input name="tuning" value="' + esc(s.tuning) + '"></label>' +
    '<label class="wide">Acordes usados, separados por coma<input name="chords" value="' + esc((s.chords || []).join(', ')) + '" placeholder="Am, F, Dm, G"></label>' +
    '<label class="wide">Secciones, una por línea. Ejemplo: Verso: Am F Dm G<textarea name="sections" rows="4">' + esc(sectionsToText(s.sections)) + '</textarea></label>' +
    '<label class="wide">Patrón de rasgueo<input name="strumming" value="' + esc(s.strumming) + '"></label>' +
    '<label class="wide">Enlace de Spotify<input name="spotifyUrl" value="' + esc(s.spotifyUrl) + '"></label>' +
    '<label class="wide">Nota de Jarvis<textarea name="jarvisNotes" rows="2">' + esc(s.jarvisNotes) + '</textarea></label>' +
    '<label class="wide">Tus notas<textarea name="notes" rows="2">' + esc(s.notes) + '</textarea></label>' +
    '<div class="row wide"><button class="btn" type="submit">Guardar canción</button>' +
    '<button class="btn ghost" type="button" id="cancelEditor">Cancelar</button></div>' +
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
  const blob = new Blob([JSON.stringify({ app: 'App de guitarra de Carlos', exportado: new Date().toISOString(), songs: store.state.songs }, null, 2)], { type: 'application/json' });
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
      const copy = Object.assign({}, s, { id: nextId++ });
      store.state.songs.push(copy);
    });
    store.save();
    renderCanciones();
    toast('Biblioteca importada: ahora tienes ' + store.state.songs.length + ' canciones.');
  }).catch(() => toast('Ese archivo no es un respaldo válido de la biblioteca.'));
}

// ---------- Modo tocar ----------
const play = { song: null, sectionIndex: 0, chordIndex: 0, timer: null, speed: 1, loop: false, countdown: 0 };
function openPlayMode(song) {
  play.song = song;
  play.sectionIndex = 0;
  play.chordIndex = 0;
  play.speed = 1;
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
    const tag = cls === 'now' ? '<small>tocando</small>' : cls === 'next' ? '<small>prepárate</small>' : '<small>&nbsp;</small>';
    return '<div class="strip-chord ' + cls + '"><b>' + esc(chord) + '</b>' + tag + '</div>' +
      (i < current.sectionChords.length - 1 ? '<div class="strip-arrow">&#8594;</div>' : '<div class="strip-arrow loop" title="Y vuelve a empezar">&#8635;</div>');
  }).join('');
  $('#playOverlay').innerHTML = '<div class="sheet play-sheet">' +
    '<div class="meta" style="text-align:center">' + esc(play.song.title) + ' · ' + esc(current.section) + ' · ' + Math.round(play.song.bpm * play.speed) + ' BPM</div>' +
    '<div class="play-strip" aria-label="Progresión de la sección">' + strip + '</div>' +
    '<div class="play-main">' +
      '<div class="play-now">' +
        '<div class="play-label">Ahora</div>' +
        '<div class="play-chord">' + esc(current.chord) + '</div>' +
        chordViewToggle() +
        '<div class="play-diagram">' + chordView(current.chord) + '</div>' +
      '</div>' +
      '<div class="play-next-card" id="playNextCard">' +
        '<div class="play-label next-label">Prepárate, sigue</div>' +
        '<div class="play-next-name">' + esc(next.chord) + '</div>' +
        '<div class="play-diagram mini-wrap">' + chordView(next.chord, true) + '</div>' +
        '<div class="play-next-hint">Ve poniendo los dedos en esta forma.</div>' +
      '</div>' +
    '</div>' +
    '<div class="beat-bar" id="playBeats">' + '<span></span>'.repeat(4) + '</div>' +
    '<div class="beat-label" id="playBeatLabel">' + (play.timer ? '' : 'Toca Tocar: cuenta de 4 golpes y arranca el primer acorde.') + '</div>' +
    '<div class="row" style="justify-content:center">' +
    '<button class="btn magenta" id="playToggle" type="button">' + (play.timer ? 'Pausar' : 'Tocar') + '</button>' +
    [0.5, 0.75, 1].map(v => '<button class="btn small ' + (play.speed === v ? '' : 'ghost') + '" data-speed="' + v + '" type="button">' + Math.round(v * 100) + '%</button>').join('') +
    '<select id="playSection">' + play.song.sections.map((sec, i) => '<option value="' + i + '" ' + (i === play.sectionIndex ? 'selected' : '') + '>' + esc(sec.name) + '</option>').join('') + '</select>' +
    '<button class="btn small ' + (play.loop ? '' : 'ghost') + '" id="playLoop" type="button">Loop sección: ' + (play.loop ? 'sí' : 'no') + '</button>' +
    '<button class="btn small ghost" id="playClose" type="button">Salir</button></div>' +
    '<p style="color:var(--muted);text-align:center">Un acorde por compás de 4 tiempos. La tira de arriba muestra toda la sección: el acorde encendido es el que tocas y el marcado prepárate es el que viene.</p></div>';
  wireChordViewToggle(renderPlay);
  $('#playToggle').addEventListener('click', () => play.timer ? stopPlay() : startPlay());
  document.querySelectorAll('[data-speed]').forEach(btn => btn.addEventListener('click', () => {
    play.speed = Number(btn.dataset.speed);
    if (play.timer) { stopPlay(false); startPlay(true); } else renderPlay();
  }));
  $('#playSection').addEventListener('change', e => {
    play.sectionIndex = Number(e.target.value);
    play.chordIndex = 0;
    renderPlay();
  });
  $('#playLoop').addEventListener('click', () => { play.loop = !play.loop; play.chordIndex = 0; renderPlay(); });
  $('#playClose').addEventListener('click', () => { stopPlay(false); $('#playOverlay').classList.add('hidden'); });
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
      const dots = document.querySelectorAll('#playBeats span');
      dots.forEach((d, i) => d.classList.toggle('on', i < 4 - play.countdown + 1));
      play.countdown--;
    } else {
      barBeat++;
      if (barBeat > 0 && barBeat % 4 === 0) {
        play.chordIndex = (play.chordIndex + 1) % seqLength;
        renderPlay();
      }
      const beatInBar = barBeat % 4;
      const dots = document.querySelectorAll('#playBeats span');
      dots.forEach((d, i) => {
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
  tick();
  play.timer = setInterval(tick, intervalMs);
  const btn = $('#playToggle');
  if (btn) btn.textContent = 'Pausar';
}
function stopPlay(rerender = true) {
  if (play.timer) clearInterval(play.timer);
  play.timer = null;
  if (rerender && !$('#playOverlay').classList.contains('hidden')) renderPlay();
}

// ---------- Progreso ----------
function renderProgreso() {
  const done = Object.keys(store.state.lessons).length;
  const stars = Object.values(store.state.lessons).reduce((a, b) => a + b, 0);
  const mastered = store.state.songs.filter(s => s.status === 'dominada').length;
  const practicing = store.state.songs.filter(s => s.status === 'en-practica').length;
  $('#tab-progreso').innerHTML =
    '<div class="stats">' +
    '<div class="stat"><b>' + done + '/' + DATA.lessons.length + '</b><span>Lecciones</span></div>' +
    '<div class="stat"><b>' + stars + ' ★</b><span>Estrellas</span></div>' +
    '<div class="stat"><b>' + store.streak() + '</b><span>Días de racha</span></div>' +
    '<div class="stat"><b>' + store.state.minutes + '</b><span>Minutos totales</span></div>' +
    '<div class="stat"><b>' + store.state.sessions + '</b><span>Sesiones</span></div>' +
    '<div class="stat"><b>' + mastered + '</b><span>Canciones dominadas</span></div>' +
    '<div class="stat"><b>' + practicing + '</b><span>En práctica</span></div>' +
    '<div class="stat"><b>' + store.state.songs.length + '</b><span>Canciones en biblioteca</span></div>' +
    '</div>' +
    '<div class="grid"><div class="card"><h3>Registrar práctica</h3>' +
    '<p>Anota los minutos que practicaste hoy para cuidar tu racha.</p>' +
    '<div class="row"><input type="number" id="practiceMinutes" min="1" max="600" value="20" style="width:110px">' +
    '<button class="btn" id="logPractice" type="button">Registrar minutos</button></div></div>' +
    '<div class="card"><h3>Récords</h3><p>' +
    (Object.keys(store.state.records).length
      ? Object.entries(store.state.records).map(([k, v]) => esc(k) + ': <b>' + v + '</b>').join('<br>')
      : 'Todavía sin récords. Pasa por Ritmo y deja el primero.') +
    '</p></div>' +
    '<div class="card"><h3>Respaldo</h3><p>Tu progreso y tu biblioteca viven en la carpeta datos junto a la app, en el disco G. Exporta la biblioteca en JSON desde Canciones cuando quieras un respaldo extra.</p>' +
    '<button class="btn ghost" id="resetProgress" type="button">Reiniciar progreso del curso</button></div></div>';
  $('#logPractice').addEventListener('click', () => {
    const minutes = Math.max(1, Number($('#practiceMinutes').value) || 0);
    store.state.minutes += minutes;
    store.state.sessions += 1;
    store.touchDay();
    store.save();
    renderProgreso();
    renderRuta();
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
    renderProgreso();
    renderRuta();
    toast('Progreso reiniciado. A empezar limpio, Carlos.');
  });
}

// ---------- Escucha: afinador, nota objetivo y revision de acorde ----------
let lastHitAt = 0;
AE.onPitch((freq, note) => {
  lastPitch = { freq, note, at: Date.now() };
  updateTuner(freq, note);
  const now = Date.now();
  if (now - lastHitAt < 900) return;
  if (targetMidi !== null && note.midi === targetMidi && Math.abs(note.cents) <= 35) {
    lastHitAt = now;
    targetHits++;
    targetMidi = null;
    toast('¡Esa es! Nota correcta. Aciertos: ' + targetHits + '.');
    renderMastil();
    return;
  }
  if (chordCheck && chordCheck.index < chordCheck.expected.length) {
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
        chordCheck.message = 'Bien. Ahora toca la cuerda ' + next.string + ', solo esa.';
      }
      renderAcordes();
    }
  }
});

// ---------- Monitor: escuchar la guitarra en tiempo real ----------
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
    btn.classList.toggle('magenta', on);
    cleanBtn.classList.toggle('ghost', info.tone !== 'limpio');
    rockBtn.classList.toggle('ghost', info.tone !== 'rock');
    status.textContent = on
      ? info.label + '. Toca una cuerda: debe sonar al instante por tu salida. Con speakers, volumen bajo para evitar feedback.'
      : 'Monitor apagado. Con audífonos suena mejor y sin feedback; con speakers, volumen bajo.';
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

// ---------- Actualizacion desde GitHub ----------
(function initUpdate() {
  const btn = $('#updateBtn');
  const status = $('#updateStatus');
  if (!btn || !window.appUpdate) {
    if (status) status.textContent = '';
    if (btn) btn.classList.add('hidden');
    return;
  }
  let available = null;
  const showLocal = v => { status.textContent = 'Versión ' + v + '. Estás al día.'; };
  window.appUpdate.check().then(r => {
    if (r.ok && r.available) {
      available = r.remote;
      btn.textContent = 'Actualizar a v' + r.remote;
      btn.classList.remove('ghost');
      btn.classList.add('magenta');
      status.textContent = 'Hay una versión nueva lista. Toca Actualizar y listo, tu progreso no se toca.';
    } else if (r.ok) {
      showLocal(r.local);
    } else {
      status.textContent = 'Versión ' + r.local + '. Sin conexión para revisar actualizaciones.';
    }
  }).catch(() => { status.textContent = ''; });
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    status.textContent = 'Bajando la versión nueva desde GitHub...';
    const r = await window.appUpdate.apply().catch(e => ({ ok: false, error: e.message }));
    if (r.ok) {
      status.textContent = 'Actualizada a v' + r.version + '. Reiniciando la app...';
      setTimeout(() => window.appUpdate.restart(), 900);
    } else {
      btn.disabled = false;
      status.textContent = 'No se pudo actualizar: ' + r.error + '. Revisa tu conexión y toca Actualizar otra vez.';
    }
  });
})();

// ---------- Arranque ----------
renderRuta();
renderMastil();
renderAcordes();
renderAfinador();
renderRitmo();
renderCanciones();
renderProgreso();
