// Motor de audio de la App de guitarra de Carlos.
// Requisito central de facilidad: las fuentes de audio se detectan y actualizan
// solas. Al abrir, al volver el foco a la ventana y ante cada devicechange se
// refresca la lista; si aparece el cable Rocksmith o Ubisoft se selecciona solo
// y se muestra "Cable detectado y listo"; si se desconecta, pasa con gracia a la
// entrada predeterminada o a un estado "conecta el cable", y al reconectarlo
// vuelve solo. El flujo normal es conectar y tocar, sin refrescar a mano.
(function () {
  'use strict';

  const CABLE_RE = /rocksmith|ubisoft|real\s*tone|guitar/i;
  const USB_RE = /usb/i;

  function isCable(device) {
    return !!device && CABLE_RE.test(device.label || '');
  }
  function isUsb(device) {
    return !!device && USB_RE.test(device.label || '');
  }
  // Prioridad: cable de guitarra, luego la ultima entrada elegida por Carlos,
  // luego una entrada USB, luego la predeterminada o la primera.
  function chooseDevice(devices, rememberedId) {
    const inputs = (devices || []).filter(d => d && d.kind === 'audioinput');
    if (!inputs.length) return null;
    const cable = inputs.find(isCable);
    if (cable) return cable;
    if (rememberedId) {
      const remembered = inputs.find(d => d.deviceId === rememberedId);
      if (remembered) return remembered;
    }
    return inputs.find(isUsb) || inputs.find(d => d.deviceId === 'default') || inputs[0];
  }

  function autoCorrelate(buffer, sampleRate) {
    let rms = 0;
    for (let i = 0; i < buffer.length; i++) rms += buffer[i] * buffer[i];
    rms = Math.sqrt(rms / buffer.length);
    if (rms < 0.008) return { freq: -1, rms };
    let r1 = 0, r2 = buffer.length - 1;
    const threshold = 0.2;
    for (let i = 0; i < buffer.length / 2; i++) if (Math.abs(buffer[i]) < threshold) { r1 = i; break; }
    for (let i = 1; i < buffer.length / 2; i++) if (Math.abs(buffer[buffer.length - i]) < threshold) { r2 = buffer.length - i; break; }
    const buf = buffer.slice(r1, r2);
    const correlations = new Array(buf.length).fill(0);
    for (let offset = 0; offset < buf.length; offset++) {
      for (let i = 0; i < buf.length - offset; i++) correlations[offset] += buf[i] * buf[i + offset];
    }
    let d = 0;
    while (d < correlations.length - 1 && correlations[d] > correlations[d + 1]) d++;
    let maxVal = -1, maxPos = -1;
    for (let i = d; i < correlations.length; i++) {
      if (correlations[i] > maxVal) { maxVal = correlations[i]; maxPos = i; }
    }
    if (maxPos <= 0) return { freq: -1, rms };
    let shift = maxPos;
    const x1 = correlations[shift - 1] || 0, x2 = correlations[shift], x3 = correlations[shift + 1] || 0;
    const a = (x1 + x3 - 2 * x2) / 2, b = (x3 - x1) / 2;
    if (a) shift = shift - b / (2 * a);
    const freq = sampleRate / shift;
    if (freq < 55 || freq > 1400) return { freq: -1, rms };
    return { freq, rms };
  }

  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  function freqToNote(freq) {
    const midi = Math.round(69 + 12 * Math.log2(freq / 440));
    const exact = 440 * Math.pow(2, (midi - 69) / 12);
    const cents = Math.round(1200 * Math.log2(freq / exact));
    return { midi, name: NOTE_NAMES[((midi % 12) + 12) % 12], octave: Math.floor(midi / 12) - 1, cents, exact };
  }

  const state = {
    stream: null,
    ctx: null,
    analyser: null,
    devices: [],
    selectedId: null,
    selectedLabel: '',
    status: 'waiting',
    paused: false,
    manualOverride: false,
    knownCableIds: new Set(),
    lastRefresh: 0,
    refreshing: false,
    pitchListeners: [],
    statusListeners: [],
    level: 0,
    testUntil: 0,
    testPeak: 0,
    testNote: null,
    sourceNode: null,
    outputs: [],
    monitor: { on: false, tone: 'limpio', volume: 0.6, outputId: '', nodes: null, listeners: [] }
  };

  function rememberedId() {
    try { return localStorage.getItem('entradaAudioId') || null; } catch (e) { return null; }
  }
  function remember(id) {
    try { if (id) localStorage.setItem('entradaAudioId', id); } catch (e) { /* sin almacenamiento */ }
  }

  function emitStatus(status, message, hint) {
    state.status = status;
    state.statusListeners.forEach(fn => { try { fn(status, message, hint, state); } catch (e) { /* oyente roto */ } });
  }

  function stopStream() {
    muteMonitor(true);
    if (state.sourceNode) { try { state.sourceNode.disconnect(); } catch (e) { /* ya desconectado */ } }
    state.sourceNode = null;
    if (state.stream) state.stream.getTracks().forEach(t => t.stop());
    state.stream = null;
    state.analyser = null;
    state.level = 0;
  }

  // ---------- Monitor en tiempo real: escuchar la guitarra por speakers ----------
  // Misma entrada y mismo stream que el afinador: la fuente se reparte al
  // analizador y al monitor, sin abrir la entrada dos veces. Camino corto:
  // ganancia, tono, volumen y un compresor limitador que protege oidos y
  // speakers. Contexto con latencyHint interactive para tocar sin retraso.
  function distortionCurve(amount) {
    const n = 1024;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      curve[i] = amount <= 0 ? x : Math.tanh(amount * x) / Math.tanh(amount);
    }
    return curve;
  }
  function ensureMonitorNodes() {
    if (!state.ctx) state.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const m = state.monitor;
    if (m.nodes) return m.nodes;
    const ctx = state.ctx;
    const input = ctx.createGain();
    const shaper = ctx.createWaveShaper();
    shaper.oversample = '2x';
    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass'; highpass.frequency.value = 70;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking'; presence.frequency.value = 2600; presence.Q.value = 0.9;
    const volume = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12; limiter.knee.value = 6; limiter.ratio.value = 12;
    limiter.attack.value = 0.002; limiter.release.value = 0.18;
    input.connect(shaper); shaper.connect(highpass); highpass.connect(lowpass);
    lowpass.connect(presence); presence.connect(volume); volume.connect(limiter);
    limiter.connect(ctx.destination);
    m.nodes = { input, shaper, highpass, lowpass, presence, volume, limiter };
    applyMonitorTone();
    volume.gain.value = 0;
    return m.nodes;
  }
  function applyMonitorTone() {
    const m = state.monitor;
    if (!m.nodes) return;
    const t = state.ctx.currentTime;
    if (m.tone === 'rock') {
      m.nodes.input.gain.setTargetAtTime(6, t, 0.02);
      m.nodes.shaper.curve = distortionCurve(3.2);
      m.nodes.lowpass.frequency.setTargetAtTime(3800, t, 0.02);
      m.nodes.presence.gain.setTargetAtTime(3, t, 0.02);
    } else {
      m.nodes.input.gain.setTargetAtTime(1.7, t, 0.02);
      m.nodes.shaper.curve = distortionCurve(0);
      m.nodes.lowpass.frequency.setTargetAtTime(6800, t, 0.02);
      m.nodes.presence.gain.setTargetAtTime(0, t, 0.02);
    }
  }
  function monitorTargetGain() {
    const m = state.monitor;
    return m.on && state.stream ? Math.pow(m.volume, 1.6) * 0.9 : 0;
  }
  function rampMonitor() {
    const m = state.monitor;
    if (!m.nodes || !state.ctx) return;
    m.nodes.volume.gain.setTargetAtTime(monitorTargetGain(), state.ctx.currentTime, 0.03);
  }
  function muteMonitor(instant) {
    const m = state.monitor;
    if (!m.nodes || !state.ctx) return;
    if (instant) m.nodes.volume.gain.setValueAtTime(0, state.ctx.currentTime);
    else rampMonitor();
  }
  function emitMonitor() {
    const m = state.monitor;
    const info = { on: m.on, tone: m.tone, volume: m.volume, outputId: m.outputId,
      label: m.on ? 'Escuchando tu guitarra: ' + (m.tone === 'rock' ? 'rock' : 'limpio') : 'Monitor apagado' };
    m.listeners.forEach(fn => { try { fn(info); } catch (e) { /* oyente roto */ } });
  }
  function connectMonitorSource() {
    if (!state.sourceNode) return;
    const nodes = ensureMonitorNodes();
    try { state.sourceNode.connect(nodes.input); } catch (e) { /* ya conectado */ }
    rampMonitor();
    emitMonitor();
  }

  async function enumerate() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return [];
    const all = await navigator.mediaDevices.enumerateDevices();
    state.devices = all.filter(d => d.kind === 'audioinput');
    state.outputs = all.filter(d => d.kind === 'audiooutput');
    return state.devices;
  }

  async function openStream(device) {
    const audio = {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false
    };
    if (device && device.deviceId && device.deviceId !== 'default') {
      audio.deviceId = { exact: device.deviceId };
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio });
    stopStream();
    state.stream = stream;
    if (!state.ctx) state.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    if (state.ctx.state === 'suspended') await state.ctx.resume();
    const source = state.ctx.createMediaStreamSource(stream);
    state.sourceNode = source;
    state.analyser = state.ctx.createAnalyser();
    state.analyser.fftSize = 4096;
    source.connect(state.analyser);
    connectMonitorSource();
    const track = stream.getAudioTracks()[0];
    const settings = track && track.getSettings ? track.getSettings() : {};
    state.selectedId = settings.deviceId || (device && device.deviceId) || 'default';
    state.selectedLabel = (track && track.label) || (device && device.label) || 'Entrada predeterminada';
    track.onended = () => { refresh('ended'); };
    return stream;
  }

  function announceReady() {
    const cable = CABLE_RE.test(state.selectedLabel || '');
    if (cable) {
      emitStatus('cable-ready', 'Cable detectado y listo', 'Tu guitarra entra por ' + state.selectedLabel + '. Toca una cuerda y mira el afinador.');
    } else {
      emitStatus('mic-ready', 'Entrada lista: ' + (state.selectedLabel || 'micrófono'), 'Si conectas el cable de Ubisoft, la app cambia sola a esa entrada.');
    }
  }

  async function refresh(reason) {
    if (state.paused || state.refreshing) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      emitStatus('error', 'Este entorno no permite escuchar audio', 'Abre la app de escritorio instalada en tu PC para usar el cable.');
      return;
    }
    const now = Date.now();
    if (reason === 'focus' && now - state.lastRefresh < 2000 && state.stream) return;
    state.lastRefresh = now;
    state.refreshing = true;
    try {
      let devices = await enumerate();
      const cableIdsNow = new Set(devices.filter(isCable).map(d => d.deviceId));
      const newCableAppeared = [...cableIdsNow].some(id => !state.knownCableIds.has(id));
      if (newCableAppeared) state.manualOverride = false;
      state.knownCableIds = cableIdsNow;

      const selectedGone = state.selectedId && devices.length &&
        !devices.some(d => d.deviceId === state.selectedId) && state.selectedId !== 'default';
      if (selectedGone) {
        stopStream();
        state.selectedId = null;
        state.selectedLabel = '';
      }

      let target = null;
      if (state.manualOverride && state.selectedId) {
        target = devices.find(d => d.deviceId === state.selectedId) || null;
      }
      if (!target) target = chooseDevice(devices, rememberedId());

      const alreadyOnTarget = state.stream && target &&
        (state.selectedId === target.deviceId ||
          (target.deviceId === 'default' && state.selectedId));
      if (alreadyOnTarget && !selectedGone) {
        await enumerate();
        announceReady();
        return;
      }

      try {
        await openStream(target);
      } catch (err) {
        // La entrada elegida puede estar ocupada o haber desaparecido: prueba la predeterminada.
        if (target && target.deviceId && target.deviceId !== 'default' &&
            (err.name === 'NotReadableError' || err.name === 'OverconstrainedError' || err.name === 'NotFoundError')) {
          await openStream(null);
        } else {
          throw err;
        }
      }
      devices = await enumerate();
      // Con permiso ya dado, los nombres aparecen: si el cable se revela ahora y
      // no es la entrada actual, cambia solo a el.
      const cable = devices.find(isCable);
      if (cable && cable.deviceId !== state.selectedId && !state.manualOverride) {
        state.knownCableIds.add(cable.deviceId);
        await openStream(cable);
        await enumerate();
      }
      if (!state.manualOverride) remember(state.selectedId);
      announceReady();
    } catch (err) {
      stopStream();
      if (err.name === 'NotAllowedError' || err.name === 'SecurityError') {
        emitStatus('permission', 'Windows tiene el micrófono bloqueado para esta app',
          'Ve a Configuración de Windows, Privacidad y seguridad, Micrófono: activa el acceso y el de aplicaciones de escritorio. Al volver aquí, la app lo detecta sola.');
      } else if (err.name === 'NotFoundError' || err.name === 'OverconstrainedError') {
        emitStatus('waiting', 'Conecta el cable de Ubisoft',
          'No se ve ninguna entrada de guitarra. Conecta el cable a un puerto USB y la app lo toma sola, sin refrescar nada.');
      } else if (err.name === 'NotReadableError') {
        emitStatus('busy', 'La entrada está ocupada por otra app',
          'Cierra el juego u otra app que esté usando el cable y la app vuelve a intentarlo sola al volver el foco.');
      } else {
        emitStatus('waiting', 'Conecta el cable de Ubisoft',
          'Esperando una entrada de audio. En cuanto conectes el cable, la app lo detecta sola.');
      }
    } finally {
      state.refreshing = false;
    }
  }

  function pitchLoop() {
    requestAnimationFrame(pitchLoop);
    if (!state.analyser || !state.ctx) return;
    const buffer = new Float32Array(state.analyser.fftSize);
    state.analyser.getFloatTimeDomainData(buffer);
    const { freq, rms } = autoCorrelate(buffer, state.ctx.sampleRate);
    state.level = Math.min(1, rms * 6);
    if (Date.now() < state.testUntil) {
      state.testPeak = Math.max(state.testPeak, state.level);
      if (freq > 0) state.testNote = freqToNote(freq);
    }
    if (freq > 0) {
      const note = freqToNote(freq);
      state.pitchListeners.forEach(fn => { try { fn(freq, note, rms); } catch (e) { /* oyente roto */ } });
    }
  }

  // Sintetizador simple para escuchar acordes y notas de referencia.
  let synthCtx = null;
  function playTone(freq, when, duration) {
    if (!synthCtx) synthCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (synthCtx.state === 'suspended') synthCtx.resume();
    const t = synthCtx.currentTime + (when || 0);
    const osc = synthCtx.createOscillator();
    const osc2 = synthCtx.createOscillator();
    const gain = synthCtx.createGain();
    const filter = synthCtx.createBiquadFilter();
    osc.type = 'triangle'; osc.frequency.value = freq;
    osc2.type = 'sawtooth'; osc2.frequency.value = freq;
    filter.type = 'lowpass'; filter.frequency.value = Math.min(4200, freq * 6);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.22, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + (duration || 1.6));
    const g2 = synthCtx.createGain(); g2.gain.value = 0.25;
    osc.connect(filter); osc2.connect(g2); g2.connect(filter);
    filter.connect(gain); gain.connect(synthCtx.destination);
    osc.start(t); osc2.start(t);
    osc.stop(t + (duration || 1.6) + 0.05); osc2.stop(t + (duration || 1.6) + 0.05);
  }

  const api = {
    state,
    isCable,
    chooseDevice,
    autoCorrelate,
    freqToNote,
    refresh,
    onPitch(fn) { state.pitchListeners.push(fn); },
    onStatus(fn) { state.statusListeners.push(fn); },
    async selectManually(deviceId) {
      state.manualOverride = true;
      state.paused = false;
      const device = state.devices.find(d => d.deviceId === deviceId) || { deviceId, label: '' };
      try {
        await openStream(device.deviceId === 'default' ? null : device);
        remember(state.selectedId);
        await enumerate();
        announceReady();
      } catch (err) {
        emitStatus('busy', 'No se pudo abrir esa entrada', 'Prueba otra entrada o reconecta el cable: la app sigue buscando sola.');
      }
    },
    async testInput() {
      state.paused = false;
      await refresh('test');
      state.testUntil = Date.now() + 3000;
      state.testPeak = 0;
      state.testNote = null;
      return new Promise(resolve => setTimeout(() => {
        resolve({ peak: state.testPeak, note: state.testNote, label: state.selectedLabel, status: state.status });
      }, 3100));
    },
    setPaused(paused) {
      state.paused = paused;
      if (paused) {
        stopStream();
        emitStatus('paused', 'Escucha en pausa', 'Toca Reanudar escucha cuando quieras volver a conectar y tocar.');
      } else {
        refresh('resume');
      }
    },
    onMonitor(fn) { state.monitor.listeners.push(fn); emitMonitor(); },
    async setMonitor(on) {
      state.monitor.on = !!on;
      if (on) {
        ensureMonitorNodes();
        if (state.ctx.state === 'suspended') await state.ctx.resume();
        if (!state.stream) await refresh('monitor');
        connectMonitorSource();
      }
      rampMonitor();
      emitMonitor();
      return state.monitor.on;
    },
    setMonitorTone(tone) {
      state.monitor.tone = tone === 'rock' ? 'rock' : 'limpio';
      ensureMonitorNodes();
      applyMonitorTone();
      emitMonitor();
    },
    setMonitorVolume(v) {
      state.monitor.volume = Math.max(0, Math.min(1, Number(v) || 0));
      rampMonitor();
      emitMonitor();
    },
    async listOutputs() {
      await enumerate();
      return state.outputs;
    },
    async setOutput(deviceId) {
      state.monitor.outputId = deviceId || '';
      ensureMonitorNodes();
      if (state.ctx.setSinkId) {
        try { await state.ctx.setSinkId(deviceId || ''); } catch (e) { /* salida no disponible, queda la predeterminada */ }
      }
      emitMonitor();
    },
    playTone,
    playChord(freqs, arpeggio) {
      freqs.forEach((f, i) => playTone(f, arpeggio ? i * 0.22 : i * 0.045, 1.9));
    },
    click(accent) {
      playTone(accent ? 1560 : 1040, 0, 0.09);
    }
  };

  if (typeof window !== 'undefined' && navigator.mediaDevices) {
    let debounce = null;
    navigator.mediaDevices.addEventListener('devicechange', () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => refresh('devicechange'), 300);
    });
    window.addEventListener('focus', () => refresh('focus'));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refresh('focus');
    });
    pitchLoop();
    // Arranque automatico: conectar y tocar, sin que Carlos refresque nada.
    refresh('open');
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { isCable, chooseDevice, autoCorrelate, freqToNote };
  }
  if (typeof window !== 'undefined') window.AudioEngine = api;
})();
