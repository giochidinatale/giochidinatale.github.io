/* =========================================================
   squadre.js — Squadre, punteggi della partita, turni,
   "portavoce" a rotazione e classifica generale.
   ========================================================= */
(function () {
  'use strict';

  var archivio = window.GN.archivio;

  // Colori tra cui scegliere: scuri abbastanza per il testo bianco
  var COLORI = [
    { nome: 'Rosso', valore: '#c62f2f' },
    { nome: 'Verde', valore: '#2f6b3f' },
    { nome: 'Blu', valore: '#2e5f9e' },
    { nome: 'Viola', valore: '#6d3f8f' },
    { nome: 'Arancione', valore: '#b9561b' },
    { nome: 'Marrone', valore: '#7a4b2a' }
  ];

  var PREDEFINITA = {
    squadre: [
      { nome: 'Squadra Babbo Natale', colore: '#c62f2f', mascotte: 'babbo-natale' },
      { nome: 'Squadra Omini di Zenzero', colore: '#2f6b3f', mascotte: 'omino-zenzero' }
    ],
    giocatori: 10,      // bambini per squadra (per il portavoce a turno)
    puntiVittoria: 3,   // punti in classifica generale al vincitore
    puntiPareggio: 1    // punti a ciascuna squadra in caso di pareggio
  };

  var config = caricaConfig();
  var idGioco = null;
  var stato = statoVuoto();      // punteggi e turno della partita in corso
  var ascoltatori = [];

  function copia(o) { return JSON.parse(JSON.stringify(o)); }

  function caricaConfig() {
    var c = archivio.leggi('squadre', null);
    if (!c || !c.squadre || c.squadre.length !== 2) return copia(PREDEFINITA);
    // completa eventuali campi mancanti
    var p = copia(PREDEFINITA);
    return {
      squadre: [0, 1].map(function (i) { return Object.assign({}, p.squadre[i], c.squadre[i]); }),
      giocatori: c.giocatori || p.giocatori,
      puntiVittoria: c.puntiVittoria === undefined ? p.puntiVittoria : c.puntiVittoria,
      puntiPareggio: c.puntiPareggio === undefined ? p.puntiPareggio : c.puntiPareggio
    };
  }

  function statoVuoto() {
    return { punti: [0, 0], turno: 0, turniGiocati: [0, 0] };
  }

  function avvisa(tipo) {
    ascoltatori.forEach(function (fn) { fn(tipo); });
  }

  function salvaStato() {
    if (idGioco) archivio.scrivi('partita.' + idGioco + '.squadre', stato);
  }

  /* -------- Configurazione -------- */
  function salvaConfig(nuova) {
    config = copia(nuova);
    archivio.scrivi('squadre', config);
    avvisa('config');
  }

  function squadra(i) { return config.squadre[i]; }

  function mascotteUrl(i) {
    var s = window.GN.utilita.soggetto(config.squadre[i].mascotte);
    return window.GN.utilita.percorso(s ? s.img : 'assets/img/albero.jpg');
  }

  /* -------- Partita in corso -------- */
  function inizia(id) {
    idGioco = id;
    var salvato = archivio.leggi('partita.' + id + '.squadre', null);
    stato = salvato && salvato.punti ? Object.assign(statoVuoto(), salvato) : statoVuoto();
    avvisa('tutto');
  }

  function aggiungi(i, n) {
    stato.punti[i] += n;
    salvaStato();
    avvisa('punti');
  }

  function impostaPunti(i, n) {
    stato.punti[i] = n;
    salvaStato();
    avvisa('punti');
  }

  /** Azzera punti e turni della partita (usato da "Ricomincia"). */
  function azzera() {
    var turno = stato.turno;
    stato = statoVuoto();
    stato.turno = turno;
    salvaStato();
    avvisa('tutto');
  }

  function cambiaTurno() {
    stato.turniGiocati[stato.turno]++;   // la squadra che ha giocato passa al prossimo bambino
    stato.turno = 1 - stato.turno;
    salvaStato();
    avvisa('turno');
  }

  function impostaTurno(i) {
    stato.turno = i;
    salvaStato();
    avvisa('turno');
  }

  /** Numero del bambino che deve giocare ora per la squadra i (da 1 a N). */
  function giocatore(i) {
    var n = Math.max(1, config.giocatori || 10);
    return (stato.turniGiocati[i] % n) + 1;
  }

  /** La stessa squadra gioca ancora, ma tocca al bambino successivo. */
  function prossimoGiocatore(i) {
    if (i === undefined) i = stato.turno;
    stato.turniGiocati[i]++;
    salvaStato();
    avvisa('turno');
  }

  /** 0 o 1 se c'è un vincitore, -1 in caso di pareggio. */
  function vincitore() {
    if (stato.punti[0] > stato.punti[1]) return 0;
    if (stato.punti[1] > stato.punti[0]) return 1;
    return -1;
  }

  /* -------- Classifica generale -------- */
  function classifica() {
    var c = archivio.leggi('classifica', null);
    if (!c || !c.punti) c = { punti: [0, 0], storico: [] };
    return c;
  }

  /**
   * Registra il risultato di una partita nella classifica generale.
   * esito: 0, 1 oppure -1 (pareggio). Restituisce i punti assegnati [a, b].
   */
  function registraRisultato(titoloGioco, esito, punteggi) {
    var c = classifica();
    var assegnati = [0, 0];
    if (esito === -1) assegnati = [config.puntiPareggio, config.puntiPareggio];
    else assegnati[esito] = config.puntiVittoria;
    c.punti[0] += assegnati[0];
    c.punti[1] += assegnati[1];
    c.storico.unshift({
      gioco: titoloGioco,
      esito: esito,
      punteggi: punteggi || stato.punti.slice(),
      assegnati: assegnati,
      squadre: [config.squadre[0].nome, config.squadre[1].nome],
      quando: Date.now()
    });
    c.storico = c.storico.slice(0, 15);
    archivio.scrivi('classifica', c);
    avvisa('classifica');
    return assegnati;
  }

  function azzeraClassifica() {
    archivio.scrivi('classifica', { punti: [0, 0], storico: [] });
    avvisa('classifica');
  }

  window.GN = window.GN || {};
  window.GN.squadre = {
    COLORI: COLORI,
    PREDEFINITA: PREDEFINITA,
    config: function () { return copia(config); },
    salvaConfig: salvaConfig,
    squadra: squadra,
    mascotteUrl: mascotteUrl,
    inizia: inizia,
    punti: function (i) { return stato.punti[i]; },
    aggiungi: aggiungi,
    impostaPunti: impostaPunti,
    azzera: azzera,
    turno: function () { return stato.turno; },
    cambiaTurno: cambiaTurno,
    impostaTurno: impostaTurno,
    giocatore: giocatore,
    prossimoGiocatore: prossimoGiocatore,
    vincitore: vincitore,
    classifica: classifica,
    registraRisultato: registraRisultato,
    azzeraClassifica: azzeraClassifica,
    ascolta: function (fn) { ascoltatori.push(fn); }
  };
})();
