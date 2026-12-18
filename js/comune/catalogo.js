/* =========================================================
   catalogo.js — Elenco dei giochi mostrati nella Home.
   "pronto: true" = il gioco è disponibile in questa versione.
   ========================================================= */
(function () {
  'use strict';

  window.GN = window.GN || {};
  window.GN.catalogo = [
    { id: 'tombola', titolo: 'Tombola natalizia', file: 'giochi/tombola.html', img: 'assets/img/albero.jpg',
      durata: '15–20 min', descrizione: 'Con le figure o con i numeri: chi fa tombola per primo?', pronto: true },
    { id: 'oca', titolo: "Gioco dell'oca di Natale", file: 'giochi/oca.html', img: 'assets/img/tazza-renna.jpg',
      durata: '15–20 min', descrizione: 'Tira il dado e arriva per primo alla casella 63.', pronto: true },
    { id: 'memory', titolo: 'Memory di Natale', file: 'giochi/memory.html', img: 'assets/img/biscotti.jpg',
      durata: '10–15 min', descrizione: 'Trova le coppie di figure, anche con le parole in inglese!', pronto: true },
    { id: 'quiz', titolo: 'Quiz di Natale', file: 'giochi/quiz.html', img: 'assets/img/regalo-verde.jpg',
      durata: '15–20 min', descrizione: 'Domande su tradizioni, inverno, inglese e matematica.', pronto: true },
    { id: 'caccia-al-tesoro', titolo: 'Caccia al tesoro', file: 'giochi/caccia-al-tesoro.html', img: 'assets/img/pacco-bianco.jpg',
      durata: '20–30 min', descrizione: 'Indovinelli, codici segreti e una slitta che corre.', pronto: false },
    { id: 'nomi-cose-citta', titolo: 'Nomi, cose, città… di Natale', file: 'giochi/nomi-cose-citta.html', img: 'assets/img/sciarpa.jpg',
      durata: '15–20 min', descrizione: 'Esce una lettera: scrivete più parole che potete!', pronto: true },
    { id: 'taboo-pictionary-mimo', titolo: 'Taboo, Pictionary e Mimo', file: 'giochi/taboo-pictionary-mimo.html', img: 'assets/img/babbo-natale.jpg',
      durata: '15–20 min', descrizione: 'Spiega, disegna o mima la parola segreta.', pronto: true },
    { id: 'mercante-in-fiera', titolo: 'Mercante in fiera', file: 'giochi/mercante-in-fiera.html', img: 'assets/img/pallina.jpg',
      durata: '15–20 min', descrizione: "Asta di carte natalizie: tenete quelle fortunate!", pronto: true },
    { id: 'escape-room', titolo: 'Fuga dal laboratorio', file: 'giochi/escape-room.html', img: 'assets/img/casetta.jpg',
      durata: '20–30 min', descrizione: 'Sei enigmi per liberare gli elfi in tempo.', pronto: false },
    { id: 'ruota-della-fortuna', titolo: 'Ruota della fortuna', file: 'giochi/ruota-della-fortuna.html', img: 'assets/img/palla-rossa.jpg',
      durata: '15–20 min', descrizione: 'Gira la ruota e scopri la frase nascosta.', pronto: true },
    { id: 'freeze-dance', titolo: 'Freeze Dance', file: 'giochi/freeze-dance.html', img: 'assets/img/albero-biscotto.jpg',
      durata: '10 min', descrizione: 'Balla con la musica… e quando si ferma: FREEZE!', pronto: true }
  ];
})();
