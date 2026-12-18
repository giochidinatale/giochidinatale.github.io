/* =========================================================
   neve.js — Neve leggera di sottofondo (disattivabile)
   Si ferma da sola quando la scheda del browser non è visibile.
   Con "riduci movimento" è spenta in partenza.
   ========================================================= */
(function () {
  'use strict';

  var archivio = window.GN.archivio;
  var canvas = null, ctx = null, fiocchi = [], animazione = null;
  var w = 0, h = 0, ultimo = 0;
  var ascoltatori = [];
  var preferenza = archivio.leggi('impostazioni.neve', null);
  var attiva = preferenza === null ? !window.GN.utilita.riduciMovimento() : !!preferenza;

  function prepara() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.className = 'neve-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(canvas, document.body.firstChild);
    ctx = canvas.getContext('2d');
    ridimensiona();
    window.addEventListener('resize', ridimensiona);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) sospendi(); else if (attiva) avvia();
    });
  }

  function ridimensiona() {
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var quanti = Math.round(Math.min(70, (w * h) / 22000));
    fiocchi = [];
    for (var i = 0; i < quanti; i++) fiocchi.push(nuovoFiocco(true));
  }

  function nuovoFiocco(ovunque) {
    return {
      x: Math.random() * w,
      y: ovunque ? Math.random() * h : -10,
      r: 1.5 + Math.random() * 3.5,
      v: 0.3 + Math.random() * 0.8,
      fase: Math.random() * Math.PI * 2
    };
  }

  function disegna(ora) {
    animazione = requestAnimationFrame(disegna);
    if (ora - ultimo < 33) return; // circa 30 fotogrammi al secondo bastano
    ultimo = ora;
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < fiocchi.length; i++) {
      var f = fiocchi[i];
      f.y += f.v;
      f.fase += 0.02;
      f.x += Math.sin(f.fase) * 0.4;
      if (f.y > h + 10) fiocchi[i] = nuovoFiocco(false);
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(120,150,185,0.45)';
      ctx.stroke();
    }
  }

  function avvia() {
    prepara();
    canvas.style.display = '';
    if (!animazione) animazione = requestAnimationFrame(disegna);
  }

  function sospendi() {
    if (animazione) cancelAnimationFrame(animazione);
    animazione = null;
  }

  function imposta(valore) {
    attiva = !!valore;
    archivio.scrivi('impostazioni.neve', attiva);
    if (attiva) avvia();
    else {
      sospendi();
      if (canvas) { ctx.clearRect(0, 0, w, h); canvas.style.display = 'none'; }
    }
    ascoltatori.forEach(function (fn) { fn(attiva); });
  }

  document.addEventListener('DOMContentLoaded', function () { if (attiva) avvia(); });
  if (document.readyState !== 'loading' && attiva) avvia();

  window.GN = window.GN || {};
  window.GN.neve = {
    attiva: function () { return attiva; },
    imposta: imposta,
    alterna: function () { imposta(!attiva); },
    ascolta: function (fn) { ascoltatori.push(fn); }
  };
})();
