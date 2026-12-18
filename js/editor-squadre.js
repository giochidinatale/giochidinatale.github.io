/* =========================================================
   editor-squadre.js — Finestra "Imposta squadre" della Home:
   nome, colore e mascotte di ogni squadra, numero di bambini
   e punti assegnati in classifica generale.
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var squadre = window.GN.squadre;
  var el = u.el;

  // Le mascotte si scelgono tra le 12 illustrazioni
  var MASCOTTE = ['babbo-natale', 'omino-zenzero', 'albero', 'tazza-renna', 'regalo-verde', 'pacco-bianco',
    'pallina', 'palla-rossa', 'sciarpa', 'casetta', 'albero-biscotto', 'biscotti'];

  function apri() {
    var cfg = squadre.config();
    var nomeSq = 'eq' + u.nuovoId();   // nomi unici per i gruppi di radio

    function colonnaSquadra(i) {
      var s = cfg.squadre[i];
      var campoNome = el('input', {
        type: 'text', class: 'campo-testo', maxlength: '28', value: s.nome,
        'aria-label': 'Nome della squadra ' + (i + 1),
        oninput: function () { s.nome = campoNome.value; }
      });

      var colori = el('div', { class: 'scelte scelte-colore', role: 'radiogroup', 'aria-label': 'Colore' },
        squadre.COLORI.map(function (c) {
          var input = el('input', { type: 'radio', name: nomeSq + 'c' + i, value: c.valore, checked: c.valore === s.colore,
            onchange: function () { s.colore = c.valore; aggiornaAnteprima(); } });
          return el('label', { class: 'scelta' }, [input, el('span', {}, [
            el('i', { class: 'campione', style: { background: c.valore } }), c.nome
          ])]);
        }));

      var mascotte = el('div', { class: 'scelte-mascotte', role: 'radiogroup', 'aria-label': 'Mascotte' },
        MASCOTTE.map(function (id) {
          var sog = u.soggetto(id);
          var input = el('input', { type: 'radio', name: nomeSq + 'm' + i, value: id, checked: id === s.mascotte,
            onchange: function () { s.mascotte = id; aggiornaAnteprima(); } });
          return el('label', { class: 'scelta-mascotte', title: sog.nome }, [input,
            el('img', { src: u.percorso(sog.img), alt: sog.nome })]);
        }));

      var anteprima = el('div', { class: 'anteprima-squadra' });
      function aggiornaAnteprima() {
        anteprima.innerHTML = '';
        anteprima.style.setProperty('--c', s.colore);
        anteprima.appendChild(el('img', { src: u.percorso(u.soggetto(s.mascotte).img), alt: '' }));
        anteprima.appendChild(el('span', { text: 'Squadra ' + (i + 1) }));
      }
      aggiornaAnteprima();

      return el('div', { class: 'colonna-squadra' }, [
        anteprima,
        el('label', { class: 'gruppo-titolo', text: 'Nome' }), campoNome,
        el('div', { class: 'gruppo-titolo', text: 'Colore' }), colori,
        el('div', { class: 'gruppo-titolo', text: 'Mascotte' }), mascotte
      ]);
    }

    function campoNumero(valore, min, max, etichetta, alCambio) {
      var c = el('input', { type: 'number', class: 'campo-numero', min: String(min), max: String(max), value: String(valore), 'aria-label': etichetta,
        onchange: function () {
          var n = Math.round(Number(c.value));
          if (isNaN(n)) n = valore;
          n = Math.min(max, Math.max(min, n));
          c.value = n; alCambio(n);
        } });
      return c;
    }

    var comuni = el('div', { class: 'impostazioni-comuni' }, [
      el('div', { class: 'riga-numero' }, [
        el('span', { text: 'Bambini per squadra:' }),
        campoNumero(cfg.giocatori, 1, 20, 'Bambini per squadra', function (n) { cfg.giocatori = n; })
      ]),
      el('div', { class: 'riga-numero' }, [
        el('span', { text: 'Punti in classifica al vincitore:' }),
        campoNumero(cfg.puntiVittoria, 0, 20, 'Punti al vincitore', function (n) { cfg.puntiVittoria = n; }),
        el('span', { text: 'pareggio:' }),
        campoNumero(cfg.puntiPareggio, 0, 20, 'Punti in caso di pareggio', function (n) { cfg.puntiPareggio = n; })
      ])
    ]);

    var contenuto = el('div', { class: 'editor-squadre' }, [
      el('div', { class: 'due-colonne' }, [colonnaSquadra(0), colonnaSquadra(1)]),
      comuni
    ]);

    window.GN.finestre.finestra({
      titolo: '👥 Imposta squadre',
      contenuto: contenuto,
      classe: 'finestra-squadre',
      pulsanti: [
        { testo: 'Valori iniziali', classe: 'btn-chiaro', azione: function () {
          squadre.salvaConfig(squadre.PREDEFINITA);
          window.GN.finestre.annuncia('Squadre ripristinate', { tipo: 'info' });
        } },
        { testo: 'Annulla', classe: 'btn-chiaro' },
        { testo: '✓ Salva', classe: 'btn-verde', azione: function () {
          // Le squadre devono distinguersi anche senza guardare il colore
          if (cfg.squadre[0].mascotte === cfg.squadre[1].mascotte || cfg.squadre[0].colore === cfg.squadre[1].colore) {
            window.GN.suoni.suona('sbagliato');
            window.GN.finestre.annuncia('Scegliete colori e mascotte diversi', { tipo: 'errore', durata: 2200 });
            return false;
          }
          [0, 1].forEach(function (i) {
            cfg.squadre[i].nome = (cfg.squadre[i].nome || '').trim() || squadre.PREDEFINITA.squadre[i].nome;
          });
          if (cfg.squadre[0].nome === cfg.squadre[1].nome) cfg.squadre[1].nome += ' 2';
          squadre.salvaConfig(cfg);
          window.GN.suoni.suona('giusto');
        } }
      ]
    });
  }

  window.GN = window.GN || {};
  window.GN.editorSquadre = { apri: apri };
})();
