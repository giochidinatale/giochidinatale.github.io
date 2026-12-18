/* =========================================================
   caccia-al-tesoro.js — Dati di ESEMPIO per la Caccia al tesoro.

   Le tappe vere si scrivono comodamente nella pagina del gioco
   (scheda Gioca → editor delle tappe): restano salvate nel
   browser del computer di classe. Qui ci sono solo gli esempi
   che si caricano con «Carica l'esempio».

   Ogni tappa ha:
   - indizio: l'indovinello che fa capire dove andare;
   - luogo:   dove l'insegnante nasconde il biglietto (lo vede solo l'insegnante);
   - codice:  3 o 4 lettere/numeri scritti sul biglietto.

   La variante "solo digitale" usa la catena di indovinelli
   "digitale": ogni risposta giusta scopre un pezzo della mappa.
   ========================================================= */
window.DATI = window.DATI || {};

window.DATI.cacciaTesoro = {
  tappe: [
    { indizio: "Sono piena di libri, ma non sono una scuola. Cercate tra le mie pagine!", luogo: "Lo scaffale dei libri di classe", codice: "NEVE" },
    { indizio: "Ho tanti colori, ma non sono un arcobaleno: dentro di me dormono pennarelli e matite.", luogo: "La scatola dei colori", codice: "DONO" },
    { indizio: "Ogni mattina mi date i cappotti e gli zaini. Guardate tra i miei ganci!", luogo: "L'attaccapanni", codice: "ELFO" },
    { indizio: "Ho quattro gambe ma non cammino. La maestra appoggia qui i suoi quaderni.", luogo: "Sotto la cattedra", codice: "GELO" },
    { indizio: "Faccio entrare la luce, ma non sono una lampadina. Guardate sul mio davanzale!", luogo: "Il davanzale della finestra", codice: "LUCE" }
  ],
  digitale: [
    { indovinello: "Cado dal cielo bianca e leggera e copro i tetti in una notte intera. Chi sono?", risposta: "neve", accetta: ["la neve"] },
    { indovinello: "Ho tante punte ma non pungo: brillo in cima all'albero. Chi sono?", risposta: "stella", accetta: ["la stella", "stella cometa"] },
    { indovinello: "Ho una lunga barba bianca e porto i regali in slitta. Chi sono?", risposta: "babbo natale", accetta: ["santa claus"] },
    { indovinello: "Mi accendi e faccio luce, ma più brucio più mi accorcio. Chi sono?", risposta: "candela", accetta: ["la candela"] },
    { indovinello: "Sono un omino ma non cammino: sono fatto di pasta dolce e spezie. Chi sono?", risposta: "omino di zenzero", accetta: ["biscotto", "omino di pan di zenzero", "pan di zenzero"] },
    { indovinello: "Mi appendono alla porta, sono rotonda e verde, ma non sono una ruota. Chi sono?", risposta: "ghirlanda", accetta: ["la ghirlanda"] }
  ]
};
