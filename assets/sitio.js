/* Altair Health · movimiento de las páginas editoriales (GSAP + ScrollTrigger + Lenis).
   Todo el contenido es visible sin JavaScript; aquí solo se anima. Ver DESIGN.md. */
(function () {
  'use strict';
  var d = document, w = window, root = d.documentElement;
  var reducido = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var G = w.gsap, ST = w.ScrollTrigger;
  var escritorio = w.matchMedia('(min-width: 900px)').matches;
  if (reducido || !G || !ST) root.classList.add('sin-mov');

  /* ---------- Encabezado: sólido al bajar, se esconde al bajar rápido ---------- */
  var cab = d.querySelector('.cab-ed'), ultimaY = 0;
  var portada = d.querySelector('.portada');
  function alScroll(y) {
    if (!cab) return;
    var limite = portada ? portada.offsetHeight - 90 : 10;
    cab.classList.toggle('solido', y > limite);
    if (!reducido) cab.classList.toggle('oculto', y > 400 && y > ultimaY + 4 && !cab.contains(d.activeElement));
    if (y < ultimaY - 4) cab.classList.remove('oculto');
    ultimaY = y;
    var max = root.scrollHeight - w.innerHeight;
    root.style.setProperty('--avance', max > 0 ? (y / max).toFixed(4) : 0);
  }

  /* ---------- Lenis ---------- */
  var lenis = null;
  if (!reducido && w.Lenis) {
    lenis = new w.Lenis({ duration: 1.1, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    w.AltairLenis = lenis;
    lenis.on('scroll', function (e) { alScroll(e.scroll); if (ST) ST.update(); });
    if (G) { G.ticker.add(function (t) { lenis.raf(t * 1000); }); G.ticker.lagSmoothing(0); }
    else { (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(); }
    /* Enlaces internos con desplazamiento suave y el alto del encabezado */
    d.addEventListener('click', function (ev) {
      var a = ev.target.closest('a[href^="#"]'); if (!a) return;
      var id = a.getAttribute('href'); if (id.length < 2) return;
      var t = d.querySelector(id); if (!t) return;
      ev.preventDefault(); lenis.scrollTo(t, { offset: -70 }); history.replaceState(null, '', id);
    });
  } else {
    w.addEventListener('scroll', function () { alScroll(w.scrollY); }, { passive: true });
  }
  alScroll(w.scrollY);

  /* ---------- Titulares por líneas ---------- */
  /* Parte el texto en palabras y agrupa por línea real; respeta <em> y <br>. */
  function partirLineas(el) {
    if (el.dataset.partido) return; el.dataset.partido = '1';
    var palabras = [];
    (function recorrer(nodo, envoltura) {
      Array.prototype.slice.call(nodo.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { palabras.push({ esp: true }); return; }
            palabras.push({ t: t, env: envoltura });
          });
        } else if (n.nodeType === 1 && n.tagName === 'BR') palabras.push({ br: true });
        else if (n.nodeType === 1) recorrer(n, n.tagName.toLowerCase());
      });
    })(el, null);
    el.innerHTML = palabras.map(function (p) {
      if (p.esp) return ' '; if (p.br) return '<br>';
      var x = p.env ? '<' + p.env + '>' + p.t + '</' + p.env + '>' : p.t;
      return '<span class="pw" style="display:inline-block">' + x + '</span>';
    }).join('');
    var pws = el.querySelectorAll('.pw'), lineas = [], top = null;
    pws.forEach(function (s) { var t = Math.round(s.offsetTop); if (top === null || Math.abs(t - top) > 4) { lineas.push([]); top = t; } lineas[lineas.length - 1].push(s.innerHTML); });
    el.innerHTML = lineas.map(function (l) { return '<span class="ln"><span>' + l.join(' ') + '</span></span>'; }).join('');
    el.classList.add('lineas');
  }

  if (root.classList.contains('sin-mov')) { iniciarSinMovimiento(); return; }
  G.registerPlugin(ST);
  var EASE = 'expo.out';

  function revelarTitulares() {
    d.querySelectorAll('[data-lineas]').forEach(function (el) {
      partirLineas(el);
      var ls = el.querySelectorAll('.ln > span');
      G.set(ls, { yPercent: 110 });
      var portadaEl = el.closest('.portada');
      G.to(ls, { yPercent: 0, duration: 1.1, ease: EASE, stagger: .08, delay: portadaEl ? .15 : 0,
        scrollTrigger: portadaEl ? null : { trigger: el, start: 'top 88%', once: true } });
    });
  }
  /* Esperar a las fuentes para medir líneas reales */
  (d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve()).then(function () {
    revelarTitulares();
    ST.refresh();
  });

  /* ---------- Entradas suaves de bloques ---------- */
  G.utils.toArray('[data-entra]').forEach(function (el) {
    var hijos = el.hasAttribute('data-hijos') ? el.children : [el];
    G.from(hijos, { y: 28, opacity: 0, duration: .9, ease: EASE, stagger: .07, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });
  /* Portada: pie, acciones y foto */
  if (portada) {
    var tl = G.timeline({ delay: .1 });
    tl.from('.portada .foto img', { scale: 1.12, duration: 2.2, ease: 'power3.out' }, 0)
      .from('.portada .pie > *', { y: 24, opacity: 0, duration: 1, ease: EASE, stagger: .08 }, .55);
    G.to('.portada .foto img', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: portada, start: 'top top', end: 'bottom top', scrub: true } });
    G.to('.portada .contenido', { yPercent: -18, opacity: .2, ease: 'none', scrollTrigger: { trigger: portada, start: 'center center', end: 'bottom top', scrub: true } });
  }

  /* ---------- Fotos: máscara y parallax ---------- */
  G.utils.toArray('.foto-ed').forEach(function (f) {
    var img = f.querySelector('img');
    G.fromTo(f, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'power4.out', scrollTrigger: { trigger: f, start: 'top 85%', once: true } });
    if (img) G.fromTo(img, { yPercent: -8 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  G.utils.toArray('.cierre-ed .foto img').forEach(function (img) {
    G.fromTo(img, { yPercent: -10 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: img.closest('.cierre-ed'), start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- Promesa: las palabras se encienden con el scroll ---------- */
  d.querySelectorAll('[data-promesa]').forEach(function (p) {
    var html = '';
    (function rec(nodo) {
      Array.prototype.slice.call(nodo.childNodes).forEach(function (n) {
        if (n.nodeType === 3) html += n.textContent.split(/(\s+)/).map(function (t) { return /^\s*$/.test(t) ? t : '<span class="pal">' + t + '</span>'; }).join('');
        else if (n.nodeType === 1) { html += '<' + n.tagName.toLowerCase() + '>'; rec(n); html += '</' + n.tagName.toLowerCase() + '>'; }
      });
    })(p);
    p.innerHTML = html;
    var pals = p.querySelectorAll('.pal');
    ST.create({ trigger: p, start: 'top 80%', end: 'bottom 45%', scrub: true, onUpdate: function (s) {
      var n = Math.round(s.progress * pals.length);
      for (var i = 0; i < pals.length; i++) pals[i].classList.toggle('on', i < n);
    } });
  });

  /* ---------- Filas de servicio ---------- */
  G.utils.toArray('.servicios').forEach(function (l) {
    G.from(l.children, { y: 40, opacity: 0, duration: 1, ease: EASE, stagger: .09, scrollTrigger: { trigger: l, start: 'top 85%', once: true } });
  });
  /* Vista previa con foto que sigue al cursor (solo escritorio con puntero fino) */
  var vista = d.querySelector('.vista-cursor');
  if (vista && escritorio && w.matchMedia('(hover: hover)').matches) {
    var vx = G.quickTo(vista, 'x', { duration: .55, ease: 'power3' }), vy = G.quickTo(vista, 'y', { duration: .55, ease: 'power3' });
    d.querySelectorAll('.fila-serv[data-foto]').forEach(function (fila) {
      fila.addEventListener('mouseenter', function () {
        vista.querySelectorAll('img').forEach(function (i) { i.classList.toggle('on', i.dataset.k === fila.dataset.foto); });
        vista.classList.add('on');
      });
      fila.addEventListener('mouseleave', function () { vista.classList.remove('on'); });
    });
    w.addEventListener('mousemove', function (e) { vx(e.clientX + 170); vy(e.clientY); });
  }

  /* ---------- Marquesina: avanza sola y acelera con el scroll ---------- */
  d.querySelectorAll('.marquesina .pista').forEach(function (pista) {
    pista.innerHTML += pista.innerHTML;
    var mitad = function () { return pista.scrollWidth / 2; }, x = 0, vel = 1;
    G.ticker.add(function () {
      x -= .6 * vel; if (-x >= mitad()) x += mitad();
      pista.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      vel += (1 - vel) * .06;
    });
    if (lenis) lenis.on('scroll', function (e) { vel = 1 + Math.min(10, Math.abs(e.velocity) * .6); });
  });

  /* ---------- Número que sube ---------- */
  d.querySelectorAll('[data-cifra]').forEach(function (el) {
    var fin = Number(el.getAttribute('data-cifra')), o = { v: 0 };
    el.textContent = '0';
    ST.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () {
      G.to(o, { v: fin, duration: 1.6, ease: 'power3.out', onUpdate: function () { el.textContent = Math.round(o.v); } });
    } });
  });

  /* ---------- Día de consulta: riel y filas ---------- */
  d.querySelectorAll('.dia-ed').forEach(function (dia) {
    var filas = dia.querySelectorAll('li');
    ST.create({ trigger: dia, start: 'top 65%', end: 'bottom 60%', scrub: true, onUpdate: function (s) {
      dia.style.setProperty('--p', s.progress.toFixed(3));
      var n = Math.ceil(s.progress * filas.length + .01);
      filas.forEach(function (f, i) { f.classList.toggle('on', i < n); });
    } });
  });

  /* ---------- Listas con líneas: entran escalonadas ---------- */
  G.utils.toArray('.reglas-ed, .etapas-ed, .puntos-ed, .incluye-ed, .matriz-ed, .cifras').forEach(function (l) {
    G.from(l.children, { y: 26, opacity: 0, duration: .9, ease: EASE, stagger: .06, scrollTrigger: { trigger: l, start: 'top 88%', once: true } });
  });
  G.utils.toArray('.hoja, .tablero, .ticket, .buscador').forEach(function (b) {
    G.from(b, { y: 50, opacity: 0, rotate: b.classList.contains('hoja') ? -1.2 : 0, duration: 1.2, ease: EASE, scrollTrigger: { trigger: b, start: 'top 88%', once: true } });
  });
  d.querySelectorAll('.avance .barra i').forEach(function (b) {
    var v = b.style.getPropertyValue('--v'); b.style.setProperty('--v', '0%');
    ST.create({ trigger: b, start: 'top 90%', once: true, onEnter: function () { b.style.setProperty('--v', v); } });
  });

  /* Recalcular al cambiar el tamaño (las líneas de los titulares se miden una vez) */
  w.addEventListener('load', function () { ST.refresh(); });

  function iniciarSinMovimiento() {
    d.querySelectorAll('.dia-ed').forEach(function (dia) { dia.style.setProperty('--p', 1); dia.querySelectorAll('li').forEach(function (f) { f.classList.add('on'); }); });
    d.querySelectorAll('.marquesina .pista').forEach(function (p) { p.parentNode.style.overflowX = 'auto'; });
  }
})();
