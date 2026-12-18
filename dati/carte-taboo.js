/* =========================================================
   carte-taboo.js — Carte per Taboo, Pictionary e Mimo.

   Ogni carta ha:
   - parola: la parola da far indovinare;
   - vietate: 3 parole che in Taboo NON si possono dire;
   - modalita: in quali giochi si può usare
     ("taboo" = spiegare a parole, "pictionary" = disegnare, "mimo" = solo gesti).
   Esempio:
     { parola: "Renna", vietate: ["corna", "slitta", "animale"], modalita: ["taboo", "pictionary", "mimo"] },
   I testi stanno tra virgolette doppie "…". Ogni carta finisce con una virgola.
   ========================================================= */
window.DATI = window.DATI || {};

window.DATI.carteTaboo = [
  { parola: "Babbo Natale", vietate: ["barba", "regali", "slitta"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Befana", vietate: ["scopa", "calza", "gennaio"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Renna", vietate: ["corna", "slitta", "animale"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Pupazzo di neve", vietate: ["carota", "freddo", "bianco"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Albero di Natale", vietate: ["palline", "decorare", "abete"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Regalo", vietate: ["pacco", "carta", "sorpresa"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Slitta", vietate: ["neve", "scivolare", "renne"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Stella cometa", vietate: ["cielo", "coda", "luce"], modalita: ["taboo", "pictionary"] },
  { parola: "Panettone", vietate: ["dolce", "Milano", "uvetta"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Pandoro", vietate: ["Verona", "zucchero", "dolce"], modalita: ["taboo", "pictionary"] },
  { parola: "Calza", vietate: ["piede", "camino", "Befana"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Campanella", vietate: ["suono", "din don", "metallo"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Candela", vietate: ["fuoco", "cera", "luce"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Camino", vietate: ["fuoco", "legna", "casa"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Fiocco di neve", vietate: ["bianco", "freddo", "cielo"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Sciarpa", vietate: ["collo", "lana", "freddo"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Guanti", vietate: ["mani", "dita", "freddo"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Pattinare", vietate: ["ghiaccio", "scivolare", "pista"], modalita: ["taboo", "mimo"] },
  { parola: "Sciare", vietate: ["neve", "montagna", "bastoncini"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Palla di neve", vietate: ["lanciare", "bianca", "tonda"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Elfo", vietate: ["orecchie", "piccolo", "aiutante"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Omino di zenzero", vietate: ["biscotto", "spezia", "uomo"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Bastoncino di zucchero", vietate: ["righe", "dolce", "caramella"], modalita: ["taboo", "pictionary"] },
  { parola: "Ghirlanda", vietate: ["porta", "cerchio", "verde"], modalita: ["taboo", "pictionary"] },
  { parola: "Presepe", vietate: ["statuine", "grotta", "pastori"], modalita: ["taboo", "pictionary"] },
  { parola: "Tombola", vietate: ["numeri", "cartella", "gioco"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Capodanno", vietate: ["anno", "mezzanotte", "festa"], modalita: ["taboo", "mimo"] },
  { parola: "Fuochi d'artificio", vietate: ["botti", "cielo", "colori"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Cioccolata calda", vietate: ["tazza", "bere", "panna"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Biscotti", vietate: ["forno", "dolci", "mangiare"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Pinguino", vietate: ["ghiaccio", "uccello", "nero"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Orso polare", vietate: ["bianco", "Polo Nord", "animale"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Igloo", vietate: ["ghiaccio", "casa", "freddo"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Polo Nord", vietate: ["freddo", "Babbo Natale", "ghiaccio"], modalita: ["taboo", "pictionary"] },
  { parola: "Inverno", vietate: ["stagione", "freddo", "dicembre"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Neve", vietate: ["bianca", "fiocchi", "freddo"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Ghiaccio", vietate: ["freddo", "acqua", "scivoloso"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Lettera a Babbo Natale", vietate: ["scrivere", "desideri", "busta"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Carbone", vietate: ["nero", "Befana", "cattivo"], modalita: ["taboo", "pictionary"] },
  { parola: "Torrone", vietate: ["dolce", "mandorle", "duro"], modalita: ["taboo", "pictionary"] },
  { parola: "Lenticchie", vietate: ["Capodanno", "fortuna", "legumi"], modalita: ["taboo", "pictionary"] },
  { parola: "Cappello di Babbo Natale", vietate: ["rosso", "pon pon", "testa"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Mercatino di Natale", vietate: ["bancarelle", "comprare", "piazza"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Cartolina", vietate: ["francobollo", "auguri", "posta"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Scartare i regali", vietate: ["carta", "aprire", "pacco"], modalita: ["taboo", "mimo"] },
  { parola: "Addobbare l'albero", vietate: ["decorazioni", "palline", "appendere"], modalita: ["taboo", "mimo"] },
  { parola: "Luci di Natale", vietate: ["lampadine", "colorate", "accendere"], modalita: ["taboo", "pictionary"] },
  { parola: "Vischio", vietate: ["pianta", "bacche", "appendere"], modalita: ["taboo", "pictionary"] },
  { parola: "Agrifoglio", vietate: ["foglie", "spine", "rosse"], modalita: ["taboo", "pictionary"] },
  { parola: "Stivali", vietate: ["piedi", "scarpe", "neve"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Cappotto", vietate: ["vestito", "freddo", "giacca"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Termosifone", vietate: ["caldo", "riscaldare", "casa"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Coperta", vietate: ["letto", "calda", "lana"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Starnuto", vietate: ["raffreddore", "naso", "eccì"], modalita: ["taboo", "mimo"] },
  { parola: "Angelo di neve", vietate: ["sdraiarsi", "braccia", "ali"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Slittino", vietate: ["neve", "scendere", "sedersi"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Montagna", vietate: ["alta", "neve", "cima"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Mezzanotte", vietate: ["dodici", "orologio", "notte"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Brindisi", vietate: ["bicchieri", "festa", "auguri"], modalita: ["taboo", "mimo"] },
  { parola: "Cenone", vietate: ["mangiare", "vigilia", "tavola"], modalita: ["taboo", "mimo"] },
  { parola: "Pacco", vietate: ["scatola", "regalo", "nastro"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Fiocco", vietate: ["nastro", "regalo", "legare"], modalita: ["taboo", "pictionary"] },
  { parola: "Canzone di Natale", vietate: ["cantare", "musica", "Jingle Bells"], modalita: ["taboo", "mimo"] },
  { parola: "Pallina dell'albero", vietate: ["tonda", "appendere", "decorazione"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Sciatore", vietate: ["neve", "montagna", "sci"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Orologio a cucù", vietate: ["ore", "uccellino", "parete"], modalita: ["taboo", "pictionary", "mimo"] },
  { parola: "Babbo Natale che scende dal camino", vietate: ["regali", "fuliggine", "tetto"], modalita: ["mimo", "pictionary"] }
];
