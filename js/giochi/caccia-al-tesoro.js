/* =========================================================
   caccia-al-tesoro.js — Caccia al tesoro (ibrida e digitale)
   Il sito fa da regia: editor delle tappe (salvate nel browser),
   percorsi in ordine diverso per le due squadre, stampa dei
   biglietti da nascondere, codici da inserire, slitte che
   avanzano, cronometro e classifica di arrivo.
   Variante solo digitale: catena di indovinelli che scopre,
   pezzo dopo pezzo, la mappa del tesoro.
   Esempi in dati/caccia-al-tesoro.js
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var squadre = window.GN.squadre;
  var suoni = window.GN.suoni;
  var finestre = window.GN.finestre;
  var archivio = window.GN.archivio;
  var el = u.el;

  var ID = 'caccia-al-tesoro';
  var CHIAVE = 'partita.caccia.stato';
  var CHIAVE_TAPPE = 'caccia.tappe';
  var BONUS_PRIMI = 3;
  var ESEMPIO = (window.DATI && window.DATI.cacciaTesoro) || { tappe: [], digitale: [] };

  var REGOLE = {
    obiettivo: 'Seguire gli indizi, trovare i <strong>codici segreti</strong> e arrivare per primi al tesoro.',
    serve: ['I biglietti stampati e nascosti dall\'insegnante (caccia in classe)', 'La LIM o lo schermo grande', 'Occhi aperti e gambe pronte!'],
    passi: [
      { img: 'pacco-bianco', testo: 'Sullo schermo ogni squadra ha il suo <strong>indizio</strong>: un indovinello che dice dove cercare.' },
      { img: 'regalo-verde', testo: 'Andate a cercare il <strong>biglietto</strong> della vostra squadra: sopra c\'è un codice segreto (e il prossimo indizio).' },
      { img: 'slitta', testo: 'Tornate alla lavagna e scrivete il <strong>codice</strong> nella vostra colonna: se è giusto, la vostra slitta avanza e compare l\'indizio successivo.' },
      { img: 'stella', testo: 'Le due squadre fanno le tappe in <strong>ordine diverso</strong>: non serve seguire gli altri!' },
      { img: 'albero', testo: '<strong>Variante digitale:</strong> niente biglietti, solo indovinelli. Ogni risposta giusta scopre un pezzo della <strong>mappa del tesoro</strong>.' }
    ],
    punti: 'Ogni tappa superata vale <strong>1 punto</strong>. La prima squadra che arriva al tesoro prende <strong>' + BONUS_PRIMI + ' punti</strong> in più.',
    vince: 'Vince la squadra che arriva <strong>per prima</strong> al tesoro. Se l\'insegnante ferma la caccia prima, vince chi ha più punti.',
    insegnante: {
      durata: '20–30 minuti con 5 tappe.',
      preparazione: 'Nella scheda Gioca scrivete le tappe: indizio, luogo dove nascondete il biglietto e codice (3 o 4 lettere o numeri). Poi «Stampa i biglietti»: ogni squadra ha i suoi biglietti (con il nome della squadra), da nascondere nei luoghi indicati sul tagliando per l\'insegnante.',
      varianti: [
        'Le tappe restano salvate su questo computer: potete riusarle e cambiarle quando volete.',
        'Variante solo digitale: perfetta se non si può uscire dal posto. Gli indovinelli sono in <code>dati/caccia-al-tesoro.js</code>.',
        'Nascondete un piccolo "tesoro" (per esempio dei biscotti) nell\'ultimo luogo!'
      ],
      consigli: [
        'Mandate a cercare due o tre bambini alla volta: gli altri restano a ragionare sugli indizi.',
        'Se un codice non viene accettato, controllate che sia scritto proprio come sul biglietto.',
        'Il pulsante «Termina la caccia» chiude la partita in qualunque momento.'
      ]
    }
  };

  var stato = archivio.leggi(CHIAVE, null) || statoPreparazione();
  var tappe = archivio.leggi(CHIAVE_TAPPE, null) || copia(ESEMPIO.tappe);
  var orologio = null;
  var nodi = {};

  function copia(x) { return JSON.parse(JSON.stringify(x)); }

  function statoPreparazione(vecchio) {
    vecchio = vecchio || {};
    return {
      fase: 'preparazione',
      modo: vecchio.modo || 'ibrida',
      elenco: [],                 // tappe (o indovinelli) usate in questa partita
      percorsi: [[], []],
      progressi: [0, 0],
      arrivi: [null, null],
      inizio: null,
      idPartita: null
    };
  }

  function salva() { archivio.scrivi(CHIAVE, stato); }
  function salvaTappe() { archivio.scrivi(CHIAVE_TAPPE, tappe); }

  var ui = window.GN.interfaccia.inizia({
    id: ID,
    titolo: 'Caccia al tesoro',
    regole: REGOLE,
    azionePrincipale: azionePrincipale,
    stampa: stampaBiglietti,
    alRicomincia: function () {
      fermaOrologio();
      stato = statoPreparazione(stato);
      salva();
      disegna();
    }
  });
  var area = ui.area;

  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function senzaArticoli(s) { return String(s || '').toLowerCase().trim().replace(/^(il|lo|la|i|gli|le|un|uno|una)\s+/, '').replace(/^(l'|un')/, ''); }

  /* ---------------- Preparazione: editor delle tappe ---------------- */

  function codiceCasuale() {
    var lettere = 'ABCDEFGHJKLMNPRSTUVZ23456789';
    var c = '';
    for (var i = 0; i < 4; i++) c += lettere[u.casuale(0, lettere.length - 1)];
    return c;
  }

  function disegnaPreparazione() {
    var editor = el('div', { class: 'editor-tappe' });
    function disegnaEditor() {
      editor.innerHTML = '';
      tappe.forEach(function (t, i) {
        var indizio = el('textarea', { class: 'campo-testo campo-indizio', rows: '2', placeholder: 'Indovinello che porta al nascondiglio', 'aria-label': 'Indizio della tappa ' + (i + 1) });
        indizio.value = t.indizio;
        indizio.addEventListener('input', function () { t.indizio = indizio.value; salvaTappe(); });
        var luogo = el('input', { type: 'text', class: 'campo-testo', value: t.luogo, placeholder: 'Dove nascondi il biglietto', 'aria-label': 'Luogo della tappa ' + (i + 1) });
        luogo.addEventListener('input', function () { t.luogo = luogo.value; salvaTappe(); });
        var codice = el('input', { type: 'text', class: 'campo-testo campo-codice', value: t.codice, maxlength: '4', placeholder: 'ABCD', 'aria-label': 'Codice della tappa ' + (i + 1) });
        codice.addEventListener('input', function () { codice.value = norm(codice.value).slice(0, 4); t.codice = codice.value; salvaTappe(); });
        function sposta(d) {
          var j = i + d;
          if (j < 0 || j >= tappe.length) return;
          var x = tappe[i]; tappe[i] = tappe[j]; tappe[j] = x;
          salvaTappe(); disegnaEditor();
        }
        editor.appendChild(el('div', { class: 'riga-tappa' }, [
          el('span', { class: 'numero-tappa', text: String(i + 1) }),
          el('div', { class: 'campi-tappa' }, [indizio, el('div', { class: 'campi-riga' }, [luogo, codice])]),
          el('div', { class: 'comandi-tappa' }, [
            el('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Sposta su', onclick: function () { sposta(-1); } }, ['▲']),
            el('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Sposta giù', onclick: function () { sposta(1); } }, ['▼']),
            el('button', { type: 'button', class: 'btn-mini elimina', 'aria-label': 'Elimina la tappa', onclick: function () {
              if (tappe.length <= 2) { finestre.annuncia('Servono almeno 2 tappe', { tipo: 'errore' }); return; }
              tappe.splice(i, 1); salvaTappe(); disegnaEditor();
            } }, ['✕'])
          ])
        ]));
      });
    }
    disegnaEditor();

    var parteIbrida = el('div', { class: 'parte-ibrida' }, [
      el('h3', { class: 'gruppo-titolo', text: 'Le tappe (restano salvate su questo computer)' }),
      editor,
      el('div', { class: 'preparazione-azioni' }, [
        el('button', { type: 'button', class: 'btn btn-chiaro', onclick: function () {
          if (tappe.length >= 10) { finestre.annuncia('Al massimo 10 tappe', { tipo: 'errore' }); return; }
          tappe.push({ indizio: '', luogo: '', codice: codiceCasuale() }); salvaTappe(); disegnaEditor();
        } }, ['➕ Aggiungi tappa']),
        el('button', { type: 'button', class: 'btn btn-chiaro', onclick: function () { tappe.forEach(function (t) { t.codice = codiceCasuale(); }); salvaTappe(); disegnaEditor(); } }, ['🎲 Codici casuali']),
        el('button', { type: 'button', class: 'btn btn-chiaro', onclick: function () {
          finestre.conferma('Sostituire le vostre tappe con quelle di esempio?', { titolo: 'Caricare l\'esempio?', si: 'Sì, carica' }).then(function (si) {
            if (si) { tappe = copia(ESEMPIO.tappe); salvaTappe(); disegnaEditor(); }
          });
        } }, ['↺ Carica l\'esempio']),
        el('button', { type: 'button', class: 'btn btn-verde', onclick: stampaBiglietti }, ['🖨️ Stampa i biglietti'])
      ])
    ]);
    var parteDigitale = el('p', { class: 'suggerimento parte-digitale', text: ESEMPIO.digitale.length + ' indovinelli dal file dati/caccia-al-tesoro.js: ogni risposta giusta scopre un pezzo della mappa del tesoro.' });

    function radio(valore, testo) {
      return el('label', { class: 'scelta' }, [el('input', { type: 'radio', name: 'modo', value: valore, checked: stato.modo === valore }), el('span', { text: testo })]);
    }
    var form = el('form', { class: 'preparazione', onsubmit: function (e) { e.preventDefault(); avvia(); } }, [
      el('h2', { text: 'Prepariamo la caccia al tesoro' }),
      el('fieldset', { class: 'gruppo' }, [el('legend', { text: 'Che caccia facciamo?' }), el('div', { class: 'scelte' }, [
        radio('ibrida', '🏫 In classe, con i biglietti nascosti'), radio('digitale', '💻 Solo digitale, senza alzarsi')
      ])]),
      parteIbrida, parteDigitale,
      el('div', { class: 'preparazione-azioni' }, [el('button', { type: 'submit', class: 'btn btn-rosso btn-enorme' }, ['🏁 Inizia la caccia'])])
    ]);
    function mostraParti() {
      var ibrida = form.modo.value === 'ibrida';
      parteIbrida.hidden = !ibrida;
      parteDigitale.hidden = ibrida;
    }
    form.addEventListener('change', function (e) { if (e.target.name === 'modo') mostraParti(); });
    mostraParti();
    area.appendChild(form);
  }

  function erroriTappe() {
    if (tappe.length < 2) return 'Servono almeno 2 tappe.';
    for (var i = 0; i < tappe.length; i++) {
      if (!String(tappe[i].indizio).trim()) return 'Manca l\'indizio della tappa ' + (i + 1) + '.';
      if (norm(tappe[i].codice).length < 3) return 'Il codice della tappa ' + (i + 1) + ' deve avere 3 o 4 caratteri.';
    }
    var codici = tappe.map(function (t) { return norm(t.codice); });
    if (codici.some(function (c, i) { return codici.indexOf(c) !== i; })) return 'Ci sono due tappe con lo stesso codice.';
    return null;
  }

  /** Percorso della seconda squadra: stesso giro, ma partendo da metà. */
  function percorsi(n) {
    var a = [];
    for (var i = 0; i < n; i++) a.push(i);
    var k = Math.ceil(n / 2);
    return [a, a.slice(k).concat(a.slice(0, k))];
  }

  function avvia() {
    var form = area.querySelector('form.preparazione');
    if (form) stato.modo = form.modo.value;
    if (stato.modo === 'ibrida') {
      var errore = erroriTappe();
      if (errore) { finestre.annuncia(errore, { tipo: 'errore', durata: 2600 }); return; }
      stato.elenco = copia(tappe);
    } else {
      if (ESEMPIO.digitale.length < 2) { finestre.annuncia('Mancano gli indovinelli nel file dei dati', { tipo: 'errore' }); return; }
      stato.elenco = copia(ESEMPIO.digitale);
    }
    var modo = stato.modo, elenco = stato.elenco;
    stato = statoPreparazione(stato);
    stato.modo = modo;
    stato.elenco = elenco;
    stato.percorsi = percorsi(elenco.length);
    stato.fase = 'gioco';
    stato.inizio = Date.now();
    stato.idPartita = u.nuovoId();
    salva();
    suoni.suona('estrazione');
    disegna();
  }

  /* ---------------- Gioco ---------------- */

  function trascorso() { return stato.inizio ? Date.now() - stato.inizio : 0; }

  function avviaOrologio() {
    fermaOrologio();
    orologio = setInterval(function () {
      if (nodi.cronometro) nodi.cronometro.textContent = '⏱ ' + u.formattaTempo(trascorso() / 1000);
    }, 500);
  }
  function fermaOrologio() { if (orologio) clearInterval(orologio); orologio = null; }

  function sentiero(s) {
    var n = stato.elenco.length;
    var p = stato.progressi[s];
    var tappeNodi = [];
    for (var i = 0; i <= n; i++) {
      tappeNodi.push(el('span', { class: 'sosta' + (i <= p ? ' fatta' : ''), style: { left: (i / n * 100) + '%' } }, [i === 0 ? '🏁' : (i === n ? '🎁' : String(i))]));
    }
    return el('div', { class: 'sentiero' }, [
      el('div', { class: 'sentiero-linea' }, [el('span', { class: 'sentiero-pieno', style: { width: (p / n * 100) + '%' } })]),
      el('div', { class: 'soste' }, tappeNodi),
      el('img', { class: 'slitta-sentiero', src: u.percorso('assets/img/icone/slitta.svg'), alt: '', style: { left: (p / n * 100) + '%' } })
    ]);
  }

  /** Mappa del tesoro disegnata in SVG, coperta da tessere che si scoprono. */
  function mappa(s) {
    var n = stato.elenco.length;
    var colonne = Math.ceil(Math.sqrt(n * 1.5));
    var righe = Math.ceil(n / colonne);
    var svg = '<svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect x="4" y="4" width="292" height="192" rx="14" fill="#f1dfb6" stroke="#b9831a" stroke-width="4"/>' +
      '<path d="M20 160 Q60 120 40 80 T90 30 Q150 10 200 40 T280 60 Q290 120 250 170 Q160 190 20 160Z" fill="#d8e8c4" stroke="#8a6a3a" stroke-width="2"/>' +
      '<path d="M50 150 C90 130 100 100 130 110 S180 150 200 120 S230 70 250 80" fill="none" stroke="#c62f2f" stroke-width="4" stroke-dasharray="8 7" stroke-linecap="round"/>' +
      '<g fill="#2f6b3f"><path d="M70 70l10-20 10 20z"/><path d="M95 60l10-22 10 22z"/><path d="M180 160l10-20 10 20z"/><path d="M210 150l8-16 8 16z"/></g>' +
      '<path d="M140 60l14-14 14 14v16h-28z" fill="#b8463c"/><rect x="149" y="66" width="10" height="10" fill="#f6d36b"/>' +
      '<path d="M240 74l18 18M258 74l-18 18" stroke="#c62f2f" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="40" cy="40" r="16" fill="#fff8e6" stroke="#8a6a3a" stroke-width="2"/><path d="M40 26l4 14-4 14-4-14z" fill="#c62f2f"/>' +
      '<text x="150" y="190" text-anchor="middle" font-size="12" font-family="sans-serif" fill="#6b4528">Il tesoro di Babbo Natale</text></svg>';
    var tessere = [];
    for (var i = 0; i < colonne * righe; i++) {
      tessere.push(el('span', { class: 'tessera-mappa' + (i < stato.progressi[s] ? ' scoperta' : '') + (i >= n ? ' scoperta' : '') }, [i < n ? String(i + 1) : '']));
    }
    return el('div', { class: 'mappa-tesoro' }, [
      el('div', { class: 'mappa-disegno', html: svg }),
      el('div', { class: 'mappa-tessere', style: { gridTemplateColumns: 'repeat(' + colonne + ', 1fr)', gridTemplateRows: 'repeat(' + righe + ', 1fr)' } }, tessere)
    ]);
  }

  function colonna(s) {
    var n = stato.elenco.length;
    var p = stato.progressi[s];
    var arrivata = p >= n;
    var digitale = stato.modo === 'digitale';
    var voce = arrivata ? null : stato.elenco[stato.percorsi[s][p]];
    var input = el('input', { type: 'text', class: 'campo-testo campo-risposta', autocomplete: 'off', spellcheck: 'false',
      placeholder: digitale ? 'Scrivete la risposta' : 'Codice del biglietto', 'aria-label': (digitale ? 'Risposta' : 'Codice') + ' della ' + squadre.squadra(s).nome });
    function prova() {
      if (!voce || !input.value.trim()) return;
      var giusto = digitale
        ? [voce.risposta].concat(voce.accetta || []).some(function (r) { return norm(senzaArticoli(r)) === norm(senzaArticoli(input.value)); })
        : norm(input.value) === norm(voce.codice);
      if (giusto) avanza(s);
      else { suoni.suona('sbagliato'); u.trema(input); input.select(); }
    }
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') prova(); });
    var corpo;
    if (arrivata) {
      var posto = stato.arrivi.filter(function (a) { return a !== null && a <= stato.arrivi[s]; }).length;
      corpo = el('div', { class: 'caccia-arrivo' }, [
        el('span', { class: 'caccia-arrivo-icona', text: posto === 1 ? '🥇' : '🥈' }),
        el('p', { text: 'Tesoro trovato in ' + u.formattaTempo(stato.arrivi[s] / 1000) + '!' })
      ]);
    } else {
      corpo = el('div', { class: 'caccia-indizio' }, [
        el('p', { class: 'caccia-etichetta', text: (digitale ? 'Indovinello ' : 'Indizio ') + (p + 1) + ' di ' + n }),
        el('p', { class: 'caccia-testo', text: digitale ? voce.indovinello : voce.indizio }),
        el('div', { class: 'riga-risposta' }, [input, el('button', { type: 'button', class: 'btn btn-rosso', onclick: prova }, ['✔ Verifica'])]),
        digitale ? el('button', { type: 'button', class: 'btn btn-chiaro btn-piccolo', onclick: function () { avanza(s); } }, ['👍 Va bene lo stesso (insegnante)']) : null
      ]);
    }
    return el('section', { class: 'colonna-caccia squadra-' + s }, [
      el('div', { class: 'testa-colonna' }, [el('img', { src: squadre.mascotteUrl(s), alt: '' }), el('span', { text: squadre.squadra(s).nome })]),
      digitale ? mappa(s) : sentiero(s),
      corpo
    ]);
  }

  function classificaArrivo() {
    var arrivate = [0, 1].filter(function (s) { return stato.arrivi[s] !== null; })
      .sort(function (a, b) { return stato.arrivi[a] - stato.arrivi[b]; });
    if (!arrivate.length) return el('span', { class: 'classifica-arrivo', text: 'Nessuno ha ancora trovato il tesoro' });
    return el('span', { class: 'classifica-arrivo' }, arrivate.map(function (s, i) {
      return el('span', { text: (i === 0 ? '🥇 ' : '🥈 ') + squadre.squadra(s).nome + ' ' + u.formattaTempo(stato.arrivi[s] / 1000) + '  ' });
    }));
  }

  function disegnaGioco() {
    nodi.cronometro = el('span', { class: 'cronometro', text: '⏱ ' + u.formattaTempo(trascorso() / 1000) });
    var finito = stato.fase === 'finito';
    area.appendChild(el('div', { class: 'caccia' }, [
      el('div', { class: 'caccia-alto' }, [
        nodi.cronometro, classificaArrivo(),
        finito
          ? el('button', { type: 'button', class: 'btn btn-oro', onclick: fine }, ['🏆 Mostra il vincitore'])
          : el('button', { type: 'button', class: 'btn btn-chiaro', onclick: termina }, ['🏁 Termina la caccia'])
      ]),
      el('div', { class: 'caccia-colonne' }, [colonna(0), colonna(1)])
    ]));
    if (!finito) avviaOrologio();
  }

  function avanza(s) {
    if (stato.fase !== 'gioco') return;
    var n = stato.elenco.length;
    if (stato.progressi[s] >= n) return;
    stato.progressi[s]++;
    squadre.aggiungi(s, 1);
    var arrivata = stato.progressi[s] >= n;
    if (arrivata) {
      stato.arrivi[s] = trascorso();
      var primo = stato.arrivi[1 - s] === null;
      if (primo) squadre.aggiungi(s, BONUS_PRIMI);
      suoni.suona('premio');
      finestre.annuncia((primo ? '🥇 ' : '🥈 ') + squadre.squadra(s).nome + ': tesoro trovato!', { tipo: 'premio', durata: 2200, img: squadre.mascotteUrl(s) });
    } else {
      suoni.suona('giusto');
      finestre.annuncia(stato.modo === 'digitale' ? '🗺️ Un pezzo di mappa!' : '🛷 Codice giusto! Avanti!', { tipo: 'successo', durata: 1100, img: squadre.mascotteUrl(s) });
    }
    salva();
    disegna();
    if (stato.arrivi[0] !== null && stato.arrivi[1] !== null) setTimeout(concludi, 2400);
  }

  function termina() {
    finestre.conferma('Fermare la caccia adesso? Vince chi è arrivato al tesoro, oppure chi ha più punti.', { titolo: 'Terminare la caccia?', si: '🏁 Sì, termina' })
      .then(function (si) { if (si) concludi(); });
  }

  function concludi() {
    if (stato.fase === 'finito') { fine(); return; }
    fermaOrologio();
    stato.fase = 'finito';
    salva();
    disegna();
    fine();
  }

  function fine() {
    var a = stato.arrivi;
    var vincitore;
    if (a[0] !== null && (a[1] === null || a[0] < a[1])) vincitore = 0;
    else if (a[1] !== null && (a[0] === null || a[1] < a[0])) vincitore = 1;
    else vincitore = squadre.vincitore();
    window.GN.interfaccia.vittoria({
      vincitore: vincitore,
      idPartita: stato.idPartita,
      dettagli: 'Tappe superate: ' + squadre.squadra(0).nome + ' ' + stato.progressi[0] + ' · ' + squadre.squadra(1).nome + ' ' + stato.progressi[1] + ' (su ' + stato.elenco.length + ')',
      alNuovaPartita: function () {
        squadre.azzera();
        stato = statoPreparazione(stato);
        salva();
        disegna();
      }
    });
  }

  /* ---------------- Stampa dei biglietti ---------------- */

  function stampaBiglietti() {
    var elenco = stato.fase !== 'preparazione' && stato.modo === 'ibrida' ? stato.elenco : tappe;
    var errore = stato.fase === 'preparazione' ? erroriTappe() : null;
    if (errore) { finestre.annuncia(errore, { tipo: 'errore', durata: 2600 }); return; }
    var giri = percorsi(elenco.length);
    var zona = document.getElementById('area-stampa');
    zona.innerHTML = '';
    var biglietti = [];
    [0, 1].forEach(function (s) {
      giri[s].forEach(function (idx, pos) {
        var t = elenco[idx];
        var prossimo = pos + 1 < giri[s].length ? elenco[giri[s][pos + 1]].indizio : 'Era l\'ultimo codice: tornate alla lavagna e scrivetelo per trovare il tesoro!';
        biglietti.push(el('div', { class: 'biglietto squadra-' + s, style: { '--c': squadre.squadra(s).colore } }, [
          el('div', { class: 'biglietto-testa' }, [
            el('img', { src: squadre.mascotteUrl(s), alt: '' }),
            el('span', { text: squadre.squadra(s).nome + ' · biglietto ' + (pos + 1) + ' di ' + elenco.length })
          ]),
          el('p', { class: 'biglietto-codice' }, ['Codice segreto: ', el('strong', { text: norm(t.codice) })]),
          el('p', { class: 'biglietto-indizio' }, [el('strong', { text: pos + 1 < giri[s].length ? 'Prossimo indizio: ' : '' }), prossimo]),
          el('p', { class: 'biglietto-insegnante', text: '✂ Per l\'insegnante — nascondi qui: ' + (t.luogo || '(luogo non indicato)') })
        ]));
      });
    });
    for (var i = 0; i < biglietti.length; i += 8) {
      zona.appendChild(el('div', { class: 'pagina-stampa stampa-biglietti' }, biglietti.slice(i, i + 8)));
    }
    u.attendiImmagini(zona).then(function () { window.print(); });
  }

  /* ---------------- Disegno ---------------- */

  function azionePrincipale() {
    if (stato.fase === 'preparazione') avvia();
    else if (stato.fase === 'finito') fine();
  }

  function disegna() {
    fermaOrologio();
    area.innerHTML = '';
    nodi = {};
    if (stato.fase === 'preparazione') disegnaPreparazione();
    else disegnaGioco();
  }

  if (stato.fase !== 'preparazione') ui.mostraScheda('gioca');
  disegna();
})();
