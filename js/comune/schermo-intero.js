/* =========================================================
   schermo-intero.js — Fullscreen API con ripiego per Safari
   Se il browser non lo permette (es. iPhone) il pulsante va
   nascosto: il gioco usa comunque tutta la finestra.
   ========================================================= */
(function () {
  'use strict';

  var ascoltatori = [];

  function supportato() {
    return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  }

  function attivo() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function entra(elemento) {
    elemento = elemento || document.documentElement;
    try {
      if (elemento.requestFullscreen) return elemento.requestFullscreen().catch(function () {});
      if (elemento.webkitRequestFullscreen) return elemento.webkitRequestFullscreen();
    } catch (e) { /* il browser ha rifiutato */ }
  }

  function esci() {
    try {
      if (document.exitFullscreen) return document.exitFullscreen().catch(function () {});
      if (document.webkitExitFullscreen) return document.webkitExitFullscreen();
    } catch (e) { /* niente */ }
  }

  function alterna(elemento) {
    if (attivo()) esci(); else entra(elemento);
  }

  function aggiorna() {
    document.documentElement.classList.toggle('in-schermo-intero', attivo());
    ascoltatori.forEach(function (fn) { fn(attivo()); });
  }
  document.addEventListener('fullscreenchange', aggiorna);
  document.addEventListener('webkitfullscreenchange', aggiorna);

  window.GN = window.GN || {};
  window.GN.schermoIntero = {
    supportato: supportato,
    attivo: attivo,
    entra: entra,
    esci: esci,
    alterna: alterna,
    ascolta: function (fn) { ascoltatori.push(fn); }
  };
})();
