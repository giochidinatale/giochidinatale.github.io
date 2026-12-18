/* =========================================================
   dado.js — Dado animato
   Uso:
     var d = GN.dado.crea(contenitore);
     d.lancia().then(function (n) { ... });
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;

  // Posizioni dei pallini in una griglia 3x3 (0..8) per ogni faccia
  var FACCE = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8]
  };

  function crea(contenitore) {
    var pallini = [];
    var faccia = u.el('div', { class: 'dado-faccia' });
    for (var i = 0; i < 9; i++) {
      var p = u.el('span', { class: 'dado-pallino' });
      pallini.push(p);
      faccia.appendChild(p);
    }
    var dado = u.el('div', { class: 'dado', role: 'img', 'aria-label': 'Dado' }, [faccia]);
    contenitore.appendChild(dado);
    var valore = 1;
    var inLancio = false;

    function mostra(n) {
      valore = n;
      pallini.forEach(function (p, i) { p.classList.toggle('visibile', FACCE[n].indexOf(i) >= 0); });
      dado.setAttribute('aria-label', 'Dado: ' + n);
    }

    function lancia() {
      if (inLancio) return Promise.resolve(valore);
      inLancio = true;
      window.GN.suoni.suona('dado');
      var finale = u.casuale(1, 6);
      if (u.riduciMovimento()) {
        mostra(finale);
        inLancio = false;
        return Promise.resolve(finale);
      }
      dado.classList.add('dado-rotola');
      return new Promise(function (ok) {
        var giri = 0;
        var t = setInterval(function () {
          mostra(u.casuale(1, 6));
          if (++giri >= 9) {
            clearInterval(t);
            mostra(finale);
            dado.classList.remove('dado-rotola');
            inLancio = false;
            ok(finale);
          }
        }, 75);
      });
    }

    mostra(1);
    return {
      elemento: dado,
      lancia: lancia,
      valore: function () { return valore; },
      imposta: mostra
    };
  }

  window.GN = window.GN || {};
  window.GN.dado = { crea: crea };
})();
