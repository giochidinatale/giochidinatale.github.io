# 🎄 Giochi di Natale in classe

Un sito di giochi natalizi da proiettare sulla LIM: la classe si divide in **due squadre** che si sfidano.
Funziona su internet (GitHub Pages) e anche **senza internet**, da una chiavetta USB.

**Gli 11 giochi:**

| Gioco | In breve |
|---|---|
| 🎄 Tombola natalizia | con le figure o con i numeri da 1 a 90; cartelle stampabili |
| 🎲 Gioco dell'oca di Natale | 63 caselle, caselle speciali e caselle con le domande |
| 🃏 Memory di Natale | coppie di figure, oppure figura + parola in italiano o in inglese |
| ❓ Quiz di Natale | 61 domande in 6 argomenti, a turni o a prenotazione |
| 🗺️ Caccia al tesoro | in classe con i biglietti nascosti, oppure solo digitale con la mappa |
| ✏️ Nomi, cose, città… di Natale | lettera estratta, timer, punteggio calcolato dal computer |
| 🎭 Taboo, Pictionary e Mimo | carta segreta, lavagna per disegnare, 67 carte |
| 🔨 Mercante in fiera | asta con i gettoni, premi coperti, eliminazione |
| 🚪 Fuga dal laboratorio (escape room) | 6 enigmi diversi, a turno o in parallelo con le schede stampate |
| 🎡 Ruota della fortuna | ruota da far girare, frase nascosta, consonanti e vocali |
| ❄️ Freeze Dance | musica che si ferma a sorpresa: FREEZE! |

---

## 1. Pubblicare il sito su GitHub Pages (passo passo)

Ti serve solo un account GitHub gratuito (https://github.com).

1. **Crea un'organizzazione gratuita** chiamata `giochidinatale`.
   In alto a destra su GitHub: **+** → **New organization** → piano **Free**.
   Così l'indirizzo del sito non contiene il tuo nome personale.
2. **Crea il repository.** Dentro l'organizzazione: **New repository**.
   - Nome, esattamente: `giochidinatale.github.io`
   - Visibilità: **Public**
   - Premi **Create repository**.
3. **Carica i file.** Nella pagina del repository: **Add file** → **Upload files**.
   Estrai lo ZIP sul computer, apri la cartella e **trascina tutto il suo contenuto** (cartelle `assets`, `css`, `dati`, `giochi`, `js` e i file `index.html`, `README.md`, `.nojekyll`) nella pagina. Poi premi **Commit changes**.
   Attenzione: `index.html` deve stare "in cima", non dentro un'altra cartella.
4. **Attiva GitHub Pages.** Nel repository: **Settings** → **Pages** (nella colonna di sinistra, sezione "Code and automation").
   In "Build and deployment" scegli **Deploy from a branch**, poi il branch **main** e la cartella **/ (root)**, e premi **Save**.
5. Aspetta qualche minuto e apri **https://giochidinatale.github.io/**

### Facoltativo: un indirizzo tutto vostro (es. `giochidinatale.it`)

Il dominio si compra a parte presso un *registrar* (un sito che vende domini). Poi si collega a GitHub Pages seguendo la guida ufficiale di GitHub **"Managing a custom domain for your GitHub Pages site"**:
https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site

Il sito usa solo percorsi relativi: funziona uguale con un dominio personalizzato o dentro una sottocartella.

---

## 2. Usarlo senza internet (chiavetta USB)

1. Su GitHub, nella pagina del repository: **Code** → **Download ZIP**.
2. Estrai lo ZIP su una chiavetta.
3. A scuola apri **`index.html`** con un doppio clic. Funziona tutto anche senza rete.

I nomi delle squadre, i punteggi e la classifica restano salvati **nel browser di quel computer**.

---

## 3. Come si gioca (in breve)

- Nella **Home** premi **👥 Imposta squadre**: nome, colore e mascotte di ciascuna squadra, quanti bambini ci sono in ogni squadra e quanti punti si danno in classifica al vincitore (o in caso di pareggio).
- Ogni gioco ha due schede: **📜 Regole** (da leggere insieme) e **▶️ Gioca**.
- Nella barra in alto ci sono le due squadre con i punti, i pulsanti **+1 / −1** per correggere, **Sorteggia chi inizia** e **Cambia turno**. Il sito indica anche **quale bambino** deve giocare ("Tocca al giocatore n. 3"), così vengono alla lavagna tutti.
- Alla fine compare il vincitore: con **🏆 Aggiungi alla classifica** i punti vanno nella **classifica generale** della Home.
- Se la pagina si ricarica per sbaglio, la partita riprende da dove era.
- **Tombola:** pulsante **🖨️ Stampa** per stampare le cartelle in A4 (quelle della partita o cartelle nuove per giocare su carta).
- **Gioco dell'oca:** nelle caselle con il **?** compare una domanda del Quiz; voi confermate con ✅ o ❌.
- **Quiz:** a turni (con timer e risposta "rubata" dall'altra squadra) oppure a prenotazione, con i tasti **A** e **L** o con i due grandi pulsanti sullo schermo.
- **Ruota della fortuna:** i pulsanti della barra correggono di 100 in 100. Quando una squadra vuole indovinare, potete vedere la frase tenendo premuto «Mostra la frase (solo insegnante)».
- **Nomi, cose, città:** le squadre scrivono su un foglio; dopo lo STOP l'insegnante scrive le risposte sullo schermo e il computer conta i punti (10 se diversa, 5 se uguale all'altra squadra, 0 se vuota o non valida). Le risposte che non iniziano con la lettera giusta si segnano da sole come non valide; un tocco sulla ✗ cambia il giudizio.
- **Taboo, Pictionary e Mimo:** la carta resta segreta e si vede solo **tenendo premuto** «Tieni premuto per vedere la carta». In Pictionary si disegna sulla lavagna dello schermo (6 colori, 3 spessori, gomma, cancella tutto).
- **Mercante in fiera:** asta con i gettoni ⭐ (o distribuzione a caso), 3 premi coperti, eliminazione e vendita di carte tra le squadre. Il pulsante **🖨️ Stampa** stampa i due mazzi in A4.
- **Caccia al tesoro:** nella scheda Gioca c'è l'editor delle tappe (indizio, luogo del nascondiglio, codice di 3–4 caratteri), che restano salvate su questo computer. Le due squadre fanno le tappe in **ordine diverso**. Con **🖨️ Stampa i biglietti** escono i biglietti di ogni squadra (codice + indizio successivo) con un tagliando per voi che dice dove nasconderli. La variante **solo digitale** usa una catena di indovinelli che scopre la mappa del tesoro.
- **Escape room:** *a turno* ogni squadra gioca tutta la fuga sullo schermo (le due squadre hanno enigmi diversi, vince il tempo migliore); *in parallelo* le squadre risolvono le schede stampate (pulsante **🖨️ Stampa**) e vengono a scrivere i codici; vince chi apre per primo l'ultima porta. Ogni porta ha 3 aiuti, che costano 1 minuto o 1 punto.
- **Freeze Dance:** la musica si ferma a sorpresa; con «+1 congelato» segnate chi si muove (ogni congelato regala un punto all'altra squadra).

---

## 4. Cambiare domande, frasi, figure e parole

I contenuti modificabili stanno nella cartella **`dati/`**. Si aprono con un editor di testo semplice (Blocco note su Windows, TextEdit in modalità "testo semplice" su Mac) oppure direttamente su GitHub con l'icona della matita ✏️. In cima a ogni file c'è una breve spiegazione.

| File | Cosa contiene |
|---|---|
| `dati/soggetti.js` | le 24 figure di Tombola e Memory, con il nome in italiano e in inglese |
| `dati/quiz.js` | le domande del Quiz e delle caselle "?" del Gioco dell'oca |
| `dati/frasi-ruota.js` | le frasi nascoste della Ruota della fortuna, con la categoria |
| `dati/categorie-nomi-cose-citta.js` | le categorie di Nomi, cose, città e le lettere escluse all'inizio |
| `dati/carte-taboo.js` | le carte di Taboo, Pictionary e Mimo (parola, 3 parole vietate, modalità) |
| `dati/caccia-al-tesoro.js` | le tappe di esempio e gli indovinelli della caccia solo digitale (le tappe vere si scrivono nella pagina del gioco) |
| `dati/escape-room.js` | storia, enigmi, codici e aiuti dell'escape room (due serie di 6 porte) |
| `dati/musica.js` | l'elenco delle canzoni per il Freeze Dance (facoltativo) |

**Esempio di domanda** (in `dati/quiz.js`). La **prima** risposta scritta è sempre quella giusta: il gioco le mescola da solo.

```js
{ id: "ma12", categoria: "Matematica natalizia", difficolta: 1, tipo: "scelta",
  domanda: "Quanto fa 6 × 7?",
  opzioni: ["42", "36", "48", "44"],
  spiegazione: "6 × 7 = 42." },
```

**Esempio di frase** (in `dati/frasi-ruota.js`):

```js
{ frase: "Albero di Natale", categoria: "Cose di Natale" },
```

**Esempio di carta** (in `dati/carte-taboo.js`):

```js
{ parola: "Renna", vietate: ["corna", "slitta", "animale"], modalita: ["taboo", "pictionary", "mimo"] },
```

**Esempio di figura** (in `dati/soggetti.js`): puoi cambiare `nome` e `inglese`.

```js
{ id: 'albero', nome: 'Albero di Natale', inglese: 'Christmas tree', img: 'assets/img/albero.jpg' },
```

**Attenzione a:**

- **virgole:** ogni voce finisce con una virgola `,`;
- **virgolette:** i testi stanno tra virgolette doppie `"..."` (domande e frasi) o tra apici `'...'` (figure). Dentro un testo tra apici, l'apostrofo si scrive `\'` (per esempio `'L\'albero'`); dentro un testo tra virgolette doppie, le virgolette si scrivono `\"`;
- ogni domanda ha un **`id` diverso** dalle altre.

Se dopo una modifica un gioco non parte più, quasi sempre manca una virgola o una virgoletta.

### Le illustrazioni

Le 12 illustrazioni sono in `assets/img/` (`albero.jpg`, `tazza-renna.jpg`, `regalo-verde.jpg`, `babbo-natale.jpg`, `pallina.jpg`, `omino-zenzero.jpg`, `sciarpa.jpg`, `casetta.jpg`, `pacco-bianco.jpg`, `palla-rossa.jpg`, `albero-biscotto.jpg`, `biscotti.jpg`).
Per usare le tue, sostituisci i file **tenendo gli stessi nomi** (immagini quadrate, per esempio 512 × 512, su sfondo chiaro). Le altre 12 figure sono disegni SVG in `assets/img/icone/`.

---

## 5. Musica per il Freeze Dance

Avete tre possibilità, da scegliere all'inizio della partita:

1. **Melodie di Natale suonate dal computer** (Jingle Bells, Deck the Halls, We Wish You a Merry Christmas): funzionano sempre, anche senza file.
2. **Canzoni scelte dal computer:** premete «📂 Scegli le canzoni…» e selezionate uno o più file audio. Restano scelte finché la pagina è aperta.
3. **Canzoni nella cartella del sito:** copiate i file (per esempio `.mp3`) nella cartella `assets/audio/`, poi scrivete i loro nomi in `dati/musica.js`, così:

```js
window.DATI.musica = [
  "assets/audio/canzone-1.mp3",
  "assets/audio/canzone-2.mp3"
];
```

Usate solo musica che potete usare in classe. Se il sito è pubblico su GitHub, anche i file nella cartella `assets/audio/` diventano pubblici: in quel caso è meglio la possibilità 2.

---

## 6. Cosa si può stampare

Il pulsante **🖨️ Stampa** in alto compare nei giochi che hanno qualcosa da stampare (formato A4):

- **Tombola:** le cartelle della partita o cartelle nuove (figure o numeri);
- **Caccia al tesoro:** i biglietti da nascondere, divisi per squadra;
- **Escape room:** le schede degli enigmi per la modalità in parallelo (una per squadra, con enigmi diversi);
- **Mercante in fiera:** i due mazzi di carte da ritagliare.

Nella finestra di stampa del browser scegliete il formato A4; se volete i colori, attivate "Grafica di sfondo".

---

## 7. Scorciatoie da tastiera

| Tasto | Cosa fa |
|---|---|
| `Spazio` | azione principale (estrai, tira il dado, gira la ruota, prossima domanda, freeze…) |
| `→` | cambia turno |
| `1` / `2` | +1 punto alla squadra 1 / 2 |
| `F` | schermo intero |
| `M` | muto |
| `Esc` | chiude le finestre |
| `A` / `L` | Quiz a prenotazione: si prenota la squadra 1 / la squadra 2 |

---

## 8. Privacy

Il sito non usa cookie, statistiche o servizi esterni e non invia dati in rete. Nomi delle squadre e punteggi restano solo sul computer di classe. Non inserite nomi e cognomi dei bambini.

## 9. Crediti

- Font **Fredoka** e **Berkshire Swash**, licenza SIL Open Font License 1.1 (testi delle licenze in `assets/font/`).
- Suoni generati dal browser (Web Audio API). Melodie di pubblico dominio: *Jingle Bells*, *Deck the Halls*, *We Wish You a Merry Christmas*.
- Illustrazioni e icone disegnate appositamente per questo sito.
