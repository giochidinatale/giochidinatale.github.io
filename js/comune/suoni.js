/* =========================================================
   suoni.js — Effetti sonori e melodie con la Web Audio API
   Nessun file audio: tutti i suoni sono "sintetizzati".
   Melodie di pubblico dominio: Jingle Bells (J. L. Pierpont, 1857),
   Deck the Halls (tradizionale gallese), We Wish You a Merry
   Christmas (tradizionale inglese).
   ========================================================= */
(function () {
  'use strict';

  var archivio = window.GN.archivio;
  var ctx = null;          // AudioContext, creato al primo gesto dell'utente
  var uscita = null;       // volume generale
  var muto = !!archivio.leggi('impostazioni.muto', false);
  var ascoltatori = [];

  /** Crea (o riattiva) il contesto audio. */
  function contesto() {
    var Classe = window.AudioContext || window.webkitAudioContext;
    if (!Classe) return null;
    if (!ctx) {
      try {
        ctx = new Classe();
        uscita = ctx.createGain();
        uscita.gain.value = muto ? 0 : 0.9;
        uscita.connect(ctx.destination);
      } catch (e) {
        ctx = null;
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // I browser permettono l'audio solo dopo un gesto: lo sblocchiamo al primo tocco/tasto
  function sblocca() { contesto(); }
  window.addEventListener('pointerdown', sblocca, { passive: true });
  window.addEventListener('keydown', sblocca);

  /** Frequenza di una nota scritta come "E5", "F#4", "Bb3". */
  var SEMITONI = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  function frequenza(nota) {
    var m = /^([A-G])(#|b)?(\d)$/.exec(nota);
    if (!m) return 0;
    var s = SEMITONI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3], 10) - 4) * 12;
    return 440 * Math.pow(2, s / 12);
  }

  /** Un singolo suono con inviluppo. */
  function tono(freq, t0, durata, opz) {
    if (!ctx || !freq) return;
    opz = opz || {};
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = opz.tipo || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (opz.verso) osc.frequency.exponentialRampToValueAtTime(opz.verso, t0 + durata);
    var volume = opz.volume === undefined ? 0.25 : opz.volume;
    var attacco = opz.attacco || 0.008;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(volume, t0 + attacco);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + durata);
    osc.connect(g);
    g.connect(opz.destinazione || uscita);
    osc.start(t0);
    osc.stop(t0 + durata + 0.05);
  }

  /** Suono di campanella (fondamentale + armoniche). */
  function campana(freq, t0, durata, volume, destinazione) {
    volume = volume === undefined ? 0.22 : volume;
    tono(freq, t0, durata, { volume: volume, destinazione: destinazione });
    tono(freq * 2, t0, durata * 0.6, { volume: volume * 0.35, destinazione: destinazione });
    tono(freq * 3.01, t0, durata * 0.3, { volume: volume * 0.12, destinazione: destinazione });
  }

  /** Breve rumore filtrato (dado, carte, ticchettii). */
  var bufferRumore = null;
  function rumore(t0, durata, freqFiltro, volume) {
    if (!ctx) return;
    if (!bufferRumore) {
      bufferRumore = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var dati = bufferRumore.getChannelData(0);
      for (var i = 0; i < dati.length; i++) dati[i] = Math.random() * 2 - 1;
    }
    var sorgente = ctx.createBufferSource();
    sorgente.buffer = bufferRumore;
    var filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.value = freqFiltro || 2000;
    filtro.Q.value = 1.2;
    var g = ctx.createGain();
    g.gain.setValueAtTime(volume || 0.4, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + durata);
    sorgente.connect(filtro); filtro.connect(g); g.connect(uscita);
    sorgente.start(t0, Math.random() * 0.5);
    sorgente.stop(t0 + durata + 0.02);
  }

  /* ---------------- Effetti ---------------- */
  var EFFETTI = {
    clic: function (t) { rumore(t, 0.04, 3500, 0.35); },
    tic: function (t) { tono(1400, t, 0.05, { tipo: 'square', volume: 0.06 }); },
    punto: function (t) { campana(frequenza('A5'), t, 0.25, 0.18); campana(frequenza('E6'), t + 0.07, 0.3, 0.14); },
    menoPunto: function (t) { tono(330, t, 0.22, { tipo: 'triangle', volume: 0.18, verso: 220 }); },
    giraCarta: function (t) { rumore(t, 0.09, 1600, 0.25); },
    dado: function (t) {
      for (var i = 0; i < 9; i++) rumore(t + i * 0.06 + Math.random() * 0.03, 0.05, 900 + Math.random() * 900, 0.45);
    },
    estrazione: function (t) {
      ['C6', 'E6', 'G6', 'C7'].forEach(function (n, i) { campana(frequenza(n), t + i * 0.07, 0.5, 0.15); });
    },
    giusto: function (t) {
      tono(frequenza('E5'), t, 0.18, { tipo: 'triangle', volume: 0.25 });
      tono(frequenza('A5'), t + 0.12, 0.35, { tipo: 'triangle', volume: 0.25 });
      campana(frequenza('E6'), t + 0.12, 0.5, 0.12);
    },
    sbagliato: function (t) {
      tono(200, t, 0.35, { tipo: 'sawtooth', volume: 0.12, verso: 120 });
      tono(206, t, 0.35, { tipo: 'square', volume: 0.06, verso: 124 });
    },
    coppia: function (t) {
      ['G5', 'B5', 'D6', 'G6'].forEach(function (n, i) { campana(frequenza(n), t + i * 0.05, 0.7, 0.13); });
    },
    timerScaduto: function (t) {
      for (var i = 0; i < 3; i++) tono(880, t + i * 0.28, 0.2, { tipo: 'square', volume: 0.12 });
      tono(660, t + 0.84, 0.5, { tipo: 'square', volume: 0.12 });
    },
    cristallo: function (t) {
      [2093, 2637, 3136, 3951, 4186].forEach(function (f, i) { tono(f, t + i * 0.04, 0.9, { volume: 0.06 }); });
    },
    premio: function (t) {
      [['G4', 0], ['C5', 0.12], ['E5', 0.24], ['G5', 0.36]].forEach(function (x) {
        tono(frequenza(x[0]), t + x[1], 0.2, { tipo: 'triangle', volume: 0.2 });
      });
      tono(frequenza('C6'), t + 0.5, 0.6, { tipo: 'triangle', volume: 0.22 });
      campana(frequenza('C6'), t + 0.5, 0.9, 0.15);
    },
    vittoria: function (t) {
      var fanfara = [['C5', 0, 0.16], ['E5', 0.16, 0.16], ['G5', 0.32, 0.16], ['C6', 0.48, 0.5],
        ['G5', 1.0, 0.16], ['C6', 1.16, 0.9]];
      fanfara.forEach(function (x) {
        tono(frequenza(x[0]), t + x[1], x[2] + 0.1, { tipo: 'triangle', volume: 0.22 });
        tono(frequenza(x[0]) / 2, t + x[1], x[2] + 0.1, { tipo: 'square', volume: 0.04 });
      });
      ['E6', 'G6', 'C7'].forEach(function (n, i) { campana(frequenza(n), t + 1.16 + i * 0.08, 1.2, 0.1); });
    }
  };

  /** Suona un effetto per nome (se non è attivo il muto). */
  function suona(nome) {
    if (muto) return;
    if (!contesto() || !EFFETTI[nome]) return;
    try { EFFETTI[nome](ctx.currentTime + 0.01); } catch (e) { /* ignora */ }
  }

  /* ---------------- Melodie di pubblico dominio ---------------- */
  // Ogni nota: [nome, durata in battiti]. "R" = pausa.
  var MELODIE = {
    'jingle-bells': {
      titolo: 'Jingle Bells', bpm: 168,
      note: [['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
        ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5], ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
        ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
        ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5], ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4]]
    },
    'deck-the-halls': {
      titolo: 'Deck the Halls', bpm: 150,
      note: [['G5', 1.5], ['F5', 0.5], ['E5', 1], ['D5', 1], ['C5', 1], ['D5', 1], ['E5', 1], ['C5', 1],
        ['D5', 0.5], ['E5', 0.5], ['F5', 0.5], ['D5', 0.5], ['E5', 1.5], ['D5', 0.5], ['C5', 1], ['B4', 1], ['C5', 2], ['R', 2],
        ['G5', 1.5], ['F5', 0.5], ['E5', 1], ['D5', 1], ['C5', 1], ['D5', 1], ['E5', 1], ['C5', 1],
        ['D5', 0.5], ['E5', 0.5], ['F5', 0.5], ['D5', 0.5], ['E5', 1.5], ['D5', 0.5], ['C5', 1], ['B4', 1], ['C5', 2], ['R', 2],
        ['D5', 1.5], ['E5', 0.5], ['F5', 1], ['D5', 1], ['E5', 1.5], ['F5', 0.5], ['G5', 1], ['D5', 1],
        ['E5', 0.5], ['F#5', 0.5], ['G5', 1], ['A5', 0.5], ['B5', 0.5], ['C6', 1], ['B5', 1], ['A5', 1], ['G5', 2], ['R', 1],
        ['G5', 1.5], ['F5', 0.5], ['E5', 1], ['D5', 1], ['C5', 1], ['D5', 1], ['E5', 1], ['C5', 1],
        ['A5', 0.5], ['A5', 0.5], ['A5', 0.5], ['A5', 0.5], ['G5', 1.5], ['F5', 0.5], ['E5', 1], ['D5', 1], ['C5', 2], ['R', 2]]
    },
    'we-wish-you': {
      titolo: 'We Wish You a Merry Christmas', bpm: 160,
      note: [['D5', 1], ['G5', 1], ['G5', 0.5], ['A5', 0.5], ['G5', 0.5], ['F#5', 0.5], ['E5', 1], ['E5', 1], ['E5', 1],
        ['A5', 1], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 0.5], ['F#5', 1], ['D5', 1], ['D5', 1],
        ['B5', 1], ['B5', 0.5], ['C6', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 1], ['E5', 1], ['D5', 0.5], ['D5', 0.5],
        ['E5', 1], ['A5', 1], ['F#5', 1], ['G5', 2], ['R', 1]]
    }
  };

  /**
   * Suona una melodia. Restituisce un controllo { ferma(), pausa(), riprendi() }.
   * opz: { ripeti: true/false, volume: 0..1, ritmo: true (aggiunge una base da ballo),
   *        velocita: 1 = normale }
   */
  function suonaMelodia(nome, opz) {
    opz = opz || {};
    var mel = MELODIE[nome];
    var controllo = { attiva: false, ferma: function () {}, pausa: function () {}, riprendi: function () {} };
    if (!mel || !contesto()) return controllo;
    var volume = opz.volume === undefined ? 0.8 : opz.volume;
    var bus = ctx.createGain();
    bus.gain.value = volume;
    bus.connect(uscita);
    var battito = 60 / (mel.bpm * (opz.velocita || 1));
    var indice = 0;
    var battitoCorrente = 0;   // per la base ritmica
    var prossimo = ctx.currentTime + 0.1;
    var intervallo = null;

    function batteria(t, n) {
      // cassa sui battiti pari, charleston a metà battito
      if (n % 1 === 0 && n % 2 === 0) tono(110, t, 0.18, { volume: 0.32, verso: 45, destinazione: bus });
      if (n % 1 === 0 && n % 2 === 1) rumoreSu(t, 0.12, 1800, 0.12);
      rumoreSu(t + battito / 2, 0.04, 7000, 0.07);
    }
    function rumoreSu(t, durata, freq, vol) {
      if (!bufferRumore) rumore(t, 0.001, 1000, 0.0001);
      var sorgente = ctx.createBufferSource();
      sorgente.buffer = bufferRumore;
      var filtro = ctx.createBiquadFilter();
      filtro.type = 'bandpass'; filtro.frequency.value = freq;
      var g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
      sorgente.connect(filtro); filtro.connect(g); g.connect(bus);
      sorgente.start(t, Math.random() * 0.5);
      sorgente.stop(t + durata + 0.02);
    }

    // Programmatore "in anticipo": ogni 50 ms prepara le note dei prossimi 0,25 s
    function programma() {
      while (prossimo < ctx.currentTime + 0.25) {
        if (indice >= mel.note.length) {
          if (!opz.ripeti) { clearInterval(intervallo); intervallo = null; controllo.attiva = false; return; }
          indice = 0;
        }
        var n = mel.note[indice];
        var dur = n[1] * battito;
        if (n[0] !== 'R') {
          var f = frequenza(n[0]);
          campana(f, prossimo, Math.min(dur * 1.6, 1.4), 0.2, bus);
          tono(f / 2, prossimo, dur * 0.9, { tipo: 'triangle', volume: 0.07, destinazione: bus });
        }
        if (opz.ritmo) {
          // un colpo per ogni battito intero che cade dentro questa nota
          var fine = battitoCorrente + n[1];
          for (var b = Math.ceil(battitoCorrente - 1e-6); b < fine - 1e-6; b++) {
            batteria(prossimo + (b - battitoCorrente) * battito, b);
          }
          battitoCorrente = fine;
        }
        prossimo += dur;
        indice++;
      }
    }

    function avvia() {
      if (intervallo) return;
      prossimo = ctx.currentTime + 0.06;
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setValueAtTime(volume, ctx.currentTime);
      intervallo = setInterval(programma, 50);
      programma();
      controllo.attiva = true;
    }

    function silenzia() {
      if (intervallo) clearInterval(intervallo);
      intervallo = null;
      controllo.attiva = false;
      try {
        bus.gain.cancelScheduledValues(ctx.currentTime);
        bus.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      } catch (e) { /* ignora */ }
    }

    controllo.pausa = silenzia;
    controllo.riprendi = avvia;
    controllo.ferma = function () {
      silenzia();
      setTimeout(function () { try { bus.disconnect(); } catch (e) { /* ignora */ } }, 400);
    };
    avvia();
    return controllo;
  }

  /* ---------------- Muto ---------------- */
  function impostaMuto(valore) {
    muto = !!valore;
    archivio.scrivi('impostazioni.muto', muto);
    if (uscita && ctx) uscita.gain.setTargetAtTime(muto ? 0 : 0.9, ctx.currentTime, 0.02);
    ascoltatori.forEach(function (fn) { fn(muto); });
  }

  window.GN = window.GN || {};
  window.GN.suoni = {
    suona: suona,
    suonaMelodia: suonaMelodia,
    melodie: function () { return Object.keys(MELODIE).map(function (k) { return { id: k, titolo: MELODIE[k].titolo }; }); },
    muto: function () { return muto; },
    impostaMuto: impostaMuto,
    alternaMuto: function () { impostaMuto(!muto); },
    ascolta: function (fn) { ascoltatori.push(fn); },
    frequenza: frequenza,
    /** Suona una singola nota (frequenza in Hz), per esempio per le luci dell'Escape room. */
    nota: function (freq, durata) {
      if (muto || !contesto()) return;
      var t = ctx.currentTime + 0.01;
      campana(freq, t, durata || 0.5, 0.22);
      tono(freq, t, (durata || 0.5) * 0.8, { tipo: 'triangle', volume: 0.1 });
    }
  };
})();
