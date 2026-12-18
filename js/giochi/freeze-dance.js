/* =========================================================
   freeze-dance.js — Freeze Dance natalizio
   La musica si ferma a intervalli casuali: FREEZE! Chi si muove
   è "congelato" e regala un punto all'altra squadra.
   Musica: canzoni scelte dal computer, canzoni elencate in
   dati/musica.js, oppure melodie di Natale di pubblico dominio
   suonate dal computer (Web Audio).
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var squadre = window.GN.squadre;
  var suoni = window.GN.suoni;
  var finestre = window.GN.finestre;
  var archivio = window.GN.archivio;
  var el = u.el;

  var ID = 'freeze-dance';
  var CHIAVE = 'partita.freeze.stato';

  var REGOLE = {
    obiettivo: 'Ballare finché c\'è la musica e restare <strong>immobili come statue di ghiaccio</strong> quando si ferma.',
    serve: ['Spazio per ballare (spostate un po\' i banchi)', 'Due squadre che ballano insieme', 'La musica (va bene anche quella del computer)'],
    passi: [
      { img: 'campanella', testo: 'Parte la musica: <strong>ballate</strong> tutti insieme!' },
      { img: 'fiocco-di-neve', testo: 'All\'improvviso la musica si ferma e sullo schermo compare <strong>FREEZE!</strong> Restate immobili.' },
      { img: 'pupazzo-di-neve', testo: 'Chi si muove, ride o parla è <strong>congelato</strong>: l\'insegnante lo segna per la sua squadra.' },
      { img: 'stella', testo: 'Dopo qualche secondo la musica riparte: tutti, anche i congelati, tornano a ballare.' }
    ],
    punti: 'Ogni bambino congelato <strong>regala 1 punto</strong> all\'altra squadra.',
    vince: 'Dopo l\'ultimo round vince la squadra con <strong>meno congelati</strong> (cioè con più punti).',
    insegnante: {
      durata: 'Circa 10 minuti (10 round).',
      preparazione: 'Scegliete la musica: melodie di Natale suonate dal computer, canzoni scelte dal vostro computer, oppure canzoni copiate nella cartella <code>assets/audio</code> ed elencate in <code>dati/musica.js</code>.',
      varianti: [
        'Statue a tema: al FREEZE i bambini diventano un pupazzo di neve, una renna, un albero…',
        'Con «Riparte con un tocco» decidete voi quando ricominciare.',
        'I congelati possono fare da giudici nel round successivo.'
      ],
      consigli: [
        'Il pulsante «Freeze adesso» (o la barra spaziatrice) ferma subito la musica.',
        'Usate solo musica che potete usare in classe.',
        'Con «Riparte da solo», ogni tocco su «+1 congelato» vi dà qualche secondo in più.'
      ]
    }
  };

  var stato = archivio.leggi(CHIAVE, null) || statoPreparazione();
  if (stato.sottofase !== 'pronto') stato.sottofase = 'pronto';   // dopo una ricarica si riparte da "pronti"
  var lettore = null;          // musica in corso
  var fileScelti = [];         // URL delle canzoni scelte dal computer (solo finché la pagina è aperta)
  var timerFreeze = null;
  var timerRipartenza = null;
  var secondiRipartenza = 0;
  var nodi = {};

  function statoPreparazione(vecchio) {
    vecchio = vecchio || {};
    return {
      fase: 'preparazione',
      fonte: vecchio.fonte || 'melodie',
      melodia: vecchio.melodia || 'tutte',
      minimo: vecchio.minimo || 6,
      massimo: vecchio.massimo || 18,
      durataFreeze: vecchio.durataFreeze || 6,
      ripartenza: vecchio.ripartenza || 'auto',
      round: vecchio.round || 10,
      roundFatti: 0,
      congelati: [0, 0],
      sottofase: 'pronto',
      giroMelodia: 0,
      idPartita: null
    };
  }

  function salva() { archivio.scrivi(CHIAVE, stato); }

  var ui = window.GN.interfaccia.inizia({
    id: ID,
    titolo: 'Freeze Dance',
    regole: REGOLE,
    azionePrincipale: azionePrincipale,
    alRicomincia: function () {
      fermaTutto();
      stato = statoPreparazione(stato);
      salva();
      disegna();
    }
  });
  var area = ui.area;

  function musicaCartella() { return (window.DATI && window.DATI.musica) || []; }

  /* ---------------- Lettori di musica ---------------- */

  function lettoreMelodie() {
    var nomi = window.GN.suoni.melodie().map(function (m) { return m.id; });
    var nome = stato.melodia === 'tutte' ? nomi[stato.giroMelodia % nomi.length] : stato.melodia;
    var c = null;
    return {
      avvia: function () { c = suoni.suonaMelodia(nome, { ripeti: true, ritmo: true, velocita: 1.05, volume: 0.9 }); },
      pausa: function () { if (c) c.pausa(); },
      riprendi: function () { if (c) c.riprendi(); },
      ferma: function () { if (c) c.ferma(); c = null; },
      titolo: function () {
        var m = window.GN.suoni.melodie().filter(function (x) { return x.id === nome; })[0];
        return m ? m.titolo : '';
      }
    };
  }

  /** elenco: [{ url, nome }] */
  function lettoreFile(elenco) {
    var audio = new Audio();
    var indice = Math.floor(Math.random() * elenco.length);
    audio.preload = 'auto';
    audio.addEventListener('ended', function () {
      indice = (indice + 1) % elenco.length;
      audio.src = elenco[indice].url;
      audio.play().catch(function () {});
    });
    audio.addEventListener('error', function () {
      finestre.annuncia('Non riesco a leggere questa canzone: uso le melodie del computer', { tipo: 'errore', durata: 2600 });
      var stavaSuonando = stato.sottofase === 'musica';
      lettore = lettoreMelodie();
      if (stavaSuonando) lettore.avvia();
    });
    return {
      avvia: function () { audio.src = elenco[indice].url; audio.play().catch(function () {}); },
      pausa: function () { audio.pause(); },
      riprendi: function () { audio.play().catch(function () {}); },
      ferma: function () { audio.pause(); audio.removeAttribute('src'); },
      titolo: function () { return elenco[indice].nome; }
    };
  }

  function creaLettore() {
    if (stato.fonte === 'file' && fileScelti.length) return lettoreFile(fileScelti);
    if (stato.fonte === 'cartella' && musicaCartella().length) {
      return lettoreFile(musicaCartella().map(function (p) { return { url: u.percorso(p), nome: decodeURIComponent(p.split('/').pop()) }; }));
    }
    return lettoreMelodie();
  }

  function fermaTutto() {
    clearTimeout(timerFreeze);
    clearInterval(timerRipartenza);
    timerFreeze = null;
    timerRipartenza = null;
    if (lettore) lettore.ferma();
    lettore = null;
    document.getElementById('app').classList.remove('ghiacciato');
  }

  /* ---------------- Preparazione ---------------- */

  function scelta(nome, valore, testo, scelto, extra) {
    return el('label', { class: 'scelta' }, [
      el('input', Object.assign({ type: 'radio', name: nome, value: String(valore), checked: String(valore) === String(scelto) }, extra || {})),
      el('span', { text: testo })
    ]);
  }

  function numero(nome, valore, min, max) {
    return el('input', { type: 'number', class: 'campo-numero', name: nome, min: String(min), max: String(max), value: String(valore) });
  }

  function disegnaPreparazione() {
    var cartella = musicaCartella();
    var inputFile = el('input', { type: 'file', accept: 'audio/*', multiple: true, class: 'solo-lettori', id: 'scegli-file' });
    function testoScelte() {
      return fileScelti.length === 0 ? 'nessuna canzone scelta' : (fileScelti.length === 1 ? '1 canzone scelta' : fileScelti.length + ' canzoni scelte');
    }
    var infoFile = el('span', { class: 'info-file', text: testoScelte() });
    inputFile.addEventListener('change', function () {
      fileScelti.forEach(function (f) { URL.revokeObjectURL(f.url); });
      fileScelti = Array.prototype.map.call(inputFile.files, function (f) { return { nome: f.name, url: URL.createObjectURL(f) }; });
      infoFile.textContent = testoScelte();
      if (fileScelti.length) form.querySelector('input[name=fonte][value=file]').checked = true;
    });
    var melodie = window.GN.suoni.melodie();
    var form = el('form', { class: 'preparazione', onsubmit: function (e) { e.preventDefault(); avvia(); } }, [
      el('h2', { text: 'Freeze Dance: prepariamo la musica' }),
      el('div', { class: 'colonne-prep' }, [
        el('div', {}, [
          el('fieldset', { class: 'gruppo' }, [
            el('legend', { text: 'Musica' }),
            el('div', { class: 'scelte scelte-colonna' }, [
              scelta('fonte', 'melodie', '🎄 Melodie di Natale suonate dal computer', stato.fonte),
              el('div', { class: 'riga-numero sotto-scelta' }, [
                el('select', { name: 'melodia', class: 'campo-numero campo-select' }, [el('option', { value: 'tutte', text: 'Tutte, a rotazione', selected: stato.melodia === 'tutte' })]
                  .concat(melodie.map(function (m) { return el('option', { value: m.id, text: m.titolo, selected: stato.melodia === m.id }); })))
              ]),
              scelta('fonte', 'file', '💻 Canzoni scelte dal computer', stato.fonte),
              el('div', { class: 'riga-numero sotto-scelta' }, [
                el('label', { class: 'btn btn-chiaro', for: 'scegli-file' }, ['📂 Scegli le canzoni…']), inputFile, infoFile
              ]),
              scelta('fonte', 'cartella', '📁 Canzoni della cartella assets/audio (' + cartella.length + ')', stato.fonte, { disabled: !cartella.length })
            ])
          ])
        ]),
        el('div', {}, [
          el('fieldset', { class: 'gruppo' }, [
            el('legend', { text: 'La musica dura (secondi)' }),
            el('div', { class: 'riga-numero' }, [el('span', { text: 'da' }), numero('minimo', stato.minimo, 3, 60), el('span', { text: 'a' }), numero('massimo', stato.massimo, 4, 120)])
          ]),
          el('fieldset', { class: 'gruppo' }, [
            el('legend', { text: 'Dopo il FREEZE' }),
            el('div', { class: 'scelte' }, [
              scelta('ripartenza', 'auto', '⏱ Riparte da sola', stato.ripartenza),
              scelta('ripartenza', 'tocco', '👆 Riparte con un tocco', stato.ripartenza)
            ]),
            el('div', { class: 'riga-numero', style: { marginTop: '8px' } }, [el('span', { text: 'Il freeze dura' }), numero('durataFreeze', stato.durataFreeze, 2, 30), el('span', { text: 'secondi' })])
          ]),
          el('fieldset', { class: 'gruppo' }, [
            el('legend', { text: 'Quanti round?' }),
            el('div', { class: 'riga-numero' }, [numero('round', stato.round, 1, 40)])
          ])
        ])
      ]),
      el('div', { class: 'preparazione-azioni' }, [
        el('button', { type: 'submit', class: 'btn btn-rosso btn-enorme' }, ['💃 Iniziamo!'])
      ])
    ]);
    area.appendChild(form);
  }

  function leggiNumero(form, nome, min, max, predefinito) {
    var n = Math.round(Number(form[nome].value));
    if (isNaN(n)) n = predefinito;
    return Math.max(min, Math.min(max, n));
  }

  function avvia() {
    var form = area.querySelector('form.preparazione');
    if (form) {
      stato.fonte = form.fonte.value;
      stato.melodia = form.melodia.value;
      stato.minimo = leggiNumero(form, 'minimo', 3, 60, 6);
      stato.massimo = Math.max(stato.minimo + 1, leggiNumero(form, 'massimo', 4, 120, 18));
      stato.durataFreeze = leggiNumero(form, 'durataFreeze', 2, 30, 6);
      stato.ripartenza = form.ripartenza.value;
      stato.round = leggiNumero(form, 'round', 1, 40, 10);
    }
    if (stato.fonte === 'file' && !fileScelti.length) {
      finestre.annuncia('Scegliete prima le canzoni (oppure le melodie del computer)', { tipo: 'errore', durata: 2600 });
      return;
    }
    stato.fase = 'gioco';
    stato.roundFatti = 0;
    stato.congelati = [0, 0];
    stato.sottofase = 'pronto';
    stato.giroMelodia = 0;
    stato.idPartita = u.nuovoId();
    salva();
    disegna();
  }

  /* ---------------- Gioco ---------------- */

  function contatori() {
    return el('div', { class: 'freeze-contatori' }, [0, 1].map(function (s) {
      return el('div', { class: 'freeze-contatore squadra-' + s }, [
        el('img', { src: squadre.mascotteUrl(s), alt: '' }),
        el('span', { class: 'freeze-nome', text: squadre.squadra(s).nome }),
        el('span', { class: 'freeze-num', text: '🥶 ' + stato.congelati[s] })
      ]);
    }));
  }

  function disegnaGioco() {
    var finito = stato.fase === 'finito';
    var info = el('div', { class: 'freeze-round', text: finito ? 'Partita finita!' : 'Round ' + Math.min(stato.round, stato.roundFatti + 1) + ' di ' + stato.round });
    var scena = el('div', { class: 'freeze-scena' + (stato.sottofase === 'musica' ? ' balla' : '') }, [
      el('div', { class: 'ballerini' }, [0, 1].map(function (s) {
        return el('img', { class: 'ballerino ballerino-' + s, src: squadre.mascotteUrl(s), alt: '' });
      })),
      el('div', { class: 'note-musicali', 'aria-hidden': 'true' }, ['♪', '♫', '♪', '♬', '♫'].map(function (n, i) {
        return el('span', { style: { animationDelay: (i * 0.45) + 's', left: (10 + i * 19) + '%' }, text: n });
      })),
      el('p', { class: 'freeze-scritta', text: finito ? '🏆' : (stato.sottofase === 'musica' ? '🎵 Ballate! 🎵' : 'Pronti a ballare?') })
    ]);
    nodi.titoloBrano = el('p', { class: 'freeze-brano' });
    var bottone;
    if (finito) bottone = el('button', { type: 'button', class: 'btn btn-oro btn-enorme', onclick: fine }, ['🏆 Mostra il vincitore']);
    else if (stato.sottofase === 'musica') bottone = el('button', { type: 'button', class: 'btn btn-azzurro btn-enorme', onclick: freeze }, ['❄️ Freeze adesso']);
    else bottone = el('button', { type: 'button', class: 'btn btn-rosso btn-enorme', onclick: musica }, ['💃 Via la musica!']);
    area.appendChild(el('div', { class: 'freeze' }, [info, scena, nodi.titoloBrano, el('div', { class: 'freeze-azioni' }, [bottone]), contatori()]));
    if (lettore && stato.sottofase === 'musica') nodi.titoloBrano.textContent = '🎶 ' + lettore.titolo();
  }

  function musica() {
    if (stato.fase !== 'gioco' || stato.sottofase === 'musica') return;
    clearInterval(timerRipartenza);
    document.getElementById('app').classList.remove('ghiacciato');
    var nuovoGiro = !lettore;
    if (!lettore) lettore = creaLettore();
    stato.sottofase = 'musica';
    salva();
    if (nuovoGiro) lettore.avvia(); else lettore.riprendi();
    // la musica si fermerà tra "minimo" e "massimo" secondi
    var durata = u.casuale(stato.minimo * 10, stato.massimo * 10) * 100;
    clearTimeout(timerFreeze);
    timerFreeze = setTimeout(freeze, durata);
    disegna();
  }

  function freeze() {
    if (stato.sottofase !== 'musica') return;
    clearTimeout(timerFreeze);
    if (lettore) lettore.pausa();
    stato.sottofase = 'freeze';
    stato.roundFatti++;
    var ultimo = stato.roundFatti >= stato.round;
    if (stato.fonte === 'melodie' && stato.melodia === 'tutte' && stato.roundFatti % 3 === 0 && lettore) {
      // ogni 3 round cambia melodia
      lettore.ferma(); lettore = null; stato.giroMelodia++;
    }
    salva();
    suoni.suona('cristallo');
    document.getElementById('app').classList.add('ghiacciato');
    mostraFreeze(ultimo);
  }

  function mostraFreeze(ultimo) {
    area.innerHTML = '';
    nodi = {};
    var conto = el('p', { class: 'freeze-conto' });
    var bottoniCongelati = [0, 1].map(function (s) {
      var num = el('strong', { text: String(stato.congelati[s]) });
      return el('div', { class: 'congela squadra-' + s }, [
        el('img', { src: squadre.mascotteUrl(s), alt: '' }),
        el('div', { class: 'congela-info' }, [el('span', { text: squadre.squadra(s).nome }), el('span', {}, ['🥶 Congelati: ', num])]),
        el('button', { type: 'button', class: 'btn btn-piu-congelato', onclick: function () { congela(s, 1, num); } }, ['+1 congelato']),
        el('button', { type: 'button', class: 'btn btn-chiaro btn-meno-congelato', 'aria-label': 'Togli un congelato a ' + squadre.squadra(s).nome, onclick: function () { congela(s, -1, num); } }, ['−1'])
      ]);
    });
    var riparti = el('button', { type: 'button', class: 'btn btn-rosso btn-enorme', onclick: function () { ultimo ? concludi() : musica(); } },
      [ultimo ? '🏆 Fine della partita' : '▶ Riparti']);
    var schermo = el('div', { class: 'freeze-ghiaccio', onclick: function (e) {
      if (e.target === schermo && stato.ripartenza === 'tocco' && !ultimo) musica();
    } }, [
      el('p', { class: 'scritta-freeze', text: 'FREEZE! ❄️' }),
      el('p', { class: 'freeze-round-ghiaccio', text: (ultimo ? 'Ultimo round!' : 'Round ' + stato.roundFatti + ' di ' + stato.round) }),
      el('div', { class: 'congela-righe' }, bottoniCongelati),
      el('div', { class: 'freeze-azioni' }, [riparti]),
      conto
    ]);
    area.appendChild(schermo);
    nodi.conto = conto;
    if (stato.ripartenza === 'auto' && !ultimo) {
      secondiRipartenza = stato.durataFreeze;
      conto.textContent = 'Si riparte tra ' + secondiRipartenza + '…';
      timerRipartenza = setInterval(function () {
        secondiRipartenza--;
        if (secondiRipartenza <= 0) { clearInterval(timerRipartenza); musica(); return; }
        conto.textContent = 'Si riparte tra ' + secondiRipartenza + '…';
      }, 1000);
    } else if (!ultimo) {
      conto.textContent = 'Toccate lo schermo azzurro (o «Riparti») quando siete pronti.';
    }
  }

  function congela(s, n, nodoNumero) {
    if (stato.sottofase !== 'freeze') return;
    if (n < 0 && stato.congelati[s] <= 0) return;
    stato.congelati[s] += n;
    squadre.aggiungi(1 - s, n);   // un congelato regala un punto all'altra squadra
    suoni.suona(n > 0 ? 'menoPunto' : 'clic');
    nodoNumero.textContent = String(stato.congelati[s]);
    if (stato.ripartenza === 'auto' && timerRipartenza) secondiRipartenza = Math.max(secondiRipartenza, 3);
    salva();
  }

  function concludi() {
    fermaTutto();
    stato.fase = 'finito';
    stato.sottofase = 'pronto';
    salva();
    disegna();
    fine();
  }

  function fine() {
    var c = stato.congelati;
    var vincitore = c[0] < c[1] ? 0 : (c[1] < c[0] ? 1 : -1);
    window.GN.interfaccia.vittoria({
      vincitore: vincitore,
      idPartita: stato.idPartita,
      dettagli: 'Congelati: ' + squadre.squadra(0).nome + ' ' + c[0] + ' · ' + squadre.squadra(1).nome + ' ' + c[1],
      alNuovaPartita: function () {
        squadre.azzera();
        stato = statoPreparazione(stato);
        salva();
        disegna();
      }
    });
  }

  function azionePrincipale() {
    if (stato.fase === 'preparazione') avvia();
    else if (stato.fase === 'finito') fine();
    else if (stato.sottofase === 'musica') freeze();
    else if (stato.sottofase === 'freeze') {
      if (stato.roundFatti >= stato.round) concludi(); else musica();
    } else musica();
  }

  function disegna() {
    area.innerHTML = '';
    nodi = {};
    if (stato.fase === 'preparazione') disegnaPreparazione();
    else if (stato.sottofase === 'freeze') mostraFreeze(stato.roundFatti >= stato.round);
    else disegnaGioco();
  }

  // Se si va alla scheda Regole o si lascia la pagina, la musica si ferma
  window.addEventListener('pagehide', fermaTutto);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && stato.sottofase === 'musica') freeze();
  });

  if (stato.fase !== 'preparazione') ui.mostraScheda('gioca');
  disegna();
})();
