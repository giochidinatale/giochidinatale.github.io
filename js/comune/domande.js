/* =========================================================
   domande.js — Domande del quiz (dati/quiz.js) pronte per il
   gioco: risposte mescolate, pulsanti A/B/C/D, esito.
   Usato dal Quiz e dalle caselle "domanda" del Gioco dell'oca.
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var el = u.el;
  var LETTERE = ['A', 'B', 'C', 'D', 'E', 'F'];

  /** Trasforma una domanda del file dati in una domanda "da giocare". */
  function prepara(q) {
    var d = {
      id: q.id, categoria: q.categoria, difficolta: q.difficolta || 1, tipo: q.tipo,
      testo: q.domanda, spiegazione: q.spiegazione || '', img: q.img || null
    };
    if (q.tipo === 'vero-falso') {
      d.opzioni = ['Vero', 'Falso'];
      d.giusta = q.risposta ? 0 : 1;
    } else {
      // nel file la prima opzione è quella giusta: qui le mescoliamo
      var ordine = u.mescola(q.opzioni.map(function (_, i) { return i; }));
      d.opzioni = ordine.map(function (i) { return q.opzioni[i]; });
      d.giusta = ordine.indexOf(0);
    }
    return d;
  }

  /** Elenco delle domande delle categorie scelte (tutte se l'elenco è vuoto). */
  function elenco(categorie) {
    var tutte = (window.DATI && window.DATI.quiz) || [];
    if (!categorie || !categorie.length) return tutte.slice();
    return tutte.filter(function (q) { return categorie.indexOf(q.categoria) >= 0; });
  }

  /** Pesca una domanda a caso non ancora usata. "usate" è un elenco di id (viene aggiornato). */
  function pesca(usate, categorie) {
    var lista = elenco(categorie);
    if (!lista.length) return null;
    var libere = lista.filter(function (q) { return usate.indexOf(q.id) < 0; });
    if (!libere.length) {                        // finite: si ricomincia il giro
      lista.forEach(function (q) { var k = usate.indexOf(q.id); if (k >= 0) usate.splice(k, 1); });
      libere = lista;
    }
    var q = u.scegli(libere);
    usate.push(q.id);
    return prepara(q);
  }

  function cerca(id) {
    var tutte = (window.DATI && window.DATI.quiz) || [];
    for (var i = 0; i < tutte.length; i++) if (tutte[i].id === id) return tutte[i];
    return null;
  }

  function stelle(n) {
    return '⭐'.repeat(Math.max(1, Math.min(3, n)));
  }

  /** Riquadro con categoria, testo ed eventuale figura. */
  function creaTesto(d) {
    var s = d.img ? u.soggetto(d.img) : null;
    return el('div', { class: 'domanda-testo' + (s ? ' con-figura' : '') }, [
      el('div', { class: 'domanda-etichette' }, [
        el('span', { class: 'domanda-categoria', text: d.categoria }),
        el('span', { class: 'domanda-difficolta', title: 'Difficoltà', text: stelle(d.difficolta) })
      ]),
      s ? el('img', { class: 'domanda-figura', src: u.percorso(s.img), alt: '' }) : null,
      el('p', { text: d.testo })
    ]);
  }

  /**
   * Pulsanti delle risposte. alClic(indice) viene chiamato al tocco.
   * Restituisce { elemento, mostraEsito(scelta), escludi(indice), blocca(si) }.
   */
  function creaOpzioni(d, alClic) {
    var bottoni = d.opzioni.map(function (testo, i) {
      return el('button', { type: 'button', class: 'opzione opzione-' + i, onclick: function () { alClic(i); } }, [
        el('span', { class: 'opzione-lettera', text: d.tipo === 'vero-falso' ? (i === 0 ? '✔' : '✘') : LETTERE[i] }),
        el('span', { class: 'opzione-testo', text: testo })
      ]);
    });
    var box = el('div', { class: 'opzioni-domanda' + (d.tipo === 'vero-falso' ? ' vero-falso' : '') + (d.opzioni.length > 2 ? ' quattro' : '') }, bottoni);
    return {
      elemento: box,
      bottoni: bottoni,
      mostraEsito: function (scelta) {
        bottoni.forEach(function (b, i) {
          b.disabled = true;
          if (i === d.giusta) b.classList.add('giusta');
          else if (i === scelta) b.classList.add('sbagliata');
          else b.classList.add('spenta');
        });
      },
      escludi: function (i) { bottoni[i].disabled = true; bottoni[i].classList.add('esclusa'); },
      blocca: function (si) { bottoni.forEach(function (b) { if (!b.classList.contains('esclusa')) b.disabled = !!si; }); }
    };
  }

  window.GN = window.GN || {};
  window.GN.domande = {
    prepara: prepara,
    pesca: pesca,
    elenco: elenco,
    cerca: cerca,
    creaTesto: creaTesto,
    creaOpzioni: creaOpzioni,
    LETTERE: LETTERE
  };
})();
