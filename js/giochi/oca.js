/* =========================================================
   oca.js — Gioco dell'oca di Natale
   Tabellone di 63 caselle a serpentina, dado, caselle speciali
   con le illustrazioni e caselle "domanda" (da dati/quiz.js).
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var squadre = window.GN.squadre;
  var suoni = window.GN.suoni;
  var finestre = window.GN.finestre;
  var archivio = window.GN.archivio;
  var domande = window.GN.domande;
  var el = u.el;

  var ID = 'oca';
  var CHIAVE = 'partita.oca.stato';
  var ARRIVO = 63;
  var COLONNE = 9;
  var PUNTI_ARRIVO = 10;

  var REGALI = [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59];
  // Caselle speciali: img = figura, testo = cosa succede
  var SPECIALI = {
    6: { img: 'tazza-renna', breve: 'Vola alla 12', tipo: 'salto', a: 12, testo: 'La tazza della renna ti fa volare alla casella 12!' },
    19: { img: 'casetta', breve: 'Stop 1 turno', tipo: 'fermo', turni: 1, testo: 'Che calduccio nella casetta… salti 1 turno.' },
    31: { img: 'sciarpa', breve: 'Stop 2 turni', tipo: 'fermo', turni: 2, testo: 'La sciarpa si è aggrovigliata: fermi per 2 turni.' },
    42: { img: 'omino-zenzero', breve: 'Torna alla 39', tipo: 'salto', a: 39, testo: 'L\'omino di zenzero scappa indietro: torni alla casella 39.' },
    52: { img: 'pacco-bianco', breve: 'Stop 2 turni', tipo: 'fermo', turni: 2, testo: 'Un pacco enorme da incartare: fermi per 2 turni.' },
    58: { img: 'palla-rossa', breve: 'Torna alla 1', tipo: 'salto', a: 1, testo: 'Oh no, la pallina si è rotta! Si ricomincia dalla casella 1.' }
  };
  var FREQUENZE = {
    nessuna: { testo: 'Nessuna', ogni: 0 },
    poche: { testo: 'Poche (ogni 7)', ogni: 7 },
    normali: { testo: 'Normali (ogni 4)', ogni: 4 },
    tante: { testo: 'Tante (ogni 3)', ogni: 3 }
  };

  var REGOLE = {
    obiettivo: 'Arrivare per primi alla casella <strong>63</strong>, quella dell\'albero di Natale.',
    serve: ['La LIM o lo schermo grande', 'Due squadre: ognuna ha una pedina con la sua mascotte', 'Il dado (è sullo schermo)'],
    passi: [
      { img: 'babbo-natale', testo: 'Il giocatore di turno preme <strong>Tira il dado</strong>: la pedina avanza da sola.' },
      { img: 'regalo-verde', testo: 'Caselle <strong>regalo</strong>: avanzi di nuovo dello stesso numero!' },
      { img: 'tazza-renna', testo: 'Casella <strong>6</strong>, la tazza con la renna: voli alla 12.' },
      { img: 'casetta', testo: 'Casella <strong>19</strong>, la casetta: salti 1 turno. Caselle <strong>31</strong> (sciarpa) e <strong>52</strong> (pacco): fermi 2 turni.' },
      { img: 'omino-zenzero', testo: 'Casella <strong>42</strong>, l\'omino di zenzero: torni alla 39. Casella <strong>58</strong>, la pallina rotta: ricominci dalla 1!' },
      { img: 'stella', testo: 'Caselle con il <strong>?</strong>: una domanda per la squadra. Risposta giusta: avanzi di 2. Sbagliata: resti dove sei.' },
      { img: 'albero', testo: 'Al 63 si arriva con il numero <strong>esatto</strong>: i punti in più si contano tornando indietro.' }
    ],
    punti: 'Ogni risposta giusta vale <strong>1 punto</strong>. Chi arriva al 63 prende <strong>' + PUNTI_ARRIVO + ' punti</strong>.',
    vince: 'Vince la squadra che arriva <strong>per prima alla casella 63</strong>.',
    insegnante: {
      durata: '15–20 minuti.',
      preparazione: 'Scegliete quante caselle domanda volete e di quali argomenti. Poi «Inizia la partita».',
      varianti: [
        'Senza domande la partita è più veloce; con tante domande diventa un ripasso.',
        'Le domande sono quelle del Quiz, nel file <code>dati/quiz.js</code>.',
        'Per le domande voi confermate con ✅ o ❌: così potete accettare anche risposte dette con parole diverse.'
      ],
      consigli: [
        'Il riquadro «Cosa succede» racconta ogni mossa: leggetelo insieme ai bambini.',
        'Alla domanda risponde tutta la squadra, ma parla solo il portavoce di turno.',
        'Se la pagina si ricarica per sbaglio, le pedine restano dove erano.'
      ]
    }
  };

  var stato = archivio.leggi(CHIAVE, null) || statoPreparazione();
  var occupato = false;   // true durante animazioni e domande
  var nodi = {};
  var dado = null;

  function statoPreparazione(vecchio) {
    vecchio = vecchio || {};
    return {
      fase: 'preparazione',
      frequenza: vecchio.frequenza || 'normali',
      categorie: vecchio.categorie || [],
      posizioni: [0, 0],
      fermo: [0, 0],
      racconto: [],
      usate: vecchio.usate || [],
      ultimoDado: 1,
      idPartita: null
    };
  }

  function salva() { archivio.scrivi(CHIAVE, stato); }

  var ui = window.GN.interfaccia.inizia({
    id: ID,
    titolo: "Gioco dell'oca di Natale",
    regole: REGOLE,
    azionePrincipale: azionePrincipale,
    alRicomincia: function () {
      stato = statoPreparazione(stato);
      salva();
      disegna();
    }
  });
  var area = ui.area;

  /* ---------------- Caselle ---------------- */

  function tipoCasella(n) {
    if (n === ARRIVO) return 'arrivo';
    if (SPECIALI[n]) return 'speciale';
    if (REGALI.indexOf(n) >= 0) return 'regalo';
    var ogni = FREQUENZE[stato.frequenza].ogni;
    if (ogni && n % ogni === 0) return 'domanda';
    return 'normale';
  }

  /** Riga e colonna nella griglia (serpentina dal basso). */
  function posizioneGriglia(n) {
    var i = n - 1;
    var riga = Math.floor(i / COLONNE);            // 0 = in basso
    var col = riga % 2 === 0 ? i % COLONNE : COLONNE - 1 - (i % COLONNE);
    return { riga: 7 - riga, colonna: col + 2 };   // la colonna 1 è per la partenza
  }

  /* ---------------- Preparazione ---------------- */

  function disegnaPreparazione() {
    var categorie = window.DATI.categorieQuiz || [];
    var form = el('form', { class: 'preparazione', onsubmit: function (e) { e.preventDefault(); avvia(); } }, [
      el('h2', { text: "Nuova partita al Gioco dell'oca" }),
      el('fieldset', { class: 'gruppo' }, [
        el('legend', { text: 'Caselle domanda' }),
        el('div', { class: 'scelte' }, Object.keys(FREQUENZE).map(function (k) {
          return el('label', { class: 'scelta' }, [
            el('input', { type: 'radio', name: 'frequenza', value: k, checked: k === stato.frequenza }),
            el('span', { text: FREQUENZE[k].testo })
          ]);
        }))
      ]),
      el('fieldset', { class: 'gruppo' }, [
        el('legend', { text: 'Argomenti delle domande (nessuno scelto = tutti)' }),
        el('div', { class: 'scelte' }, categorie.map(function (c) {
          return el('label', { class: 'scelta' }, [
            el('input', { type: 'checkbox', name: 'categoria', value: c, checked: stato.categorie.indexOf(c) >= 0 }),
            el('span', { text: c })
          ]);
        }))
      ]),
      el('p', { class: 'suggerimento', text: 'Chi inizia? Premete «Sorteggia chi inizia» nella barra qui sopra.' }),
      el('div', { class: 'preparazione-azioni' }, [
        el('button', { type: 'submit', class: 'btn btn-rosso btn-enorme' }, ['🎲 Inizia la partita'])
      ])
    ]);
    area.appendChild(form);
  }

  function avvia() {
    var form = area.querySelector('form.preparazione');
    if (form) {
      stato.frequenza = form.frequenza.value;
      stato.categorie = Array.prototype.filter.call(form.querySelectorAll('input[name=categoria]'), function (c) { return c.checked; })
        .map(function (c) { return c.value; });
    }
    stato.fase = 'gioco';
    stato.posizioni = [0, 0];
    stato.fermo = [0, 0];
    stato.racconto = [];
    stato.idPartita = u.nuovoId();
    racconta('🎄 Si parte! Tocca alla ' + squadre.squadra(squadre.turno()).nome + '.');
    salva();
    suoni.suona('estrazione');
    disegna();
  }

  /* ---------------- Tabellone ---------------- */

  function creaCasella(n) {
    var tipo = tipoCasella(n);
    var p = posizioneGriglia(n);
    var figli = [el('span', { class: 'casella-numero', text: String(n) })];
    var titolo = 'Casella ' + n;
    if (tipo === 'regalo') {
      figli.push(el('img', { src: u.percorso('assets/img/regalo-verde.jpg'), alt: '' }));
      titolo += ': regalo, avanzi ancora';
    } else if (tipo === 'speciale') {
      figli.push(el('img', { src: u.percorso(u.soggetto(SPECIALI[n].img).img), alt: '' }));
      figli.push(el('span', { class: 'casella-effetto', text: SPECIALI[n].breve }));
      titolo += ': ' + SPECIALI[n].breve;
    } else if (tipo === 'domanda') {
      figli.push(el('span', { class: 'casella-domanda', text: '?' }));
      titolo += ': domanda';
    } else if (tipo === 'arrivo') {
      figli.push(el('img', { src: u.percorso('assets/img/albero.jpg'), alt: '' }));
      figli.push(el('span', { class: 'casella-effetto', text: 'Arrivo!' }));
      titolo += ': arrivo';
    }
    return el('div', {
      class: 'casella casella-' + tipo + ' riga-' + (p.riga % 2), 'data-n': n, title: titolo,
      style: { gridRow: String(p.riga), gridColumn: String(p.colonna) }
    }, figli);
  }

  function disegnaGioco() {
    var tabellone = el('div', { class: 'tabellone-oca', 'aria-label': 'Tabellone del gioco dell\'oca' });
    tabellone.appendChild(el('div', { class: 'oca-titolo', style: { gridRow: '1 / 7', gridColumn: '1' } }, [
      el('img', { src: u.percorso('assets/img/albero.jpg'), alt: '' }),
      el('span', { text: 'Gioco dell\'oca di Natale' })
    ]));
    tabellone.appendChild(el('div', { class: 'casella casella-partenza', 'data-n': 0, style: { gridRow: '7', gridColumn: '1' } }, [
      el('span', { class: 'casella-effetto', text: 'Partenza' })
    ]));
    for (var n = 1; n <= ARRIVO; n++) tabellone.appendChild(creaCasella(n));

    nodi.pedine = [0, 1].map(function (s) {
      var p = el('div', { class: 'pedina pedina-' + s, 'aria-hidden': 'true' }, [
        el('img', { src: squadre.mascotteUrl(s), alt: '' }),
        el('span', { class: 'pedina-fermo' })
      ]);
      tabellone.appendChild(p);
      return p;
    });
    nodi.tabellone = tabellone;

    var boxDado = el('div', { class: 'oca-dado' });
    dado = window.GN.dado.crea(boxDado);
    dado.imposta(stato.ultimoDado || 1);
    nodi.bottone = stato.fase === 'finito'
      ? el('button', { type: 'button', class: 'btn btn-oro btn-tira', onclick: fine }, ['🏆 Vincitore'])
      : el('button', { type: 'button', class: 'btn btn-rosso btn-tira', onclick: tira }, ['🎲 Tira il dado']);
    nodi.racconto = el('ol', { class: 'racconto', 'aria-live': 'polite' });
    nodi.posizioni = el('div', { class: 'oca-posizioni' });

    var lato = el('aside', { class: 'oca-lato' }, [
      el('div', { class: 'oca-comandi' }, [boxDado, nodi.bottone]),
      nodi.posizioni,
      el('h3', { class: 'racconto-titolo', text: '📖 Cosa succede' }),
      nodi.racconto
    ]);
    area.appendChild(el('div', { class: 'oca' }, [tabellone, lato]));
    aggiornaRacconto();
    aggiornaPosizioni();
    requestAnimationFrame(function () { posizionaPedine(true); });
  }

  /** Mette le pedine sulle loro caselle (due pedine sulla stessa casella si affiancano). */
  function posizionaPedine(subito) {
    if (!nodi.tabellone || !nodi.tabellone.isConnected) return;
    var tab = nodi.tabellone.getBoundingClientRect();
    [0, 1].forEach(function (s) {
      var n = stato.posizioni[s];
      var c = nodi.tabellone.querySelector('[data-n="' + n + '"]');
      if (!c) return;
      var r = c.getBoundingClientRect();
      var lato = Math.min(r.width * 0.7, r.height * 0.78);
      var insieme = stato.posizioni[0] === stato.posizioni[1];
      var dx = insieme ? (s === 0 ? -lato * 0.3 : lato * 0.3) : 0;
      var p = nodi.pedine[s];
      p.style.width = lato + 'px';
      p.style.height = lato + 'px';
      if (subito) p.style.transition = 'none';
      p.style.transform = 'translate(' + (r.left - tab.left + r.width / 2 - lato / 2 + dx) + 'px,' + (r.top - tab.top + r.height / 2 - lato / 2 + r.height * 0.08) + 'px)';
      if (subito) { void p.offsetWidth; p.style.transition = ''; }
      p.querySelector('.pedina-fermo').textContent = stato.fermo[s] ? '💤' + stato.fermo[s] : '';
      p.classList.toggle('di-turno', squadre.turno() === s && stato.fase === 'gioco');
    });
  }
  window.addEventListener('resize', function () { posizionaPedine(true); });
  squadre.ascolta(function () { posizionaPedine(false); });

  function aggiornaPosizioni() {
    if (!nodi.posizioni) return;
    nodi.posizioni.innerHTML = '';
    [0, 1].forEach(function (s) {
      nodi.posizioni.appendChild(el('div', { class: 'oca-posizione squadra-' + s }, [
        el('img', { src: squadre.mascotteUrl(s), alt: '' }),
        el('span', { text: 'Casella ' }),
        el('strong', { text: String(stato.posizioni[s]) }),
        stato.fermo[s] ? el('span', { class: 'fermo', text: ' · ferma ' + stato.fermo[s] + (stato.fermo[s] === 1 ? ' turno' : ' turni') }) : null
      ]));
    });
  }

  function racconta(testo) {
    stato.racconto.unshift(testo);
    stato.racconto = stato.racconto.slice(0, 12);
    aggiornaRacconto();
  }

  function aggiornaRacconto() {
    if (!nodi.racconto) return;
    nodi.racconto.innerHTML = '';
    stato.racconto.slice(0, 5).forEach(function (r, i) {
      nodi.racconto.appendChild(el('li', { class: i === 0 ? 'ultimo' : '', text: r }));
    });
  }

  /* ---------------- Movimento ---------------- */

  /** Elenco delle caselle attraversate avanzando di "passi" (con rimbalzo al 63). */
  function percorso(da, passi) {
    var lista = [];
    var pos = da;
    var verso = 1;
    for (var k = 0; k < passi; k++) {
      if (pos === ARRIVO) verso = -1;
      pos += verso;
      lista.push(pos);
    }
    return lista;
  }

  function muoviPasso(s, caselle) {
    return new Promise(function (ok) {
      if (u.riduciMovimento() || !caselle.length) {
        if (caselle.length) stato.posizioni[s] = caselle[caselle.length - 1];
        posizionaPedine(false);
        setTimeout(ok, 150);
        return;
      }
      var i = 0;
      (function prossimo() {
        stato.posizioni[s] = caselle[i];
        posizionaPedine(false);
        suoni.suona('clic');
        i++;
        if (i < caselle.length) setTimeout(prossimo, 230);
        else setTimeout(ok, 320);
      })();
    });
  }

  function salta(s, a) {
    stato.posizioni[s] = a;
    nodi.pedine[s].classList.add('vola');
    posizionaPedine(false);
    return u.attendi(u.riduciMovimento() ? 100 : 900).then(function () { nodi.pedine[s].classList.remove('vola'); });
  }

  async function avanza(s, passi) {
    var cammino = percorso(stato.posizioni[s], passi);
    var rimbalzo = cammino.indexOf(ARRIVO) >= 0 && cammino[cammino.length - 1] !== ARRIVO;
    await muoviPasso(s, cammino);
    if (rimbalzo) racconta('↩️ Troppo lungo! Torna indietro fino alla casella ' + stato.posizioni[s] + '.');
  }

  /** Applica l'effetto della casella dove si trova la squadra s. */
  async function effettoCasella(s, valoreDado, conDomanda, giri) {
    var n = stato.posizioni[s];
    var nome = squadre.squadra(s).nome;
    if (n === ARRIVO) return 'arrivo';
    var tipo = tipoCasella(n);
    if (tipo === 'regalo' && giri < 6) {
      racconta('🎁 Casella ' + n + ': regalo! ' + nome + ' avanza ancora di ' + valoreDado + '.');
      suoni.suona('coppia');
      await u.attendi(500);
      await avanza(s, valoreDado);
      return effettoCasella(s, valoreDado, conDomanda, giri + 1);
    }
    if (tipo === 'speciale') {
      var sp = SPECIALI[n];
      racconta((sp.tipo === 'fermo' ? '💤 ' : '✨ ') + 'Casella ' + n + ': ' + sp.testo);
      finestre.annuncia(sp.breve, { img: u.percorso(u.soggetto(sp.img).img), tipo: sp.tipo === 'fermo' ? 'errore' : 'info', durata: 1500 });
      if (sp.tipo === 'salto') {
        suoni.suona(sp.a > n ? 'giusto' : 'sbagliato');
        await u.attendi(700);
        await salta(s, sp.a);
        return effettoCasella(s, valoreDado, conDomanda, giri + 1);
      }
      suoni.suona('menoPunto');
      stato.fermo[s] = sp.turni;
      return 'fermo';
    }
    if (tipo === 'domanda' && conDomanda) {
      var giusta = await faiDomanda(s);
      if (giusta) {
        squadre.aggiungi(s, 1);
        racconta('✅ Risposta giusta! ' + nome + ' prende 1 punto e avanza di 2.');
        await avanza(s, 2);
        return effettoCasella(s, valoreDado, false, giri + 1);
      }
      racconta('❌ Risposta sbagliata: ' + nome + ' resta sulla casella ' + n + '.');
    }
    return 'normale';
  }

  async function tira() {
    if (stato.fase !== 'gioco' || occupato || finestre.aperta()) return;
    occupato = true;
    nodi.bottone.disabled = true;
    var s = squadre.turno();
    var nome = squadre.squadra(s).nome;
    var valore = await dado.lancia();
    stato.ultimoDado = valore;
    var da = stato.posizioni[s];
    var cammino = percorso(da, valore);
    racconta('🎲 ' + nome + ' tira ' + valore + ' e va alla casella ' + cammino[cammino.length - 1] + '.');
    await avanza(s, valore);
    var esito = await effettoCasella(s, valore, true, 0);
    aggiornaPosizioni();
    salva();

    if (esito === 'arrivo') {
      stato.fase = 'finito';
      squadre.aggiungi(s, PUNTI_ARRIVO);
      racconta('🏁 ' + nome + ' arriva alla casella 63! Ha vinto!');
      salva();
      suoni.suona('premio');
      setTimeout(function () { disegna(); fine(); }, 1200);
      occupato = false;
      return;
    }
    passaTurno();
    occupato = false;
    nodi.bottone.disabled = false;
  }

  /** Passa il turno, saltando le squadre ferme. */
  function passaTurno() {
    squadre.cambiaTurno();
    for (var giro = 0; giro < 6; giro++) {
      var t = squadre.turno();
      if (!stato.fermo[t]) break;
      stato.fermo[t]--;
      racconta('💤 La ' + squadre.squadra(t).nome + ' è ferma e salta il turno' + (stato.fermo[t] ? ' (ne resta ' + stato.fermo[t] + ').' : '.'));
      squadre.cambiaTurno();
    }
    aggiornaPosizioni();
    posizionaPedine(false);
    salva();
  }

  /* ---------------- Domanda ---------------- */

  function faiDomanda(s) {
    return new Promise(function (ok) {
      var d = domande.pesca(stato.usate, stato.categorie);
      salva();
      if (!d) { ok(false); return; }
      suoni.suona('estrazione');
      var opzioni = domande.creaOpzioni(d, function () {});
      opzioni.bottoni.forEach(function (b) { b.tabIndex = -1; });
      var spiegazione = el('p', { class: 'domanda-spiegazione', hidden: true });
      var contenuto = el('div', { class: 'domanda-oca' }, [
        el('p', { class: 'domanda-per', html: 'Domanda per la <strong>' + squadre.squadra(s).nome + '</strong>' }),
        domande.creaTesto(d), opzioni.elemento, spiegazione
      ]);
      var esito = null;
      var f = finestre.finestra({
        titolo: '❓ Casella domanda',
        contenuto: contenuto,
        classe: 'finestra-domanda',
        chiudibile: false,
        pulsanti: [
          { testo: '❌ Sbagliata', classe: 'btn-chiaro', azione: function () { rivela(false); return false; } },
          { testo: '✅ Giusta', classe: 'btn-verde', azione: function () { rivela(true); return false; } }
        ]
      });
      function rivela(giusta) {
        if (esito !== null) return;
        esito = giusta;
        opzioni.mostraEsito(-1);
        spiegazione.hidden = false;
        spiegazione.textContent = '💡 ' + d.spiegazione;
        suoni.suona(giusta ? 'giusto' : 'sbagliato');
        var piede = f.elemento.querySelector('.finestra-piede');
        piede.innerHTML = '';
        piede.appendChild(el('button', { type: 'button', class: 'btn btn-rosso', onclick: function () { f.chiudi(); ok(giusta); } }, ['Continua ▶']));
        piede.querySelector('button').focus();
      }
    });
  }

  /* ---------------- Fine ---------------- */

  function fine() {
    var vincitore = stato.posizioni[0] === ARRIVO ? 0 : (stato.posizioni[1] === ARRIVO ? 1 : squadre.vincitore());
    window.GN.interfaccia.vittoria({
      vincitore: vincitore,
      idPartita: stato.idPartita,
      dettagli: 'Prima alla casella 63! Posizioni finali: ' + stato.posizioni[0] + ' e ' + stato.posizioni[1] + '.',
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
    else if (stato.fase === 'gioco') tira();
    else fine();
  }

  function disegna() {
    area.innerHTML = '';
    nodi = {};
    if (stato.fase === 'preparazione') disegnaPreparazione();
    else disegnaGioco();
  }

  if (stato.fase !== 'preparazione') ui.mostraScheda('gioca');
  disegna();
})();
