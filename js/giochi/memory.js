/* =========================================================
   memory.js — Memory di Natale
   Griglie 4x4, 4x6, 6x6. Coppie figura/figura, figura/parola
   in italiano o figura/parola in inglese (da dati/soggetti.js).
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var squadre = window.GN.squadre;
  var suoni = window.GN.suoni;
  var finestre = window.GN.finestre;
  var archivio = window.GN.archivio;
  var el = u.el;

  var ID = 'memory';
  var CHIAVE = 'partita.memory.stato';

  var GRIGLIE = {
    '4x4': { righe: 4, colonne: 4, testo: '16 carte (4 × 4)' },
    '4x6': { righe: 4, colonne: 6, testo: '24 carte (4 × 6)' },
    '6x6': { righe: 6, colonne: 6, testo: '36 carte (6 × 6)' }
  };
  var VARIANTI = {
    immagini: 'Figura + figura',
    italiano: 'Figura + parola',
    inglese: 'Figura + parola in inglese'
  };

  var REGOLE = {
    obiettivo: 'Trovare più <strong>coppie di carte uguali</strong> della squadra avversaria.',
    serve: ['La LIM o lo schermo grande', 'Due squadre', 'Buona memoria… e un po\' di silenzio!'],
    passi: [
      { img: 'regalo-verde', testo: 'Le carte sono tutte <strong>coperte</strong>.' },
      { img: 'babbo-natale', testo: 'Il giocatore di turno viene alla lavagna e gira <strong>due carte</strong>. La squadra lo aiuta a scegliere.' },
      { img: 'stella', testo: 'Le due carte sono uguali? È una <strong>coppia</strong>! Restano scoperte e la squadra gioca ancora, con il compagno successivo.' },
      { img: 'fiocco-di-neve', testo: 'Sono diverse? Si rigirano dopo un secondo e <strong>tocca all\'altra squadra</strong>.' },
      { img: 'albero', testo: 'Con le parole, la coppia è una figura con il suo nome, in italiano o in inglese.' }
    ],
    punti: 'Ogni coppia trovata vale <strong>1 punto</strong>.',
    vince: 'Quando tutte le carte sono scoperte, vince la squadra con <strong>più punti</strong>.',
    insegnante: {
      durata: '10–15 minuti.',
      preparazione: 'Nessuna. Scegliete quante carte e che tipo di coppie, poi premete «Distribuisci le carte». Con «Sorteggia chi inizia» decidete chi parte.',
      varianti: [
        '16 carte per una partita veloce, 36 per una sfida lunga.',
        'Figura + parola in inglese: ripasso del lessico di Natale (Christmas tree, snowman, candle…).',
        'I nomi italiani e inglesi si cambiano nel file <code>dati/soggetti.js</code>.'
      ],
      consigli: [
        'Il numero del giocatore cambia da solo: così vengono alla lavagna tutti i bambini.',
        'Chi suggerisce ad alta voce aiuta anche gli avversari: decidete sottovoce!',
        'Con +1 / −1 potete correggere i punti in ogni momento.',
        'Se la pagina si ricarica per sbaglio, la partita riprende da dove era.'
      ]
    }
  };

  var stato = archivio.leggi(CHIAVE, null) || statoPreparazione('4x4', 'immagini');
  var scoperte = [];      // carte girate in questo turno (non ancora risolte)
  var bloccato = false;   // true mentre si aspetta che le carte si rigirino
  var tavolo = null;

  function statoPreparazione(griglia, variante) {
    return { fase: 'preparazione', griglia: griglia, variante: variante, carte: [], coppie: [0, 0], idPartita: null };
  }

  function salva() { archivio.scrivi(CHIAVE, stato); }

  var ui = window.GN.interfaccia.inizia({
    id: ID,
    titolo: 'Memory di Natale',
    regole: REGOLE,
    azionePrincipale: azionePrincipale,
    alRicomincia: function () {
      stato = statoPreparazione(stato.griglia, stato.variante);
      salva();
      disegna();
    }
  });
  var area = ui.area;

  /* ---------------- Preparazione ---------------- */

  function gruppoScelte(titolo, nome, opzioni, scelto) {
    return el('fieldset', { class: 'gruppo' }, [
      el('legend', { text: titolo }),
      el('div', { class: 'scelte' }, Object.keys(opzioni).map(function (k) {
        return el('label', { class: 'scelta' }, [
          el('input', { type: 'radio', name: nome, value: k, checked: k === scelto }),
          el('span', { text: typeof opzioni[k] === 'string' ? opzioni[k] : opzioni[k].testo })
        ]);
      }))
    ]);
  }

  function disegnaPreparazione() {
    var form = el('form', { class: 'preparazione', onsubmit: function (e) { e.preventDefault(); avvia(); } }, [
      el('h2', { text: 'Nuova partita di Memory' }),
      gruppoScelte('Quante carte?', 'griglia', GRIGLIE, stato.griglia),
      gruppoScelte('Che coppie?', 'variante', VARIANTI, stato.variante),
      el('p', { class: 'suggerimento', text: 'Chi inizia? Premete «Sorteggia chi inizia» nella barra qui sopra.' }),
      el('div', { class: 'preparazione-azioni' }, [
        el('button', { type: 'submit', class: 'btn btn-rosso btn-enorme' }, ['🃏 Distribuisci le carte'])
      ])
    ]);
    area.appendChild(form);
  }

  function avvia() {
    var form = area.querySelector('form.preparazione');
    var griglia = form ? form.griglia.value : stato.griglia;
    var variante = form ? form.variante.value : stato.variante;
    var g = GRIGLIE[griglia];
    var nCoppie = g.righe * g.colonne / 2;
    var scelti = u.mescola(window.DATI.soggetti).slice(0, nCoppie);
    var carte = [];
    scelti.forEach(function (s) {
      carte.push({ id: s.id, tipo: 'img', trovata: null });
      carte.push({ id: s.id, tipo: variante === 'immagini' ? 'img' : (variante === 'inglese' ? 'en' : 'it'), trovata: null });
    });
    stato = { fase: 'gioco', griglia: griglia, variante: variante, carte: u.mescola(carte), coppie: [0, 0], idPartita: u.nuovoId() };
    scoperte = [];
    bloccato = false;
    salva();
    suoni.suona('estrazione');
    disegna();
  }

  /* ---------------- Tavolo di gioco ---------------- */

  function testoCarta(c) {
    var s = u.soggetto(c.id);
    if (!s) return '?';
    return c.tipo === 'en' ? s.inglese : s.nome;
  }

  function creaCarta(c, i) {
    var s = u.soggetto(c.id);
    var fronte;
    if (c.tipo === 'img') {
      fronte = el('span', { class: 'faccia fronte' }, [el('img', { src: u.percorso(s.img), alt: '', draggable: 'false' })]);
    } else {
      fronte = el('span', { class: 'faccia fronte con-parola' }, [
        c.tipo === 'en' ? el('span', { class: 'lingua', text: 'EN' }) : null,
        el('span', { class: 'parola', text: testoCarta(c) })
      ]);
    }
    var b = el('button', { type: 'button', class: 'carta', 'data-i': i, onclick: function () { tocca(i); } }, [
      el('span', { class: 'carta-interno' }, [el('span', { class: 'faccia dorso' }), fronte])
    ]);
    aggiornaCarta(b, c, i);
    return b;
  }

  function aggiornaCarta(b, c, i) {
    var visibile = c.trovata !== null || scoperte.indexOf(i) >= 0 || stato.fase === 'finito';
    b.classList.toggle('girata', visibile);
    b.classList.toggle('trovata', c.trovata !== null);
    b.setAttribute('aria-label', visibile ? 'Carta ' + (i + 1) + ': ' + testoCarta(c) : 'Carta ' + (i + 1) + ', coperta');
    var vecchio = b.querySelector('.stemma');
    if (vecchio) vecchio.remove();
    if (c.trovata !== null) {
      b.style.setProperty('--c', 'var(--colore-s' + c.trovata + ')');
      b.querySelector('.fronte').appendChild(el('img', { class: 'stemma', src: squadre.mascotteUrl(c.trovata), alt: '' }));
    }
  }

  function aggiornaTutte() {
    if (!tavolo) return;
    Array.prototype.forEach.call(tavolo.children, function (b, i) { aggiornaCarta(b, stato.carte[i], i); });
    var info = area.querySelector('.memory-conta');
    if (info) info.innerHTML = 'Coppie trovate: <b>' + (stato.coppie[0] + stato.coppie[1]) + '</b> su ' + (stato.carte.length / 2);
  }

  function disegnaTavolo() {
    var g = GRIGLIE[stato.griglia];
    var conta = el('span', { class: 'memory-conta' });
    var barraInfo = el('div', { class: 'memory-info' }, [
      conta,
      stato.fase === 'finito'
        ? el('button', { type: 'button', class: 'btn btn-oro', onclick: fine }, ['🏆 Mostra il vincitore'])
        : el('span', { class: 'memory-variante', text: VARIANTI[stato.variante] })
    ]);
    tavolo = el('div', { class: 'tavolo', role: 'grid', 'aria-label': 'Carte del Memory' });
    tavolo.style.setProperty('--colonne', g.colonne);
    stato.carte.forEach(function (c, i) { tavolo.appendChild(creaCarta(c, i)); });
    area.appendChild(el('div', { class: 'memory' }, [barraInfo, tavolo]));
    aggiornaTutte();
    adatta();
  }

  /** Calcola la misura delle carte perché stiano tutte nello schermo. */
  function adatta() {
    if (!tavolo || !tavolo.isConnected || !area.clientWidth) return;
    var g = GRIGLIE[stato.griglia];
    var spazio = Math.max(6, Math.min(14, area.clientWidth / 120));
    var info = area.querySelector('.memory-info');
    var w = area.clientWidth - 24;
    var h = area.clientHeight - (info ? info.offsetHeight : 0) - 28;
    var maxL = (w - spazio * (g.colonne - 1)) / g.colonne;
    var maxA = (h - spazio * (g.righe - 1)) / g.righe;
    // carte quadrate, oppure un po' più larghe se avanza spazio (meglio per le parole)
    var alt = Math.max(40, Math.floor(Math.min(maxA, maxL)));
    var larg = Math.max(40, Math.floor(Math.min(maxL, alt * 1.35)));
    tavolo.style.setProperty('--alt', alt + 'px');
    tavolo.style.setProperty('--larg', larg + 'px');
    tavolo.style.setProperty('--spazio', spazio + 'px');
    // testo delle carte-parola: il più grande possibile che entra nella carta
    Array.prototype.forEach.call(tavolo.querySelectorAll('.parola'), function (p) {
      var parole = p.textContent.split(' ');
      var lunga = parole.reduce(function (m, x) { return Math.max(m, x.length); }, 1);
      var px = Math.floor(Math.min(alt * 0.22, (larg * 0.84) / (lunga * 0.58)));
      p.style.fontSize = px + 'px';
      while (px > 11 && (p.scrollWidth > p.clientWidth + 1 || p.scrollHeight > p.clientHeight + 1)) {
        px--;
        p.style.fontSize = px + 'px';
      }
    });
  }
  window.addEventListener('resize', adatta);

  /* ---------------- Mosse ---------------- */

  function tocca(i) {
    if (stato.fase !== 'gioco' || bloccato) return;
    var c = stato.carte[i];
    if (c.trovata !== null || scoperte.indexOf(i) >= 0) return;
    scoperte.push(i);
    suoni.suona('giraCarta');
    aggiornaTutte();
    if (scoperte.length < 2) return;

    bloccato = true;
    var a = stato.carte[scoperte[0]];
    var b = stato.carte[scoperte[1]];
    if (a.id === b.id) {
      setTimeout(function () { coppiaTrovata(a, b); }, 500);
    } else {
      setTimeout(function () { suoni.suona('menoPunto'); }, 450);
      setTimeout(function () {
        scoperte = [];
        bloccato = false;
        aggiornaTutte();
        squadre.cambiaTurno();
      }, 1200);
    }
  }

  function coppiaTrovata(a, b) {
    var t = squadre.turno();
    a.trovata = t;
    b.trovata = t;
    stato.coppie[t]++;
    scoperte = [];
    bloccato = false;
    squadre.aggiungi(t, 1);
    suoni.suona('coppia');
    var s = u.soggetto(a.id);
    var nome = stato.variante === 'inglese' ? s.inglese + ' = ' + s.nome : s.nome;
    var finita = stato.carte.every(function (c) { return c.trovata !== null; });
    if (finita) stato.fase = 'finito';
    salva();
    aggiornaTutte();
    finestre.annuncia('Coppia! ' + nome, { tipo: 'successo', img: u.percorso(s.img), colore: squadre.squadra(t).colore, durata: 1400 });
    if (finita) {
      setTimeout(function () { disegna(); fine(); }, 1500);
    } else {
      squadre.prossimoGiocatore(t);   // gioca ancora la stessa squadra, con il compagno successivo
    }
  }

  function fine() {
    var nomi = [squadre.squadra(0).nome, squadre.squadra(1).nome];
    window.GN.interfaccia.vittoria({
      idPartita: stato.idPartita,
      dettagli: 'Coppie trovate: ' + nomi[0] + ' ' + stato.coppie[0] + ' · ' + nomi[1] + ' ' + stato.coppie[1],
      alNuovaPartita: function () {
        squadre.azzera();
        stato = statoPreparazione(stato.griglia, stato.variante);
        salva();
        disegna();
      }
    });
  }

  function azionePrincipale() {
    if (stato.fase === 'preparazione') avvia();
    else if (stato.fase === 'finito') fine();
  }

  /* ---------------- Disegno generale ---------------- */

  function disegna() {
    area.innerHTML = '';
    tavolo = null;
    if (stato.fase === 'preparazione') disegnaPreparazione();
    else disegnaTavolo();
  }

  // Una partita interrotta riparte da dove era
  if (stato.fase !== 'preparazione') ui.mostraScheda('gioca');
  disegna();
})();
