/* =========================================================
   archivio.js — Salvataggio sicuro dei dati nel browser
   Usa localStorage dentro try/catch. Se localStorage non è
   disponibile (es. alcune aperture da file://), i dati restano
   in memoria finché la pagina è aperta.
   ========================================================= */
(function () {
  'use strict';

  var PREFISSO = 'gdn:';      // tutte le chiavi del sito iniziano così
  var memoria = {};           // ripiego in memoria

  // Controlla una sola volta se localStorage funziona davvero
  var disponibile = (function () {
    try {
      var prova = PREFISSO + '__prova__';
      window.localStorage.setItem(prova, '1');
      window.localStorage.removeItem(prova);
      return true;
    } catch (e) {
      return false;
    }
  })();

  /** Legge un valore (già convertito da JSON). */
  function leggi(chiave, predefinito) {
    var testo = null;
    try {
      testo = disponibile ? window.localStorage.getItem(PREFISSO + chiave) : memoria[chiave];
    } catch (e) {
      testo = memoria[chiave];
    }
    if (testo === null || testo === undefined) return predefinito;
    try {
      return JSON.parse(testo);
    } catch (e) {
      return predefinito;
    }
  }

  /** Scrive un valore (convertito in JSON). */
  function scrivi(chiave, valore) {
    var testo = JSON.stringify(valore);
    memoria[chiave] = testo;
    if (!disponibile) return;
    try {
      window.localStorage.setItem(PREFISSO + chiave, testo);
    } catch (e) {
      /* spazio pieno o accesso negato: restiamo in memoria */
    }
  }

  /** Cancella un valore. */
  function rimuovi(chiave) {
    delete memoria[chiave];
    if (!disponibile) return;
    try {
      window.localStorage.removeItem(PREFISSO + chiave);
    } catch (e) { /* niente da fare */ }
  }

  window.GN = window.GN || {};
  window.GN.archivio = {
    leggi: leggi,
    scrivi: scrivi,
    rimuovi: rimuovi,
    disponibile: disponibile
  };
})();
