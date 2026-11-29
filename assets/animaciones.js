/* Altair Health · movimiento compartido: entradas al hacer scroll y avisos. */
(function () {
  var d = document;
  d.documentElement.classList.add('js');

  function observar(raiz) {
    var els = (raiz || d).querySelectorAll('.revela:not(.visto)');
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('visto'); }); return; }
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('visto'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (e) { io.observe(e); });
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

  window.Altair = window.Altair || {};
  window.Altair.observar = observar;
  window.Altair.avisar = avisar;

  /* Hora de Caracas en vivo para cualquier [data-hora-caracas] */
  function horaCaracas() {
    var f = new Intl.DateTimeFormat('es-VE', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'America/Caracas' });
    d.querySelectorAll('[data-hora-caracas]').forEach(function (el) { el.textContent = f.format(new Date()).replace(/\s/g, ' '); });
  }
  window.Altair.horaCaracas = horaCaracas;

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { observar(); horaCaracas(); });
  else { observar(); horaCaracas(); }
  setInterval(horaCaracas, 20000);
})();
