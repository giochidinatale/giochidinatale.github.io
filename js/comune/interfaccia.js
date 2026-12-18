/* =========================================================
   interfaccia.js — Struttura comune di ogni pagina di gioco:
   testata con schede Regole / Gioca, barra delle squadre,
   scorciatoie da tastiera, schermata del vincitore.

   Uso (in ogni gioco):
     var ui = GN.interfaccia.inizia({
       id: 'memory', titolo: 'Memory di Natale',
       regole: { ... }, azionePrincipale: fn, alRicomincia: fn,
       stampa: fn (facoltativo), tasti: [{ tasto, descrizione, azione }]
     });
     ui.area  -> l'elemento dove disegnare il gioco
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var squadre = window.GN.squadre;
  var suoni = window.GN.suoni;
  var finestre = window.GN.finestre;
  var archivio = window.GN.archivio;
  var el = u.el;

  var opz = null;
  var app, pannelloRegole, pannelloGioca, area, tabRegole, tabGioca;
  var blocchi = [];             // i due blocchi squadra nella barra
  var puntiMostrati = [null, null];
  var schedaAttiva = 'regole';
  var sorteggioInCorso = false;
  var finestraVittoria = null;

  /* ---------------- Costruzione della pagina ---------------- */

  function inizia(opzioni) {
    opz = opzioni;
    squadre.inizia(opz.id);
    document.title = opz.titolo + ' · Giochi di Natale';

    app = document.getElementById('app');
    app.innerHTML = '';
    app.classList.add('app-gioco');

    app.appendChild(creaTestata());
    pannelloRegole = el('section', { class: 'pannello pannello-regole', id: 'pannello-regole', role: 'tabpanel', 'aria-labelledby': 'tab-regole' });
    pannelloGioca = el('section', { class: 'pannello pannello-gioca', id: 'pannello-gioca', role: 'tabpanel', 'aria-labelledby': 'tab-gioca' });
    area = el('main', { class: 'area-gioco', id: 'area-gioco' });
    pannelloGioca.appendChild(creaBarraSquadre());
    pannelloGioca.appendChild(area);
    pannelloRegole.appendChild(creaRegole(opz.regole));
    app.appendChild(pannelloRegole);
    app.appendChild(pannelloGioca);

    aggiornaColori();
    aggiornaBarra();
    squadre.ascolta(function (tipo) {
      if (tipo === 'config' || tipo === 'tutto') aggiornaColori();
      aggiornaBarra();
    });

    mostraScheda(archivio.leggi('partita.' + opz.id + '.scheda', 'regole'));
    document.addEventListener('keydown', tastiera);
    // Dopo un clic col mouse togliamo il focus dal pulsante: così la barra spaziatrice
    // resta libera per l'azione principale del gioco.
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button');
      if (b && e.detail > 0) b.blur();
    });

    return { area: area, app: app, mostraScheda: mostraScheda };
  }

  function bottoneIcona(icona, etichetta, azione, extra) {
    var b = el('button', Object.assign({ type: 'button', class: 'btn-icona', title: etichetta, 'aria-label': etichetta, onclick: azione }, extra || {}), [
      el('span', { class: 'icona', 'aria-hidden': 'true', text: icona }),
      el('span', { class: 'etichetta', text: etichetta })
    ]);
    return b;
  }

  function creaTestata() {
    var home = el('a', { class: 'btn-icona', href: u.percorso('index.html'), title: 'Torna alla Home', 'aria-label': 'Torna alla Home' }, [
      el('span', { class: 'icona', 'aria-hidden': 'true', text: '🏠' }), el('span', { class: 'etichetta', text: 'Home' })
    ]);
    tabRegole = el('button', { type: 'button', role: 'tab', id: 'tab-regole', class: 'scheda', 'aria-controls': 'pannello-regole', onclick: function () { mostraScheda('regole'); } }, ['📜 Regole']);
    tabGioca = el('button', { type: 'button', role: 'tab', id: 'tab-gioca', class: 'scheda', 'aria-controls': 'pannello-gioca', onclick: function () { mostraScheda('gioca'); } }, ['▶️ Gioca']);

    var comandi = el('div', { class: 'comandi' });
    if (opz.stampa) comandi.appendChild(bottoneIcona('🖨️', 'Stampa', opz.stampa));

    var bNeve = bottoneIcona('❄️', 'Neve', function () { window.GN.neve.alterna(); });
    function statoNeve() { bNeve.setAttribute('aria-pressed', window.GN.neve.attiva() ? 'true' : 'false'); }
    window.GN.neve.ascolta(statoNeve); statoNeve();
    comandi.appendChild(bNeve);

    var bMuto = bottoneIcona('🔊', 'Suoni', function () { suoni.alternaMuto(); });
    function statoMuto(m) {
      bMuto.querySelector('.icona').textContent = m ? '🔇' : '🔊';
      bMuto.querySelector('.etichetta').textContent = m ? 'Muto' : 'Suoni';
      bMuto.setAttribute('aria-pressed', m ? 'false' : 'true');
    }
    suoni.ascolta(statoMuto); statoMuto(suoni.muto());
    comandi.appendChild(bMuto);

    if (window.GN.schermoIntero.supportato()) {
      var bSchermo = bottoneIcona('⛶', 'Schermo intero', function () { window.GN.schermoIntero.alterna(app); });
      window.GN.schermoIntero.ascolta(function (attivo) {
        bSchermo.querySelector('.etichetta').textContent = attivo ? 'Esci' : 'Schermo intero';
      });
      comandi.appendChild(bSchermo);
    } else {
      document.documentElement.classList.add('senza-schermo-intero');
    }

    comandi.appendChild(bottoneIcona('↺', 'Ricomincia', ricomincia));

    return el('header', { class: 'testata' }, [
      home,
      el('h1', { class: 'titolo-gioco', text: opz.titolo }),
      el('nav', { class: 'schede', role: 'tablist', 'aria-label': 'Regole o gioco' }, [tabRegole, tabGioca]),
      comandi
    ]);
  }

  function creaBloccoSquadra(i) {
    var mascotte = el('img', { class: 'mascotte', alt: '' });
    var nome = el('div', { class: 'nome-squadra' });
    var chi = el('div', { class: 'chi-gioca' });
    var punteggio = el('div', { class: 'punteggio', 'aria-live': 'polite' });
    var passo = opz.passoPunti || 1;   // es. la Ruota corregge di 100 in 100
    var piu = el('button', { type: 'button', class: 'btn-punto btn-piu', onclick: function () { squadre.aggiungi(i, passo); suoni.suona('punto'); } }, ['+' + passo]);
    var meno = el('button', { type: 'button', class: 'btn-punto btn-meno', onclick: function () { squadre.aggiungi(i, -passo); suoni.suona('menoPunto'); } }, ['−' + passo]);
    var blocco = el('div', { class: 'blocco-squadra squadra-' + i, 'data-squadra': i }, [
      mascotte,
      el('div', { class: 'info-squadra' }, [nome, chi]),
      punteggio,
      el('div', { class: 'correzioni' }, [piu, meno])
    ]);
    blocco._parti = { mascotte: mascotte, nome: nome, chi: chi, punteggio: punteggio, piu: piu, meno: meno };
    return blocco;
  }

  function creaBarraSquadre() {
    blocchi = [creaBloccoSquadra(0), creaBloccoSquadra(1)];
    var centro = el('div', { class: 'centro-turno' }, [
      bottoneIcona('🎲', 'Sorteggia chi inizia', sorteggia, { class: 'btn-icona btn-icona-largo' }),
      bottoneIcona('➡️', 'Cambia turno', function () { squadre.cambiaTurno(); suoni.suona('clic'); }, { class: 'btn-icona btn-icona-largo' })
    ]);
    return el('div', { class: 'barra-squadre' }, [blocchi[0], centro, blocchi[1]]);
  }

  /* ---------------- Aggiornamento della barra ---------------- */

  function aggiornaColori() {
    var radice = document.documentElement;
    [0, 1].forEach(function (i) {
      radice.style.setProperty('--colore-s' + i, squadre.squadra(i).colore);
    });
  }

  function aggiornaBarra() {
    var turno = squadre.turno();
    blocchi.forEach(function (b, i) {
      var p = b._parti;
      var s = squadre.squadra(i);
      p.mascotte.src = squadre.mascotteUrl(i);
      p.nome.textContent = s.nome;
      p.piu.setAttribute('aria-label', '+' + (opz.passoPunti || 1) + ' punti a ' + s.nome);
      p.meno.setAttribute('aria-label', '−' + (opz.passoPunti || 1) + ' punti a ' + s.nome);
      var attiva = (i === turno);
      b.classList.toggle('di-turno', attiva);
      p.chi.textContent = attiva
        ? '▶ Tocca al giocatore n. ' + squadre.giocatore(i)
        : 'Poi: giocatore n. ' + squadre.giocatore(i);
      var punti = squadre.punti(i);
      if (puntiMostrati[i] !== null && puntiMostrati[i] !== punti) {
        p.punteggio.classList.remove('salta');
        void p.punteggio.offsetWidth;
        p.punteggio.classList.add('salta');
      }
      puntiMostrati[i] = punti;
      p.punteggio.textContent = punti;
      p.punteggio.setAttribute('aria-label', 'Punti di ' + s.nome + ': ' + punti);
    });
  }

  /* ---------------- Schede ---------------- */

  function mostraScheda(nome) {
    schedaAttiva = nome === 'gioca' ? 'gioca' : 'regole';
    var gioca = schedaAttiva === 'gioca';
    pannelloRegole.hidden = gioca;
    pannelloGioca.hidden = !gioca;
    tabRegole.setAttribute('aria-selected', gioca ? 'false' : 'true');
    tabGioca.setAttribute('aria-selected', gioca ? 'true' : 'false');
    app.classList.toggle('mostra-gioca', gioca);
    archivio.scrivi('partita.' + opz.id + '.scheda', schedaAttiva);
    if (gioca && opz.alMostraGioco) opz.alMostraGioco();
    window.dispatchEvent(new Event('resize'));
  }

  /* ---------------- Regole ---------------- */

  var SCORCIATOIE = [
    ['Spazio', 'azione principale del gioco'],
    ['→', 'cambia turno'],
    ['1 / 2', 'un punto in più alla squadra 1 / 2'],
    ['F', 'schermo intero'],
    ['M', 'muto'],
    ['Esc', 'chiude le finestre']
  ];

  function lista(tag, voci) {
    return el(tag, {}, voci.map(function (v) { return el('li', { html: v }); }));
  }

  function creaRegole(r) {
    var passi = el('ol', { class: 'passi' }, r.passi.map(function (p, i) {
      var s = p.img ? u.soggetto(p.img) : null;
      return el('li', { class: 'passo' }, [
        el('span', { class: 'passo-numero', text: String(i + 1) }),
        s ? el('img', { src: u.percorso(s.img), alt: '' }) : null,
        el('span', { class: 'passo-testo', html: p.testo })
      ]);
    }));

    var ins = r.insegnante || {};
    var scorciatoie = SCORCIATOIE.slice();
    (opz.tasti || []).forEach(function (t) { scorciatoie.push([t.tasto.toUpperCase(), t.descrizione]); });

    var perInsegnante = el('aside', { class: 'per-insegnante' }, [
      el('h2', { text: "👩‍🏫 Per l'insegnante" }),
      ins.durata ? el('p', { html: '<strong>Durata:</strong> ' + ins.durata }) : null,
      ins.preparazione ? el('p', { html: '<strong>Preparazione:</strong> ' + ins.preparazione }) : null,
      ins.varianti && ins.varianti.length ? el('h3', { text: 'Varianti' }) : null,
      ins.varianti && ins.varianti.length ? lista('ul', ins.varianti) : null,
      ins.consigli && ins.consigli.length ? el('h3', { text: 'Consigli' }) : null,
      ins.consigli && ins.consigli.length ? lista('ul', ins.consigli) : null,
      el('h3', { text: 'Scorciatoie da tastiera' }),
      el('dl', { class: 'scorciatoie' }, scorciatoie.reduce(function (acc, s) {
        acc.push(el('dt', {}, [el('kbd', { text: s[0] })]));
        acc.push(el('dd', { text: s[1] }));
        return acc;
      }, []))
    ]);

    var bambini = el('div', { class: 'regole-bambini' }, [
      el('h2', { text: '🎯 Obiettivo' }), el('p', { html: r.obiettivo }),
      el('h2', { text: '🧰 Cosa serve' }), lista('ul', r.serve),
      el('h2', { text: '🎲 Come si gioca' }), passi,
      el('h2', { text: '⭐ Come si fanno punti' }), el('p', { html: r.punti }),
      el('h2', { text: '🏆 Chi vince' }), el('p', { html: r.vince })
    ]);

    return el('div', { class: 'regole' }, [
      bambini,
      perInsegnante,
      el('div', { class: 'regole-azione' }, [
        el('button', { type: 'button', class: 'btn btn-rosso btn-enorme', onclick: function () { mostraScheda('gioca'); } }, ['▶️ Gioca!'])
      ])
    ]);
  }

  /* ---------------- Turni ---------------- */

  function sorteggia() {
    if (sorteggioInCorso) return;
    sorteggioInCorso = true;
    var finale = u.casuale(0, 1);
    var passi = u.riduciMovimento() ? 0 : 10 + finale;
    var i = 0;
    function luce() {
      blocchi.forEach(function (b, k) { b.classList.toggle('luce-sorteggio', k === i % 2); });
      suoni.suona('clic');
      if (i >= passi) {
        setTimeout(function () {
          blocchi.forEach(function (b) { b.classList.remove('luce-sorteggio'); });
          squadre.impostaTurno(finale);
          suoni.suona('giusto');
          finestre.annuncia('Inizia la ' + squadre.squadra(finale).nome + '!', { img: squadre.mascotteUrl(finale), colore: squadre.squadra(finale).colore });
          sorteggioInCorso = false;
          if (opz.alSorteggio) opz.alSorteggio(finale);
        }, 250);
        return;
      }
      i++;
      setTimeout(luce, 60 + i * 14);
    }
    luce();
  }

  /* ---------------- Ricomincia ---------------- */

  function ricomincia() {
    finestre.conferma('Vuoi ricominciare la partita? I punti di questa partita tornano a zero.', {
      titolo: 'Ricominciare?', si: '↺ Sì, ricomincia'
    }).then(function (si) {
      if (!si) return;
      chiudiVittoria();
      squadre.azzera();
      if (opz.alRicomincia) opz.alRicomincia();
    });
  }

  /* ---------------- Tastiera ---------------- */

  function tastiera(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    var tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    if (finestre.aperta()) return;
    var k = e.key;
    var extra = (opz.tasti || []).filter(function (x) { return x.tasto.toLowerCase() === k.toLowerCase(); })[0];
    if (extra && schedaAttiva === 'gioca') { e.preventDefault(); extra.azione(); return; }

    if (k === ' ' || k === 'Spacebar') {
      if (tag === 'BUTTON' || tag === 'A') return;   // il pulsante con il focus fa da sé
      e.preventDefault();
      if (schedaAttiva === 'regole') mostraScheda('gioca');
      else if (opz.azionePrincipale) opz.azionePrincipale();
    } else if (k === 'ArrowRight') {
      e.preventDefault();
      squadre.cambiaTurno(); suoni.suona('clic');
    } else if (k === '1' || k === '2') {
      squadre.aggiungi(Number(k) - 1, opz.passoPunti || 1); suoni.suona('punto');
    } else if (k === 'f' || k === 'F') {
      if (window.GN.schermoIntero.supportato()) window.GN.schermoIntero.alterna(app);
    } else if (k === 'm' || k === 'M') {
      suoni.alternaMuto();
    }
  }

  /* ---------------- Vittoria ---------------- */

  /**
   * Mostra il vincitore.
   * o: { vincitore (0, 1, -1 = pareggio; se manca si guardano i punti),
   *      dettagli (testo), idPartita (per non aggiungere due volte), alNuovaPartita }
   */
  function vittoria(o) {
    o = o || {};
    chiudiVittoria();
    var esito = o.vincitore === undefined ? squadre.vincitore() : o.vincitore;
    var punteggi = [squadre.punti(0), squadre.punti(1)];
    var cfg = squadre.config();
    var chiaveReg = 'partita.' + opz.id + '.registrata';
    var giaFatto = o.idPartita && archivio.leggi(chiaveReg, null) === o.idPartita;

    var titolo, figure;
    if (esito === -1) {
      titolo = 'Pareggio!';
      figure = el('div', { class: 'vittoria-mascotte doppia' }, [
        el('img', { src: squadre.mascotteUrl(0), alt: squadre.squadra(0).nome }),
        el('img', { src: squadre.mascotteUrl(1), alt: squadre.squadra(1).nome })
      ]);
    } else {
      titolo = 'Vince la ' + squadre.squadra(esito).nome + '!';
      figure = el('div', { class: 'vittoria-mascotte' }, [
        el('img', { src: squadre.mascotteUrl(esito), alt: squadre.squadra(esito).nome })
      ]);
    }
    var testoPunti = esito === -1
      ? '+' + cfg.puntiPareggio + ' a ciascuna squadra'
      : '+' + cfg.puntiVittoria + ' alla ' + squadre.squadra(esito).nome;

    var contenuto = el('div', { class: 'vittoria' }, [
      el('div', { class: 'vittoria-coppa', 'aria-hidden': 'true', text: esito === -1 ? '🤝' : '🏆' }),
      figure,
      el('p', { class: 'vittoria-titolo', text: titolo }),
      el('p', { class: 'vittoria-punteggio', text: squadre.squadra(0).nome + ' ' + punteggi[0] + '  –  ' + punteggi[1] + ' ' + squadre.squadra(1).nome }),
      o.dettagli ? el('p', { class: 'vittoria-dettagli', text: o.dettagli }) : null
    ]);

    var bClassifica;
    finestraVittoria = finestre.finestra({
      titolo: '',
      contenuto: contenuto,
      classe: 'finestra-vittoria',
      focusFinestra: true,   // nessun pulsante selezionato: la barra spaziatrice non fa danni
      pulsanti: [
        { testo: '🏠 Home', classe: 'btn-chiaro', azione: function () { location.href = u.percorso('index.html'); } },
        {
          testo: giaFatto ? '✓ Già in classifica' : '🏆 Aggiungi alla classifica (' + testoPunti + ')',
          classe: 'btn-oro',
          azione: function () {
            if (archivio.leggi(chiaveReg, null) === o.idPartita && o.idPartita) return false;
            squadre.registraRisultato(opz.titolo, esito, punteggi);
            if (o.idPartita) archivio.scrivi(chiaveReg, o.idPartita);
            bClassifica.textContent = '✓ Aggiunto alla classifica generale';
            bClassifica.disabled = true;
            suoni.suona('punto');
            return false;
          }
        },
        { testo: '🔄 Nuova partita', classe: 'btn-verde', azione: function () { if (o.alNuovaPartita) o.alNuovaPartita(); } }
      ],
      allaChiusura: function () { finestraVittoria = null; }
    });
    bClassifica = finestraVittoria.elemento.querySelectorAll('.finestra-piede .btn')[1];
    if (giaFatto) bClassifica.disabled = true;
    suoni.suona('vittoria');
    u.coriandoli(app, 4500);
  }

  function chiudiVittoria() {
    if (finestraVittoria) finestraVittoria.chiudi();
    finestraVittoria = null;
  }

  window.GN = window.GN || {};
  window.GN.interfaccia = {
    inizia: inizia,
    mostraScheda: mostraScheda,
    scheda: function () { return schedaAttiva; },
    vittoria: vittoria,
    chiudiVittoria: chiudiVittoria
  };
})();
