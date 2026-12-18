/* =========================================================
   taboo-pictionary-mimo.js — Taboo, Pictionary e Mimo natalizi
   La modalità di ogni turno esce da una piccola ruota (o la
   sceglie l'insegnante). La carta resta segreta: si vede solo
   tenendo premuto il pulsante. Lavagna a schermo per Pictionary.
   Carte in dati/carte-taboo.js
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var squadre = window.GN.squadre;
  var suoni = window.GN.suoni;
  var finestre = window.GN.finestre;
  var archivio = window.GN.archivio;
  var el = u.el;

  var ID = 'taboo-pictionary-mimo';
  var CHIAVE = 'partita.taboo.stato';

  var MODI = {
    taboo: { nome: 'Taboo', icona: '🗣️', colore: '#c62f2f', spiega: 'Spiega la parola a voce, senza dire le parole vietate!' },
    pictionary: { nome: 'Pictionary', icona: '✏️', colore: '#2e5f9e', spiega: 'Disegna alla lavagna: niente lettere e niente numeri!' },
    mimo: { nome: 'Mimo', icona: '🤫', colore: '#2f6b3f', spiega: 'Solo gesti: niente parole e niente suoni!' }
  };
  var ORDINE_MODI = ['taboo', 'pictionary', 'mimo'];
  var COLORI_PENNA = [
    { nome: 'Nero', valore: '#2a1d1a' }, { nome: 'Rosso', valore: '#c62f2f' }, { nome: 'Verde', valore: '#2f6b3f' },
    { nome: 'Blu', valore: '#2e5f9e' }, { nome: 'Marrone', valore: '#7a4b2a' }, { nome: 'Giallo', valore: '#e0a62a' }
  ];
  var SPESSORI = [{ nome: 'Sottile', valore: 5 }, { nome: 'Medio', valore: 12 }, { nome: 'Grosso', valore: 26 }];

  var REGOLE = {
    obiettivo: 'Far indovinare alla propria squadra più parole possibile in <strong>60 secondi</strong>.',
    serve: ['La LIM o lo schermo grande (per Pictionary si disegna sulla LIM)', 'Due squadre', 'Un giocatore per turno che spiega, disegna o mima'],
    passi: [
      { img: 'pallina', testo: 'Una piccola ruota sceglie come si gioca: <strong>Taboo</strong> (spiegare a parole), <strong>Pictionary</strong> (disegnare) o <strong>Mimo</strong> (solo gesti).' },
      { img: 'babbo-natale', testo: 'Il giocatore di turno viene alla lavagna. <strong>La classe guarda da un\'altra parte!</strong> Lui tiene premuto «Mostra la carta» e legge la parola segreta.' },
      { img: 'campanella', testo: 'Parte il tempo: la sua squadra prova a indovinare. Se ci riesce, l\'insegnante preme <strong>Indovinata!</strong> e arriva una nuova carta.' },
      { img: 'stella', testo: 'Parola troppo difficile? Si può dire <strong>Passo</strong> al massimo 2 volte per turno.' },
      { img: 'fiocco-di-neve', testo: 'In Taboo, se si dice una parola vietata, l\'altra squadra grida <strong>Buzz!</strong>: si perde un punto.' }
    ],
    punti: 'Ogni parola indovinata: <strong>+1 punto</strong>. Buzz in Taboo: <strong>−1 punto</strong>.',
    vince: 'Dopo l\'ultimo turno vince la squadra con <strong>più punti</strong>.',
    insegnante: {
      durata: '15–20 minuti (3 turni per squadra).',
      preparazione: 'Scegliete se la modalità la decide la ruota o voi, quanti turni per squadra e la durata. Le carte sono in <code>dati/carte-taboo.js</code>: ognuna dice in quali modalità si può usare.',
      varianti: [
        'Solo Pictionary per un pomeriggio di disegno, oppure solo Mimo per muoversi un po\'.',
        'Taboo in inglese: le parole vietate restano in italiano!',
        'Chi indovina può essere il prossimo a giocare.'
      ],
      consigli: [
        'La carta si vede solo finché il pulsante resta premuto: lasciandolo, si richiude.',
        'Sulla lavagna di Pictionary: 6 colori, 3 spessori, gomma e «Cancella tutto».',
        'Il numero del giocatore cambia da solo: vengono alla lavagna tutti, a turno.'
      ]
    }
  };

  var stato = archivio.leggi(CHIAVE, null) || statoPreparazione();
  if (stato.sottofase === 'gioco') stato.sottofase = 'coperta';   // dopo una ricarica il tempo riparte
  var timer = null;
  var nodi = {};
  var rotazioneRuota = 0;
  var lavagna = null;

  function statoPreparazione(vecchio) {
    vecchio = vecchio || {};
    return {
      fase: 'preparazione',
      sceltaModo: vecchio.sceltaModo || 'ruota',
      modiAmmessi: vecchio.modiAmmessi || ORDINE_MODI.slice(),
      durata: vecchio.durata || 60,
      turniPerSquadra: vecchio.turniPerSquadra || 3,
      turniFatti: 0,
      sottofase: 'modalita',
      modo: null,
      carta: null,
      passi: 0,
      indovinate: 0,
      usate: vecchio.usate || [],
      idPartita: null
    };
  }

  function salva() { archivio.scrivi(CHIAVE, stato); }

  var ui = window.GN.interfaccia.inizia({
    id: ID,
    titolo: 'Taboo, Pictionary e Mimo',
    regole: REGOLE,
    azionePrincipale: azionePrincipale,
    alRicomincia: function () {
      if (timer) timer.pausa();
      stato = statoPreparazione(stato);
      salva();
      disegna();
    }
  });
  var area = ui.area;

  /* ---------------- Carte ---------------- */

  function carte() { return (window.DATI && window.DATI.carteTaboo) || []; }

  function pescaCarta() {
    var tutte = carte();
    var adatte = tutte.map(function (c, i) { return i; }).filter(function (i) { return tutte[i].modalita.indexOf(stato.modo) >= 0; });
    if (!adatte.length) adatte = tutte.map(function (c, i) { return i; });
    var libere = adatte.filter(function (i) { return stato.usate.indexOf(i) < 0; });
    if (!libere.length) {
      stato.usate = stato.usate.filter(function (i) { return adatte.indexOf(i) < 0; });
      libere = adatte;
    }
    var i = u.scegli(libere);
    stato.usate.push(i);
    stato.carta = i;
  }

  /* ---------------- Preparazione ---------------- */

  function disegnaPreparazione() {
    function radio(nome, valore, testo, scelto) {
      return el('label', { class: 'scelta' }, [el('input', { type: 'radio', name: nome, value: String(valore), checked: String(valore) === String(scelto) }), el('span', { text: testo })]);
    }
    var form = el('form', { class: 'preparazione', onsubmit: function (e) { e.preventDefault(); avvia(); } }, [
      el('h2', { text: 'Nuova partita: Taboo, Pictionary e Mimo' }),
      el('div', { class: 'colonne-prep' }, [
        el('div', {}, [
          el('fieldset', { class: 'gruppo' }, [el('legend', { text: 'Chi sceglie la modalità?' }), el('div', { class: 'scelte' }, [
            radio('sceltaModo', 'ruota', '🎡 La ruota, a caso', stato.sceltaModo), radio('sceltaModo', 'insegnante', '👩‍🏫 L\'insegnante', stato.sceltaModo)
          ])]),
          el('fieldset', { class: 'gruppo' }, [el('legend', { text: 'Modalità in gioco' }), el('div', { class: 'scelte' }, ORDINE_MODI.map(function (m) {
            return el('label', { class: 'scelta' }, [el('input', { type: 'checkbox', name: 'modo', value: m, checked: stato.modiAmmessi.indexOf(m) >= 0 }), el('span', { text: MODI[m].icona + ' ' + MODI[m].nome })]);
          }))])
        ]),
        el('div', {}, [
          el('fieldset', { class: 'gruppo' }, [el('legend', { text: 'Turni per ogni squadra' }), el('div', { class: 'scelte' }, [2, 3, 4, 5].map(function (n) { return radio('turni', n, String(n), stato.turniPerSquadra); }))]),
          el('fieldset', { class: 'gruppo' }, [el('legend', { text: 'Tempo per turno' }), el('div', { class: 'scelte' }, [45, 60, 90].map(function (n) { return radio('durata', n, n + ' s', stato.durata); }))])
        ])
      ]),
      el('div', { class: 'preparazione-azioni' }, [el('button', { type: 'submit', class: 'btn btn-rosso btn-enorme' }, ['🎭 Iniziamo!'])])
    ]);
    area.appendChild(form);
  }

  function avvia() {
    var form = area.querySelector('form.preparazione');
    if (form) {
      stato.sceltaModo = form.sceltaModo.value;
      stato.turniPerSquadra = Number(form.turni.value);
      stato.durata = Number(form.durata.value);
      stato.modiAmmessi = Array.prototype.filter.call(form.querySelectorAll('input[name=modo]'), function (c) { return c.checked; }).map(function (c) { return c.value; });
    }
    if (!stato.modiAmmessi.length) { finestre.annuncia('Scegliete almeno una modalità', { tipo: 'errore' }); return; }
    stato.fase = 'gioco';
    stato.turniFatti = 0;
    stato.idPartita = u.nuovoId();
    nuovoTurno();
  }

  function nuovoTurno() {
    stato.sottofase = 'modalita';
    stato.modo = null;
    stato.carta = null;
    stato.passi = 0;
    stato.indovinate = 0;
    if (stato.modiAmmessi.length === 1) { stato.modo = stato.modiAmmessi[0]; stato.sottofase = 'coperta'; pescaCarta(); }
    salva();
    disegna();
  }

  /* ---------------- Scelta della modalità ---------------- */

  function intestazioneTurno() {
    var s = squadre.turno();
    return el('div', { class: 'tpm-turno' }, [
      el('img', { src: squadre.mascotteUrl(s), alt: '' }),
      el('span', { html: 'Turno ' + (stato.turniFatti + 1) + ' di ' + (stato.turniPerSquadra * 2) + ' · gioca il <strong>giocatore n. ' + squadre.giocatore(s) + '</strong> della <strong>' + squadre.squadra(s).nome + '</strong>' })
    ]);
  }

  function disegnaModalita() {
    var radice = el('div', { class: 'tpm-modalita' }, [intestazioneTurno()]);
    if (stato.sceltaModo === 'ruota') {
      var disco = el('div', { class: 'mini-ruota-disco', style: { transform: 'rotate(' + rotazioneRuota + 'deg)' } },
        ORDINE_MODI.map(function (m, k) {
          return el('span', { class: 'mini-ruota-etichetta' + (stato.modiAmmessi.indexOf(m) < 0 ? ' esclusa' : ''), style: { transform: 'rotate(' + (k * 120 + 60) + 'deg)' } }, [
            el('span', { class: 'mini-icona', text: MODI[m].icona }), el('span', { text: MODI[m].nome })
          ]);
        }));
      nodi.disco = disco;
      radice.appendChild(el('div', { class: 'mini-ruota' }, [disco, el('span', { class: 'mini-ruota-puntatore', 'aria-hidden': 'true' })]));
      nodi.giraModo = el('button', { type: 'button', class: 'btn btn-rosso btn-enorme', onclick: giraModo }, ['🎡 Gira la ruota']);
      radice.appendChild(nodi.giraModo);
    } else {
      radice.appendChild(el('p', { class: 'tpm-domanda', text: 'Come si gioca questo turno?' }));
      radice.appendChild(el('div', { class: 'tpm-scelte-modo' }, stato.modiAmmessi.map(function (m) {
        return el('button', { type: 'button', class: 'btn btn-enorme btn-modo', style: { background: MODI[m].colore }, onclick: function () { scegliModo(m); } }, [MODI[m].icona + ' ' + MODI[m].nome]);
      })));
    }
    area.appendChild(radice);
  }

  function giraModo() {
    if (stato.sottofase !== 'modalita' || !nodi.disco || nodi.giraModo.disabled) return;
    nodi.giraModo.disabled = true;
    var scelto = u.scegli(stato.modiAmmessi);
    var k = ORDINE_MODI.indexOf(scelto);
    // ruota in senso orario finché lo spicchio scelto arriva sotto il puntatore (in alto)
    var bersaglio = 360 - (k * 120 + 60) + u.casuale(-40, 40);
    var attuale = ((rotazioneRuota % 360) + 360) % 360;
    var delta = ((bersaglio - attuale) % 360 + 360) % 360;
    rotazioneRuota += 360 * (u.riduciMovimento() ? 1 : 4) + delta;
    nodi.disco.style.transform = 'rotate(' + rotazioneRuota + 'deg)';
    var tic = setInterval(function () { suoni.suona('clic'); }, 140);
    setTimeout(function () {
      clearInterval(tic);
      scegliModo(scelto);
    }, u.riduciMovimento() ? 400 : 3100);
  }

  function scegliModo(m) {
    if (stato.sottofase !== 'modalita') return;
    stato.modo = m;
    stato.sottofase = 'coperta';
    pescaCarta();
    salva();
    suoni.suona('premio');
    finestre.annuncia(MODI[m].icona + ' ' + MODI[m].nome + '!', { tipo: 'premio', durata: 1300, colore: MODI[m].colore });
    setTimeout(disegna, 400);
  }

  /* ---------------- Carta segreta ---------------- */

  /** Pulsante "tieni premuto": mostra la carta solo mentre è premuto. */
  function bottoneSbircia(cartaNodo) {
    var b = el('button', { type: 'button', class: 'btn btn-oro btn-sbircia' }, ['👁 Tieni premuto per vedere la carta']);
    function mostra(si) { cartaNodo.classList.toggle('visibile', si); b.classList.toggle('premuto', si); }
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); mostra(true); });
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function (ev) { b.addEventListener(ev, function () { mostra(false); }); });
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mostra(true); } });
    b.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') mostra(false); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    return b;
  }

  function creaCartaSegreta() {
    var c = carte()[stato.carta];
    var m = MODI[stato.modo];
    return el('div', { class: 'carta-segreta', 'aria-live': 'polite', style: { '--colore-modo': m.colore } }, [
      el('span', { class: 'carta-modo', text: m.icona + ' ' + m.nome }),
      el('p', { class: 'carta-parola', text: c.parola }),
      stato.modo === 'taboo'
        ? el('div', { class: 'carta-vietate' }, [el('span', { text: '🚫 Non dire:' })].concat(c.vietate.map(function (v) { return el('span', { class: 'vietata', text: v }); })))
        : el('p', { class: 'carta-consiglio', text: m.spiega })
    ]);
  }

  function disegnaCoperta() {
    var m = MODI[stato.modo];
    var segreta = creaCartaSegreta();
    area.appendChild(el('div', { class: 'tpm-coperta' }, [
      intestazioneTurno(),
      el('div', { class: 'tpm-modo-grande', style: { background: m.colore } }, [m.icona + ' ' + m.nome]),
      el('p', { class: 'tpm-avviso', text: '🙈 Tutti gli altri guardano da un\'altra parte!' }),
      el('div', { class: 'tpm-pulsanti' }, [
        bottoneSbircia(segreta),
        el('button', { type: 'button', class: 'btn btn-rosso btn-enorme', onclick: inizia }, ['▶ Via! (' + stato.durata + ' s)'])
      ]),
      segreta
    ]));
  }

  /* ---------------- Turno in corso ---------------- */

  function inizia() {
    if (stato.sottofase !== 'coperta') return;
    stato.sottofase = 'gioco';
    salva();
    disegna();
    timer.avvia();
  }

  function disegnaGioco() {
    var m = MODI[stato.modo];
    var segreta = creaCartaSegreta();
    nodi.segreta = segreta;
    var boxTimer = el('div', { class: 'tpm-timer' });
    nodi.passo = el('button', { type: 'button', class: 'btn btn-chiaro', onclick: passo }, []);
    var comandi = el('div', { class: 'tpm-comandi' }, [
      boxTimer,
      el('p', { class: 'tpm-conteggio', html: 'Indovinate: <strong>' + stato.indovinate + '</strong>' }),
      bottoneSbircia(segreta),
      el('button', { type: 'button', class: 'btn btn-verde btn-grande', onclick: indovinata }, ['✅ Indovinata! +1']),
      nodi.passo,
      stato.modo === 'taboo' ? el('button', { type: 'button', class: 'btn btn-rosso btn-grande btn-buzz', onclick: buzz }, ['🔔 Buzz! −1']) : null
    ]);
    var principale;
    if (stato.modo === 'pictionary') {
      principale = creaLavagna();
    } else {
      principale = el('div', { class: 'tpm-scena', style: { '--colore-modo': m.colore } }, [
        el('span', { class: 'tpm-icona-grande', text: m.icona }),
        el('p', { text: m.spiega }),
        intestazioneTurno()
      ]);
    }
    area.appendChild(el('div', { class: 'tpm-gioco modo-' + stato.modo }, [principale, comandi, segreta]));
    timer = window.GN.timer.crea(boxTimer, { secondi: stato.durata, alTermine: tempoFinito });
    aggiornaPasso();
    if (lavagna) lavagna.ridimensiona();
  }

  function aggiornaPasso() {
    var rimasti = 2 - stato.passi;
    nodi.passo.textContent = '⏭ Passo (' + rimasti + ')';
    nodi.passo.disabled = rimasti <= 0;
  }

  function nuovaCarta() {
    pescaCarta();
    salva();
    var nuova = creaCartaSegreta();
    nodi.segreta.innerHTML = nuova.innerHTML;
    if (lavagna) lavagna.pulisci();
  }

  function indovinata() {
    if (stato.sottofase !== 'gioco') return;
    stato.indovinate++;
    squadre.aggiungi(squadre.turno(), 1);
    suoni.suona('giusto');
    var conteggio = area.querySelector('.tpm-conteggio strong');
    if (conteggio) conteggio.textContent = stato.indovinate;
    finestre.annuncia('Indovinata! +1', { tipo: 'successo', durata: 900, img: squadre.mascotteUrl(squadre.turno()) });
    nuovaCarta();
  }

  function passo() {
    if (stato.sottofase !== 'gioco' || stato.passi >= 2) return;
    stato.passi++;
    suoni.suona('giraCarta');
    aggiornaPasso();
    nuovaCarta();
  }

  function buzz() {
    if (stato.sottofase !== 'gioco' || stato.modo !== 'taboo') return;
    squadre.aggiungi(squadre.turno(), -1);
    suoni.suona('sbagliato');
    finestre.annuncia('🔔 BUZZ! −1', { tipo: 'errore', durata: 1000 });
    nuovaCarta();
  }

  function tempoFinito() {
    if (stato.sottofase !== 'gioco') return;
    stato.sottofase = 'riepilogo';
    salva();
    disegna();
  }

  function disegnaRiepilogo() {
    var c = carte()[stato.carta];
    var ultimo = stato.turniFatti + 1 >= stato.turniPerSquadra * 2;
    area.appendChild(el('div', { class: 'tpm-coperta' }, [
      el('p', { class: 'tpm-tempo', text: '⏰ Tempo scaduto!' }),
      el('p', { class: 'tpm-risultato', html: 'La <strong>' + squadre.squadra(squadre.turno()).nome + '</strong> ha indovinato <strong>' + stato.indovinate + '</strong> ' + (stato.indovinate === 1 ? 'parola' : 'parole') + '.' }),
      c ? el('p', { class: 'tpm-era', html: 'L\'ultima parola era: <strong>' + c.parola + '</strong>' }) : null,
      el('button', { type: 'button', class: 'btn btn-rosso btn-enorme', onclick: prossimoTurno }, [ultimo ? '🏆 Fine della partita' : 'Prossimo turno ▶'])
    ]));
  }

  function prossimoTurno() {
    if (stato.sottofase !== 'riepilogo') return;
    stato.turniFatti++;
    squadre.cambiaTurno();
    if (stato.turniFatti >= stato.turniPerSquadra * 2) {
      stato.fase = 'finito';
      salva();
      disegna();
      fine();
      return;
    }
    nuovoTurno();
  }

  /* ---------------- Lavagna (Pictionary) ---------------- */

  function creaLavagna() {
    var canvas = el('canvas', { class: 'lavagna-canvas', 'aria-label': 'Lavagna per disegnare' });
    var ctx = canvas.getContext('2d');
    var colore = COLORI_PENNA[0].valore;
    var spessore = SPESSORI[1].valore;
    var gomma = false;
    var disegnando = false;
    var ultimo = null;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    function pos(e) {
      var r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    function tratto(a, b) {
      ctx.globalCompositeOperation = gomma ? 'destination-out' : 'source-over';
      ctx.strokeStyle = colore;
      ctx.lineWidth = gomma ? spessore * 2.2 : spessore;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    canvas.addEventListener('pointerdown', function (e) {
      disegnando = true;
      ultimo = pos(e);
      tratto(ultimo, { x: ultimo.x + 0.1, y: ultimo.y + 0.1 });
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!disegnando) return;
      var p = pos(e);
      tratto(ultimo, p);
      ultimo = p;
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) { canvas.addEventListener(ev, function () { disegnando = false; }); });

    var strumenti = el('div', { class: 'lavagna-strumenti' });
    function seleziona(bottone) {
      Array.prototype.forEach.call(strumenti.querySelectorAll('.strumento-penna, .strumento-gomma'), function (b) { b.classList.remove('attivo'); });
      bottone.classList.add('attivo');
    }
    COLORI_PENNA.forEach(function (c, i) {
      var b = el('button', { type: 'button', class: 'strumento strumento-penna' + (i === 0 ? ' attivo' : ''), title: c.nome, 'aria-label': 'Colore ' + c.nome, style: { background: c.valore },
        onclick: function () { colore = c.valore; gomma = false; seleziona(b); } });
      strumenti.appendChild(b);
    });
    var gommaBtn = el('button', { type: 'button', class: 'strumento strumento-gomma', title: 'Gomma', 'aria-label': 'Gomma', onclick: function () { gomma = true; seleziona(gommaBtn); } }, ['🧽']);
    strumenti.appendChild(gommaBtn);
    var spessoriBox = el('div', { class: 'spessori' });
    SPESSORI.forEach(function (s, i) {
      var b = el('button', { type: 'button', class: 'strumento strumento-spessore' + (i === 1 ? ' attivo' : ''), title: s.nome, 'aria-label': 'Spessore ' + s.nome,
        onclick: function () {
          spessore = s.valore;
          Array.prototype.forEach.call(spessoriBox.children, function (x) { x.classList.remove('attivo'); });
          b.classList.add('attivo');
        } }, [el('span', { style: { width: Math.max(6, s.valore) + 'px', height: Math.max(6, s.valore) + 'px' } })]);
      spessoriBox.appendChild(b);
    });
    strumenti.appendChild(spessoriBox);
    strumenti.appendChild(el('button', { type: 'button', class: 'btn btn-chiaro strumento-cancella', onclick: function () { pulisci(); suoni.suona('giraCarta'); } }, ['🗑️ Cancella tutto']));

    var box = el('div', { class: 'lavagna' }, [strumenti, el('div', { class: 'lavagna-foglio' }, [canvas])]);

    function ridimensiona() {
      var foglio = canvas.parentNode;
      if (!foglio || !foglio.clientWidth) return;
      var w = foglio.clientWidth, h = foglio.clientHeight;
      var copia = document.createElement('canvas');
      copia.width = canvas.width; copia.height = canvas.height;
      if (canvas.width) copia.getContext('2d').drawImage(canvas, 0, 0);
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (copia.width) ctx.drawImage(copia, 0, 0, copia.width / dpr, copia.height / dpr);
    }
    function pulisci() {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.restore();
    }
    lavagna = { ridimensiona: ridimensiona, pulisci: pulisci };
    return box;
  }
  window.addEventListener('resize', function () { if (lavagna) lavagna.ridimensiona(); });

  /* ---------------- Fine ---------------- */

  function fine() {
    window.GN.interfaccia.vittoria({
      idPartita: stato.idPartita,
      dettagli: 'Turni giocati: ' + stato.turniFatti,
      alNuovaPartita: function () {
        squadre.azzera();
        stato = statoPreparazione(stato);
        salva();
        disegna();
      }
    });
  }

  function disegnaFinito() {
    area.appendChild(el('div', { class: 'preparazione' }, [
      el('h2', { text: 'Partita finita!' }),
      el('div', { class: 'preparazione-azioni' }, [el('button', { type: 'button', class: 'btn btn-oro btn-enorme', onclick: fine }, ['🏆 Mostra il vincitore'])])
    ]));
  }

  function azionePrincipale() {
    if (stato.fase === 'preparazione') avvia();
    else if (stato.fase === 'finito') fine();
    else if (stato.sottofase === 'modalita' && stato.sceltaModo === 'ruota') giraModo();
    else if (stato.sottofase === 'coperta') inizia();
    else if (stato.sottofase === 'riepilogo') prossimoTurno();
  }

  function disegna() {
    if (timer) timer.pausa();
    timer = null;
    lavagna = null;
    area.innerHTML = '';
    nodi = {};
    if (stato.fase === 'preparazione') disegnaPreparazione();
    else if (stato.fase === 'finito') disegnaFinito();
    else if (stato.sottofase === 'modalita') disegnaModalita();
    else if (stato.sottofase === 'coperta') disegnaCoperta();
    else if (stato.sottofase === 'gioco') disegnaGioco();
    else disegnaRiepilogo();
  }

  if (stato.fase !== 'preparazione') ui.mostraScheda('gioca');
  disegna();
})();
