/* =========================================================
   soggetti.js — Le 24 figure natalizie usate da Tombola,
   Memory e (nelle prossime fasi) Mercante in fiera e Oca.

   Puoi cambiare "nome" (italiano) e "inglese" liberamente.
   Ogni voce ha questa forma:
     { id: 'albero', nome: 'Albero di Natale', inglese: 'Christmas tree', img: 'assets/img/albero.jpg' },
   Attenzione: ogni voce finisce con una virgola, i testi stanno
   tra apici '...'. Se un testo contiene un apostrofo scrivi \'
   (esempio: 'L\'albero').
   ========================================================= */
window.DATI = window.DATI || {};

window.DATI.soggetti = [
  // --- Le 12 illustrazioni (file JPG in assets/img/) ---
  { id: 'albero', nome: 'Albero di Natale', inglese: 'Christmas tree', img: 'assets/img/albero.jpg' },
  { id: 'babbo-natale', nome: 'Babbo Natale', inglese: 'Father Christmas', img: 'assets/img/babbo-natale.jpg' },
  { id: 'omino-zenzero', nome: 'Omino di zenzero', inglese: 'Gingerbread man', img: 'assets/img/omino-zenzero.jpg' },
  { id: 'tazza-renna', nome: 'Tazza con la renna', inglese: 'Reindeer mug', img: 'assets/img/tazza-renna.jpg' },
  { id: 'regalo-verde', nome: 'Regalo', inglese: 'Present', img: 'assets/img/regalo-verde.jpg' },
  { id: 'pacco-bianco', nome: 'Pacchetto', inglese: 'Gift box', img: 'assets/img/pacco-bianco.jpg' },
  { id: 'pallina', nome: 'Pallina blu', inglese: 'Blue bauble', img: 'assets/img/pallina.jpg' },
  { id: 'palla-rossa', nome: 'Pallina rossa', inglese: 'Red bauble', img: 'assets/img/palla-rossa.jpg' },
  { id: 'sciarpa', nome: 'Sciarpa', inglese: 'Scarf', img: 'assets/img/sciarpa.jpg' },
  { id: 'casetta', nome: 'Casetta innevata', inglese: 'Snowy house', img: 'assets/img/casetta.jpg' },
  { id: 'albero-biscotto', nome: 'Biscotto ad albero', inglese: 'Tree cookie', img: 'assets/img/albero-biscotto.jpg' },
  { id: 'biscotti', nome: 'Biscotti', inglese: 'Cookies', img: 'assets/img/biscotti.jpg' },

  // --- Le 12 icone disegnate in SVG (assets/img/icone/) ---
  { id: 'stella', nome: 'Stella', inglese: 'Star', img: 'assets/img/icone/stella.svg' },
  { id: 'campanella', nome: 'Campanella', inglese: 'Bell', img: 'assets/img/icone/campanella.svg' },
  { id: 'candela', nome: 'Candela', inglese: 'Candle', img: 'assets/img/icone/candela.svg' },
  { id: 'pupazzo-di-neve', nome: 'Pupazzo di neve', inglese: 'Snowman', img: 'assets/img/icone/pupazzo-di-neve.svg' },
  { id: 'slitta', nome: 'Slitta', inglese: 'Sleigh', img: 'assets/img/icone/slitta.svg' },
  { id: 'calza', nome: 'Calza', inglese: 'Stocking', img: 'assets/img/icone/calza.svg' },
  { id: 'fiocco-di-neve', nome: 'Fiocco di neve', inglese: 'Snowflake', img: 'assets/img/icone/fiocco-di-neve.svg' },
  { id: 'bastoncino', nome: 'Bastoncino di zucchero', inglese: 'Candy cane', img: 'assets/img/icone/bastoncino.svg' },
  { id: 'ghirlanda', nome: 'Ghirlanda', inglese: 'Wreath', img: 'assets/img/icone/ghirlanda.svg' },
  { id: 'renna', nome: 'Renna', inglese: 'Reindeer', img: 'assets/img/icone/renna.svg' },
  { id: 'agrifoglio', nome: 'Agrifoglio', inglese: 'Holly', img: 'assets/img/icone/agrifoglio.svg' },
  { id: 'guanti', nome: 'Muffole', inglese: 'Mittens', img: 'assets/img/icone/guanti.svg' }
];
