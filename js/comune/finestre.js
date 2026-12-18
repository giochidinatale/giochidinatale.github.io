/* =========================================================
   finestre.js — Finestre a comparsa grandi (leggibili sulla LIM):
   finestra generica, richiesta di conferma, annunci veloci.
   Le finestre vengono messe dentro #app, così restano visibili
   anche a schermo intero.
   ========================================================= */
(function () {
  'use strict';

  var u = window.GN.utilita;
  var aperte = [];

  function contenitore() {
    return document.getElementById('app') || document.body;
  }

  /**
   * Apre una finestra.
   * opz: { titolo, contenuto (nodo o testo), pulsanti: [{ testo, classe, azione }],
   *        classe, chiudibile (default true), allaChiusura }
   * Se "azione" restituisce false la finestra resta aperta.
   */
  function finestra(opz) {
    var precedenteFocus = document.activeElement;
    var corpo = u.el('div', { class: 'finestra-corpo' });
    if (typeof opz.contenuto === 'string') corpo.appendChild(u.el('p', { text: opz.contenuto }));
    else if (opz.contenuto) corpo.appendChild(opz.contenuto);

    var piede = u.el('div', { class: 'finestra-piede' });
    var idTitolo = 'titolo-' + u.nuovoId();
    var scatola = u.el('div', {
      class: 'finestra ' + (opz.classe || ''),
      role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': idTitolo
    }, [
      opz.titolo ? u.el('h2', { class: 'finestra-titolo', id: idTitolo, text: opz.titolo }) : null,
      corpo,
      piede
    ]);
    var sfondo = u.el('div', { class: 'finestra-sfondo' }, [scatola]);
    var api = { elemento: scatola, corpo: corpo, chiudi: chiudi };

    (opz.pulsanti || []).forEach(function (p) {
      piede.appendChild(u.el('button', {
        type: 'button', class: 'btn ' + (p.classe || 'btn-chiaro'), text: p.testo,
        onclick: function () {
          var r = p.azione ? p.azione(api) : undefined;
          if (r !== false) chiudi();
        }
      }));
    });

    var chiusa = false;
    function chiudi() {
      if (chiusa) return;
      chiusa = true;
      sfondo.remove();
      aperte.splice(aperte.indexOf(api), 1);
      if (opz.allaChiusura) opz.allaChiusura();
      if (precedenteFocus && precedenteFocus.focus) {
        try { precedenteFocus.focus({ preventScroll: true }); } catch (e) { /* niente */ }
      }
    }
    api.chiudibile = opz.chiudibile !== false;

    if (api.chiudibile) {
      sfondo.addEventListener('click', function (e) { if (e.target === sfondo) chiudi(); });
    }
    contenitore().appendChild(sfondo);
    aperte.push(api);
    var primo = scatola.querySelector('input, select, textarea') || piede.querySelector('button');
    if (opz.focusFinestra) { scatola.tabIndex = -1; primo = scatola; }
    if (primo) setTimeout(function () { primo.focus({ preventScroll: true }); }, 30);
    return api;
  }

  // Esc chiude l'ultima finestra aperta
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && aperte.length) {
      var ultima = aperte[aperte.length - 1];
      if (ultima.chiudibile) { e.preventDefault(); ultima.chiudi(); }
    }
  });

  /** Chiede conferma. Restituisce una Promise con true/false. */
  function conferma(testo, opz) {
    opz = opz || {};
    return new Promise(function (ok) {
      var risposta = false;
      finestra({
        titolo: opz.titolo || 'Sei sicuro?',
        contenuto: testo,
        classe: 'finestra-conferma',
        pulsanti: [
          { testo: opz.no || 'No, annulla', classe: 'btn-chiaro', azione: function () { risposta = false; } },
          { testo: opz.si || 'Sì', classe: opz.classeSi || 'btn-rosso', azione: function () { risposta = true; } }
        ],
        allaChiusura: function () { ok(risposta); }
      });
    });
  }

  /** Annuncio grande e veloce al centro dello schermo. */
  var regioneVocale = null;
  function annuncia(testo, opz) {
    opz = opz || {};
    var nodo = u.el('div', { class: 'annuncio annuncio-' + (opz.tipo || 'info') }, [
      opz.img ? u.el('img', { src: opz.img, alt: '' }) : null,
      u.el('span', { text: testo })
    ]);
    if (opz.colore) nodo.style.setProperty('--colore-annuncio', opz.colore);
    contenitore().appendChild(nodo);
    // annuncio anche per i lettori di schermo
    if (!regioneVocale) {
      regioneVocale = u.el('div', { class: 'solo-lettori', 'aria-live': 'polite' });
      document.body.appendChild(regioneVocale);
    }
    regioneVocale.textContent = testo;
    setTimeout(function () { nodo.classList.add('annuncio-esce'); }, opz.durata || 1600);
    setTimeout(function () { nodo.remove(); }, (opz.durata || 1600) + 500);
  }

  window.GN = window.GN || {};
  window.GN.finestre = {
    finestra: finestra,
    conferma: conferma,
    annuncia: annuncia,
    aperta: function () { return aperte.length > 0; }
  };
})();
