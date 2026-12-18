/* =========================================================
   nomi-cose-citta.js — Nomi, cose, città… di Natale
   Estrazione della lettera, timer, STOP!, tabella delle
   risposte con punteggio automatico (10 / 5 / 0), più manche.
   Categorie e lettere escluse in dati/categorie-nomi-cose-citta.js
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var squadre = window.GN.squadre;
  var suoni = window.GN.suoni;
  var finestre = window.GN.finestre;
  var archivio = window.GN.archivio;
  var el = u.el;

  var ID = 'nomi-cose-citta';
  var CHIAVE = 'partita.nomicose.stato';
  var ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  var REGOLE = {
    obiettivo: 'Trovare, per ogni categoria, una parola che inizia con la <strong>lettera estratta</strong>.',
    serve: ['Un foglio e una penna per ogni squadra (scrive un segretario)', 'La LIM o lo schermo grande', 'Tanta fantasia!'],
    passi: [
      { img: 'regalo-verde', testo: 'Sul foglio scrivete le categorie: <em>Nome, Cosa sotto l\'albero, Cibo delle feste…</em> (le vedete sullo schermo).' },
      { img: 'stella', testo: 'Si estrae una <strong>lettera</strong>. Parte il tempo!' },
      { img: 'babbo-natale', testo: 'La squadra decide sottovoce e il segretario scrive una parola per ogni categoria, che inizia con quella lettera.' },
      { img: 'campanella', testo: 'Quando il tempo finisce compare <strong>STOP!</strong> e si posano le penne.' },
      { img: 'albero', testo: 'Il portavoce legge le risposte; l\'insegnante le scrive sullo schermo e il computer conta i punti.' }
    ],
    punti: 'Risposta giusta e diversa da quella dell\'altra squadra: <strong>10 punti</strong>. Risposta uguale a quella dell\'altra squadra: <strong>5 punti</strong>. Vuota o sbagliata: <strong>0 punti</strong>.',
    vince: 'Dopo l\'ultima manche vince la squadra con <strong>più punti</strong>.',
    insegnante: {
      durata: '15–20 minuti (3 manche).',
      preparazione: 'Ogni squadra prepara un foglio con le categorie in colonna. Scegliete il tempo, quante manche e le lettere da escludere.',
      varianti: [
        'Categorie diverse? Si cambiano nel file <code>dati/categorie-nomi-cose-citta.js</code>.',
        'Più tempo (120 secondi) per i gruppi che scrivono con calma, meno per una sfida veloce.',
        'Si può chiedere di scrivere le parole in inglese!'
      ],
      consigli: [
        'Le risposte che non iniziano con la lettera giusta vengono segnate subito come non valide: un tocco sulla ✗ le rimette valide.',
        'Toccate la ✗ accanto a una risposta per renderla non valida (per esempio se non c\'entra con la categoria).',
        'Il segretario cambia a ogni manche: così scrivono tutti.'
      ]
    }
  };

  var stato = archivio.leggi(CHIAVE, null) || statoPreparazione();
  var timer = null;

  function statoPreparazione(vecchio) {
    vecchio = vecchio || {};
    return {
      fase: 'preparazione',
      durata: vecchio.durata || 90,
      nManche: vecchio.nManche || 3,
      escluse: vecchio.escluse || ((window.DATI && window.DATI.lettereEscluse) || []).slice(),
      categorie: [],
      manche: 0,
      usate: [],
      sottofase: 'lettera',
      lettera: null,
      risposte: [[], []],
      invalide: [[], []],
      totali: [],
      idPartita: null
    };
  }

  function salva() { archivio.scrivi(CHIAVE, stato); }

  var ui = window.GN.interfaccia.inizia({
    id: ID,
    titolo: 'Nomi, cose, città… di Natale',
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

  /* ---------------- Preparazione ---------------- */

  function disegnaPreparazione() {
    var form = el('form', { class: 'preparazione', onsubmit: function (e) { e.preventDefault(); avvia(); } }, [
      el('h2', { text: 'Nuova partita a Nomi, cose, città' }),
      el('div', { class: 'colonne-prep' }, [
        el('fieldset', { class: 'gruppo' }, [
          el('legend', { text: 'Tempo per scrivere' }),
          el('div', { class: 'scelte' }, [60, 90, 120].map(function (s) {
            return el('label', { class: 'scelta' }, [el('input', { type: 'radio', name: 'durata', value: String(s), checked: s === stato.durata }), el('span', { text: s + ' secondi' })]);
          }))
        ]),
        el('fieldset', { class: 'gruppo' }, [
          el('legend', { text: 'Quante manche?' }),
          el('div', { class: 'scelte' }, [1, 2, 3, 4, 5].map(function (n) {
            return el('label', { class: 'scelta' }, [el('input', { type: 'radio', name: 'nManche', value: String(n), checked: n === stato.nManche }), el('span', { text: String(n) })]);
          }))
        ])
      ]),
      el('fieldset', { class: 'gruppo' }, [
        el('legend', { text: 'Lettere escluse (toccatele per includerle o escluderle)' }),
        el('div', { class: 'lettere-escluse' }, ALFABETO.map(function (l) {
          return el('label', { class: 'chip-lettera' }, [el('input', { type: 'checkbox', name: 'esclusa', value: l, checked: stato.escluse.indexOf(l) >= 0 }), el('span', { text: l })]);
        }))
      ]),
      el('p', { class: 'suggerimento', text: 'Categorie: ' + (window.DATI.categorieNomiCose || []).join(' · ') }),
      el('div', { class: 'preparazione-azioni' }, [
        el('button', { type: 'submit', class: 'btn btn-rosso btn-enorme' }, ['✏️ Iniziamo!'])
      ])
    ]);
    area.appendChild(form);
  }

  function avvia() {
    var form = area.querySelector('form.preparazione');
    if (form) {
      stato.durata = Number(form.durata.value);
      stato.nManche = Number(form.nManche.value);
      stato.escluse = Array.prototype.filter.call(form.querySelectorAll('input[name=esclusa]'), function (c) { return c.checked; }).map(function (c) { return c.value; });
    }
    if (stato.escluse.length >= 26) {
      finestre.annuncia('Lasciate almeno una lettera!', { tipo: 'errore' });
      return;
    }
    stato.categorie = (window.DATI.categorieNomiCose || []).slice();
    stato.fase = 'gioco';
    stato.manche = 1;
    stato.usate = [];
    stato.totali = [];
    stato.idPartita = u.nuovoId();
    nuovaManche();
  }

  function nuovaManche() {
    stato.sottofase = 'lettera';
    stato.lettera = null;
    stato.risposte = [stato.categorie.map(function () { return ''; }), stato.categorie.map(function () { return ''; })];
    stato.invalide = [stato.categorie.map(function () { return false; }), stato.categorie.map(function () { return false; })];
    salva();
    disegna();
  }

  /* ---------------- Lettera e tempo ---------------- */

  function lettereDisponibili() {
    var libere = ALFABETO.filter(function (l) { return stato.escluse.indexOf(l) < 0 && stato.usate.indexOf(l) < 0; });
    if (!libere.length) libere = ALFABETO.filter(function (l) { return stato.escluse.indexOf(l) < 0; });
    return libere;
  }

  function disegnaLettera() {
    var grande = el('div', { class: 'lettera-grande', 'aria-live': 'polite' }, [stato.lettera || '?']);
    var bottone = el('button', { type: 'button', class: 'btn btn-rosso btn-enorme', onclick: estrai }, ['🔤 Estrai la lettera']);
    area.appendChild(el('div', { class: 'ncc-lettera' }, [
      el('p', { class: 'ncc-manche', text: 'Manche ' + stato.manche + ' di ' + stato.nManche }),
      grande, bottone,
      el('p', { class: 'ncc-categorie', text: stato.categorie.join(' · ') })
    ]));
  }

  function estrai() {
    if (stato.sottofase !== 'lettera') return;
    var libere = lettereDisponibili();
    var finale = u.scegli(libere);
    var grande = area.querySelector('.lettera-grande');
    var bottone = area.querySelector('.ncc-lettera .btn');
    bottone.disabled = true;
    function fatto() {
      stato.lettera = finale;
      stato.usate.push(finale);
      stato.sottofase = 'scrittura';
      salva();
      suoni.suona('estrazione');
      disegna();
    }
    if (u.riduciMovimento()) { fatto(); return; }
    var giri = 0;
    var t = setInterval(function () {
      grande.textContent = u.scegli(libere);
      suoni.suona('clic');
      if (++giri >= 16) { clearInterval(t); grande.textContent = finale; fatto(); }
    }, 70);
  }

  function disegnaScrittura() {
    var boxTimer = el('div', { class: 'ncc-timer' });
    var avviaBtn = el('button', { type: 'button', class: 'btn btn-verde btn-enorme', onclick: function () { timer.avvia(); aggiornaBottoni(); } }, ['▶ Via! Parte il tempo']);
    var stopBtn = el('button', { type: 'button', class: 'btn btn-rosso btn-enorme', onclick: stop }, ['✋ STOP!']);
    area.appendChild(el('div', { class: 'ncc-scrittura' }, [
      el('div', { class: 'ncc-sinistra' }, [
        el('p', { class: 'ncc-manche', text: 'Manche ' + stato.manche + ' di ' + stato.nManche + ' · la lettera è' }),
        el('div', { class: 'lettera-grande appare' }, [stato.lettera])
      ]),
      el('div', { class: 'ncc-centro' }, [
        el('ol', { class: 'ncc-elenco' }, stato.categorie.map(function (c) { return el('li', {}, [el('strong', { text: stato.lettera + '… ' }), c]); }))
      ]),
      el('div', { class: 'ncc-destra' }, [boxTimer, avviaBtn, stopBtn])
    ]));
    timer = window.GN.timer.crea(boxTimer, { secondi: stato.durata, alTermine: function () { mostraStop(); } });
    function aggiornaBottoni() { avviaBtn.hidden = timer.inCorso() || timer.rimanenti() < stato.durata; }
    aggiornaBottoni();
  }

  function stop() {
    if (stato.sottofase !== 'scrittura') return;
    if (timer) timer.pausa();
    suoni.suona('timerScaduto');
    mostraStop();
  }

  function mostraStop() {
    if (stato.sottofase !== 'scrittura') return;
    stato.sottofase = 'correzione';
    salva();
    area.appendChild(el('div', { class: 'stop-grande', role: 'alert' }, ['STOP!']));
    setTimeout(function () { if (stato.sottofase === 'correzione') disegna(); }, u.riduciMovimento() ? 1200 : 2200);
  }

  /* ---------------- Correzione e punti ---------------- */

  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function valida(s, r) {
    return !!String(stato.risposte[s][r]).trim() && !stato.invalide[s][r];
  }

  function puntiCella(s, r) {
    if (!valida(s, r)) return 0;
    if (valida(1 - s, r) && norm(stato.risposte[1 - s][r]) === norm(stato.risposte[s][r])) return 5;
    return 10;
  }

  function totaleManche(s) {
    return stato.categorie.reduce(function (t, _, r) { return t + puntiCella(s, r); }, 0);
  }

  function disegnaCorrezione() {
    var celle = [[], []];
    var totali = [];
    function aggiornaPunti() {
      [0, 1].forEach(function (s) {
        celle[s].forEach(function (c, r) {
          var p = puntiCella(s, r);
          c.punti.textContent = p;
          c.punti.className = 'ncc-punti p' + p;
          c.toggle.setAttribute('aria-pressed', stato.invalide[s][r] ? 'true' : 'false');
          c.riga.classList.toggle('non-valida', stato.invalide[s][r]);
        });
        totali[s].textContent = totaleManche(s);
      });
    }

    var intestazione = el('div', { class: 'ncc-riga ncc-intestazione' }, [
      el('span', { class: 'ncc-cat', text: 'Lettera ' + stato.lettera }),
      [0, 1].map(function (s) {
        return el('span', { class: 'ncc-squadra squadra-' + s }, [el('img', { src: squadre.mascotteUrl(s), alt: '' }), squadre.squadra(s).nome]);
      })
    ].flat());

    var righe = stato.categorie.map(function (cat, r) {
      var parti = [el('span', { class: 'ncc-cat', text: cat })];
      [0, 1].forEach(function (s) {
        var input = el('input', {
          type: 'text', class: 'ncc-input', value: stato.risposte[s][r], 'aria-label': cat + ' – ' + squadre.squadra(s).nome,
          autocomplete: 'off', spellcheck: 'false'
        });
        input.addEventListener('input', function () {
          stato.risposte[s][r] = input.value;
          if (!input.value.trim()) stato.invalide[s][r] = false;
          salva(); aggiornaPunti();
        });
        input.addEventListener('change', function () {
          // se non inizia con la lettera estratta la segniamo subito come non valida
          var v = norm(input.value);
          stato.invalide[s][r] = !!v && v[0] !== stato.lettera.toLowerCase();
          salva(); aggiornaPunti();
        });
        var toggle = el('button', { type: 'button', class: 'ncc-toggle', title: 'Risposta non valida', 'aria-label': 'Risposta non valida', onclick: function () {
          if (!String(stato.risposte[s][r]).trim()) return;
          stato.invalide[s][r] = !stato.invalide[s][r];
          suoni.suona('clic');
          salva(); aggiornaPunti();
        } }, ['✗']);
        var punti = el('span', { class: 'ncc-punti' });
        var cella = el('span', { class: 'ncc-cella squadra-' + s }, [input, toggle, punti]);
        celle[s][r] = { input: input, toggle: toggle, punti: punti, riga: cella };
        parti.push(cella);
      });
      return el('div', { class: 'ncc-riga' }, parti);
    });

    var piede = el('div', { class: 'ncc-riga ncc-piede' }, [
      el('span', { class: 'ncc-cat', text: 'Totale della manche' }),
      [0, 1].map(function (s) { totali[s] = el('strong', {}); return el('span', { class: 'ncc-totale squadra-' + s }, [totali[s]]); })
    ].flat());

    area.appendChild(el('div', { class: 'ncc-correzione' }, [
      el('div', { class: 'ncc-tabella', role: 'table' }, [intestazione].concat(righe).concat([piede])),
      el('div', { class: 'ncc-azioni' }, [
        el('span', { class: 'suggerimento', text: '10 = giusta e diversa · 5 = uguale all\'altra squadra · 0 = vuota o non valida (✗)' }),
        el('button', { type: 'button', class: 'btn btn-rosso', onclick: conferma }, [stato.manche >= stato.nManche ? '🏆 Conferma e vedi chi vince' : '✓ Conferma i punti e vai avanti'])
      ])
    ]));
    aggiornaPunti();
  }

  function conferma() {
    if (stato.sottofase !== 'correzione') return;
    var punti = [totaleManche(0), totaleManche(1)];
    squadre.aggiungi(0, punti[0]);
    squadre.aggiungi(1, punti[1]);
    stato.totali.push(punti);
    suoni.suona('premio');
    finestre.annuncia(squadre.squadra(0).nome + ' +' + punti[0] + ' · ' + squadre.squadra(1).nome + ' +' + punti[1], { tipo: 'premio', durata: 2000 });
    if (stato.manche >= stato.nManche) {
      stato.fase = 'finito';
      salva();
      disegna();
      setTimeout(fine, 900);
      return;
    }
    stato.manche++;
    squadre.cambiaTurno();
    nuovaManche();
  }

  function fine() {
    window.GN.interfaccia.vittoria({
      idPartita: stato.idPartita,
      dettagli: 'Manche: ' + stato.totali.map(function (t, i) { return (i + 1) + 'ª ' + t[0] + '–' + t[1]; }).join(' · '),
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
    else if (stato.sottofase === 'lettera') estrai();
    else if (stato.sottofase === 'scrittura' && timer && !timer.inCorso() && timer.rimanenti() > 0) { timer.avvia(); var b = area.querySelector('.ncc-destra .btn-verde'); if (b) b.hidden = true; }
  }

  function disegna() {
    if (timer) timer.pausa();
    timer = null;
    area.innerHTML = '';
    if (stato.fase === 'preparazione') disegnaPreparazione();
    else if (stato.fase === 'finito') disegnaFinito();
    else if (stato.sottofase === 'lettera') disegnaLettera();
    else if (stato.sottofase === 'scrittura') disegnaScrittura();
    else disegnaCorrezione();
  }

  if (stato.fase !== 'preparazione') ui.mostraScheda('gioca');
  disegna();
})();
