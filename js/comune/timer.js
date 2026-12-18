/* =========================================================
   timer.js — Timer circolare riutilizzabile
   Uso:
     var t = GN.timer.crea(contenitore, { secondi: 30, alTermine: fn });
     t.avvia(); t.pausa(); t.azzera(60);
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var RAGGIO = 54;
  var CIRCONFERENZA = 2 * Math.PI * RAGGIO;

  function crea(contenitore, opz) {
    opz = opz || {};
    var totale = opz.secondi || 30;
    var rimasti = totale;        // secondi rimasti (con decimali)
    var partenza = 0;            // istante di avvio
    var rimastiAllaPartenza = totale;
    var intervallo = null;
    var ultimoIntero = Math.ceil(totale);

    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 120 120');
    svg.setAttribute('aria-hidden', 'true');
    var fondo = document.createElementNS(ns, 'circle');
    fondo.setAttribute('cx', 60); fondo.setAttribute('cy', 60); fondo.setAttribute('r', RAGGIO);
    fondo.setAttribute('class', 'timer-fondo');
    var arco = document.createElementNS(ns, 'circle');
    arco.setAttribute('cx', 60); arco.setAttribute('cy', 60); arco.setAttribute('r', RAGGIO);
    arco.setAttribute('class', 'timer-arco');
    arco.setAttribute('stroke-dasharray', CIRCONFERENZA);
    arco.setAttribute('transform', 'rotate(-90 60 60)');
    svg.appendChild(fondo); svg.appendChild(arco);

    var numero = u.el('div', { class: 'timer-numero', 'aria-live': 'off' });
    var radice = u.el('div', { class: 'timer', role: 'timer' }, [svg, numero]);
    contenitore.appendChild(radice);

    function disegna() {
      var frazione = totale > 0 ? Math.max(0, rimasti) / totale : 0;
      arco.setAttribute('stroke-dashoffset', CIRCONFERENZA * (1 - frazione));
      numero.textContent = rimasti >= 60 ? u.formattaTempo(rimasti) : String(Math.max(0, Math.ceil(rimasti)));
      radice.classList.toggle('timer-urgente', rimasti <= 5 && rimasti > 0);
      radice.classList.toggle('timer-finito', rimasti <= 0);
    }

    function passo() {
      rimasti = rimastiAllaPartenza - (performance.now() - partenza) / 1000;
      var intero = Math.ceil(rimasti);
      if (intero !== ultimoIntero) {
        ultimoIntero = intero;
        if (intero <= 5 && intero > 0) window.GN.suoni.suona('tic');
        if (opz.alTick) opz.alTick(intero);
      }
      if (rimasti <= 0) {
        rimasti = 0;
        ferma();
        disegna();
        window.GN.suoni.suona('timerScaduto');
        if (opz.alTermine) opz.alTermine();
        return;
      }
      disegna();
    }

    function avvia() {
      if (intervallo || rimasti <= 0) return;
      partenza = performance.now();
      rimastiAllaPartenza = rimasti;
      intervallo = setInterval(passo, 100);
      radice.classList.add('timer-attivo');
    }

    function ferma() {
      if (intervallo) clearInterval(intervallo);
      intervallo = null;
      radice.classList.remove('timer-attivo');
    }

    function azzera(secondi) {
      ferma();
      if (secondi) totale = secondi;
      rimasti = totale;
      ultimoIntero = Math.ceil(totale);
      disegna();
    }

    disegna();

    return {
      elemento: radice,
      avvia: avvia,
      pausa: ferma,
      riprendi: avvia,
      azzera: azzera,
      aggiungi: function (s) { rimasti = Math.max(0, rimasti + s); rimastiAllaPartenza += s; disegna(); },
      rimanenti: function () { return Math.max(0, rimasti); },
      inCorso: function () { return !!intervallo; },
      distruggi: function () { ferma(); radice.remove(); }
    };
  }

  window.GN = window.GN || {};
  window.GN.timer = { crea: crea };
})();
