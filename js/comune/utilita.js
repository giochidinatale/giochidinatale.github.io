/* =========================================================
   utilita.js — Piccoli aiutanti usati da tutti i giochi
   ========================================================= */
(function () {
  'use strict';

  /** Restituisce una copia mescolata dell'array (Fisher-Yates). */
  function mescola(lista) {
    var a = lista.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /** Numero intero casuale tra min e max (compresi). */
  function casuale(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /** Un elemento a caso della lista. */
  function scegli(lista) {
    return lista[Math.floor(Math.random() * lista.length)];
  }

  /** Percorso relativo alla radice del sito (letto da <body data-radice>). */
  function percorso(p) {
    var radice = (document.body && document.body.getAttribute('data-radice')) || '.';
    return radice + '/' + p;
  }

  /**
   * Crea un elemento HTML in modo compatto.
   * el('button', { class: 'btn', text: 'Ciao', onclick: fn }, [figli])
   */
  function el(tag, attr, figli) {
    var nodo = document.createElement(tag);
    attr = attr || {};
    Object.keys(attr).forEach(function (k) {
      var v = attr[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') nodo.className = v;
      else if (k === 'text') nodo.textContent = v;
      else if (k === 'html') nodo.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') {
        Object.keys(v).forEach(function (p) {
          if (p.indexOf('--') === 0) nodo.style.setProperty(p, v[p]);   // variabili CSS
          else nodo.style[p] = v[p];
        });
      }
      else if (k.indexOf('on') === 0 && typeof v === 'function') nodo.addEventListener(k.slice(2), v);
      else if (v === true) nodo.setAttribute(k, '');
      else nodo.setAttribute(k, v);
    });
    (figli || []).forEach(function (f) {
      if (f === null || f === undefined || f === false) return;
      nodo.appendChild(typeof f === 'string' ? document.createTextNode(f) : f);
    });
    return nodo;
  }

  /** Vero se l'utente ha chiesto animazioni ridotte. */
  function riduciMovimento() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /** Attende alcuni millisecondi (da usare con await). */
  function attendi(ms) {
    return new Promise(function (ok) { setTimeout(ok, ms); });
  }

  /** 75 -> "1:15" */
  function formattaTempo(secondi) {
    secondi = Math.max(0, Math.ceil(secondi));
    var m = Math.floor(secondi / 60);
    var s = secondi % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  /** Cerca un soggetto (illustrazione o icona) per id in DATI.soggetti. */
  function soggetto(id) {
    var lista = (window.DATI && window.DATI.soggetti) || [];
    for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i];
    return null;
  }

  /** Fa "tremare" un elemento (es. risposta sbagliata). */
  function trema(nodo) {
    if (!nodo) return;
    nodo.classList.remove('trema');
    void nodo.offsetWidth; // riavvia l'animazione
    nodo.classList.add('trema');
    setTimeout(function () { nodo.classList.remove('trema'); }, 600);
  }

  /** Identificativo breve e unico (per partite). */
  function nuovoId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /**
   * Coriandoli su un canvas sopra al contenitore indicato.
   * Con "riduci movimento" attivo non fa nulla.
   */
  function coriandoli(contenitore, durataMs) {
    if (riduciMovimento()) return;
    contenitore = contenitore || document.body;
    durataMs = durataMs || 3500;
    var canvas = el('canvas', { class: 'coriandoli', 'aria-hidden': 'true' });
    contenitore.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var w = canvas.width = contenitore.clientWidth || window.innerWidth;
    var h = canvas.height = contenitore.clientHeight || window.innerHeight;
    var colori = ['#c62f2f', '#2f6b3f', '#e0a62a', '#ffffff', '#3f78ad', '#f3c95f'];
    var pezzi = [];
    for (var i = 0; i < 160; i++) {
      pezzi.push({
        x: Math.random() * w,
        y: -20 - Math.random() * h * 0.6,
        vx: (Math.random() - 0.5) * 3,
        vy: 2 + Math.random() * 4,
        r: 5 + Math.random() * 7,
        a: Math.random() * Math.PI,
        va: (Math.random() - 0.5) * 0.3,
        c: scegli(colori)
      });
    }
    var inizio = performance.now();
    function passo(ora) {
      var t = ora - inizio;
      ctx.clearRect(0, 0, w, h);
      pezzi.forEach(function (p) {
        p.x += p.vx; p.y += p.vy; p.a += p.va; p.vy += 0.03;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.fillStyle = p.c;
        ctx.globalAlpha = t > durataMs - 800 ? Math.max(0, (durataMs - t) / 800) : 1;
        ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
        ctx.restore();
      });
      if (t < durataMs) requestAnimationFrame(passo);
      else canvas.remove();
    }
    requestAnimationFrame(passo);
  }

  /** Aspetta che tutte le immagini dentro un nodo siano caricate. */
  function attendiImmagini(nodo) {
    var imgs = Array.prototype.slice.call(nodo.querySelectorAll('img'));
    return Promise.all(imgs.map(function (img) {
      if (img.complete) return Promise.resolve();
      return new Promise(function (ok) {
        img.addEventListener('load', ok, { once: true });
        img.addEventListener('error', ok, { once: true });
      });
    }));
  }

  window.GN = window.GN || {};
  window.GN.utilita = {
    mescola: mescola,
    casuale: casuale,
    scegli: scegli,
    percorso: percorso,
    el: el,
    riduciMovimento: riduciMovimento,
    attendi: attendi,
    formattaTempo: formattaTempo,
    soggetto: soggetto,
    trema: trema,
    nuovoId: nuovoId,
    coriandoli: coriandoli,
    attendiImmagini: attendiImmagini
  };
})();
