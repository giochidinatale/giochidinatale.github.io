/* =========================================================
   categorie-nomi-cose-citta.js — Categorie del gioco
   "Nomi, cose, città… di Natale" e lettere da escludere.

   - Puoi cambiare, aggiungere o togliere categorie (meglio non
     più di 8, così la tabella sta tutta nello schermo).
   - I testi stanno tra virgolette doppie "…". Ogni voce finisce
     con una virgola (l'ultima può anche non averla).
   ========================================================= */
window.DATI = window.DATI || {};

window.DATI.categorieNomiCose = [
  "Nome",
  "Cosa che trovi sotto l'albero",
  "Cibo delle feste",
  "Città o Paese",
  "Animale dell'inverno",
  "Colore",
  "Mestiere di un elfo"
];

// Lettere difficili escluse all'inizio (si possono cambiare anche prima di giocare)
window.DATI.lettereEscluse = ["H", "J", "K", "Q", "W", "X", "Y"];
