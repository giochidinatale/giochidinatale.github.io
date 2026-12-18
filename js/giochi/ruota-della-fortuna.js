/* =========================================================
   ruota.js — Ruota della fortuna natalizia
   Ruota in canvas con fisica (accelera, rallenta, ticchetta),
   tabellone a lettere con frasi da dati/frasi-ruota.js,
   consonanti, vocali da comprare, frase da indovinare.
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var squadre = window.GN.squadre;
  var suoni = window.GN.suoni;
  var finestre = window.GN.finestre;
  var archivio = window.GN.archivio;
  var el = u.el;

  var ID = 'ruota';
  var CHIAVE = 'partita.ruota.stato';
  var COSTO_VOCALE = 250;
  var BONUS_FRASE = 300;
  var VOCALI = ['A', 'E', 'I', 'O', 'U'];
  var ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  // Spicchi della ruota, in ordine
  var SPICCHI = [
    { v: 300 }, { v: 500 }, { v: 100 }, { v: 800 }, { s: 'carbone' }, { v: 200 }, { v: 1000 }, { v: 400 },
    { s: 'regalo' }, { v: 600 }, { v: 150 }, { v: 700 }, { s: 'valanga' }, { v: 900 }, { v: 250 }, { v: 500 }
  ];
  var COLORI_SPICCHI = ['#c62f2f', '#2f6b3f', '#e0a62a', '#3f78ad'];
  var SPECIALI = {
    regalo: { testo: 'REGALO', sotto: 'x2', colore: '#4f9a5c', bianco: true },
    carbone: { testo: 'CARBONE', sotto: '', colore: '#2a1d1a', bianco: true },
    valanga: { testo: 'VALANGA', sotto: '', colore: '#bfe0f5', bianco: false }
  };

  var REGOLE = {
    obiettivo: 'Scoprire la <strong>frase nascosta</strong> e vincere più punti dell\'altra squadra.',
    serve: ['La LIM o lo schermo grande', 'Due squadre', 'Un po\' di fortuna… e tanto ragionamento!'],
    passi: [
      { img: 'pallina', testo: 'Sul tabellone c\'è una frase nascosta. In alto vedete la <strong>categoria</strong>: è il vostro indizio.' },
      { img: 'stella', testo: 'Nel vostro turno <strong>girate la ruota</strong> (pulsante o barra spaziatrice; sulla LIM potete anche darle una spinta col dito).' },
      { img: 'campanella', testo: 'Esce un numero? Scegliete una <strong>consonante</strong>. Per ogni lettera che c\'è nella frase prendete quei punti, e continuate a giocare.' },
      { img: 'regalo-verde', testo: 'Le <strong>vocali</strong> non si indovinano: si comprano con ' + COSTO_VOCALE + ' punti della manche.' },
      { img: 'pacco-bianco', testo: '<strong>Regalo</strong>: girate ancora e il prossimo numero vale doppio. <strong>Carbone</strong>: perdete il turno. <strong>Valanga</strong>: perdete i punti della manche e il turno.' },
      { img: 'albero', testo: 'Quando pensate di sapere la frase, premete <strong>Indovina la frase</strong> e ditela ad alta voce!' }
    ],
    punti: 'Se la consonante non c\'è, il turno passa. Chi indovina la frase vince la manche: si tiene i punti della manche più <strong>' + BONUS_FRASE + ' punti</strong> di premio. L\'altra squadra perde i punti di quella manche.',
    vince: 'Dopo l\'ultima manche vince la squadra con <strong>più punti</strong>.',
    insegnante: {
      durata: '15–20 minuti per 3 manche.',
      preparazione: 'Scegliete quante manche. Le frasi si cambiano nel file <code>dati/frasi-ruota.js</code>.',
      varianti: [
        'Una manche sola per chiudere la giornata in allegria.',
        'Frasi in inglese (ce ne sono già due) per ripassare.',
        'I pulsanti +100 / −100 servono per correggere i punti in ogni momento.'
      ],
      consigli: [
        'Quando una squadra vuole indovinare, potete vedere la frase tenendo premuto «Mostra la frase (solo insegnante)».',
        'Con «Cambia frase» si passa a una frase nuova senza punti (per esempio se è troppo difficile).',
        'Le lettere accentate si scoprono con la lettera semplice (la È con la E).'
      ]
    }
  };

  var stato = archivio.leggi(CHIAVE, null) || statoPreparazione();
  var nodi = {};
  var ruota = null;

  function statoPreparazione(vecchio) {
    vecchio = vecchio || {};
    return {
      fase: 'preparazione',
      nManche: vecchio.nManche || 3,
      manche: 0,
      frasiUsate: vecchio.frasiUsate || [],
      m: null,
      idPartita: null
    };
  }

  function salva() { archivio.scrivi(CHIAVE, stato); }

  var ui = window.GN.interfaccia.inizia({
    id: ID,
    titolo: 'Ruota della fortuna',
    regole: REGOLE,
    passoPunti: 100,
    azionePrincipale: azionePrincipale,
    alRicomincia: function () {
      stato = statoPreparazione(stato);
      salva();
      disegna();
    }
  });
  var area = ui.area;

  /* ---------------- Lettere ---------------- */

  /** "È" -> "E", "à" -> "A" */
  function base(ch) {
    return ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  }

  function isLettera(ch) { return /^[A-Z]$/.test(base(ch)); }

  function frase() { return window.DATI.frasiRuota[stato.m.indiceFrase].frase; }

  function lettereDaScoprire() {
    var restano = {};
    frase().split('').forEach(function (ch) {
      if (isLettera(ch) && stato.m.chiamate.indexOf(base(ch)) < 0) restano[base(ch)] = true;
    });
    return Object.keys(restano);
  }

  function conta(lettera) {
    return frase().split('').filter(function (ch) { return isLettera(ch) && base(ch) === lettera; }).length;
  }

  /* ---------------- Preparazione ---------------- */

  function disegnaPreparazione() {
    var form = el('form', { class: 'preparazione', onsubmit: function (e) { e.preventDefault(); avvia(); } }, [
      el('h2', { text: 'Nuova partita alla Ruota della fortuna' }),
      el('fieldset', { class: 'gruppo' }, [
        el('legend', { text: 'Quante manche (frasi)?' }),
        el('div', { class: 'scelte' }, [1, 2, 3, 4, 5].map(function (n) {
          return el('label', { class: 'scelta' }, [
            el('input', { type: 'radio', name: 'nManche', value: String(n), checked: n === stato.nManche }),
            el('span', { text: String(n) })
          ]);
        }))
      ]),
      el('p', { class: 'suggerimento', text: 'Chi inizia? Premete «Sorteggia chi inizia» nella barra qui sopra.' }),
      el('div', { class: 'preparazione-azioni' }, [
        el('button', { type: 'submit', class: 'btn btn-rosso btn-enorme' }, ['🎡 Inizia a giocare'])
      ])
    ]);
    area.appendChild(form);
  }

  function avvia() {
    var form = area.querySelector('form.preparazione');
    if (form) stato.nManche = Number(form.nManche.value);
    stato.fase = 'gioco';
    stato.manche = 0;
    stato.idPartita = u.nuovoId();
    nuovaManche();
  }

  function scegliFrase() {
    var tutte = window.DATI.frasiRuota.map(function (_, i) { return i; });
    var libere = tutte.filter(function (i) { return stato.frasiUsate.indexOf(i) < 0; });
    if (!libere.length) { stato.frasiUsate = []; libere = tutte; }
    var i = u.scegli(libere);
    stato.frasiUsate.push(i);
    return i;
  }

  function nuovaManche() {
    stato.manche++;
    stato.m = {
      indiceFrase: scegliFrase(),
      chiamate: [],
      puntiManche: [0, 0],
      sottofase: 'gira',   // gira | consonante | vocale | fine
      valore: 0,
      doppio: false,
      vincitore: null
    };
    salva();
    disegna();
    suoni.suona('estrazione');
  }

  /* ---------------- Disegno ---------------- */

  function disegnaGioco() {
    nodi.categoria = el('div', { class: 'ruota-categoria' });
    nodi.tabellone = el('div', { class: 'tabellone-lettere', 'aria-label': 'Frase nascosta' });
    nodi.canvas = el('canvas', { class: 'ruota-canvas', 'aria-label': 'Ruota della fortuna', role: 'img' });
    nodi.messaggio = el('div', { class: 'ruota-messaggio', 'aria-live': 'polite' });
    nodi.manche = el('div', { class: 'ruota-manche' });
    nodi.gira = el('button', { type: 'button', class: 'btn btn-rosso btn-gira', onclick: function () { gira(); } }, ['🎡 Gira la ruota']);
    nodi.vocale = el('button', { type: 'button', class: 'btn btn-oro', onclick: compraVocale }, ['🅰️ Compra una vocale (' + COSTO_VOCALE + ')']);
    nodi.indovina = el('button', { type: 'button', class: 'btn btn-verde', onclick: indovina }, ['💬 Indovina la frase']);
    nodi.prossima = el('button', { type: 'button', class: 'btn btn-rosso btn-gira', onclick: prossimaManche }, ['']);
    nodi.cambia = el('button', { type: 'button', class: 'btn btn-chiaro btn-piccolo', onclick: cambiaFrase }, ['⏭ Cambia frase']);
    nodi.tastiera = el('div', { class: 'tastiera-lettere', role: 'group', 'aria-label': 'Lettere' }, ALFABETO.map(function (l) {
      return el('button', { type: 'button', class: 'tasto-lettera' + (VOCALI.indexOf(l) >= 0 ? ' vocale' : ''), 'data-l': l, onclick: function () { lettera(l); } }, [l]);
    }));

    var radice = el('div', { class: 'ruota-gioco' }, [
      el('div', { class: 'ruota-alto' }, [
        el('div', { class: 'ruota-info' }, [nodi.categoria, el('span', { class: 'ruota-num-manche', text: 'Manche ' + stato.manche + ' di ' + stato.nManche })]),
        nodi.tabellone
      ]),
      el('div', { class: 'ruota-basso' }, [
        el('div', { class: 'ruota-box' }, [nodi.canvas, el('div', { class: 'ruota-puntatore', 'aria-hidden': 'true' })]),
        el('div', { class: 'ruota-comandi' }, [
          nodi.manche,
          nodi.messaggio,
          el('div', { class: 'ruota-azioni' }, [nodi.gira, nodi.vocale, nodi.indovina, nodi.prossima]),
          nodi.tastiera,
          el('div', { class: 'ruota-insegnante' }, [nodi.cambia])
        ])
      ])
    ]);
    area.appendChild(radice);
    ruota = creaRuota(nodi.canvas);
    disegnaTabellone(false);
    aggiorna();
  }

  /** Divide la frase in righe senza spezzare le parole. */
  function righeFrase(testo, max) {
    var parole = testo.split(' ');
    var righe = [];
    var riga = '';
    parole.forEach(function (p) {
      if (!riga) riga = p;
      else if ((riga + ' ' + p).length <= max) riga += ' ' + p;
      else { righe.push(riga); riga = p; }
    });
    if (riga) righe.push(riga);
    return righe;
  }

  function disegnaTabellone(animaLettera) {
    var t = nodi.tabellone;
    var W = t.clientWidth || 900;
    var H = t.clientHeight || 160;
    var testo = frase();
    // il numero di caselle per riga che rende le tessere più grandi possibile
    var migliore = { lato: 0, righe: [testo], max: 14 };
    for (var max = 8; max <= 20; max++) {
      var righe = righeFrase(testo, max);
      var lunghe = Math.max.apply(null, righe.map(function (r) { return r.length; }));
      var lato = Math.min((W - 10) / lunghe, (H - 10) / righe.length) * 0.92;
      if (lato > migliore.lato) migliore = { lato: lato, righe: righe, max: max };
    }
    var lato = Math.floor(Math.min(migliore.lato, 110));
    t.innerHTML = '';
    t.style.setProperty('--tessera', lato + 'px');
    var ritardo = 0;
    migliore.righe.forEach(function (r) {
      var riga = el('div', { class: 'riga-lettere' });
      r.split('').forEach(function (ch) {
        if (ch === ' ') { riga.appendChild(el('span', { class: 'tessera spazio' })); return; }
        if (!isLettera(ch)) { riga.appendChild(el('span', { class: 'tessera segno', text: ch })); return; }
        var scoperta = stato.m.chiamate.indexOf(base(ch)) >= 0 || stato.m.sottofase === 'fine';
        var tes = el('span', { class: 'tessera' + (scoperta ? ' scoperta' : '') }, [el('span', { text: scoperta ? ch.toUpperCase() : '' })]);
        if (scoperta && animaLettera && base(ch) === animaLettera) {
          tes.classList.add('appena');
          tes.style.animationDelay = (ritardo * 0.25) + 's';
          ritardo++;
        }
        riga.appendChild(tes);
      });
      t.appendChild(riga);
    });
    return ritardo;
  }

  function aggiorna() {
    var m = stato.m;
    var t = squadre.turno();
    var cat = window.DATI.frasiRuota[m.indiceFrase].categoria;
    nodi.categoria.textContent = '💡 Categoria: ' + cat;

    nodi.manche.innerHTML = '';
    [0, 1].forEach(function (s) {
      nodi.manche.appendChild(el('div', { class: 'punti-manche squadra-' + s + (s === t && m.sottofase !== 'fine' ? ' di-turno' : '') }, [
        el('img', { src: squadre.mascotteUrl(s), alt: '' }),
        el('span', { class: 'etichetta-manche', text: 'In questa manche' }),
        el('strong', { text: String(m.puntiManche[s]) })
      ]));
    });

    var girando = ruota && ruota.inMovimento();
    var vocaliRimaste = lettereDaScoprire().some(function (l) { return VOCALI.indexOf(l) >= 0; });
    var fine = m.sottofase === 'fine';
    nodi.gira.hidden = fine;
    nodi.vocale.hidden = fine;
    nodi.indovina.hidden = fine;
    nodi.prossima.hidden = !fine;
    nodi.cambia.hidden = fine;
    var consonantiRimaste = lettereDaScoprire().some(function (l) { return VOCALI.indexOf(l) < 0; });
    nodi.gira.disabled = girando || m.sottofase !== 'gira' || !consonantiRimaste;
    nodi.vocale.disabled = girando || m.sottofase !== 'gira' || m.puntiManche[t] < COSTO_VOCALE || !vocaliRimaste;
    nodi.indovina.disabled = girando || (m.sottofase !== 'gira' && m.sottofase !== 'consonante');
    nodi.prossima.textContent = stato.manche >= stato.nManche ? '🏆 Fine della partita' : 'Prossima manche ▶';

    Array.prototype.forEach.call(nodi.tastiera.children, function (b) {
      var l = b.getAttribute('data-l');
      var vocale = VOCALI.indexOf(l) >= 0;
      var usata = m.chiamate.indexOf(l) >= 0;
      b.classList.toggle('usata', usata);
      b.disabled = usata || fine ||
        (m.sottofase === 'consonante' ? vocale : m.sottofase === 'vocale' ? !vocale : true);
    });
    nodi.tastiera.classList.toggle('attiva', m.sottofase === 'consonante' || m.sottofase === 'vocale');

    var nome = squadre.squadra(t).nome;
    var msg;
    if (fine) msg = m.vincitore === null ? 'Frase saltata.' : '🎉 Frase indovinata dalla ' + squadre.squadra(m.vincitore).nome + '!';
    else if (girando) msg = '🎡 La ruota gira…';
    else if (m.sottofase === 'consonante') msg = 'Scegliete una consonante: vale <strong>' + m.valore + '</strong> punti per ogni lettera.';
    else if (m.sottofase === 'vocale') msg = 'Scegliete una vocale (costa ' + COSTO_VOCALE + ' punti).';
    else msg = 'Tocca alla <strong>' + nome + '</strong>: girate la ruota' + (m.doppio ? ' (il prossimo numero vale <strong>doppio</strong>!)' : '') + '.';
    if (!fine && !lettereDaScoprire().some(function (l) { return VOCALI.indexOf(l) < 0; }) && m.sottofase === 'gira') {
      msg += ' Restano solo vocali!';
    }
    nodi.messaggio.innerHTML = msg;
  }

  window.addEventListener('resize', function () {
    if (nodi.tabellone && stato.m && nodi.tabellone.isConnected) disegnaTabellone(false);
    if (ruota) ruota.ridimensiona();
  });
  squadre.ascolta(function () { if (nodi.manche && stato.fase === 'gioco') aggiorna(); });

  /* ---------------- Ruota (canvas + fisica) ---------------- */

  function creaRuota(canvas) {
    var ctx = canvas.getContext('2d');
    var angolo = Math.random() * Math.PI * 2;
    var velocita = 0;
    var anim = null;
    var ultimoSpicchio = -1;
    var alFermo = null;
    var N = SPICCHI.length;
    var ampiezza = Math.PI * 2 / N;
    var dim = 300;

    function ridimensiona() {
      var box = canvas.parentNode;
      dim = Math.max(160, Math.floor(Math.min(box.clientWidth, box.clientHeight)));
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = dim * dpr; canvas.height = dim * dpr;
      canvas.style.width = dim + 'px'; canvas.style.height = dim + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      disegnaRuota();
    }

    function disegnaRuota() {
      var c = dim / 2;
      var r = c - 6;
      ctx.clearRect(0, 0, dim, dim);
      ctx.save();
      ctx.translate(c, c);
      // bordo dorato
      ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, Math.PI * 2); ctx.fillStyle = '#b9831a'; ctx.fill();
      ctx.rotate(angolo);
      for (var i = 0; i < N; i++) {
        var sp = SPICCHI[i];
        var speciale = sp.s ? SPECIALI[sp.s] : null;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, i * ampiezza, (i + 1) * ampiezza);
        ctx.closePath();
        ctx.fillStyle = speciale ? speciale.colore : COLORI_SPICCHI[i % COLORI_SPICCHI.length];
        ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#fffaf2'; ctx.stroke();
        // testo lungo il raggio
        ctx.save();
        ctx.rotate((i + 0.5) * ampiezza);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        var chiaro = speciale ? !speciale.bianco : (i % COLORI_SPICCHI.length === 2);
        ctx.fillStyle = chiaro ? '#2a1d1a' : '#ffffff';
        if (speciale) {
          ctx.font = '700 ' + Math.round(dim * 0.043) + 'px Fredoka, sans-serif';
          ctx.fillText(speciale.testo + (speciale.sotto ? ' ' + speciale.sotto : ''), r - 10, 0);
        } else {
          ctx.font = '700 ' + Math.round(dim * 0.062) + 'px Fredoka, sans-serif';
          ctx.fillText(String(sp.v), r - 10, 0);
        }
        ctx.restore();
        // chiodini ai bordi degli spicchi
        ctx.beginPath();
        ctx.arc(Math.cos(i * ampiezza) * (r - 4), Math.sin(i * ampiezza) * (r - 4), Math.max(2.5, dim * 0.009), 0, Math.PI * 2);
        ctx.fillStyle = '#fff3c4'; ctx.fill();
      }
      ctx.restore();
      // centro
      ctx.beginPath(); ctx.arc(c, c, dim * 0.09, 0, Math.PI * 2);
      ctx.fillStyle = '#fffaf2'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = '#b9831a'; ctx.stroke();
      ctx.font = Math.round(dim * 0.08) + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('⭐', c, c + 1);
    }

    /** Indice dello spicchio sotto il puntatore (in alto). */
    function spicchioSotto() {
      var phi = (-Math.PI / 2 - angolo) % (Math.PI * 2);
      if (phi < 0) phi += Math.PI * 2;
      return Math.floor(phi / ampiezza) % N;
    }

    function passo(t0) {
      var prec = t0;
      function frame(ora) {
        var dt = Math.min(0.05, (ora - prec) / 1000);
        prec = ora;
        // attrito: rallenta piano all'inizio, poi si ferma
        velocita -= (0.9 + 0.38 * velocita) * dt * (u.riduciMovimento() ? 4 : 1);
        if (velocita < 0) velocita = 0;
        angolo += velocita * dt;
        var sotto = spicchioSotto();
        if (sotto !== ultimoSpicchio) { ultimoSpicchio = sotto; suoni.suona('clic'); }
        disegnaRuota();
        if (velocita > 0.02) anim = requestAnimationFrame(frame);
        else {
          anim = null;
          velocita = 0;
          if (alFermo) { var f = alFermo; alFermo = null; f(SPICCHI[spicchioSotto()]); }
        }
      }
      anim = requestAnimationFrame(frame);
    }

    function lancia(v, fn) {
      if (anim) return false;
      velocita = v;
      alFermo = fn;
      ultimoSpicchio = spicchioSotto();
      passo(performance.now());
      return true;
    }

    // spinta con il dito o con il mouse
    var trascina = null;
    function angoloPunto(e) {
      var r = canvas.getBoundingClientRect();
      return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
    }
    canvas.addEventListener('pointerdown', function (e) {
      if (anim || !puoGirare()) return;
      trascina = { a: angoloPunto(e), t: performance.now(), v: 0 };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!trascina) return;
      var a = angoloPunto(e);
      var d = a - trascina.a;
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      var ora = performance.now();
      var dt = Math.max(1, ora - trascina.t) / 1000;
      if (d > 0) { angolo += d; disegnaRuota(); }
      trascina.v = 0.6 * trascina.v + 0.4 * Math.max(0, d / dt);
      trascina.a = a; trascina.t = ora;
    });
    canvas.addEventListener('pointerup', function () {
      if (!trascina) return;
      var v = trascina.v;
      trascina = null;
      if (v > 4) gira(Math.min(22, Math.max(11, v)));
    });

    ridimensiona();
    // ridisegna quando il font è pronto (i numeri della ruota usano Fredoka)
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ridimensiona);
    return {
      lancia: lancia,
      inMovimento: function () { return !!anim; },
      ridimensiona: ridimensiona
    };
  }

  /* ---------------- Mosse ---------------- */

  function puoGirare() {
    return stato.fase === 'gioco' && stato.m && stato.m.sottofase === 'gira' && !finestre.aperta();
  }

  function gira(velocita) {
    if (!puoGirare() || !ruota || ruota.inMovimento()) return;
    var v = velocita || (13 + Math.random() * 7);
    ruota.lancia(v, risultato);
    aggiorna();
  }

  function risultato(sp) {
    var m = stato.m;
    var t = squadre.turno();
    var nome = squadre.squadra(t).nome;
    if (sp.s === 'regalo') {
      m.doppio = true;
      suoni.suona('coppia');
      finestre.annuncia('🎁 Regalo! Girate ancora: il prossimo numero vale doppio', { tipo: 'successo', durata: 2000 });
    } else if (sp.s === 'carbone') {
      suoni.suona('sbagliato');
      finestre.annuncia('⚫ Carbone! La ' + nome + ' perde il turno', { tipo: 'errore', durata: 2000 });
      passaTurno();
    } else if (sp.s === 'valanga') {
      m.puntiManche[t] = 0;
      suoni.suona('cristallo');
      finestre.annuncia('🏔️ Valanga! La ' + nome + ' perde i punti della manche e il turno', { tipo: 'errore', durata: 2300 });
      passaTurno();
    } else {
      m.valore = sp.v * (m.doppio ? 2 : 1);
      m.doppio = false;
      if (!lettereDaScoprire().some(function (l) { return VOCALI.indexOf(l) < 0; })) {
        // non ci sono più consonanti: si può solo comprare vocali o indovinare
        finestre.annuncia('Non ci sono più consonanti!', { tipo: 'info', durata: 1600 });
        m.sottofase = 'gira';
      } else {
        m.sottofase = 'consonante';
        suoni.suona('punto');
      }
    }
    salva();
    aggiorna();
  }

  function passaTurno() {
    stato.m.sottofase = 'gira';
    stato.m.doppio = false;
    squadre.cambiaTurno();
  }

  function lettera(l) {
    var m = stato.m;
    if (stato.fase !== 'gioco' || m.chiamate.indexOf(l) >= 0) return;
    var vocale = VOCALI.indexOf(l) >= 0;
    if ((m.sottofase === 'consonante' && vocale) || (m.sottofase === 'vocale' && !vocale)) return;
    if (m.sottofase !== 'consonante' && m.sottofase !== 'vocale') return;
    var t = squadre.turno();
    m.chiamate.push(l);
    if (vocale) m.puntiManche[t] -= COSTO_VOCALE;
    var n = conta(l);
    if (n > 0) {
      if (!vocale) m.puntiManche[t] += m.valore * n;
      var quante = disegnaTabellone(l);
      for (var k = 0; k < quante; k++) setTimeout(function () { suoni.suona('punto'); }, k * 250);
      finestre.annuncia(n === 1 ? 'C\'è una ' + l + '!' : 'Ci sono ' + n + ' ' + l + '!', { tipo: 'successo', durata: 1300 });
      m.sottofase = 'gira';
      if (!lettereDaScoprire().length) {   // tutte le lettere scoperte: manche vinta
        salva();
        setTimeout(function () { vinceManche(t); }, quante * 250 + 600);
        aggiorna();
        return;
      }
    } else {
      suoni.suona('sbagliato');
      finestre.annuncia('La ' + l + ' non c\'è!', { tipo: 'errore', durata: 1500 });
      passaTurno();
    }
    salva();
    aggiorna();
  }

  function compraVocale() {
    var m = stato.m;
    var t = squadre.turno();
    if (m.sottofase !== 'gira' || m.puntiManche[t] < COSTO_VOCALE) return;
    m.sottofase = 'vocale';
    salva();
    aggiorna();
  }

  function indovina() {
    var m = stato.m;
    if (m.sottofase !== 'gira' && m.sottofase !== 'consonante') return;
    var t = squadre.turno();
    var segreto = el('p', { class: 'frase-segreta', text: frase() });
    var mostra = el('button', { type: 'button', class: 'btn btn-chiaro mostra-frase' }, ['👁 Mostra la frase (solo insegnante)']);
    function vedi(si) { segreto.classList.toggle('visibile', si); }
    mostra.addEventListener('pointerdown', function () { vedi(true); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { mostra.addEventListener(ev, function () { vedi(false); }); });
    finestre.finestra({
      titolo: '💬 Indovina la frase',
      contenuto: el('div', { class: 'indovina' }, [
        el('p', { html: 'La <strong>' + squadre.squadra(t).nome + '</strong> dice la frase ad alta voce. È giusta?' }),
        mostra, segreto
      ]),
      pulsanti: [
        { testo: 'Annulla', classe: 'btn-chiaro' },
        { testo: '❌ Sbagliata', classe: 'btn-rosso', azione: function () {
          suoni.suona('sbagliato');
          finestre.annuncia('Non è la frase giusta!', { tipo: 'errore', durata: 1500 });
          passaTurno(); salva(); aggiorna();
        } },
        { testo: '✅ Giusta', classe: 'btn-verde', azione: function () { vinceManche(t); } }
      ]
    });
  }

  function vinceManche(t) {
    var m = stato.m;
    if (m.sottofase === 'fine') return;
    var vinti = Math.max(0, m.puntiManche[t]) + BONUS_FRASE;
    m.puntiManche[1 - t] = 0;
    m.puntiManche[t] = vinti;
    m.vincitore = t;
    m.sottofase = 'fine';
    squadre.aggiungi(t, vinti);
    salva();
    disegnaTabellone(false);
    aggiorna();
    suoni.suona('premio');
    window.GN.utilita.coriandoli(document.getElementById('app'), 2500);
    finestre.annuncia('🎉 ' + squadre.squadra(t).nome + ' +' + vinti, { tipo: 'premio', img: squadre.mascotteUrl(t), durata: 2400 });
  }

  function cambiaFrase() {
    finestre.conferma('Passare a una frase nuova? Nessuno prende i punti di questa manche.', { titolo: 'Cambiare frase?', si: '⏭ Sì, cambia' })
      .then(function (si) {
        if (!si) return;
        stato.m.indiceFrase = scegliFrase();
        stato.m.chiamate = [];
        stato.m.puntiManche = [0, 0];
        stato.m.sottofase = 'gira';
        stato.m.doppio = false;
        salva();
        disegna();
      });
  }

  function prossimaManche() {
    if (stato.m.sottofase !== 'fine') return;
    if (stato.manche >= stato.nManche) {
      stato.fase = 'finito';
      salva();
      fine();
      return;
    }
    squadre.cambiaTurno();
    nuovaManche();
  }

  function fine() {
    window.GN.interfaccia.vittoria({
      idPartita: stato.idPartita,
      dettagli: 'Manche giocate: ' + stato.manche,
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
    else if (stato.m.sottofase === 'fine') prossimaManche();
    else gira();
  }

  function disegna() {
    area.innerHTML = '';
    nodi = {};
    ruota = null;
    if (stato.fase === 'preparazione') { disegnaPreparazione(); return; }
    if (stato.m && stato.m.sottofase === 'consonante' && !stato.m.valore) stato.m.sottofase = 'gira';
    disegnaGioco();
    if (stato.fase === 'finito') nodi.prossima.textContent = '🏆 Mostra il vincitore';
  }

  if (stato.fase !== 'preparazione') ui.mostraScheda('gioca');
  disegna();
})();
