/* Altair Health · movimiento compartido: entradas al hacer scroll y avisos. */
(function () {
  var d = document;
  d.documentElement.classList.add('js');

  function observar(raiz) {
    var els = (raiz || d).querySelectorAll('.revela:not(.visto)');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('visto'); }); return; }
    /* Un elemento recortado por completo (máscara) no cuenta como visible: se observa a su contenedor. */
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        var t = (en.target._revela || []).concat(en.target.classList.contains('revela') ? [en.target] : []);
        t.forEach(function (x) { x.classList.add('visto'); });
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (e) {
      if ((e.classList.contains('mascara') || e.classList.contains('imprime')) && e.parentElement) { var p = e.parentElement; (p._revela = p._revela || []).push(e); io.observe(p); }
      else io.observe(e);
    });
  }

  var ICONO_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  function avisar(texto, ms) {
    var cont = d.querySelector('.avisos');
    if (!cont) { cont = d.createElement('div'); cont.className = 'avisos'; cont.setAttribute('role', 'status'); cont.setAttribute('aria-live', 'polite'); d.body.appendChild(cont); }
    var a = d.createElement('div');
    a.className = 'aviso';
    a.innerHTML = ICONO_OK + '<span></span>';
    a.querySelector('span').textContent = texto;
    cont.appendChild(a);
    setTimeout(function () { a.classList.add('sale'); setTimeout(function () { a.remove(); }, 220); }, ms || 3200);
  }

  /* Números que suben: <span data-contar="30">0</span> */
  var reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function contar(el) {
    var fin = Number(el.getAttribute('data-contar')), t0 = null, dur = 1100;
    if (reducido) { el.textContent = fin; return; }
    function paso(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = Math.round(fin * e); if (p < 1) requestAnimationFrame(paso); }
    requestAnimationFrame(paso);
  }
  function observarContadores(raiz) {
    var els = (raiz || d).querySelectorAll('[data-contar]:not([data-contado])');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.textContent = e.getAttribute('data-contar'); }); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.setAttribute('data-contado', ''); contar(x.target); io.unobserve(x.target); } }); }, { threshold: 0.6 });
    els.forEach(function (e) { io.observe(e); });
  }

  /* Barra de avance de lectura: <div class="progreso"><i></i></div> */
  function avance() {
    var b = d.querySelector('.progreso'); if (!b) return;
    var h = d.documentElement.scrollHeight - window.innerHeight;
    b.style.setProperty('--avance', h > 0 ? (window.scrollY / h).toFixed(4) : 0);
  }
  var pendiente = false;
  window.addEventListener('scroll', function () { if (!pendiente) { pendiente = true; requestAnimationFrame(function () { pendiente = false; avance(); }); } }, { passive: true });

  window.Altair = window.Altair || {};
  window.Altair.observarContadores = observarContadores;
  window.Altair.reducido = reducido;
  window.Altair.observar = observar;
  window.Altair.avisar = avisar;

  /* Hora de Caracas en vivo para cualquier [data-hora-caracas] */
  function horaCaracas() {
    var f = new Intl.DateTimeFormat('es-VE', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'America/Caracas' });
    d.querySelectorAll('[data-hora-caracas]').forEach(function (el) { el.textContent = f.format(new Date()).replace(/\s/g, ' '); });
  }
  window.Altair.horaCaracas = horaCaracas;

  /* Ajuste óptico: Plus Jakarta deja mucho aire antes del punto y la coma en titulares grandes */
  function puntuacion(raiz) {
    (raiz || d).querySelectorAll('.titular:not([data-pt])').forEach(function (h) {
      h.setAttribute('data-pt', '');
      var w = d.createTreeWalker(h, NodeFilter.SHOW_TEXT), nodos = [];
      while (w.nextNode()) if (/[.,]/.test(w.currentNode.nodeValue)) nodos.push(w.currentNode);
      nodos.forEach(function (n) {
        var frag = d.createDocumentFragment();
        n.nodeValue.split(/([.,])/).forEach(function (t) {
          if (t === '.' || t === ',') { var s = d.createElement('span'); s.className = 'pt'; s.textContent = t; frag.appendChild(s); }
          else if (t) frag.appendChild(d.createTextNode(t));
        });
        n.parentNode.replaceChild(frag, n);
      });
    });
  }
  window.Altair.puntuacion = puntuacion;
  function iniciar() { puntuacion(); observar(); observarContadores(); horaCaracas(); avance(); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
  setInterval(horaCaracas, 20000);
})();
