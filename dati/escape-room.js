/* =========================================================
   escape-room.js — "Fuga dal laboratorio di Babbo Natale"

   Ci sono DUE serie di 6 enigmi (serie[0] e serie[1]) con
   soluzioni diverse: nella modalità "a turno" la seconda squadra
   gioca l'altra serie e non conosce le risposte.
   Ogni enigma ha un tipo:
   - "lucchetto":   codice numerico (es. "123")
   - "anagramma":   parola da ricomporre (es. "STELLA")
   - "simon":       sequenza di luci (rosso, verde, blu, giallo).
                    Su carta il codice è: rosso=1 verde=2 blu=3 giallo=4
   - "ordine":      figure da mettere in ordine; su carta le lettere
                    delle figure in ordine formano il codice
   - "cifrato":     messaggio scritto con l'alfabeto spostato
                    (spostamento 1: A diventa B, B diventa C…)
   - "indovinello": risposta (con eventuali risposte accettate in più)
   Ogni enigma ha 3 aiuti. I testi stanno tra virgolette doppie "…".
   ========================================================= */
window.DATI = window.DATI || {};

window.DATI.escapeRoom = {
  storia: [
    "Oh oh oh! Sono Babbo Natale.",
    "Che guaio: gli elfi sono rimasti chiusi nel laboratorio!",
    "Se non aprite le 6 porte in tempo, i regali non partiranno.",
    "Lavorate insieme, ascoltatevi… e buona fortuna!"
  ],
  finale: "Evviva! Avete liberato gli elfi: i regali partiranno in tempo. Grazie, aiutanti!",
  serie: [
    [
      { tipo: "lucchetto", titolo: "La porta del magazzino",
        racconto: "La prima porta ha un lucchetto con 3 numeri. Risolvete il problema degli elfi!",
        domanda: "Nel magazzino ci sono 4 scaffali con 25 regali ciascuno. Poi arrivano altri 23 regali. Quanti regali ci sono in tutto?",
        codice: "123",
        aiuti: ["Prima calcolate quanti regali ci sono sugli scaffali.", "4 × 25 = 100", "100 + 23 = …"] },
      { tipo: "anagramma", titolo: "La sala delle decorazioni",
        racconto: "Qualcuno ha mescolato le lettere sulla porta. Rimettetele in ordine!",
        domanda: "Cosa si mette in cima all'albero di Natale?",
        parola: "STELLA",
        aiuti: ["Brilla nel cielo di notte.", "Comincia con la S.", "Ha 6 lettere: S _ _ _ _ A"] },
      { tipo: "simon", titolo: "Le luci dell'albero",
        racconto: "Questa porta si apre solo se le luci si accendono nell'ordine giusto. Guardate bene e ripetete!",
        domanda: "Ripetete la sequenza di luci.",
        sequenza: ["rosso", "verde", "giallo", "blu", "rosso"],
        aiuti: ["Uno di voi dice i colori ad alta voce mentre si accendono.", "I colori sono 5.", "La sequenza inizia con rosso e verde."] },
      { tipo: "ordine", titolo: "Il diario della notte di Natale",
        racconto: "Le pagine del diario sono tutte mescolate. Mettete in ordine la notte di Babbo Natale!",
        domanda: "Toccate due figure per scambiarle di posto, finché sono in ordine.",
        elementi: [
          { img: "slitta", testo: "Prepara la slitta", lettera: "R" },
          { img: "renna", testo: "Le renne volano", lettera: "E" },
          { img: "casetta", testo: "Arriva su una casa", lettera: "N" },
          { img: "regalo-verde", testo: "Lascia i regali", lettera: "N" },
          { img: "biscotti", testo: "Mangia i biscotti", lettera: "A" }
        ],
        aiuti: ["Prima di partire bisogna preparare la slitta.", "Le renne volano prima di arrivare alla casa.", "I biscotti sono l'ultima cosa!"] },
      { tipo: "cifrato", titolo: "Il messaggio segreto",
        racconto: "Gli elfi hanno lasciato un messaggio in codice. Ogni lettera è spostata di uno!",
        domanda: "Che cosa dice il messaggio?",
        messaggio: "APRI IL CAMINO", spostamento: 1,
        aiuti: ["Ogni lettera del messaggio è quella che viene DOPO la lettera vera.", "B diventa A, Q diventa P…", "La prima parola è APRI."] },
      { tipo: "indovinello", titolo: "L'ultima porta",
        racconto: "Ultima porta! Rispondete all'indovinello e gli elfi saranno liberi.",
        domanda: "Sono nero e la Befana mi porta ai bambini un po' birichini. Chi sono?",
        risposta: "carbone", accetta: ["il carbone", "carbone dolce", "un pezzo di carbone"],
        aiuti: ["Non è un dolce… o quasi!", "Una volta si usava per accendere il fuoco.", "Comincia con la C."] }
    ],
    [
      { tipo: "lucchetto", titolo: "La porta del magazzino",
        racconto: "La prima porta ha un lucchetto con 3 numeri. Risolvete il problema degli elfi!",
        domanda: "Gli elfi preparano 8 sacchi con 30 caramelle ciascuno, poi ne mangiano 6. Quante caramelle restano?",
        codice: "234",
        aiuti: ["Prima calcolate quante caramelle ci sono nei sacchi.", "8 × 30 = 240", "240 − 6 = …"] },
      { tipo: "anagramma", titolo: "La sala delle decorazioni",
        racconto: "Qualcuno ha mescolato le lettere sulla porta. Rimettetele in ordine!",
        domanda: "Fa luce, è di cera e si accende con un fiammifero.",
        parola: "CANDELA",
        aiuti: ["Più brucia, più diventa corta.", "Comincia con la C.", "Ha 7 lettere: C _ _ _ _ _ A"] },
      { tipo: "simon", titolo: "Le luci dell'albero",
        racconto: "Questa porta si apre solo se le luci si accendono nell'ordine giusto. Guardate bene e ripetete!",
        domanda: "Ripetete la sequenza di luci.",
        sequenza: ["verde", "blu", "rosso", "blu", "giallo"],
        aiuti: ["Uno di voi dice i colori ad alta voce mentre si accendono.", "I colori sono 5.", "La sequenza inizia con verde e blu."] },
      { tipo: "ordine", titolo: "Prepariamo la festa",
        racconto: "Il programma della festa è tutto in disordine. Rimettete in ordine i lavori degli elfi!",
        domanda: "Toccate due figure per scambiarle di posto, finché sono in ordine.",
        elementi: [
          { img: "albero", testo: "Portano l'albero", lettera: "G" },
          { img: "pallina", testo: "Appendono le palline", lettera: "E" },
          { img: "stella", testo: "Mettono la stella in cima", lettera: "L" },
          { img: "pacco-bianco", testo: "Incartano i regali", lettera: "O" }
        ],
        aiuti: ["Senza albero non si può decorare niente!", "La stella si mette alla fine delle decorazioni.", "I regali si incartano per ultimi."] },
      { tipo: "cifrato", titolo: "Il messaggio segreto",
        racconto: "Gli elfi hanno lasciato un messaggio in codice. Ogni lettera è spostata di uno!",
        domanda: "Che cosa dice il messaggio?",
        messaggio: "TUTTI A BORDO", spostamento: 1,
        aiuti: ["Ogni lettera del messaggio è quella che viene DOPO la lettera vera.", "U diventa T, V diventa U…", "La prima parola è TUTTI."] },
      { tipo: "indovinello", titolo: "L'ultima porta",
        racconto: "Ultima porta! Rispondete all'indovinello e gli elfi saranno liberi.",
        domanda: "Ho la barba bianca, abito al Polo Nord e lavoro tantissimo una notte sola all'anno. Chi sono?",
        risposta: "babbo natale", accetta: ["santa claus", "san nicola", "babbo"],
        aiuti: ["Ha un vestito rosso.", "Viaggia su una slitta con le renne.", "Le sue iniziali sono B. N."] }
    ]
  ]
};
