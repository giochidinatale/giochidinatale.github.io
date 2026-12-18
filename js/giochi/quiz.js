/* =========================================================
   quiz.js — Quiz di Natale
   Modalità a turni (timer, risposta "rubata" dall'altra
   squadra per metà punti) o a prenotazione (tasti A / L).
   Domande in dati/quiz.js.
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

  var ID = 'quiz';
  var CHIAVE = 'partita.quiz.stato';
  var PUNTI_GIUSTA = 2;
  var PUNTI_RUBATA = 1;

  var REGOLE = {
    obiettivo: 'Rispondere bene a più domande della squadra avversaria.',
    serve: ['La LIM o lo schermo grande', 'Due squadre', 'Ogni squadra sceglie a turno un portavoce'],
    passi: [
      { img: 'regalo-verde', testo: 'Sullo schermo compare una <strong>domanda</strong> con le risposte A, B, C e D (oppure Vero / Falso).' },
      { img: 'campanella', testo: '<strong>A turni:</strong> la domanda è per la squadra di turno. Avete <strong>30 secondi</strong> per decidere insieme: poi il portavoce tocca la risposta.' },
      { img: 'stella', testo: 'Risposta sbagliata o tempo finito? L\'altra squadra può <strong>rubare</strong> la domanda e rispondere per metà punti.' },
      { img: 'babbo-natale', testo: '<strong>A prenotazione:</strong> chi conosce la risposta preme per primo il suo pulsante (tasto <strong>A</strong> per la squadra 1, tasto <strong>L</strong> per la squadra 2) e risponde.' },
      { img: 'albero', testo: 'Dopo ogni risposta compare una breve <strong>spiegazione</strong>: leggetela insieme!' }
    ],
    punti: 'Risposta giusta: <strong>' + PUNTI_GIUSTA + ' punti</strong>. Domanda rubata all\'altra squadra: <strong>' + PUNTI_RUBATA + ' punto</strong>.',
    vince: 'Dopo l\'ultima domanda vince la squadra con <strong>più punti</strong>.',
    insegnante: {
      durata: '15–20 minuti con 10–15 domande.',
      preparazione: 'Scegliete la modalità, quante domande, il tempo e gli argomenti. Le domande si cambiano nel file <code>dati/quiz.js</code> (la prima risposta scritta è sempre quella giusta: il gioco le mescola).',
      varianti: [
        'Solo domande facili per scaldarsi, poi tutte.',
        'Prenotazione: perfetta per un ripasso veloce e rumoroso!',
        'Un solo argomento (per esempio Inglese natalizio o Matematica natalizia) per una verifica giocosa.'
      ],
      consigli: [
        'Con «Mostra la risposta» potete chiudere una domanda in qualunque momento.',
        'Se una risposta detta a voce è giusta ma con altre parole, usate +1 / −1 per sistemare i punti.',
        'In prenotazione, chi preme prima che la domanda sia letta tutta si prende il rischio!'
      ]
    }
  };

  var stato = archivio.leggi(CHIAVE, null) || statoPreparazione();
  var corrente = null;   // domanda in gioco: { d, opzioni, rispondente, tipo, sottofase }
  var timer = null;
  var nodi = {};

  function statoPreparazione(vecchio) {
    vecchio = vecchio || {};
    return {
      fase: 'preparazione',
      modo: vecchio.modo || 'turni',
      quante: vecchio.quante || 10,
      tempo: vecchio.tempo || 30,
      difficolta: vecchio.difficolta || 'tutte',
      categorie: vecchio.categorie || [],
      domande: [],
      indice: 0,
      giuste: [0, 0],
      usate: vecchio.usate || [],
      idPartita: null
    };
  }

  function salva() { archivio.scrivi(CHIAVE, stato); }

  var ui = window.GN.interfaccia.inizia({
    id: ID,
    titolo: 'Quiz di Natale',
    regole: REGOLE,
    azionePrincipale: azionePrincipale,
    tasti: [
      { tasto: 'a', descrizione: 'prenotazione della squadra 1', azione: function () { prenota(0); } },
      { tasto: 'l', descrizione: 'prenotazione della squadra 2', azione: function () { prenota(1); } }
    ],
    alRicomincia: function () {
      fermaTimer();
      stato = statoPreparazione(stato);
      salva();
      disegna();
    }
  });
  var area = ui.area;

  /* ---------------- Preparazione ---------------- */

  function scelte(titolo, nome, opzioni, scelto) {
    return el('fieldset', { class: 'gruppo' }, [
      el('legend', { text: titolo }),
      el('div', { class: 'scelte' }, opzioni.map(function (o) {
        return el('label', { class: 'scelta' }, [
          el('input', { type: 'radio', name: nome, value: String(o[0]), checked: String(o[0]) === String(scelto) }),
          el('span', { text: o[1] })
        ]);
      }))
    ]);
  }

  function disegnaPreparazione() {
    var categorie = window.DATI.categorieQuiz || [];
    var form = el('form', { class: 'preparazione', onsubmit: function (e) { e.preventDefault(); avvia(); } }, [
      el('h2', { text: 'Nuovo Quiz di Natale' }),
      el('div', { class: 'colonne-prep' }, [
        el('div', {}, [
          scelte('Come si gioca?', 'modo', [['turni', '🔁 A turni'], ['prenotazione', '🛎️ A prenotazione (A / L)']], stato.modo),
          scelte('Quante domande?', 'quante', [[5, '5'], [10, '10'], [15, '15'], [20, '20'], [30, '30']], stato.quante),
          scelte('Tempo per rispondere', 'tempo', [[20, '20 s'], [30, '30 s'], [45, '45 s'], [60, '60 s']], stato.tempo)
        ]),
        el('div', {}, [
          scelte('Difficoltà', 'difficolta', [['1', '⭐ Facili'], ['2', '⭐⭐ Facili e medie'], ['tutte', '⭐⭐⭐ Tutte']], stato.difficolta),
          el('fieldset', { class: 'gruppo' }, [
            el('legend', { text: 'Argomenti (nessuno scelto = tutti)' }),
            el('div', { class: 'scelte' }, categorie.map(function (c) {
              return el('label', { class: 'scelta' }, [
                el('input', { type: 'checkbox', name: 'categoria', value: c, checked: stato.categorie.indexOf(c) >= 0 }),
                el('span', { text: c })
              ]);
            }))
          ])
        ])
      ]),
      el('div', { class: 'preparazione-azioni' }, [
        el('button', { type: 'submit', class: 'btn btn-rosso btn-enorme' }, ['❓ Inizia il quiz'])
      ])
    ]);
    area.appendChild(form);
  }

  function avvia() {
    var form = area.querySelector('form.preparazione');
    if (form) {
      stato.modo = form.modo.value;
      stato.quante = Number(form.quante.value);
      stato.tempo = Number(form.tempo.value);
      stato.difficolta = form.difficolta.value;
      stato.categorie = Array.prototype.filter.call(form.querySelectorAll('input[name=categoria]'), function (c) { return c.checked; })
        .map(function (c) { return c.value; });
    }
    var pool = domande.elenco(stato.categorie).filter(function (q) {
      return stato.difficolta === 'tutte' || (q.difficolta || 1) <= Number(stato.difficolta);
    });
    if (!pool.length) {
      finestre.annuncia('Nessuna domanda con queste scelte', { tipo: 'errore', durata: 2200 });
      return;
    }
    // prima le domande non ancora usate nelle partite precedenti
    var nuove = u.mescola(pool.filter(function (q) { return stato.usate.indexOf(q.id) < 0; }));
    var vecchie = u.mescola(pool.filter(function (q) { return stato.usate.indexOf(q.id) >= 0; }));
    stato.domande = nuove.concat(vecchie).slice(0, stato.quante).map(function (q) { return q.id; });
    if (nuove.length < stato.quante) stato.usate = [];
    stato.domande.forEach(function (id) { if (stato.usate.indexOf(id) < 0) stato.usate.push(id); });
    stato.indice = 0;
    stato.giuste = [0, 0];
    stato.fase = 'gioco';
    stato.idPartita = u.nuovoId();
    salva();
    disegna();
  }

  /* ---------------- Domanda ---------------- */

  function fermaTimer() { if (timer) timer.pausa(); }

  function disegnaDomanda() {
    var q = domande.cerca(stato.domande[stato.indice]);
    if (!q) { prossima(); return; }
    var d = domande.prepara(q);
    corrente = { d: d, rispondente: null, tipo: null, sottofase: 'attesa' };

    nodi.timerBox = el('div', { class: 'quiz-timer' });
    timer = window.GN.timer.crea(nodi.timerBox, { secondi: stato.tempo, alTermine: tempoScaduto });
    corrente.opzioni = domande.creaOpzioni(d, scelta);
    nodi.stato = el('div', { class: 'quiz-stato', 'aria-live': 'polite' });
    nodi.spiegazione = el('p', { class: 'domanda-spiegazione', hidden: true });
    nodi.mostra = el('button', { type: 'button', class: 'btn btn-chiaro', onclick: function () { esito(-1); } }, ['👀 Mostra la risposta']);
    nodi.prossima = el('button', { type: 'button', class: 'btn btn-rosso', hidden: true, onclick: prossima }, [
      stato.indice + 1 >= stato.domande.length ? '🏆 Fine del quiz' : 'Prossima domanda ▶'
    ]);

    var buzzer = function (s) {
      return el('button', { type: 'button', class: 'buzzer buzzer-' + s, onclick: function () { prenota(s); } }, [
        el('img', { src: squadre.mascotteUrl(s), alt: '' }),
        el('span', { text: s === 0 ? 'A' : 'L' })
      ]);
    };
    var prenotazione = stato.modo === 'prenotazione';
    nodi.buzzer = prenotazione ? [buzzer(0), buzzer(1)] : null;

    var radice = el('div', { class: 'quiz' + (prenotazione ? ' quiz-prenotazione' : '') }, [
      el('div', { class: 'quiz-contatore', text: 'Domanda ' + (stato.indice + 1) + ' di ' + stato.domande.length }),
      el('div', { class: 'quiz-centro' }, [domande.creaTesto(d), nodi.timerBox]),
      corrente.opzioni.elemento,
      el('div', { class: 'quiz-fondo' }, [
        prenotazione ? nodi.buzzer[0] : null,
        el('div', { class: 'quiz-messaggi' }, [nodi.stato, nodi.spiegazione,
          el('div', { class: 'quiz-azioni' }, [nodi.mostra, nodi.prossima])]),
        prenotazione ? nodi.buzzer[1] : null
      ])
    ]);
    area.appendChild(radice);

    if (prenotazione) {
      corrente.opzioni.blocca(true);
      nodi.stato.innerHTML = '🛎️ Chi sa la risposta si prenota! Squadra 1: tasto <kbd>A</kbd> · Squadra 2: tasto <kbd>L</kbd>';
      timer.avvia();
    } else {
      inizioRisposta(squadre.turno(), 'principale');
    }
    suoni.suona('estrazione');
  }

  function inizioRisposta(s, tipo) {
    corrente.rispondente = s;
    corrente.tipo = tipo;
    corrente.sottofase = 'risposta';
    corrente.opzioni.blocca(false);
    var punti = tipo === 'principale' ? PUNTI_GIUSTA : PUNTI_RUBATA;
    nodi.stato.innerHTML = '';
    nodi.stato.appendChild(el('img', { src: squadre.mascotteUrl(s), alt: '' }));
    nodi.stato.appendChild(el('span', { html: (tipo === 'rubata' ? '🦊 Può rubare la ' : 'Risponde la ') +
      '<strong>' + squadre.squadra(s).nome + '</strong> · ' + punti + (punti === 1 ? ' punto' : ' punti') }));
    nodi.stato.style.setProperty('--c', 'var(--colore-s' + s + ')');
    if (nodi.buzzer) nodi.buzzer.forEach(function (b, k) { b.classList.toggle('acceso', k === s); b.disabled = true; });
    timer.azzera(tipo === 'principale' ? stato.tempo : Math.ceil(stato.tempo / 2));
    timer.avvia();
  }

  function prenota(s) {
    if (stato.fase !== 'gioco' || !corrente || stato.modo !== 'prenotazione' || corrente.sottofase !== 'attesa') return;
    fermaTimer();
    suoni.suona('premio');
    squadre.impostaTurno(s);
    finestre.annuncia('Risponde la ' + squadre.squadra(s).nome + '!', { img: squadre.mascotteUrl(s), colore: squadre.squadra(s).colore, durata: 1100 });
    inizioRisposta(s, 'principale');
  }

  function scelta(i) {
    if (!corrente || corrente.sottofase !== 'risposta') {
      if (corrente && corrente.sottofase === 'attesa') finestre.annuncia('Prima prenotatevi!', { tipo: 'errore', durata: 1000 });
      return;
    }
    fermaTimer();
    var s = corrente.rispondente;
    if (i === corrente.d.giusta) {
      var punti = corrente.tipo === 'principale' ? PUNTI_GIUSTA : PUNTI_RUBATA;
      squadre.aggiungi(s, punti);
      stato.giuste[s]++;
      salva();
      suoni.suona('giusto');
      finestre.annuncia('Giusto! +' + punti, { tipo: 'successo', img: squadre.mascotteUrl(s), durata: 1200 });
      esito(i);
      return;
    }
    suoni.suona('sbagliato');
    corrente.opzioni.escludi(i);
    sbagliataOScaduta(i);
  }

  function tempoScaduto() {
    if (!corrente) return;
    if (corrente.sottofase === 'attesa') {          // nessuno si è prenotato
      finestre.annuncia('Tempo scaduto!', { tipo: 'errore', durata: 1200 });
      esito(-1);
      return;
    }
    if (corrente.sottofase === 'risposta') {
      finestre.annuncia('Tempo scaduto!', { tipo: 'errore', durata: 1200 });
      sbagliataOScaduta(-1);
    }
  }

  function sbagliataOScaduta(scelto) {
    if (corrente.tipo === 'principale') {
      var altra = 1 - corrente.rispondente;
      // se resta una sola risposta possibile non ha senso "rubare"
      var rimaste = corrente.opzioni.bottoni.filter(function (b) { return !b.classList.contains('esclusa'); }).length;
      if (rimaste > 1) { inizioRisposta(altra, 'rubata'); return; }
    }
    esito(scelto);
  }

  function esito(scelto) {
    if (!corrente || corrente.sottofase === 'esito') return;
    fermaTimer();
    corrente.sottofase = 'esito';
    corrente.opzioni.mostraEsito(scelto);
    if (nodi.buzzer) nodi.buzzer.forEach(function (b) { b.disabled = true; });
    nodi.stato.hidden = true;
    nodi.spiegazione.hidden = false;
    nodi.spiegazione.textContent = '💡 ' + corrente.d.spiegazione;
    nodi.mostra.hidden = true;
    nodi.prossima.hidden = false;
  }

  function prossima() {
    if (stato.fase !== 'gioco') return;
    fermaTimer();
    stato.indice++;
    if (stato.modo === 'turni') squadre.cambiaTurno();
    if (stato.indice >= stato.domande.length) {
      stato.fase = 'finito';
      salva();
      disegna();
      fine();
      return;
    }
    salva();
    disegna();
  }

  function fine() {
    var nomi = [squadre.squadra(0).nome, squadre.squadra(1).nome];
    window.GN.interfaccia.vittoria({
      idPartita: stato.idPartita,
      dettagli: 'Risposte giuste: ' + nomi[0] + ' ' + stato.giuste[0] + ' · ' + nomi[1] + ' ' + stato.giuste[1],
      alNuovaPartita: function () {
        squadre.azzera();
        stato = statoPreparazione(stato);
        salva();
        disegna();
      }
    });
  }

  function disegnaFinito() {
    area.appendChild(el('div', { class: 'preparazione quiz-finito' }, [
      el('h2', { text: 'Quiz finito!' }),
      el('p', { class: 'suggerimento', text: 'Risposte giuste: ' + squadre.squadra(0).nome + ' ' + stato.giuste[0] + ' · ' + squadre.squadra(1).nome + ' ' + stato.giuste[1] }),
      el('div', { class: 'preparazione-azioni' }, [
        el('button', { type: 'button', class: 'btn btn-oro btn-enorme', onclick: fine }, ['🏆 Mostra il vincitore'])
      ])
    ]));
  }

  function azionePrincipale() {
    if (stato.fase === 'preparazione') avvia();
    else if (stato.fase === 'finito') fine();
    else if (corrente && corrente.sottofase === 'esito') prossima();
    else if (timer && corrente && !timer.inCorso() && corrente.sottofase !== 'esito') timer.avvia();
  }

  function disegna() {
    fermaTimer();
    area.innerHTML = '';
    nodi = {};
    corrente = null;
    timer = null;
    if (stato.fase === 'preparazione') disegnaPreparazione();
    else if (stato.fase === 'finito') disegnaFinito();
    else disegnaDomanda();
  }

  if (stato.fase !== 'preparazione') ui.mostraScheda('gioca');
  disegna();
})();
