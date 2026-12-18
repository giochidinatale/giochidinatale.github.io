/* =========================================================
   tombola.js — Tombola natalizia
   Modalità "figure" (24 soggetti, cartelle 3x3) oppure
   "numeri" (1–90, cartelle classiche da 15 numeri).
   Da 1 a 3 cartelle per squadra, segnatura automatica o
   manuale, premi in ordine, stampa delle cartelle in A4.
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var squadre = window.GN.squadre;
  var suoni = window.GN.suoni;
  var finestre = window.GN.finestre;
  var archivio = window.GN.archivio;
  var el = u.el;

  var ID = 'tombola';
  var CHIAVE = 'partita.tombola.stato';

  // Premi in ordine. "k" = numeri sulla stessa riga (modalità numeri).
  var PREMI = {
    figure: [
      { id: 'linea', nome: 'Linea', spiega: 'riga, colonna o diagonale' },
      { id: 'tombola', nome: 'Tombola', spiega: 'tutta la cartella' }
    ],
    numeri: [
      { id: 'ambo', nome: 'Ambo', k: 2, spiega: '2 sulla stessa riga' },
      { id: 'terno', nome: 'Terno', k: 3, spiega: '3 sulla stessa riga' },
      { id: 'quaterna', nome: 'Quaterna', k: 4, spiega: '4 sulla stessa riga' },
      { id: 'cinquina', nome: 'Cinquina', k: 5, spiega: 'riga completa' },
      { id: 'tombola', nome: 'Tombola', spiega: 'tutti i 15 numeri' }
    ]
  };
  var PUNTI_INIZIALI = {
    figure: { linea: 2, tombola: 5 },
    numeri: { ambo: 1, terno: 2, quaterna: 3, cinquina: 4, tombola: 5 }
  };

  // Linee della cartella 3x3 (indici delle caselle)
  var LINEE_3X3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

  var REGOLE = {
    obiettivo: 'Segnare per primi le figure (o i numeri) della propria cartella e vincere i premi.',
    serve: ['La LIM o lo schermo grande', 'Due squadre', 'Se volete giocare anche su carta: le cartelle stampate e qualche fagiolo per segnare'],
    passi: [
      { img: 'regalo-verde', testo: 'Ogni squadra ha da 1 a 3 <strong>cartelle</strong>: la prima squadra a sinistra, la seconda a destra.' },
      { img: 'pacco-bianco', testo: 'A turno, un giocatore preme <strong>Estrai!</strong> e al centro esce una figura (o un numero).' },
      { img: 'stella', testo: 'Se è sulla vostra cartella, la casella si <strong>segna</strong>. Con la segnatura a mano un compagno viene a toccarla: se sbaglia, la casella trema!' },
      { img: 'campanella', testo: 'Con le figure il primo premio è la <strong>Linea</strong>: una riga, una colonna o una diagonale. Con i numeri: <strong>ambo</strong> (2 numeri sulla stessa riga), <strong>terno</strong> (3), <strong>quaterna</strong> (4), <strong>cinquina</strong> (5).' },
      { img: 'albero', testo: 'L\'ultimo premio è la <strong>TOMBOLA</strong>: tutta la cartella segnata!' }
    ],
    punti: 'Ogni premio dà punti alla squadra che lo vince: li vedete scritti accanto ai premi. Ogni premio si vince <strong>una volta sola</strong>. Se due squadre lo fanno con la stessa estrazione, lo vincono tutte e due.',
    vince: 'Quando qualcuno fa tombola la partita finisce: vince la squadra con <strong>più punti</strong>.',
    insegnante: {
      durata: '15–20 minuti con le figure; 20–30 minuti con i numeri (con più cartelle si fa prima).',
      preparazione: 'Scegliete figure o numeri, quante cartelle per squadra e come si segna. Per giocare anche su carta usate il pulsante «Stampa» in alto: le cartelle escono in formato A4.',
      varianti: [
        'Segnatura a mano: un bambino della squadra viene a toccare la casella. Se tocca una figura che non è ancora uscita, la casella trema e non si segna.',
        'Su carta: stampate una cartella per ogni bambino e usate dei fagioli per segnare; il sito fa solo l\'estrazione.',
        'Con i numeri: ottimo ripasso della lettura dei numeri fino a 90… anche in inglese!',
        'I punti dei premi si cambiano prima di iniziare.'
      ],
      consigli: [
        'Dopo ogni estrazione il turno passa da solo all\'altra squadra: così premono «Estrai!» tutti i bambini, uno alla volta.',
        'Il tabellone al centro mostra tutto quello che è già uscito.',
        'Se la pagina si ricarica per sbaglio, la partita riprende da dove era.'
      ]
    }
  };

  var stato = archivio.leggi(CHIAVE, null) || statoPreparazione();
  var inEstrazione = false;
  var nodi = {};   // riferimenti agli elementi del tabellone di gioco

  function statoPreparazione(vecchio) {
    vecchio = vecchio || {};
    return {
      fase: 'preparazione',
      modalita: vecchio.modalita || 'figure',
      nCartelle: vecchio.nCartelle || 2,
      segnatura: vecchio.segnatura || 'auto',
      punti: {
        figure: Object.assign({}, PUNTI_INIZIALI.figure, (vecchio.punti || {}).figure),
        numeri: Object.assign({}, PUNTI_INIZIALI.numeri, (vecchio.punti || {}).numeri)
      },
      cartelle: [[], []],
      estratti: [],
      premi: [],
      idPartita: null
    };
  }

  function salva() { archivio.scrivi(CHIAVE, stato); }

  var ui = window.GN.interfaccia.inizia({
    id: ID,
    titolo: 'Tombola natalizia',
    regole: REGOLE,
    azionePrincipale: azionePrincipale,
    stampa: apriStampa,
    alRicomincia: function () {
      stato = statoPreparazione(stato);
      salva();
      disegna();
    }
  });
  var area = ui.area;

  /* =======================================================
     Generazione delle cartelle
     ======================================================= */

  function idFigure() { return window.DATI.soggetti.map(function (s) { return s.id; }); }

  function pool() {
    if (stato.modalita === 'figure') return idFigure();
    var n = [];
    for (var i = 1; i <= 90; i++) n.push(i);
    return n;
  }

  function cartellaFigure() {
    return u.mescola(idFigure()).slice(0, 9);
  }

  /** Cartella classica: 3 righe x 9 colonne, 15 numeri, 5 per riga, colonne per decine. */
  function cartellaNumeri() {
    for (var tentativo = 0; tentativo < 500; tentativo++) {
      var conte = [1, 1, 1, 1, 1, 1, 1, 1, 1];
      var extra = 6;
      while (extra > 0) {
        var c = u.casuale(0, 8);
        if (conte[c] < 3) { conte[c]++; extra--; }
      }
      var righe = [0, 0, 0];
      var occupata = [[], [], []];
      var ordine = u.mescola([0, 1, 2, 3, 4, 5, 6, 7, 8]).sort(function (a, b) { return conte[b] - conte[a]; });
      var ok = true;
      for (var i = 0; i < ordine.length && ok; i++) {
        var col = ordine[i];
        var candidati = [0, 1, 2].filter(function (r) { return righe[r] < 5; });
        if (candidati.length < conte[col]) { ok = false; break; }
        candidati = u.mescola(candidati).sort(function (a, b) { return righe[a] - righe[b]; }).slice(0, conte[col]);
        candidati.forEach(function (r) { righe[r]++; occupata[r][col] = true; });
      }
      if (!ok || righe[0] !== 5 || righe[1] !== 5 || righe[2] !== 5) continue;

      var valori = [];
      for (var k = 0; k < 27; k++) valori.push(null);
      for (var colonna = 0; colonna < 9; colonna++) {
        var da = colonna === 0 ? 1 : colonna * 10;
        var a = colonna === 8 ? 90 : colonna * 10 + 9;
        var possibili = [];
        for (var n = da; n <= a; n++) possibili.push(n);
        var scelti = u.mescola(possibili).slice(0, conte[colonna]).sort(function (x, y) { return x - y; });
        var j = 0;
        for (var r = 0; r < 3; r++) {
          if (occupata[r][colonna]) valori[r * 9 + colonna] = scelti[j++];
        }
      }
      return valori;
    }
    throw new Error('Impossibile generare la cartella');
  }

  function nuovaCartella(modalita) {
    var valori = modalita === 'figure' ? cartellaFigure() : cartellaNumeri();
    return { valori: valori, segnate: valori.map(function () { return false; }), vincenti: [] };
  }

  /* =======================================================
     Preparazione
     ======================================================= */

  function scelte(titolo, nome, opzioni, scelto) {
    return el('fieldset', { class: 'gruppo' }, [
      el('legend', { text: titolo }),
      el('div', { class: 'scelte' }, opzioni.map(function (o) {
        return el('label', { class: 'scelta' }, [
          el('input', { type: 'radio', name: nome, value: o[0], checked: String(o[0]) === String(scelto) }),
          el('span', { text: o[1] })
        ]);
      }))
    ]);
  }

  function campoPunti(modalita, id, nome) {
    return el('label', { class: 'riga-numero campo-premio' }, [
      el('span', { text: nome }),
      el('input', { type: 'number', class: 'campo-numero', name: 'punti-' + modalita + '-' + id, min: '0', max: '20', value: String(stato.punti[modalita][id]) })
    ]);
  }

  function disegnaPreparazione() {
    var puntiFigure = el('div', { class: 'premi-impostazioni solo-figure' }, PREMI.figure.map(function (p) { return campoPunti('figure', p.id, p.nome); }));
    var puntiNumeri = el('div', { class: 'premi-impostazioni solo-numeri' }, PREMI.numeri.map(function (p) { return campoPunti('numeri', p.id, p.nome); }));
    var form = el('form', { class: 'preparazione prep-tombola', onsubmit: function (e) { e.preventDefault(); avvia(); } }, [
      el('h2', { text: 'Nuova partita di Tombola' }),
      el('div', { class: 'colonne-prep' }, [
        el('div', {}, [
          scelte('Con che cosa giochiamo?', 'modalita', [['figure', '🖼️ Figure (cartelle 3 × 3)'], ['numeri', '🔢 Numeri da 1 a 90']], stato.modalita),
          scelte('Cartelle per squadra', 'nCartelle', [[1, '1'], [2, '2'], [3, '3']], stato.nCartelle),
          scelte('Chi segna le caselle?', 'segnatura', [['auto', '🤖 Il computer'], ['manuale', '✋ Un bambino alla LIM']], stato.segnatura)
        ]),
        el('fieldset', { class: 'gruppo' }, [
          el('legend', { text: 'Punti dei premi' }),
          puntiFigure, puntiNumeri
        ])
      ]),
      el('div', { class: 'preparazione-azioni' }, [
        el('button', { type: 'submit', class: 'btn btn-rosso btn-enorme' }, ['🎄 Distribuisci le cartelle'])
      ])
    ]);
    function mostraPunti() {
      var fig = form.modalita.value === 'figure';
      puntiFigure.hidden = !fig;
      puntiNumeri.hidden = fig;
    }
    form.addEventListener('change', mostraPunti);
    mostraPunti();
    area.appendChild(form);
  }

  function avvia() {
    var form = area.querySelector('form.prep-tombola');
    if (form) {
      stato.modalita = form.modalita.value;
      stato.nCartelle = Number(form.nCartelle.value);
      stato.segnatura = form.segnatura.value;
      ['figure', 'numeri'].forEach(function (m) {
        Object.keys(PUNTI_INIZIALI[m]).forEach(function (id) {
          var campo = form.querySelector('[name="punti-' + m + '-' + id + '"]');
          var n = campo && campo.value !== '' ? Math.round(Number(campo.value)) : NaN;
          stato.punti[m][id] = isNaN(n) ? PUNTI_INIZIALI[m][id] : Math.max(0, Math.min(20, n));
        });
      });
    }
    stato.cartelle = [0, 1].map(function () {
      var lista = [];
      for (var i = 0; i < stato.nCartelle; i++) lista.push(nuovaCartella(stato.modalita));
      return lista;
    });
    stato.estratti = [];
    stato.premi = PREMI[stato.modalita].map(function (p) {
      return { id: p.id, nome: p.nome, spiega: p.spiega, k: p.k || null, punti: stato.punti[stato.modalita][p.id], vincitori: null };
    });
    stato.idPartita = u.nuovoId();
    stato.fase = 'gioco';
    salva();
    suoni.suona('estrazione');
    disegna();
  }

  /* =======================================================
     Tabellone di gioco
     ======================================================= */

  function etichetta(valore) {
    if (stato.modalita === 'numeri') return String(valore);
    var s = u.soggetto(valore);
    return s ? s.nome : String(valore);
  }

  function contenutoValore(valore, conNome) {
    if (stato.modalita === 'numeri') return [el('span', { class: 'numero', text: String(valore) })];
    var s = u.soggetto(valore);
    return [
      el('img', { src: u.percorso(s.img), alt: '', draggable: 'false' }),
      conNome ? el('span', { class: 'nome-figura', text: s.nome }) : null
    ];
  }

  function creaCartella(s, c, cart) {
    var colonne = stato.modalita === 'figure' ? 3 : 9;
    var griglia = el('div', { class: 'cartella-griglia', style: { gridTemplateColumns: 'repeat(' + colonne + ', 1fr)' } });
    cart.valori.forEach(function (v, i) {
      if (v === null) {
        griglia.appendChild(el('span', { class: 'cella vuota', 'aria-hidden': 'true' }));
        return;
      }
      var cella = el('button', {
        type: 'button', class: 'cella', 'data-i': i,
        onclick: function () { toccaCella(s, c, i, cella); }
      }, contenutoValore(v, false));
      griglia.appendChild(cella);
    });
    var nodo = el('div', { class: 'cartella', 'data-s': s, 'data-c': c }, [
      el('span', { class: 'cartella-titolo', text: 'Cartella ' + (c + 1) }),
      griglia
    ]);
    return nodo;
  }

  function aggiornaCartelle() {
    [0, 1].forEach(function (s) {
      stato.cartelle[s].forEach(function (cart, c) {
        var nodo = nodi.colonne[s].querySelector('.cartella[data-c="' + c + '"]');
        if (!nodo) return;
        Array.prototype.forEach.call(nodo.querySelectorAll('button.cella'), function (cella) {
          var i = Number(cella.getAttribute('data-i'));
          var segnata = cart.segnate[i];
          cella.classList.toggle('segnata', segnata);
          cella.classList.toggle('vincente', cart.vincenti.indexOf(i) >= 0);
          cella.setAttribute('aria-label', etichetta(cart.valori[i]) + (segnata ? ', segnata' : ''));
          cella.setAttribute('aria-pressed', segnata ? 'true' : 'false');
        });
      });
    });
  }

  function colonnaSquadra(s) {
    var col = el('section', { class: 'colonna-tombola squadra-' + s, 'aria-label': 'Cartelle della ' + squadre.squadra(s).nome }, [
      el('div', { class: 'testa-colonna' }, [
        el('img', { src: squadre.mascotteUrl(s), alt: '' }),
        el('span', { text: squadre.squadra(s).nome })
      ]),
      el('div', { class: 'cartelle' }, stato.cartelle[s].map(function (cart, c) { return creaCartella(s, c, cart); }))
    ]);
    return col;
  }

  function disegnaUltimo() {
    var box = nodi.ultimo;
    box.innerHTML = '';
    var ultimo = stato.estratti[stato.estratti.length - 1];
    if (ultimo === undefined) {
      box.appendChild(el('span', { class: 'ultimo-vuoto', text: '?' }));
      return;
    }
    contenutoValore(ultimo, true).forEach(function (n) { if (n) box.appendChild(n); });
  }

  function disegnaTabellone() {
    var tab = nodi.tabellone;
    tab.innerHTML = '';
    var ultimo = stato.estratti[stato.estratti.length - 1];
    pool().forEach(function (v) {
      var uscito = stato.estratti.indexOf(v) >= 0;
      tab.appendChild(el('span', {
        class: 'casella-tab' + (uscito ? ' uscito' : '') + (v === ultimo ? ' ultimo' : ''),
        title: etichetta(v)
      }, stato.modalita === 'numeri' ? [String(v)] : [el('img', { src: u.percorso(u.soggetto(v).img), alt: etichetta(v) })]));
    });
    nodi.conteggio.textContent = 'Estratti: ' + stato.estratti.length + ' su ' + pool().length;
  }

  function disegnaPremi() {
    var lista = nodi.premi;
    lista.innerHTML = '';
    var prossimoTrovato = false;
    stato.premi.forEach(function (p) {
      var classe = 'premio';
      if (p.vincitori) classe += ' vinto';
      else if (!prossimoTrovato) { classe += ' in-palio'; prossimoTrovato = true; }
      var chi = p.vincitori
        ? el('span', { class: 'premio-chi' }, p.vincitori.map(function (s) {
          return el('img', { src: squadre.mascotteUrl(s), alt: squadre.squadra(s).nome, title: squadre.squadra(s).nome });
        }))
        : el('span', { class: 'premio-chi', text: '' });
      lista.appendChild(el('li', { class: classe, title: p.spiega }, [
        el('span', { class: 'premio-nome', text: p.nome }),
        el('span', { class: 'premio-punti', text: '+' + p.punti }),
        chi
      ]));
    });
  }

  function disegnaGioco() {
    nodi.colonne = [colonnaSquadra(0), colonnaSquadra(1)];
    nodi.ultimo = el('div', { class: 'ultimo-estratto', 'aria-live': 'polite' });
    nodi.bottone = el('button', { type: 'button', class: 'btn btn-rosso btn-estrai', onclick: estrai }, ['🎁 Estrai!']);
    nodi.conteggio = el('p', { class: 'conteggio' });
    nodi.premi = el('ul', { class: 'premi', 'aria-label': 'Premi' });
    nodi.tabellone = el('div', { class: 'tabellone tabellone-' + stato.modalita, 'aria-label': 'Tabellone degli estratti' });

    var estrazione = el('div', { class: 'estrazione' }, [
      nodi.ultimo,
      el('div', { class: 'estrai-box' }, [
        stato.fase === 'finito'
          ? el('button', { type: 'button', class: 'btn btn-oro btn-estrai', onclick: fine }, ['🏆 Vincitore'])
          : nodi.bottone,
        nodi.conteggio,
        el('p', { class: 'modo-segnatura', text: stato.segnatura === 'auto' ? '🤖 Segna il computer' : '✋ Segnate voi: toccate la casella' })
      ])
    ]);
    var centro = el('section', { class: 'centro-tombola' }, [estrazione, nodi.premi, nodi.tabellone]);

    var radice = el('div', { class: 'tombola modalita-' + stato.modalita + (stato.segnatura === 'manuale' ? ' segnatura-manuale' : '') }, [
      nodi.colonne[0], centro, nodi.colonne[1]
    ]);
    area.appendChild(radice);
    disegnaUltimo();
    disegnaTabellone();
    disegnaPremi();
    aggiornaCartelle();
    adatta();
  }

  /** Dimensiona le cartelle per riempire le colonne senza barre di scorrimento. */
  function adatta() {
    if (!nodi.colonne || !nodi.colonne[0].isConnected || !area.clientWidth) return;
    var figure = stato.modalita === 'figure';
    var celleX = figure ? 3 : 9;
    var celleY = 3;
    var n = stato.nCartelle;
    nodi.colonne.forEach(function (col) {
      var box = col.querySelector('.cartelle');
      var W = box.clientWidth;
      var H = box.clientHeight;
      var migliore = { lato: 0, per: 1 };
      for (var per = 1; per <= n; per++) {
        var file = Math.ceil(n / per);
        var spazioX = (per - 1) * 10 + per * 16;          // spazi e bordi delle cartelle
        var spazioY = (file - 1) * 10 + file * 34;        // titolo e bordi
        var lato = Math.min((W - spazioX) / (per * celleX), (H - spazioY) / (file * celleY));
        if (lato > migliore.lato) migliore = { lato: lato, per: per };
      }
      var lato = Math.max(24, Math.floor(migliore.lato) - 2);
      box.style.gridTemplateColumns = 'repeat(' + migliore.per + ', auto)';
      box.style.setProperty('--cella', lato + 'px');
    });
    // tabellone delle figure: caselle quadrate, il più grandi possibile
    var tab = nodi.tabellone;
    if (figure && tab && tab.clientWidth) {
      var stile = getComputedStyle(tab);
      var tw = tab.clientWidth - parseFloat(stile.paddingLeft) - parseFloat(stile.paddingRight) - 5 * 4;
      var th = tab.clientHeight - parseFloat(stile.paddingTop) - parseFloat(stile.paddingBottom) - 3 * 4;
      var t = Math.max(20, Math.floor(Math.min(tw / 6, th / 4)));
      tab.style.gridTemplateColumns = 'repeat(6, ' + t + 'px)';
      tab.style.gridTemplateRows = 'repeat(4, ' + t + 'px)';
    }
  }
  window.addEventListener('resize', adatta);

  /* =======================================================
     Estrazione, segnatura e premi
     ======================================================= */

  function estrai() {
    if (stato.fase !== 'gioco' || inEstrazione) return;
    var tutti = pool();
    var rimasti = tutti.filter(function (v) { return stato.estratti.indexOf(v) < 0; });
    if (!rimasti.length) {
      finestre.annuncia('Sono già usciti tutti!', { tipo: 'info' });
      return;
    }
    inEstrazione = true;
    nodi.bottone.disabled = true;
    var finale = u.scegli(rimasti);

    function concludi() {
      stato.estratti.push(finale);
      suoni.suona('estrazione');
      disegnaUltimo();
      nodi.ultimo.classList.remove('appare');
      void nodi.ultimo.offsetWidth;
      nodi.ultimo.classList.add('appare');
      if (stato.segnatura === 'auto') {
        [0, 1].forEach(function (s) {
          stato.cartelle[s].forEach(function (cart) {
            cart.valori.forEach(function (v, i) { if (v === finale) cart.segnate[i] = true; });
          });
        });
      }
      disegnaTabellone();
      aggiornaCartelle();
      salva();
      controllaPremi();
      if (stato.fase === 'gioco') squadre.cambiaTurno();   // tocca all'altra squadra estrarre
      inEstrazione = false;
      nodi.bottone.disabled = false;
    }

    if (u.riduciMovimento()) { concludi(); return; }
    // animazione: scorrono velocemente figure (o numeri) a caso
    var giri = 0;
    nodi.ultimo.classList.add('mescola');
    var t = setInterval(function () {
      var finto = u.scegli(tutti);
      nodi.ultimo.innerHTML = '';
      contenutoValore(finto, false).forEach(function (n) { if (n) nodi.ultimo.appendChild(n); });
      suoni.suona('clic');
      if (++giri >= 14) {
        clearInterval(t);
        nodi.ultimo.classList.remove('mescola');
        concludi();
      }
    }, 75);
  }

  function toccaCella(s, c, i, cella) {
    if (stato.fase !== 'gioco') return;
    if (stato.segnatura !== 'manuale') return;
    var cart = stato.cartelle[s][c];
    var v = cart.valori[i];
    if (cart.segnate[i]) {
      cart.segnate[i] = false;   // un tocco sulla casella già segnata la libera (per correggere)
      suoni.suona('giraCarta');
    } else if (stato.estratti.indexOf(v) >= 0) {
      cart.segnate[i] = true;
      suoni.suona('punto');
    } else {
      suoni.suona('sbagliato');
      u.trema(cella);
      return;
    }
    aggiornaCartelle();
    salva();
    controllaPremi();
  }

  /** Celle che realizzano il premio p sulla cartella, oppure null. */
  function realizza(p, cart) {
    var segn = cart.segnate;
    if (stato.modalita === 'figure') {
      if (p.id === 'tombola') return segn.every(Boolean) ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : null;
      for (var l = 0; l < LINEE_3X3.length; l++) {
        if (LINEE_3X3[l].every(function (i) { return segn[i]; })) return LINEE_3X3[l];
      }
      return null;
    }
    // numeri
    var piene = [];
    cart.valori.forEach(function (v, i) { if (v !== null) piene.push(i); });
    if (p.id === 'tombola') return piene.every(function (i) { return segn[i]; }) ? piene : null;
    for (var r = 0; r < 3; r++) {
      var riga = [];
      for (var c = 0; c < 9; c++) {
        var idx = r * 9 + c;
        if (cart.valori[idx] !== null && segn[idx]) riga.push(idx);
      }
      if (riga.length >= p.k) return riga;
    }
    return null;
  }

  /** Assegna i premi raggiunti, uno dopo l'altro in ordine. Restituisce true se c'è un premio nuovo. */
  function controllaPremi() {
    var nuovi = [];
    for (var k = 0; k < stato.premi.length; k++) {
      var p = stato.premi[k];
      if (p.vincitori) continue;
      var vincitori = [];
      [0, 1].forEach(function (s) {
        stato.cartelle[s].forEach(function (cart) {
          var celle = realizza(p, cart);
          if (celle) {
            if (vincitori.indexOf(s) < 0) vincitori.push(s);
            celle.forEach(function (i) { if (cart.vincenti.indexOf(i) < 0) cart.vincenti.push(i); });
          }
        });
      });
      if (!vincitori.length) break;   // i premi si vincono in ordine
      p.vincitori = vincitori;
      vincitori.forEach(function (s) { squadre.aggiungi(s, p.punti); });
      nuovi.push(p);
    }
    if (!nuovi.length) return false;

    var tombola = nuovi.some(function (p) { return p.id === 'tombola'; });
    if (tombola) stato.fase = 'finito';
    salva();
    disegnaPremi();
    aggiornaCartelle();
    suoni.suona('premio');
    // annuncia i premi uno dopo l'altro
    nuovi.forEach(function (p, n) {
      setTimeout(function () {
        var chi = p.vincitori.length === 2 ? 'Tutte e due le squadre!' : squadre.squadra(p.vincitori[0]).nome;
        finestre.annuncia('🎉 ' + p.nome.toUpperCase() + '! ' + chi + ' +' + p.punti, {
          tipo: 'premio', durata: 2000,
          img: p.vincitori.length === 1 ? squadre.mascotteUrl(p.vincitori[0]) : null
        });
        if (n > 0) suoni.suona('premio');
      }, n * 2300);
    });
    if (tombola) {
      setTimeout(function () { disegna(); fine(); }, nuovi.length * 2300 + 200);
    }
    return true;
  }

  function fine() {
    var premiVinti = [0, 1].map(function (s) {
      return stato.premi.filter(function (p) { return p.vincitori && p.vincitori.indexOf(s) >= 0; }).map(function (p) { return p.nome; });
    });
    var dettagli = [0, 1].map(function (s) {
      return squadre.squadra(s).nome + ': ' + (premiVinti[s].length ? premiVinti[s].join(', ') : 'nessun premio');
    }).join(' · ');
    window.GN.interfaccia.vittoria({
      idPartita: stato.idPartita,
      dettagli: dettagli,
      alNuovaPartita: function () {
        squadre.azzera();
        stato = statoPreparazione(stato);
        salva();
        disegna();
      }
    });
  }

  function azionePrincipale() {
    if (stato.fase === 'preparazione') avvia();
    else if (stato.fase === 'gioco') estrai();
    else fine();
  }

  /* =======================================================
     Stampa delle cartelle (A4)
     ======================================================= */

  function apriStampa() {
    var inGioco = stato.fase !== 'preparazione';
    var contenuto = el('form', { class: 'form-stampa', onsubmit: function (e) { e.preventDefault(); } }, [
      inGioco ? el('label', { class: 'scelta' }, [
        el('input', { type: 'radio', name: 'cosa', value: 'partita', checked: true }),
        el('span', { text: 'Le cartelle di questa partita (' + (stato.nCartelle * 2) + ')' })
      ]) : null,
      el('label', { class: 'scelta' }, [
        el('input', { type: 'radio', name: 'cosa', value: 'nuove', checked: !inGioco }),
        el('span', { text: 'Cartelle nuove per giocare su carta' })
      ]),
      el('div', { class: 'riga-numero', style: { marginTop: '12px' } }, [
        el('span', { text: 'Quante?' }),
        el('input', { type: 'number', name: 'quante', class: 'campo-numero', min: '1', max: '60', value: '20' }),
        el('select', { name: 'modalita', class: 'campo-numero', style: { width: 'auto', padding: '0 10px' } }, [
          el('option', { value: 'figure', text: 'con le figure', selected: stato.modalita === 'figure' }),
          el('option', { value: 'numeri', text: 'con i numeri', selected: stato.modalita === 'numeri' })
        ])
      ])
    ]);
    finestre.finestra({
      titolo: '🖨️ Stampa le cartelle',
      contenuto: contenuto,
      pulsanti: [
        { testo: 'Annulla', classe: 'btn-chiaro' },
        { testo: '🖨️ Stampa', classe: 'btn-verde', azione: function () {
          var cosa = contenuto.cosa.value;
          if (cosa === 'partita') {
            var elenco = [];
            [0, 1].forEach(function (s) {
              stato.cartelle[s].forEach(function (cart, c) {
                elenco.push({ valori: cart.valori, titolo: squadre.squadra(s).nome + ' · cartella ' + (c + 1) });
              });
            });
            stampa(elenco, stato.modalita);
          } else {
            var mod = contenuto.modalita.value;
            var n = Math.max(1, Math.min(60, Math.round(Number(contenuto.quante.value)) || 1));
            var nuove = [];
            for (var i = 0; i < n; i++) nuove.push({ valori: nuovaCartella(mod).valori, titolo: 'Cartella n. ' + (i + 1) });
            stampa(nuove, mod);
          }
        } }
      ]
    });
  }

  function stampa(elenco, modalita) {
    var zona = document.getElementById('area-stampa');
    zona.innerHTML = '';
    var perPagina = modalita === 'numeri' ? 5 : 6;
    for (var i = 0; i < elenco.length; i += perPagina) {
      var pagina = el('div', { class: 'pagina-stampa stampa-' + modalita });
      elenco.slice(i, i + perPagina).forEach(function (cart) {
        var griglia = el('div', { class: 'stampa-griglia' }, cart.valori.map(function (v) {
          if (v === null) return el('div', { class: 'stampa-cella vuota' });
          if (modalita === 'numeri') return el('div', { class: 'stampa-cella', text: String(v) });
          var s = u.soggetto(v);
          return el('div', { class: 'stampa-cella' }, [el('img', { src: u.percorso(s.img), alt: '' }), el('span', { text: s.nome })]);
        }));
        pagina.appendChild(el('div', { class: 'stampa-cartella' }, [
          el('div', { class: 'stampa-titolo', text: '🎄 Tombola di Natale · ' + cart.titolo }), griglia
        ]));
      });
      zona.appendChild(pagina);
    }
    u.attendiImmagini(zona).then(function () { window.print(); });
  }

  /* =======================================================
     Disegno generale
     ======================================================= */

  function disegna() {
    area.innerHTML = '';
    nodi = {};
    if (stato.fase === 'preparazione') disegnaPreparazione();
    else disegnaGioco();
  }

  // Se il nome o la mascotte di una squadra cambiano, ridisegniamo le colonne
  squadre.ascolta(function (tipo) { if (tipo === 'config' && stato.fase !== 'preparazione') disegna(); });

  if (stato.fase !== 'preparazione') ui.mostraScheda('gioca');
  disegna();
})();
