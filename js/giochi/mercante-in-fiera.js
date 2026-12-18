/* =========================================================
   mercante-in-fiera.js — Mercante in fiera natalizio
   Due mazzi identici di 20 figure (12 illustrazioni + 8 icone).
   Fase 1: asta con i gettoni (o distribuzione casuale).
   Fase 2: 3 carte premio coperte dal secondo mazzo.
   Fase 3: eliminazione (e vendita di carte tra le squadre).
   Finale: si scoprono i premi; i gettoni avanzati diventano punti.
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var squadre = window.GN.squadre;
  var suoni = window.GN.suoni;
  var finestre = window.GN.finestre;
  var archivio = window.GN.archivio;
  var el = u.el;

  var ID = 'mercante-in-fiera';
  var CHIAVE = 'partita.mercante.stato';
  var FIGURE = ['albero', 'babbo-natale', 'omino-zenzero', 'tazza-renna', 'regalo-verde', 'pacco-bianco', 'pallina', 'palla-rossa',
    'sciarpa', 'casetta', 'albero-biscotto', 'biscotti', 'stella', 'campanella', 'candela', 'pupazzo-di-neve', 'slitta', 'calza',
    'fiocco-di-neve', 'renna'];
  var NOMI_PREMI = ['1° premio', '2° premio', '3° premio'];

  var REGOLE = {
    obiettivo: 'Avere in mano le carte fortunate che vincono i <strong>premi</strong> e conservare più gettoni possibile.',
    serve: ['La LIM o lo schermo grande', 'Due squadre, ognuna con 15 gettoni ⭐ (sullo schermo)', 'Se volete: le carte stampate'],
    passi: [
      { img: 'regalo-verde', testo: 'Ci sono <strong>due mazzi uguali</strong> di 20 carte natalizie.' },
      { img: 'campanella', testo: '<strong>Asta:</strong> si mostrano una alla volta le carte del primo mazzo. Le squadre offrono gettoni con <strong>+1 offerta</strong>; chi offre di più compra la carta con <strong>Aggiudicato!</strong> Le carte che nessuno compra si danno a caso.' },
      { img: 'pacco-bianco', testo: 'Dal secondo mazzo si mettono da parte <strong>3 carte coperte</strong>: sono i premi.' },
      { img: 'fiocco-di-neve', testo: 'Si girano una alla volta le altre carte del secondo mazzo: <strong>chi ha la carta uguale la perde!</strong>' },
      { img: 'stella', testo: 'Quando volete, potete <strong>vendere</strong> una carta all\'altra squadra in cambio di gettoni.' },
      { img: 'albero', testo: 'Alla fine si scoprono i premi: vince il premio chi ha in mano la carta uguale.' }
    ],
    punti: '1° premio <strong>15 punti</strong>, 2° premio <strong>10 punti</strong>, 3° premio <strong>5 punti</strong>. Ogni gettone avanzato vale <strong>1 punto</strong>.',
    vince: 'Vince la squadra con <strong>più punti</strong>, contando premi e gettoni avanzati.',
    insegnante: {
      durata: '15–20 minuti (con l\'asta), 10 minuti con la distribuzione casuale.',
      preparazione: 'Scegliete asta o distribuzione casuale e i gettoni di partenza. Per giocare anche sul banco usate «Stampa»: escono i due mazzi da ritagliare.',
      varianti: [
        'Distribuzione casuale: si salta l\'asta e si parte subito con premi ed eliminazione.',
        'Fate dire ad alta voce il nome della carta in inglese prima di girarla (lo trovate nel Memory).',
        'Per una partita più lunga date 20 gettoni a squadra.'
      ],
      consigli: [
        'Durante l\'asta il portavoce di ogni squadra alza la mano per offrire: l\'insegnante preme +1 offerta.',
        'Vendere una carta è una scommessa: rimane in gioco, ma potrebbe essere eliminata!',
        'Con i pulsanti +1 / −1 della barra potete correggere i punti; i gettoni si correggono con «Vendi una carta» a prezzo 0 oppure ricominciando.'
      ]
    }
  };

  var stato = archivio.leggi(CHIAVE, null) || statoPreparazione();
  var nodi = {};

  function statoPreparazione(vecchio) {
    vecchio = vecchio || {};
    return {
      fase: 'preparazione',
      distribuzione: vecchio.distribuzione || 'asta',
      gettoniIniziali: vecchio.gettoniIniziali || 15,
      puntiPremi: [15, 10, 5],
      sottofase: 'asta',
      mazzoA: [], indiceAsta: 0, offerta: { valore: 0, squadra: null },
      invendute: [],
      carte: [[], []],
      eliminate: [],
      gettoni: [0, 0],
      premi: [], premiScoperti: [false, false, false], vincitoriPremi: [null, null, null],
      mazzoB: [], indiceGirate: 0, ultimaGirata: null,
      gettoniConvertiti: false,
      idPartita: null
    };
  }

  function salva() { archivio.scrivi(CHIAVE, stato); }

  var ui = window.GN.interfaccia.inizia({
    id: ID,
    titolo: 'Mercante in fiera',
    regole: REGOLE,
    azionePrincipale: azionePrincipale,
    stampa: stampaCarte,
    alRicomincia: function () {
      stato = statoPreparazione(stato);
      salva();
      disegna();
    }
  });
  var area = ui.area;

  /* ---------------- Utilità carte ---------------- */

  function immagine(id) { return u.percorso(u.soggetto(id).img); }
  function nome(id) { return u.soggetto(id).nome; }

  /** Una carta disegnata (figura + nome). */
  function carta(id, classe) {
    return el('div', { class: 'carta-mercante ' + (classe || ''), title: nome(id) }, [
      el('img', { src: immagine(id), alt: '' }),
      el('span', { class: 'carta-nome', text: nome(id) })
    ]);
  }

  function dorso(classe, testo) {
    return el('div', { class: 'carta-mercante dorso-mercante ' + (classe || '') }, [testo ? el('span', { class: 'dorso-testo', text: testo }) : null]);
  }

  function proprietario(id) {
    if (stato.carte[0].indexOf(id) >= 0) return 0;
    if (stato.carte[1].indexOf(id) >= 0) return 1;
    return -1;
  }

  /* ---------------- Preparazione ---------------- */

  function disegnaPreparazione() {
    function radio(nomeCampo, valore, testo, scelto) {
      return el('label', { class: 'scelta' }, [el('input', { type: 'radio', name: nomeCampo, value: String(valore), checked: String(valore) === String(scelto) }), el('span', { text: testo })]);
    }
    var form = el('form', { class: 'preparazione', onsubmit: function (e) { e.preventDefault(); avvia(); } }, [
      el('h2', { text: 'Nuova partita al Mercante in fiera' }),
      el('fieldset', { class: 'gruppo' }, [el('legend', { text: 'Come si distribuiscono le carte?' }), el('div', { class: 'scelte' }, [
        radio('distribuzione', 'asta', '🔨 Con l\'asta', stato.distribuzione),
        radio('distribuzione', 'casuale', '🎲 A caso (10 carte a squadra)', stato.distribuzione)
      ])]),
      el('fieldset', { class: 'gruppo' }, [el('legend', { text: 'Gettoni ⭐ per squadra' }), el('div', { class: 'scelte' }, [10, 15, 20].map(function (n) {
        return radio('gettoni', n, n + ' gettoni', stato.gettoniIniziali);
      }))]),
      el('p', { class: 'suggerimento', text: 'Premi: 1° 15 punti · 2° 10 punti · 3° 5 punti · ogni gettone avanzato 1 punto' }),
      el('div', { class: 'preparazione-azioni' }, [el('button', { type: 'submit', class: 'btn btn-rosso btn-enorme' }, ['🃏 Iniziamo!'])])
    ]);
    area.appendChild(form);
  }

  function avvia() {
    var form = area.querySelector('form.preparazione');
    if (form) {
      stato.distribuzione = form.distribuzione.value;
      stato.gettoniIniziali = Number(form.gettoni.value);
    }
    var vecchio = stato;
    stato = statoPreparazione(vecchio);
    stato.distribuzione = vecchio.distribuzione;
    stato.gettoniIniziali = vecchio.gettoniIniziali;
    stato.fase = 'gioco';
    stato.gettoni = [stato.gettoniIniziali, stato.gettoniIniziali];
    stato.mazzoA = u.mescola(FIGURE);
    stato.idPartita = u.nuovoId();
    if (stato.distribuzione === 'casuale') {
      stato.carte = [stato.mazzoA.slice(0, 10), stato.mazzoA.slice(10)];
      preparaPremi();
    } else {
      stato.sottofase = 'asta';
    }
    salva();
    suoni.suona('estrazione');
    disegna();
  }

  /** Dal secondo mazzo: 3 carte premio coperte, le altre 17 da girare. */
  function preparaPremi() {
    var mazzoB = u.mescola(FIGURE);
    stato.premi = mazzoB.slice(0, 3);
    stato.mazzoB = mazzoB.slice(3);
    stato.indiceGirate = 0;
    stato.sottofase = 'eliminazione';
  }

  /* ---------------- Colonne delle squadre ---------------- */

  function colonna(s) {
    var griglia = el('div', { class: 'mano' }, stato.carte[s].map(function (id) {
      var eliminata = stato.eliminate.indexOf(id) >= 0;
      var premio = stato.premi.indexOf(id);
      var vinta = premio >= 0 && stato.premiScoperti[premio];
      return carta(id, (eliminata ? 'eliminata' : '') + (vinta ? ' vincente' : '') + (id === stato.ultimaGirata && eliminata ? ' appena' : ''));
    }));
    var vive = stato.carte[s].filter(function (id) { return stato.eliminate.indexOf(id) < 0; }).length;
    return el('section', { class: 'colonna-mercante squadra-' + s }, [
      el('div', { class: 'testa-colonna' }, [
        el('img', { src: squadre.mascotteUrl(s), alt: '' }),
        el('span', { text: squadre.squadra(s).nome })
      ]),
      el('div', { class: 'mercante-stato' }, [
        el('span', { class: 'gettoni', title: 'Gettoni', text: '⭐ ' + stato.gettoni[s] }),
        el('span', { class: 'carte-in-mano', text: '🃏 ' + vive + (vive === 1 ? ' carta' : ' carte') })
      ]),
      griglia
    ]);
  }

  /** Dimensiona le carte in mano perché stiano tutte nella colonna. */
  function adatta() {
    Array.prototype.forEach.call(area.querySelectorAll('.mano'), function (mano) {
      var n = mano.children.length;
      if (!n || !mano.clientWidth) return;
      var W = mano.clientWidth, H = mano.clientHeight;
      var migliore = 0, colonne = 1;
      for (var c = 1; c <= n; c++) {
        var righe = Math.ceil(n / c);
        var larg = Math.min((W - (c - 1) * 6) / c, ((H - (righe - 1) * 6) / righe) * 0.78);
        if (larg > migliore) { migliore = larg; colonne = c; }
      }
      mano.style.gridTemplateColumns = 'repeat(' + colonne + ', ' + Math.floor(Math.min(migliore, 150)) + 'px)';
    });
  }
  window.addEventListener('resize', adatta);

  /* ---------------- Centro: asta / eliminazione / finale ---------------- */

  function centroAsta() {
    var id = stato.mazzoA[stato.indiceAsta];
    var o = stato.offerta;
    var offerte = [0, 1].map(function (s) {
      var possibile = stato.gettoni[s] > o.valore;
      return el('button', { type: 'button', class: 'btn btn-offerta squadra-' + s, disabled: !possibile, onclick: function () { offri(s); } }, [
        el('img', { src: squadre.mascotteUrl(s), alt: '' }), '+1 offerta'
      ]);
    });
    return el('div', { class: 'centro-mercante' }, [
      el('p', { class: 'mercante-fase', text: '🔨 Asta · carta ' + (stato.indiceAsta + 1) + ' di ' + stato.mazzoA.length }),
      carta(id, 'grande appare'),
      el('p', { class: 'offerta-attuale', html: o.squadra === null
        ? 'Nessuna offerta: si parte da <strong>1 ⭐</strong>'
        : 'Offerta: <strong>' + o.valore + ' ⭐</strong> della <strong>' + squadre.squadra(o.squadra).nome + '</strong>' }),
      el('div', { class: 'offerte' }, offerte),
      el('div', { class: 'azioni-mercante' }, [
        el('button', { type: 'button', class: 'btn btn-chiaro', onclick: nessunaOfferta }, ['🙅 Nessuno la vuole']),
        el('button', { type: 'button', class: 'btn btn-rosso', disabled: o.squadra === null, onclick: aggiudica }, ['🔨 Aggiudicato!'])
      ])
    ]);
  }

  function premiCoperti() {
    return el('div', { class: 'premi-mercante' }, stato.premi.map(function (id, k) {
      var scoperto = stato.premiScoperti[k];
      var chi = stato.vincitoriPremi[k];
      return el('div', { class: 'premio-mercante' }, [
        scoperto ? carta(id, 'piccola appare') : dorso('piccola', '?'),
        el('span', { class: 'premio-etichetta', text: NOMI_PREMI[k] + ' · ' + stato.puntiPremi[k] + ' punti' }),
        scoperto ? el('span', { class: 'premio-chi', text: chi === null ? 'nessuno' : squadre.squadra(chi).nome }) : null
      ]);
    }));
  }

  function centroEliminazione() {
    var rimaste = stato.mazzoB.length - stato.indiceGirate;
    var girata = stato.ultimaGirata;
    return el('div', { class: 'centro-mercante' }, [
      el('p', { class: 'mercante-fase', text: '❄️ Eliminazione · carte da girare: ' + rimaste }),
      premiCoperti(),
      el('div', { class: 'girata-box' }, [girata ? carta(girata, 'grande appare') : dorso('grande', '🎄')]),
      el('div', { class: 'azioni-mercante' }, [
        el('button', { type: 'button', class: 'btn btn-chiaro', onclick: vendi }, ['💱 Vendi una carta']),
        rimaste > 0
          ? el('button', { type: 'button', class: 'btn btn-rosso', onclick: gira }, ['🃏 Gira la carta'])
          : el('button', { type: 'button', class: 'btn btn-oro', onclick: function () { stato.sottofase = 'finale'; salva(); disegna(); } }, ['🎁 Ai premi!'])
      ])
    ]);
  }

  function centroFinale() {
    var prossimo = [2, 1, 0].filter(function (k) { return !stato.premiScoperti[k]; })[0];
    var azione;
    if (prossimo !== undefined) azione = el('button', { type: 'button', class: 'btn btn-rosso', onclick: scopriPremio }, ['🎁 Scopri il ' + NOMI_PREMI[prossimo]]);
    else if (!stato.gettoniConvertiti) azione = el('button', { type: 'button', class: 'btn btn-oro', onclick: convertiGettoni }, ['⭐ I gettoni diventano punti']);
    else azione = el('button', { type: 'button', class: 'btn btn-oro', onclick: fine }, ['🏆 Mostra il vincitore']);
    return el('div', { class: 'centro-mercante' }, [
      el('p', { class: 'mercante-fase', text: '🎁 I premi!' }),
      premiCoperti(),
      el('div', { class: 'azioni-mercante' }, [azione])
    ]);
  }

  function disegnaGioco() {
    var centro = stato.sottofase === 'asta' ? centroAsta() : stato.sottofase === 'eliminazione' ? centroEliminazione() : centroFinale();
    area.appendChild(el('div', { class: 'mercante' }, [colonna(0), centro, colonna(1)]));
    adatta();
  }

  /* ---------------- Asta ---------------- */

  function offri(s) {
    var o = stato.offerta;
    if (stato.sottofase !== 'asta' || stato.gettoni[s] <= o.valore) return;
    o.valore++;
    o.squadra = s;
    suoni.suona('clic');
    salva();
    disegna();
  }

  function prossimaAsta() {
    stato.indiceAsta++;
    stato.offerta = { valore: 0, squadra: null };
    if (stato.indiceAsta >= stato.mazzoA.length) {
      // le carte invendute vanno a caso alle squadre
      if (stato.invendute.length) {
        stato.invendute.forEach(function (id) { stato.carte[u.casuale(0, 1)].push(id); });
        finestre.annuncia(stato.invendute.length + (stato.invendute.length === 1 ? ' carta invenduta assegnata' : ' carte invendute assegnate') + ' a caso', { tipo: 'info', durata: 2000 });
        stato.invendute = [];
      }
      preparaPremi();
      suoni.suona('estrazione');
    }
    salva();
    disegna();
  }

  function aggiudica() {
    var o = stato.offerta;
    if (stato.sottofase !== 'asta' || o.squadra === null) return;
    var id = stato.mazzoA[stato.indiceAsta];
    stato.gettoni[o.squadra] -= o.valore;
    stato.carte[o.squadra].push(id);
    suoni.suona('premio');
    finestre.annuncia('🔨 ' + nome(id) + ' alla ' + squadre.squadra(o.squadra).nome + ' per ' + o.valore + ' ⭐', { tipo: 'premio', durata: 1500, img: immagine(id) });
    prossimaAsta();
  }

  function nessunaOfferta() {
    if (stato.sottofase !== 'asta') return;
    stato.invendute.push(stato.mazzoA[stato.indiceAsta]);
    suoni.suona('giraCarta');
    prossimaAsta();
  }

  /* ---------------- Eliminazione ---------------- */

  function gira() {
    if (stato.sottofase !== 'eliminazione' || stato.indiceGirate >= stato.mazzoB.length) return;
    var id = stato.mazzoB[stato.indiceGirate++];
    stato.ultimaGirata = id;
    stato.eliminate.push(id);
    var s = proprietario(id);
    salva();
    disegna();
    suoni.suona(s >= 0 ? 'sbagliato' : 'giraCarta');
    if (s >= 0) finestre.annuncia('❄️ ' + nome(id) + ': la ' + squadre.squadra(s).nome + ' perde la carta!', { tipo: 'errore', durata: 1700, img: immagine(id) });
    if (stato.indiceGirate >= stato.mazzoB.length) {
      setTimeout(function () { finestre.annuncia('Restano solo le carte dei premi!', { tipo: 'premio', durata: 1800 }); }, 1900);
    }
  }

  function vendi() {
    if (stato.sottofase !== 'eliminazione') return;
    var scelta = { venditore: 0, carta: null };
    var corpo = el('div', { class: 'vendita' });
    function ridisegna() {
      corpo.innerHTML = '';
      var compratore = 1 - scelta.venditore;
      corpo.appendChild(el('p', { text: 'Chi vende?' }));
      corpo.appendChild(el('div', { class: 'scelte' }, [0, 1].map(function (s) {
        return el('label', { class: 'scelta' }, [
          el('input', { type: 'radio', name: 'venditore', value: String(s), checked: s === scelta.venditore, onchange: function () { scelta.venditore = s; scelta.carta = null; ridisegna(); } }),
          el('span', { text: squadre.squadra(s).nome })
        ]);
      })));
      corpo.appendChild(el('p', { text: 'Quale carta?' }));
      var vive = stato.carte[scelta.venditore].filter(function (id) { return stato.eliminate.indexOf(id) < 0; });
      corpo.appendChild(el('div', { class: 'vendita-carte' }, vive.length ? vive.map(function (id) {
        var c = carta(id, 'piccola' + (scelta.carta === id ? ' scelta' : ''));
        c.setAttribute('role', 'button');
        c.tabIndex = 0;
        c.addEventListener('click', function () { scelta.carta = id; ridisegna(); });
        return c;
      }) : [el('span', { text: 'Questa squadra non ha carte da vendere.' })]));
      corpo.appendChild(el('div', { class: 'riga-numero' }, [
        el('span', { text: 'Prezzo (lo paga la ' + squadre.squadra(compratore).nome + ', che ha ' + stato.gettoni[compratore] + ' ⭐):' }),
        el('input', { type: 'number', class: 'campo-numero', name: 'prezzo', min: '0', max: String(stato.gettoni[compratore]), value: String(Math.min(3, stato.gettoni[compratore])) })
      ]));
    }
    ridisegna();
    finestre.finestra({
      titolo: '💱 Vendi una carta',
      contenuto: corpo,
      pulsanti: [
        { testo: 'Annulla', classe: 'btn-chiaro' },
        { testo: '✓ Vendi', classe: 'btn-verde', azione: function () {
          var compratore = 1 - scelta.venditore;
          var prezzo = Math.round(Number(corpo.querySelector('input[name=prezzo]').value));
          if (!scelta.carta) { finestre.annuncia('Scegliete una carta', { tipo: 'errore' }); return false; }
          if (isNaN(prezzo) || prezzo < 0 || prezzo > stato.gettoni[compratore]) { finestre.annuncia('Prezzo non valido', { tipo: 'errore' }); return false; }
          stato.carte[scelta.venditore].splice(stato.carte[scelta.venditore].indexOf(scelta.carta), 1);
          stato.carte[compratore].push(scelta.carta);
          stato.gettoni[compratore] -= prezzo;
          stato.gettoni[scelta.venditore] += prezzo;
          salva();
          suoni.suona('punto');
          finestre.annuncia('💱 ' + nome(scelta.carta) + ' venduta per ' + prezzo + ' ⭐', { tipo: 'successo', durata: 1600 });
          disegna();
        } }
      ]
    });
  }

  /* ---------------- Finale ---------------- */

  function scopriPremio() {
    var k = [2, 1, 0].filter(function (x) { return !stato.premiScoperti[x]; })[0];
    if (k === undefined) return;
    var id = stato.premi[k];
    var s = proprietario(id);
    stato.premiScoperti[k] = true;
    stato.vincitoriPremi[k] = s >= 0 ? s : null;
    if (s >= 0) squadre.aggiungi(s, stato.puntiPremi[k]);
    salva();
    disegna();
    suoni.suona('premio');
    finestre.annuncia('🎁 ' + NOMI_PREMI[k] + ': ' + nome(id) + (s >= 0 ? ' → ' + squadre.squadra(s).nome + ' +' + stato.puntiPremi[k] : ''), {
      tipo: 'premio', durata: 2200, img: immagine(id)
    });
  }

  function convertiGettoni() {
    if (stato.gettoniConvertiti) return;
    stato.gettoniConvertiti = true;
    [0, 1].forEach(function (s) { squadre.aggiungi(s, stato.gettoni[s]); });
    salva();
    suoni.suona('coppia');
    finestre.annuncia('⭐ +' + stato.gettoni[0] + ' e +' + stato.gettoni[1] + ' punti dai gettoni', { tipo: 'premio', durata: 1800 });
    stato.fase = 'finito';
    salva();
    disegna();
    setTimeout(fine, 1900);
  }

  function fine() {
    window.GN.interfaccia.vittoria({
      idPartita: stato.idPartita,
      dettagli: 'Premi vinti e gettoni avanzati (' + stato.gettoni[0] + ' e ' + stato.gettoni[1] + ' ⭐)',
      alNuovaPartita: function () {
        squadre.azzera();
        stato = statoPreparazione(stato);
        salva();
        disegna();
      }
    });
  }

  /* ---------------- Stampa ---------------- */

  function stampaCarte() {
    var zona = document.getElementById('area-stampa');
    zona.innerHTML = '';
    var tutte = FIGURE.concat(FIGURE);   // due mazzi uguali
    for (var i = 0; i < tutte.length; i += 16) {
      zona.appendChild(el('div', { class: 'pagina-stampa stampa-mercante' }, tutte.slice(i, i + 16).map(function (id) {
        return el('div', { class: 'stampa-carta-mercante' }, [el('img', { src: immagine(id), alt: '' }), el('span', { text: nome(id) })]);
      })));
    }
    u.attendiImmagini(zona).then(function () { window.print(); });
  }

  /* ---------------- Disegno ---------------- */

  function azionePrincipale() {
    if (stato.fase === 'preparazione') avvia();
    else if (stato.fase === 'finito') fine();
    else if (stato.sottofase === 'eliminazione') {
      if (stato.indiceGirate < stato.mazzoB.length) gira(); else { stato.sottofase = 'finale'; salva(); disegna(); }
    } else if (stato.sottofase === 'finale') {
      if (stato.premiScoperti.indexOf(false) >= 0) scopriPremio(); else convertiGettoni();
    }
  }

  function disegna() {
    area.innerHTML = '';
    nodi = {};
    if (stato.fase === 'preparazione') disegnaPreparazione();
    else disegnaGioco();
  }

  squadre.ascolta(function (tipo) { if (tipo === 'config' && stato.fase !== 'preparazione') disegna(); });
  if (stato.fase !== 'preparazione') ui.mostraScheda('gioca');
  disegna();
})();
