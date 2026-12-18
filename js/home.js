/* =========================================================
   home.js — Home: classifica generale, ultime partite,
   griglia dei giochi, pulsanti neve e suoni.
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var squadre = window.GN.squadre;
  var el = u.el;

  function aggiornaColori() {
    [0, 1].forEach(function (i) {
      document.documentElement.style.setProperty('--colore-s' + i, squadre.squadra(i).colore);
    });
  }

  /* ---------- Classifica ---------- */
  function disegnaClassifica() {
    var c = squadre.classifica();
    var podio = document.getElementById('podio');
    podio.innerHTML = '';
    var capo = c.punti[0] === c.punti[1] ? -1 : (c.punti[0] > c.punti[1] ? 0 : 1);

    function carta(i) {
      var s = squadre.squadra(i);
      return el('div', { class: 'carta-classifica squadra-' + i + (capo === i ? ' in-testa' : '') }, [
        capo === i ? el('span', { class: 'corona', 'aria-label': 'In testa', text: '👑' }) : null,
        el('img', { src: squadre.mascotteUrl(i), alt: '' }),
        el('div', { class: 'nome-squadra', text: s.nome }),
        el('div', { class: 'punti-classifica' }, [
          el('strong', { text: String(c.punti[i]) }), el('span', { text: c.punti[i] === 1 ? ' punto' : ' punti' })
        ])
      ]);
    }
    podio.appendChild(carta(0));
    podio.appendChild(el('div', { class: 'contro', 'aria-hidden': 'true', text: 'VS' }));
    podio.appendChild(carta(1));

    var lista = document.getElementById('lista-storico');
    lista.innerHTML = '';
    var storico = document.getElementById('storico');
    storico.hidden = c.storico.length === 0;
    c.storico.forEach(function (r) {
      var esito = r.esito === -1 ? 'pareggio' : 'vince ' + r.squadre[r.esito];
      var quando = new Date(r.quando);
      var data = quando.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) + ', ' +
        quando.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
      lista.appendChild(el('li', {}, [
        el('strong', { text: r.gioco }), ' — ' + esito + ' (' + r.punteggi[0] + ' a ' + r.punteggi[1] + ')',
        el('span', { class: 'storico-data', text: ' · ' + data })
      ]));
    });
  }

  /* ---------- Giochi ---------- */
  function disegnaGiochi() {
    var griglia = document.getElementById('griglia-giochi');
    griglia.innerHTML = '';
    window.GN.catalogo.filter(function (g) { return g.pronto; }).forEach(function (g) {
      griglia.appendChild(el('a', { class: 'carta-gioco', href: g.file }, [
        el('img', { src: g.img, alt: '' }),
        el('div', { class: 'carta-gioco-testo' }, [
          el('h3', { text: g.titolo }),
          el('p', { text: g.descrizione }),
          el('p', { class: 'carta-gioco-meta', text: '⏱ ' + g.durata + '  ·  👥 2 squadre' })
        ])
      ]));
    });
  }

  /* ---------- Comandi neve / suoni ---------- */
  function comandi() {
    var box = document.getElementById('home-comandi');
    var bNeve = el('button', { type: 'button', class: 'btn-icona', onclick: function () { window.GN.neve.alterna(); } }, [
      el('span', { class: 'icona', 'aria-hidden': 'true', text: '❄️' }), el('span', { class: 'etichetta', text: 'Neve' })
    ]);
    var bSuoni = el('button', { type: 'button', class: 'btn-icona', onclick: function () { window.GN.suoni.alternaMuto(); } }, [
      el('span', { class: 'icona', 'aria-hidden': 'true' }), el('span', { class: 'etichetta' })
    ]);
    function stato() {
      bNeve.setAttribute('aria-pressed', window.GN.neve.attiva() ? 'true' : 'false');
      var m = window.GN.suoni.muto();
      bSuoni.setAttribute('aria-pressed', m ? 'false' : 'true');
      bSuoni.querySelector('.icona').textContent = m ? '🔇' : '🔊';
      bSuoni.querySelector('.etichetta').textContent = m ? 'Muto' : 'Suoni';
    }
    window.GN.neve.ascolta(stato);
    window.GN.suoni.ascolta(stato);
    stato();
    box.appendChild(bNeve);
    box.appendChild(bSuoni);
  }

  document.getElementById('btn-squadre').addEventListener('click', function () {
    window.GN.editorSquadre.apri();
  });
  document.getElementById('btn-azzera').addEventListener('click', function () {
    window.GN.finestre.conferma('Vuoi azzerare la classifica generale? Si cancellano anche le ultime partite.', {
      titolo: 'Azzerare la classifica?', si: '🧹 Sì, azzera'
    }).then(function (si) {
      if (si) squadre.azzeraClassifica();
    });
  });

  squadre.ascolta(function () { aggiornaColori(); disegnaClassifica(); });

  aggiornaColori();
  comandi();
  disegnaClassifica();
  disegnaGiochi();
})();
