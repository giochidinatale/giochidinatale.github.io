/* =========================================================
   escape-room.js — "Fuga dal laboratorio di Babbo Natale"
   6 porte, 6 enigmi diversi (lucchetto, anagramma, luci,
   ordine, messaggio cifrato, indovinello), 3 aiuti per porta,
   timer totale con barra.
   Modalità A "a turno": ogni squadra gioca tutta la fuga con
   una serie diversa di enigmi; vince il tempo migliore.
   Modalità B "in parallelo": le squadre risolvono le schede
   stampate e scrivono i codici sullo schermo.
   Testi e soluzioni in dati/escape-room.js
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var squadre = window.GN.squadre;
  var suoni = window.GN.suoni;
  var finestre = window.GN.finestre;
  var archivio = window.GN.archivio;
  var el = u.el;

  var ID = 'escape-room';
  var CHIAVE = 'partita.escape.stato';
  var DATI = window.DATI.escapeRoom;
  var LUCI = {
    rosso: { colore: '#c62f2f', freq: 523.25, cifra: '1' },
    verde: { colore: '#2f6b3f', freq: 659.25, cifra: '2' },
    blu: { colore: '#2e5f9e', freq: 783.99, cifra: '3' },
    giallo: { colore: '#e0a62a', freq: 1046.5, cifra: '4' }
  };

  var REGOLE = {
    obiettivo: 'Aprire le <strong>6 porte</strong> del laboratorio di Babbo Natale prima che finisca il tempo, per liberare gli elfi.',
    serve: ['La LIM o lo schermo grande', 'Due squadre', 'In modalità «in parallelo»: le schede stampate (una per squadra) e una matita'],
    passi: [
      { img: 'babbo-natale', testo: 'Babbo Natale racconta la storia: gli elfi sono rimasti chiusi dentro! Ogni porta ha un <strong>enigma</strong>.' },
      { img: 'pacco-bianco', testo: 'Gli enigmi: un <strong>lucchetto</strong> con un problema di matematica, un <strong>anagramma</strong>, una <strong>sequenza di luci</strong> da ripetere, delle <strong>figure da mettere in ordine</strong>, un <strong>messaggio segreto</strong> e un <strong>indovinello</strong> finale.' },
      { img: 'stella', testo: 'Bloccati? Ogni porta ha fino a <strong>3 aiuti</strong>, ma ogni aiuto costa 1 minuto (o 1 punto).' },
      { img: 'casetta', testo: '<strong>A turno:</strong> prima gioca una squadra, poi l\'altra, con enigmi diversi. <strong>In parallelo:</strong> le squadre lavorano sulle schede e vengono a scrivere i codici sullo schermo.' }
    ],
    punti: 'Ogni porta aperta vale <strong>1 punto</strong>.',
    vince: '<strong>A turno:</strong> vince chi esce nel tempo più breve (se nessuno esce, chi ha aperto più porte). <strong>In parallelo:</strong> vince chi apre per primo l\'ultima porta.',
    insegnante: {
      durata: '20–30 minuti per squadra (a turno) oppure 20–30 minuti in tutto (in parallelo).',
      preparazione: 'Scegliete modalità, durata e costo degli aiuti. Per la modalità in parallelo premete «Stampa»: escono le schede delle due squadre (con enigmi diversi).',
      varianti: [
        'Tutti i testi, i codici e gli aiuti si cambiano nel file <code>dati/escape-room.js</code>.',
        'A turno: mentre una squadra gioca, l\'altra esce o lavora in silenzio, così non sente le soluzioni (in ogni caso gli enigmi sono diversi).',
        'In parallelo le luci colorate diventano un codice: rosso = 1, verde = 2, blu = 3, giallo = 4.'
      ],
      consigli: [
        'Il portavoce cambia a ogni porta: così tutti vengono alla lavagna.',
        'Leggete ad alta voce i fumetti di Babbo Natale: danno il ritmo alla storia.',
        'Se la pagina si ricarica, il tempo continua a scorrere da dove era.'
      ]
    }
  };

  var stato = archivio.leggi(CHIAVE, null) || statoPreparazione();
  var intervallo = null;
  var nodi = {};

  function statoPreparazione(vecchio) {
    vecchio = vecchio || {};
    return {
      fase: 'preparazione',
      modo: vecchio.modo || 'turno',
      minuti: vecchio.minuti || 25,
      costoAiuto: vecchio.costoAiuto || 'minuto',
      sottofase: 'intro',
      ordine: [0, 1],     // quale squadra gioca per prima (modalità a turno)
      passo: 0,           // 0 = prima squadra, 1 = seconda squadra
      enigma: 0,
      inizio: null,
      penalita: [0, 0],
      aiuti: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]],
      risultati: [null, null],
      porte: [0, 0],
      arrivi: [null, null],
      idPartita: null
    };
  }

  function salva() { archivio.scrivi(CHIAVE, stato); }

  var ui = window.GN.interfaccia.inizia({
    id: ID,
    titolo: 'Fuga dal laboratorio di Babbo Natale',
    regole: REGOLE,
    azionePrincipale: azionePrincipale,
    stampa: stampaSchede,
    alRicomincia: function () {
      fermaOrologio();
      stato = statoPreparazione(stato);
      salva();
      disegna();
    }
  });
  var area = ui.area;

  /* ---------------- Utilità ---------------- */

  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }
  function senzaArticoli(s) {
    return String(s || '').toLowerCase().trim().replace(/^(il|lo|la|i|gli|le|un|uno|una)\s+/, '').replace(/^(l'|un')/, '');
  }
  function cifra(testo, spostamento) {
    return testo.toUpperCase().replace(/[A-Z]/g, function (c) {
      return String.fromCharCode((c.charCodeAt(0) - 65 + spostamento) % 26 + 65);
    });
  }
  /** Il codice "su carta" di un enigma (modalità in parallelo). */
  function codiceCarta(e) {
    switch (e.tipo) {
      case 'lucchetto': return e.codice;
      case 'anagramma': return e.parola;
      case 'simon': return e.sequenza.map(function (c) { return LUCI[c].cifra; }).join('');
      case 'ordine': return e.elementi.map(function (x) { return x.lettera; }).join('');
      case 'cifrato': return e.messaggio;
      default: return e.risposta;
    }
  }
  function rispostaGiusta(e, data) {
    if (e.tipo === 'indovinello') {
      var buone = [e.risposta].concat(e.accetta || []).map(function (r) { return norm(senzaArticoli(r)); });
      return buone.indexOf(norm(senzaArticoli(data))) >= 0;
    }
    return norm(data) === norm(codiceCarta(e));
  }
  function serieDi(s) { return DATI.serie[s === stato.ordine[0] ? 0 : 1]; }
  function squadraInGioco() { return stato.ordine[stato.passo]; }

  /* ---------------- Tempo ---------------- */

  function rimasto(s) {
    if (!stato.inizio) return stato.minuti * 60000;
    return stato.minuti * 60000 - (Date.now() - stato.inizio) - (stato.modo === 'turno' ? stato.penalita[s] : 0);
  }

  function avviaOrologio() {
    fermaOrologio();
    intervallo = setInterval(aggiornaOrologio, 250);
    aggiornaOrologio();
  }
  function fermaOrologio() { if (intervallo) clearInterval(intervallo); intervallo = null; }

  function aggiornaOrologio() {
    if (!nodi.barra) return;
    var s = stato.modo === 'turno' ? squadraInGioco() : 0;
    var r = Math.max(0, rimasto(s));
    var frazione = r / (stato.minuti * 60000);
    nodi.barra.style.width = (frazione * 100) + '%';
    nodi.barra.classList.toggle('urgente', r < 120000);
    nodi.tempo.textContent = '⏳ ' + u.formattaTempo(r / 1000);
    if (r <= 0) tempoScaduto();
  }

  /* ---------------- Preparazione ---------------- */

  function disegnaPreparazione() {
    function radio(nome, valore, testo, scelto) {
      return el('label', { class: 'scelta' }, [el('input', { type: 'radio', name: nome, value: String(valore), checked: String(valore) === String(scelto) }), el('span', { text: testo })]);
    }
    area.appendChild(el('form', { class: 'preparazione', onsubmit: function (e) { e.preventDefault(); avvia(); } }, [
      el('h2', { text: 'Fuga dal laboratorio di Babbo Natale' }),
      el('div', { class: 'colonne-prep' }, [
        el('fieldset', { class: 'gruppo' }, [el('legend', { text: 'Modalità' }), el('div', { class: 'scelte scelte-colonna' }, [
          radio('modo', 'turno', '🔁 A turno: ogni squadra gioca sullo schermo', stato.modo),
          radio('modo', 'parallelo', '📄 In parallelo: schede stampate + codici sullo schermo', stato.modo)
        ])]),
        el('div', {}, [
          el('fieldset', { class: 'gruppo' }, [el('legend', { text: 'Tempo' }), el('div', { class: 'scelte' }, [20, 25, 30].map(function (n) { return radio('minuti', n, n + ' minuti', stato.minuti); }))]),
          el('fieldset', { class: 'gruppo' }, [el('legend', { text: 'Ogni aiuto costa' }), el('div', { class: 'scelte' }, [
            radio('costo', 'minuto', '⏱ 1 minuto', stato.costoAiuto), radio('costo', 'punto', '⭐ 1 punto', stato.costoAiuto)
          ])])
        ])
      ]),
      el('p', { class: 'suggerimento', text: 'In parallelo: stampate prima le schede con il pulsante «Stampa» in alto.' }),
      el('div', { class: 'preparazione-azioni' }, [el('button', { type: 'submit', class: 'btn btn-rosso btn-enorme' }, ['🚪 Prepariamo la fuga'])])
    ]));
  }

  function avvia() {
    var form = area.querySelector('form.preparazione');
    if (form) {
      stato.modo = form.modo.value;
      stato.minuti = Number(form.minuti.value);
      stato.costoAiuto = form.costo.value;
    }
    var t = squadre.turno();
    var nuovo = statoPreparazione(stato);
    stato = nuovo;
    stato.fase = 'gioco';
    stato.ordine = [t, 1 - t];
    stato.sottofase = 'intro';
    stato.idPartita = u.nuovoId();
    salva();
    disegna();
  }

  /* ---------------- Introduzione con Babbo Natale ---------------- */

  function narratore(testi, grande) {
    return el('div', { class: 'narratore' + (grande ? ' grande' : '') }, [
      el('img', { class: 'narratore-img', src: u.percorso('assets/img/babbo-natale.jpg'), alt: 'Babbo Natale' }),
      el('div', { class: 'fumetti' }, testi.map(function (t, i) {
        return el('p', { class: 'fumetto', style: { animationDelay: (i * 0.7) + 's' }, text: t });
      }))
    ]);
  }

  function disegnaIntro() {
    var testi = DATI.storia.slice();
    var bottone;
    if (stato.modo === 'turno') {
      var s = squadraInGioco();
      testi.push(stato.passo === 0 ? 'Comincia la ' + squadre.squadra(s).nome + '!' : 'Ora tocca alla ' + squadre.squadra(s).nome + ', con porte diverse!');
      bottone = el('button', { type: 'button', class: 'btn btn-rosso btn-enorme', onclick: entra }, ['🚪 Entra nel laboratorio']);
    } else {
      testi.push('Ogni squadra ha la sua scheda: quando trovate un codice, venite a scriverlo qui!');
      bottone = el('button', { type: 'button', class: 'btn btn-rosso btn-enorme', onclick: entra }, ['🚪 Via! Parte il tempo']);
    }
    area.appendChild(el('div', { class: 'escape-intro' }, [narratore(testi, true), bottone]));
  }

  function entra() {
    if (stato.sottofase !== 'intro') return;
    stato.sottofase = 'enigma';
    stato.enigma = 0;
    stato.inizio = Date.now();
    salva();
    suoni.suona('estrazione');
    disegna();
  }

  /* ---------------- Parte alta: porte e tempo ---------------- */

  function barraPorte(aperte, s) {
    return el('div', { class: 'porte' }, [0, 1, 2, 3, 4, 5].map(function (k) {
      var classe = k < aperte ? 'aperta' : (k === aperte ? 'attuale' : '');
      return el('span', { class: 'porta ' + classe, title: 'Porta ' + (k + 1) }, [k < aperte ? '🔓' : '🚪', el('small', { text: String(k + 1) })]);
    }));
  }

  function barraTempo() {
    nodi.barra = el('span', { class: 'tempo-pieno' });
    nodi.tempo = el('span', { class: 'tempo-testo' });
    return el('div', { class: 'tempo-escape' }, [el('div', { class: 'tempo-barra' }, [nodi.barra]), nodi.tempo]);
  }

  /* ---------------- Modalità A: enigmi sullo schermo ---------------- */

  function disegnaEnigma() {
    var s = squadraInGioco();
    var e = serieDi(s)[stato.enigma];
    var usati = stato.aiuti[s][stato.enigma];
    nodi.fumetto = el('p', { class: 'fumetto', text: e.racconto });
    var aiuto = el('button', { type: 'button', class: 'btn btn-oro', disabled: usati >= 3, onclick: chiediAiuto }, ['💡 Aiuto (' + (3 - usati) + ')']);
    var box = el('div', { class: 'enigma' }, [
      el('h2', { class: 'enigma-titolo', text: 'Porta ' + (stato.enigma + 1) + ': ' + e.titolo }),
      el('p', { class: 'enigma-domanda', text: e.domanda }),
      creaEnigma(e, risolto)
    ]);
    area.appendChild(el('div', { class: 'escape' }, [
      el('div', { class: 'escape-alto' }, [
        el('span', { class: 'chi-gioca-escape' }, [el('img', { src: squadre.mascotteUrl(s), alt: '' }), squadre.squadra(s).nome]),
        barraPorte(stato.enigma, s), barraTempo()
      ]),
      el('div', { class: 'escape-centro' }, [
        el('div', { class: 'narratore' }, [
          el('img', { class: 'narratore-img', src: u.percorso('assets/img/babbo-natale.jpg'), alt: 'Babbo Natale' }),
          el('div', { class: 'fumetti' }, [nodi.fumetto]),
          aiuto
        ]),
        box
      ])
    ]));
    // mostra gli aiuti già usati
    for (var k = 0; k < usati; k++) nodi.fumetto.textContent = '💡 ' + e.aiuti[k];
    avviaOrologio();
  }

  function chiediAiuto() {
    var s = squadraInGioco();
    var e = serieDi(s)[stato.enigma];
    var n = stato.aiuti[s][stato.enigma];
    if (n >= 3) return;
    stato.aiuti[s][stato.enigma]++;
    if (stato.costoAiuto === 'minuto') stato.penalita[s] += 60000;
    else squadre.aggiungi(s, -1);
    salva();
    suoni.suona('menoPunto');
    nodi.fumetto.textContent = '💡 ' + e.aiuti[n];
    nodi.fumetto.classList.remove('fumetto');
    void nodi.fumetto.offsetWidth;
    nodi.fumetto.classList.add('fumetto');
    var b = area.querySelector('.narratore .btn-oro');
    b.textContent = '💡 Aiuto (' + (3 - stato.aiuti[s][stato.enigma]) + ')';
    b.disabled = stato.aiuti[s][stato.enigma] >= 3;
    finestre.annuncia(stato.costoAiuto === 'minuto' ? '💡 Aiuto: −1 minuto' : '💡 Aiuto: −1 punto', { tipo: 'info', durata: 1100 });
  }

  function risolto() {
    var s = squadraInGioco();
    stato.enigma++;
    squadre.aggiungi(s, 1);
    suoni.suona('coppia');
    if (stato.enigma >= 6) {
      stato.risultati[s] = { completato: true, porte: 6, tempo: Date.now() - stato.inizio + stato.penalita[s] };
      stato.sottofase = 'risultato';
      salva();
      fermaOrologio();
      setTimeout(disegna, 700);
      return;
    }
    salva();
    finestre.annuncia('🔓 Porta aperta!', { tipo: 'successo', durata: 1100 });
    setTimeout(disegna, 900);
  }

  function tempoScaduto() {
    fermaOrologio();
    if (stato.modo === 'turno') {
      if (stato.sottofase !== 'enigma') return;
      var s = squadraInGioco();
      stato.risultati[s] = { completato: false, porte: stato.enigma, tempo: stato.minuti * 60000 };
      stato.sottofase = 'risultato';
    } else {
      if (stato.sottofase !== 'enigma') return;
      stato.sottofase = 'confronto';
    }
    salva();
    suoni.suona('timerScaduto');
    disegna();
  }

  function disegnaRisultato() {
    var s = squadraInGioco();
    var r = stato.risultati[s];
    var testo = r.completato
      ? 'Bravissimi! Avete aperto tutte le porte in ' + u.formattaTempo(r.tempo / 1000) + (stato.costoAiuto === 'minuto' && stato.penalita[s] ? ' (aiuti compresi)' : '') + '.'
      : 'Tempo scaduto! Avete aperto ' + r.porte + (r.porte === 1 ? ' porta' : ' porte') + '.';
    var ultimo = stato.passo === 1;
    area.appendChild(el('div', { class: 'escape-intro' }, [
      narratore([r.completato ? DATI.finale : 'Oh no… gli elfi sono ancora un po\' chiusi dentro!', testo], true),
      el('button', { type: 'button', class: 'btn btn-rosso btn-enorme', onclick: dopoRisultato }, [ultimo ? '🏆 Chi ha vinto?' : '➡️ Tocca alla ' + squadre.squadra(1 - s).nome])
    ]));
  }

  function dopoRisultato() {
    if (stato.sottofase !== 'risultato') return;
    if (stato.passo === 0) {
      stato.passo = 1;
      stato.enigma = 0;
      stato.inizio = null;
      stato.sottofase = 'intro';
      squadre.impostaTurno(squadraInGioco());
      salva();
      disegna();
      return;
    }
    concludi();
  }

  /* ---------------- I sei tipi di enigma ---------------- */

  function creaEnigma(e, fatto) {
    switch (e.tipo) {
      case 'lucchetto': return enigmaLucchetto(e, fatto);
      case 'anagramma': return enigmaAnagramma(e, fatto);
      case 'simon': return enigmaSimon(e, fatto);
      case 'ordine': return enigmaOrdine(e, fatto);
      case 'cifrato': return enigmaTesto(e, fatto, true);
      default: return enigmaTesto(e, fatto, false);
    }
  }

  function sbagliato(nodo) {
    suoni.suona('sbagliato');
    u.trema(nodo);
  }

  function enigmaLucchetto(e, fatto) {
    var cifre = e.codice.split('').map(function () { return 0; });
    var ruote = cifre.map(function (_, i) {
      var num = el('span', { class: 'ruota-cifra', text: '0' });
      function cambia(d) { cifre[i] = (cifre[i] + d + 10) % 10; num.textContent = cifre[i]; suoni.suona('clic'); }
      return el('div', { class: 'rotella' }, [
        el('button', { type: 'button', class: 'btn-rotella', 'aria-label': 'Su', onclick: function () { cambia(1); } }, ['▲']),
        num,
        el('button', { type: 'button', class: 'btn-rotella', 'aria-label': 'Giù', onclick: function () { cambia(-1); } }, ['▼'])
      ]);
    });
    var lucchetto = el('div', { class: 'lucchetto' }, ruote);
    return el('div', { class: 'enigma-corpo' }, [
      el('div', { class: 'lucchetto-box' }, [el('span', { class: 'lucchetto-icona', text: '🔒' }), lucchetto]),
      el('button', { type: 'button', class: 'btn btn-rosso', onclick: function () {
        if (cifre.join('') === e.codice) fatto(); else sbagliato(lucchetto);
      } }, ['🔓 Apri il lucchetto'])
    ]);
  }

  function enigmaAnagramma(e, fatto) {
    var lettere = e.parola.toUpperCase().split('');
    var mescolate;
    do { mescolate = u.mescola(lettere); } while (mescolate.join('') === lettere.join('') && lettere.length > 1);
    var scelte = [];   // indici delle tessere usate, in ordine
    var risposta = el('div', { class: 'anagramma-risposta' });
    var tessere = el('div', { class: 'anagramma-tessere' });
    function disegnaTessere() {
      risposta.innerHTML = '';
      tessere.innerHTML = '';
      lettere.forEach(function (_, k) {
        var i = scelte[k];
        risposta.appendChild(el('button', { type: 'button', class: 'tessera-anagramma slot-anagramma' + (i === undefined ? ' vuota' : ''), onclick: function () {
          if (i === undefined) return;
          scelte.splice(k, 1); suoni.suona('clic'); disegnaTessere();
        } }, [i === undefined ? '' : mescolate[i]]));
      });
      mescolate.forEach(function (l, i) {
        var usata = scelte.indexOf(i) >= 0;
        tessere.appendChild(el('button', { type: 'button', class: 'tessera-anagramma' + (usata ? ' usata' : ''), disabled: usata, onclick: function () {
          scelte.push(i); suoni.suona('clic'); disegnaTessere();
          if (scelte.length === lettere.length) {
            var parola = scelte.map(function (x) { return mescolate[x]; }).join('');
            if (parola === lettere.join('')) fatto(); else { sbagliato(risposta); }
          }
        } }, [l]));
      });
    }
    disegnaTessere();
    return el('div', { class: 'enigma-corpo' }, [
      risposta, tessere,
      el('button', { type: 'button', class: 'btn btn-chiaro', onclick: function () { scelte = []; disegnaTessere(); } }, ['↺ Rimetti a posto le lettere'])
    ]);
  }

  function enigmaSimon(e, fatto) {
    var inserite = [];
    var inRiproduzione = false;
    var pallini = el('div', { class: 'simon-pallini' });
    var pad = {};
    var griglia = el('div', { class: 'simon' }, Object.keys(LUCI).map(function (nome) {
      var b = el('button', { type: 'button', class: 'simon-luce', style: { '--luce': LUCI[nome].colore }, 'aria-label': nome, onclick: function () { tocca(nome); } }, [nome]);
      pad[nome] = b;
      return b;
    }));
    function aggiornaPallini() {
      pallini.innerHTML = '';
      e.sequenza.forEach(function (_, i) { pallini.appendChild(el('span', { class: i < inserite.length ? 'pieno' : '' })); });
    }
    function accendi(nome, durata) {
      pad[nome].classList.add('accesa');
      suoni.nota(LUCI[nome].freq, durata / 1000);
      setTimeout(function () { pad[nome].classList.remove('accesa'); }, durata);
    }
    function guarda() {
      if (inRiproduzione) return;
      inRiproduzione = true;
      inserite = [];
      aggiornaPallini();
      e.sequenza.forEach(function (nome, i) { setTimeout(function () { accendi(nome, 520); }, 400 + i * 750); });
      setTimeout(function () { inRiproduzione = false; }, 400 + e.sequenza.length * 750);
    }
    function tocca(nome) {
      if (inRiproduzione) return;
      accendi(nome, 280);
      inserite.push(nome);
      var k = inserite.length - 1;
      if (e.sequenza[k] !== nome) {
        setTimeout(function () { sbagliato(griglia); inserite = []; aggiornaPallini(); }, 250);
        return;
      }
      aggiornaPallini();
      if (inserite.length === e.sequenza.length) setTimeout(fatto, 400);
    }
    aggiornaPallini();
    return el('div', { class: 'enigma-corpo simon-corpo' }, [
      griglia,
      el('div', { class: 'simon-lato' }, [
        el('button', { type: 'button', class: 'btn btn-rosso', onclick: guarda }, ['▶ Guarda le luci']),
        pallini
      ])
    ]);
  }

  function enigmaOrdine(e, fatto) {
    var n = e.elementi.length;
    var ordine;
    do { ordine = u.mescola(e.elementi.map(function (_, i) { return i; })); } while (ordine.join() === e.elementi.map(function (_, i) { return i; }).join() && n > 1);
    var scelta = null;
    var fila = el('div', { class: 'ordine-fila' });
    function disegnaFila() {
      fila.innerHTML = '';
      ordine.forEach(function (idx, pos) {
        var x = e.elementi[idx];
        fila.appendChild(el('button', { type: 'button', class: 'ordine-carta' + (scelta === pos ? ' scelta' : ''), onclick: function () {
          if (scelta === null) { scelta = pos; suoni.suona('clic'); }
          else { var t = ordine[scelta]; ordine[scelta] = ordine[pos]; ordine[pos] = t; scelta = null; suoni.suona('giraCarta'); }
          disegnaFila();
        } }, [
          el('span', { class: 'ordine-numero', text: String(pos + 1) }),
          el('img', { src: u.percorso(u.soggetto(x.img).img), alt: '' }),
          el('span', { class: 'ordine-testo', text: x.testo })
        ]));
      });
    }
    disegnaFila();
    return el('div', { class: 'enigma-corpo' }, [
      fila,
      el('button', { type: 'button', class: 'btn btn-rosso', onclick: function () {
        if (ordine.every(function (v, i) { return v === i; })) fatto(); else sbagliato(fila);
      } }, ['✔ Controlla l\'ordine'])
    ]);
  }

  function legendaCifrario(spostamento) {
    var coppie = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(function (vera) {
      return el('span', { class: 'coppia-cifra' }, [el('b', { text: cifra(vera, spostamento) }), el('span', { text: vera })]);
    });
    return el('div', { class: 'legenda-cifra', 'aria-label': 'Legenda: lettera del messaggio sopra, lettera vera sotto' }, coppie);
  }

  function enigmaTesto(e, fatto, cifrato) {
    var input = el('input', { type: 'text', class: 'campo-testo campo-risposta', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Risposta' });
    function verifica() {
      if (!input.value.trim()) return;
      if (cifrato ? norm(input.value) === norm(e.messaggio) : rispostaGiusta(e, input.value)) fatto();
      else sbagliato(input);
    }
    input.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') verifica(); });
    return el('div', { class: 'enigma-corpo' }, [
      cifrato ? el('p', { class: 'messaggio-cifrato', text: cifra(e.messaggio, e.spostamento || 1) }) : null,
      cifrato ? el('p', { class: 'legenda-spiega', text: 'Sopra: la lettera del messaggio · Sotto: la lettera vera' }) : null,
      cifrato ? legendaCifrario(e.spostamento || 1) : null,
      el('div', { class: 'riga-risposta' }, [input, el('button', { type: 'button', class: 'btn btn-rosso', onclick: verifica }, ['🔓 Verifica'])])
    ]);
  }

  /* ---------------- Modalità B: in parallelo ---------------- */

  function disegnaParallelo() {
    var colonne = [0, 1].map(function (s) {
      var aperte = stato.porte[s];
      var finita = aperte >= 6;
      var e = finita ? null : serieDi(s)[aperte];
      var input = el('input', { type: 'text', class: 'campo-testo campo-risposta', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Codice della ' + squadre.squadra(s).nome });
      function prova() {
        if (!e || !input.value.trim()) return;
        if (rispostaGiusta(e, input.value)) apriPorta(s);
        else sbagliato(input);
      }
      input.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') prova(); });
      var usati = finita ? 3 : stato.aiuti[s][aperte];
      return el('section', { class: 'colonna-escape squadra-' + s }, [
        el('div', { class: 'testa-colonna' }, [el('img', { src: squadre.mascotteUrl(s), alt: '' }), el('span', { text: squadre.squadra(s).nome })]),
        barraPorte(aperte, s),
        finita
          ? el('p', { class: 'escape-uscita', text: '🎉 Fuori! ' + (stato.arrivi[s] ? u.formattaTempo(stato.arrivi[s] / 1000) : '') })
          : el('div', { class: 'parallelo-porta' }, [
            el('p', { class: 'enigma-titolo', text: 'Porta ' + (aperte + 1) + ': ' + e.titolo }),
            el('div', { class: 'riga-risposta' }, [input, el('button', { type: 'button', class: 'btn btn-rosso', onclick: prova }, ['🔓 Apri'])]),
            el('button', { type: 'button', class: 'btn btn-oro', disabled: usati >= 3, onclick: function () { aiutoParallelo(s); } }, ['💡 Aiuto (' + (3 - usati) + ')'])
          ])
      ]);
    });
    area.appendChild(el('div', { class: 'escape escape-parallelo' }, [
      el('div', { class: 'escape-alto' }, [barraTempo()]),
      el('div', { class: 'parallelo-colonne' }, colonne)
    ]));
    avviaOrologio();
  }

  function apriPorta(s) {
    stato.porte[s]++;
    squadre.aggiungi(s, 1);
    suoni.suona('coppia');
    if (stato.porte[s] >= 6) {
      stato.arrivi[s] = Date.now() - stato.inizio + stato.penalita[s];
      salva();
      finestre.annuncia('🎉 La ' + squadre.squadra(s).nome + ' è uscita dal laboratorio!', { tipo: 'premio', durata: 2200, img: squadre.mascotteUrl(s) });
      // vince chi apre per primo l'ultima porta: la fuga finisce qui
      stato.sottofase = 'confronto';
      salva();
      fermaOrologio();
      setTimeout(function () { disegna(); }, 1200);
      return;
    }
    salva();
    finestre.annuncia('🔓 Porta ' + stato.porte[s] + ' aperta!', { tipo: 'successo', durata: 1000, img: squadre.mascotteUrl(s) });
    disegna();
  }

  function aiutoParallelo(s) {
    var k = stato.porte[s];
    var e = serieDi(s)[k];
    var n = stato.aiuti[s][k];
    if (n >= 3) return;
    stato.aiuti[s][k]++;
    if (stato.costoAiuto === 'minuto') stato.penalita[s] += 60000; else squadre.aggiungi(s, -1);
    salva();
    suoni.suona('menoPunto');
    finestre.finestra({
      titolo: '💡 Aiuto per la ' + squadre.squadra(s).nome,
      contenuto: narratore([e.aiuti[n]], false),
      pulsanti: [{ testo: 'Grazie!', classe: 'btn-verde' }],
      allaChiusura: disegna
    });
  }

  /* ---------------- Fine ---------------- */

  function esitoFinale() {
    if (stato.modo === 'turno') {
      var r = stato.risultati;
      if (!r[0] || !r[1]) return squadre.vincitore();
      if (r[0].completato !== r[1].completato) return r[0].completato ? 0 : 1;
      if (!r[0].completato && r[0].porte !== r[1].porte) return r[0].porte > r[1].porte ? 0 : 1;
      if (r[0].tempo === r[1].tempo) return -1;
      return r[0].tempo < r[1].tempo ? 0 : 1;
    }
    // in parallelo: chi esce per primo (aiuti compresi), altrimenti chi ha aperto più porte
    var a = stato.arrivi;
    if (a[0] !== null || a[1] !== null) {
      if (a[0] === null) return 1;
      if (a[1] === null) return 0;
      return a[0] === a[1] ? -1 : (a[0] < a[1] ? 0 : 1);
    }
    if (stato.porte[0] !== stato.porte[1]) return stato.porte[0] > stato.porte[1] ? 0 : 1;
    return -1;
  }

  function dettagli() {
    function descr(s) {
      if (stato.modo === 'turno') {
        var r = stato.risultati[s];
        if (!r) return '—';
        return r.completato ? 'fuori in ' + u.formattaTempo(r.tempo / 1000) : r.porte + ' porte su 6';
      }
      return stato.arrivi[s] !== null ? 'fuori in ' + u.formattaTempo(stato.arrivi[s] / 1000) : stato.porte[s] + ' porte su 6';
    }
    return squadre.squadra(0).nome + ': ' + descr(0) + ' · ' + squadre.squadra(1).nome + ': ' + descr(1);
  }

  function concludi() {
    fermaOrologio();
    stato.fase = 'finito';
    salva();
    disegna();
    fine();
  }

  function fine() {
    window.GN.interfaccia.vittoria({
      vincitore: esitoFinale(),
      idPartita: stato.idPartita,
      dettagli: dettagli(),
      alNuovaPartita: function () {
        squadre.azzera();
        stato = statoPreparazione(stato);
        salva();
        disegna();
      }
    });
  }

  function disegnaConfronto() {
    area.appendChild(el('div', { class: 'escape-intro' }, [
      narratore([stato.arrivi[0] !== null || stato.arrivi[1] !== null ? DATI.finale : 'Il tempo è finito!', dettagli()], true),
      el('button', { type: 'button', class: 'btn btn-oro btn-enorme', onclick: concludi }, ['🏆 Chi ha vinto?'])
    ]));
  }

  /* ---------------- Stampa delle schede (modalità in parallelo) ---------------- */

  function caselle(n) {
    return el('span', { class: 'stampa-caselle' }, Array.apply(null, Array(n)).map(function () { return el('span', {}); }));
  }

  function bloccoStampa(e, k) {
    var corpo = [el('h3', { text: 'Porta ' + (k + 1) + ': ' + e.titolo }), el('p', { class: 'stampa-racconto', text: e.racconto }), el('p', { class: 'stampa-domanda', text: e.domanda })];
    if (e.tipo === 'lucchetto') {
      corpo.push(el('p', {}, ['Il codice del lucchetto è il risultato: ', caselle(e.codice.length)]));
    } else if (e.tipo === 'anagramma') {
      corpo.push(el('p', { class: 'stampa-lettere', text: u.mescola(e.parola.toUpperCase().split('')).join('  ') }));
      corpo.push(el('p', {}, ['La parola è: ', caselle(e.parola.length)]));
    } else if (e.tipo === 'simon') {
      corpo.splice(2, 1, el('p', { class: 'stampa-domanda', text: 'Le luci si sono accese in quest\'ordine. Trasformate ogni colore in un numero.' }));
      corpo.push(el('div', { class: 'stampa-luci' }, e.sequenza.map(function (c) { return el('span', { style: { background: LUCI[c].colore } }, [c]); })));
      corpo.push(el('p', { text: 'rosso = 1 · verde = 2 · blu = 3 · giallo = 4' }));
      corpo.push(el('p', {}, ['Il codice è: ', caselle(e.sequenza.length)]));
    } else if (e.tipo === 'ordine') {
      corpo.splice(2, 1, el('p', { class: 'stampa-domanda', text: 'Mettete in ordine le figure: le loro lettere, in ordine, formano il codice.' }));
      corpo.push(el('div', { class: 'stampa-ordine' }, u.mescola(e.elementi).map(function (x) {
        return el('div', {}, [el('img', { src: u.percorso(u.soggetto(x.img).img), alt: '' }), el('span', { text: x.testo }), el('b', { text: x.lettera })]);
      })));
      corpo.push(el('p', {}, ['Il codice è: ', caselle(e.elementi.length)]));
    } else if (e.tipo === 'cifrato') {
      corpo.push(el('p', { class: 'stampa-cifrato', text: cifra(e.messaggio, e.spostamento || 1) }));
      corpo.push(el('div', { class: 'stampa-legenda' }, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(function (l) {
        return el('span', {}, [el('b', { text: cifra(l, e.spostamento || 1) }), el('span', { text: l })]);
      })));
      corpo.push(el('p', { text: 'Il messaggio vero è: ______________________________' }));
    } else {
      corpo.push(el('p', { text: 'Risposta: ______________________________' }));
    }
    return el('div', { class: 'stampa-enigma' }, corpo);
  }

  function stampaSchede() {
    var zona = document.getElementById('area-stampa');
    zona.innerHTML = '';
    [0, 1].forEach(function (s) {
      var serie = DATI.serie[s === squadre.turno() ? 0 : 1];
      if (stato.fase !== 'preparazione') serie = serieDi(s);
      var pagina = el('div', { class: 'pagina-stampa stampa-escape' }, [
        el('h2', { text: '🎄 Fuga dal laboratorio di Babbo Natale · ' + squadre.squadra(s).nome })
      ].concat(serie.map(bloccoStampa)));
      zona.appendChild(pagina);
    });
    u.attendiImmagini(zona).then(function () { window.print(); });
  }

  /* ---------------- Disegno ---------------- */

  function azionePrincipale() {
    if (stato.fase === 'preparazione') avvia();
    else if (stato.fase === 'finito') fine();
    else if (stato.sottofase === 'intro') entra();
    else if (stato.sottofase === 'risultato') dopoRisultato();
    else if (stato.sottofase === 'confronto') concludi();
  }

  function disegna() {
    fermaOrologio();
    area.innerHTML = '';
    nodi = {};
    if (stato.fase === 'preparazione') disegnaPreparazione();
    else if (stato.fase === 'finito') disegnaConfronto();
    else if (stato.sottofase === 'intro') disegnaIntro();
    else if (stato.sottofase === 'risultato') disegnaRisultato();
    else if (stato.sottofase === 'confronto') disegnaConfronto();
    else if (stato.modo === 'turno') disegnaEnigma();
    else disegnaParallelo();
  }

  if (stato.fase !== 'preparazione') ui.mostraScheda('gioca');
  disegna();
})();
