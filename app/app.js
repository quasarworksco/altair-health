/* Altair Health · aplicación real (Etapa 1).
   Cuentas en Supabase Auth (proyecto dgp-linkshop) con app: 'altair'. Datos en tablas altair_* con RLS.
   El servidor revisa en cada petición la sesión, el segundo paso, el consultorio y el permiso. */
(function () {
  'use strict';
  var URL = 'https://oubyfnzvtbfhduiynqia.supabase.co';
  var CLAVE = 'sb_publishable_uEdzJpKC1p55rT4MkWlPwQ_d5R8J5E1';
  var SITIO = location.origin + location.pathname;
  var sb = window.supabase.createClient(URL, CLAVE, { auth: { storageKey: 'altair-health-sesion', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  window.AltairSB = sb;
  var app = document.getElementById('app');

  /* ---------- Utilidades ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function q(sel, r) { return (r || document).querySelector(sel); }
  function avisar(t) { window.Altair.avisar(t); }
  function ir(r) { if (location.hash === '#/' + r) render(); else location.hash = '#/' + r; }
  function datosForm(f) { var o = {}; new FormData(f).forEach(function (v, k) { o[k] = typeof v === 'string' ? v.trim() : v; }); return o; }
  function fecha(iso) { return iso ? new Date(iso).toLocaleString('es-VE', { timeZone: 'America/Caracas', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''; }
  function soloFecha(iso) { return iso ? new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('es-VE', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; }
  function cedulaTxt(t, n) { n = String(n || ''); return t + '-' + n.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function digitos(s) { return String(s || '').replace(/\D/g, ''); }
  function logo(inv) { return '<img class="logo-img" src="../assets/logo/altair-health' + (inv ? '-inverso' : '') + '.svg" alt="Altair Health" width="155" height="30">'; }
  function iniciales(n) { return String(n || '').replace(/^(Dra?\.)\s*/i, '').split(/\s+/).slice(0, 2).map(function (x) { return x[0] || ''; }).join('').toUpperCase(); }
  /* Mensajes del servidor en lenguaje claro */
  function msg(e) {
    var m = (e && (e.message || e.msg || e.error_description)) || String(e || 'Error');
    var T = [[/Invalid login credentials/i, 'Correo o contraseña incorrectos.'], [/already registered|already been registered/i, 'Ya existe una cuenta con ese correo. Entra con tu contraseña.'],
      [/Password should be at least/i, 'La contraseña debe tener al menos 8 caracteres.'], [/rate limit|too many/i, 'Demasiados intentos. Espera unos minutos y vuelve a probar.'],
      [/Invalid TOTP|invalid.*code|expired.*code/i, 'El código no es válido. Revisa la hora del teléfono y escribe el código actual.'], [/IP addresses mismatch/i, 'Tu conexión cambió durante la verificación. Escribe el código otra vez.'],
      [/JWT|session.*not found|refresh_token/i, 'Tu sesión terminó. Entra de nuevo.'], [/Invitación usada/i, 'Esta invitación ya se usó. Pide una nueva al consultorio.'],
      [/Invitación vencida/i, 'Esta invitación venció. Pide una nueva al consultorio.'], [/Invitación anulada/i, 'Esta invitación fue anulada.'], [/duplicate key.*cedula/i, 'Ya hay un paciente con esa cédula en el consultorio.']];
    for (var i = 0; i < T.length; i++) if (T[i][0].test(m)) return T[i][1];
    return m;
  }
  function correoPortal(slug, tipo, cedula) { return ('p.' + String(tipo).toUpperCase() + digitos(cedula) + '.' + slug + '@portal.altairhealth.dgp-link.com').toLowerCase(); }

  var P = 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';
  var ICONOS = {
    inicio: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/>',
    pacientes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.5 3.5 5.2"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    agenda: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    equipo: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/>',
    bitacora: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>',
    consultorio: '<path d="M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16"/><path d="M2 21h20M9 7h6M12 4v6M9 21v-5h6v5"/>',
    mas: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    nueva: '<path d="M12 5v14M5 12h14"/>', flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>', atras: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v4h1"/>',
    alerta: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
    candado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    enviar: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z"/>', escudo: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>', lapiz: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
    archivo: '<path d="M21 8v13H3V8M1 3h22v5H1zM10 12h4"/>', enlace: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    docs: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/>', reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
  };
  function ico(n) { return '<svg viewBox="0 0 24 24" ' + P + ' aria-hidden="true">' + (ICONOS[n] || '') + '</svg>'; }
  function nota(tipo, html) { return '<div class="nota ' + (tipo || '') + '">' + ico(tipo === 'pend' || tipo === 'anul' ? 'alerta' : tipo === 'libre' ? 'check' : 'info') + '<div>' + html + '</div></div>'; }
  function cab(t, sub, acc, volver) {
    return (volver ? '<a class="volver" href="#/' + volver[0] + '">' + ico('atras') + esc(volver[1]) + '</a>' : '') +
      '<div class="pag-cab"><div><h1 tabindex="-1">' + t + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (acc ? '<div class="acciones">' + acc + '</div>' : '') + '</div>';
  }
  function vacio(i, t, x, extra) { return '<div class="vacio-estado">' + ico(i) + '<h3>' + t + '</h3><p>' + x + '</p>' + (extra || '') + '</div>'; }
  function piloto(t, c) { return '<span class="piloto ' + (c || '') + '">' + esc(t) + '</span>'; }
  function error(e) { return '<p class="msg-error" role="alert" style="color:var(--anul);font-weight:600;margin:0">' + esc(msg(e)) + '</p>'; }
  function interruptor(n, t, s, on, des) { return '<label class="interruptor' + (des ? ' deshab' : '') + '"><span><span class="t">' + t + '</span>' + (s ? '<span class="s">' + s + '</span>' : '') + '</span><input type="checkbox" name="' + n + '"' + (on ? ' checked' : '') + (des ? ' disabled' : '') + '><span class="riel" aria-hidden="true"></span></label>'; }
  function enlaceCopia(url) { return '<div class="enlace-copia"><input readonly value="' + esc(url) + '" aria-label="Enlace de invitación" data-enlace><button class="btn sec chico" type="button" data-a="copiar">Copiar</button></div>'; }

  function dialogo(o) {
    var dl = document.createElement('dialog'); dl.className = 'modal';
    dl.innerHTML = '<form method="dialog"><div class="modal-cab"><h2>' + o.titulo + '</h2>' + (o.texto ? '<p>' + o.texto + '</p>' : '') + '</div>' +
      (o.cuerpo ? '<div class="modal-cuerpo">' + o.cuerpo + '</div>' : '<div style="height:16px"></div>') + '<div class="modal-err" style="padding:0 22px"></div>' +
      '<div class="modal-pie"><button class="btn sec" value="cancelar" type="submit" formnovalidate>' + (o.cancelar || 'Cancelar') + '</button>' + (o.confirmar === false ? '' : '<button class="btn ' + (o.peligro ? 'peligro' : '') + '" value="ok" type="submit">' + (o.confirmar || 'Confirmar') + '</button>') + '</div></form>';
    document.body.appendChild(dl);
    var f = dl.querySelector('form');
    f.addEventListener('submit', function (ev) {
      if (!ev.submitter || ev.submitter.value !== 'ok') return;
      ev.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      ev.submitter.disabled = true;
      Promise.resolve(o.alAceptar ? o.alAceptar(datosForm(f), f) : null).then(function (r) { if (r !== false) dl.close(); }, function (e) {
        ev.submitter.disabled = false; q('.modal-err', dl).innerHTML = error(e) + '<div style="height:10px"></div>'; });
    });
    dl.addEventListener('close', function () { dl.remove(); });
    dl.showModal();
    if (o.despues) o.despues(dl);
  }

  /* ---------- Sesión ---------- */
  var cuenta = null, aviso = null;
  function falla(r) { if (r.error) throw r.error; return r.data; }
  function rpc(n, a) { return sb.rpc(n, a || {}).then(falla); }
  function cargarCuenta() { return sb.auth.getSession().then(function (s) { if (!s.data.session) { cuenta = null; return null; } return rpc('altair_mi_cuenta').then(function (c) {
      /* El servidor dice si esta sesión sigue viva: si el médico la cerró, se sale aquí mismo. */
      if (!c.sesion) return sb.auth.signOut({ scope: 'local' }).catch(function () {}).then(function () { cuenta = null; aviso = 'Tu sesión fue cerrada. Entra de nuevo.'; return null; });
      cuenta = c; return c; }); }, function () { cuenta = null; return null; }); }
  function miembro() { return cuenta && (cuenta.miembros || []).filter(function (m) { return m.activo; })[0] || null; }
  function esMedico() { var m = miembro(); return !!(m && m.rol === 'medico'); }
  function puede(p) { var m = miembro(); return !!(m && (m.rol === 'medico' || (m.permisos && m.permisos[p]))); }
  function esPersonal() { return !!miembro() || (cuenta && cuenta.admin); }
  function nivel() { return sb.auth.mfa.getAuthenticatorAssuranceLevel().then(falla); }
  sb.auth.onAuthStateChange(function (ev) {
    if (ev === 'PASSWORD_RECOVERY') { setTimeout(function () { ir('nueva-clave'); }, 0); }
    if (ev === 'SIGNED_OUT') { cuenta = null; }
  });
  function salir(texto) { return sb.auth.signOut({ scope: 'local' }).catch(function () {}).then(function () { cuenta = null; aviso = texto || null; ir('acceso'); }); }

  /* Destino según la cuenta: el servidor decide qué puede abrir; esto solo elige la pantalla. */
  function destino() {
    if (!cuenta) return 'acceso';
    if (cuenta.paciente && !(cuenta.miembros || []).length) return 'portal';
    if (miembro() || cuenta.admin) return cuenta.aal === 'aal2' ? (miembro() ? 'm' : 'admin') : 'dos-pasos';
    if ((cuenta.miembros || []).length) return 'sin-acceso';
    return 'registro?paso=2';
  }

  /* ---------- Estructuras ---------- */
  function shell(sec, contenido) {
    var m = miembro(), c = m ? m.consultorio : null;
    var links = [];
    if (m) {
      links.push(['m', 'inicio', 'Escritorio', 'escritorio']);
      if (puede('pacientes') || puede('agenda') || puede('clinico')) links.push(['m/pacientes', 'pacientes', 'Pacientes', 'pacientes']);
      if (puede('clinico') || puede('cargar')) links.push(['m/documentos', 'docs', 'Documentos', 'documentos']);
      if (esMedico()) links.push(['m/consultorio', 'consultorio', 'Consultorio', 'consultorio'], ['m/equipo', 'equipo', 'Equipo', 'equipo'], ['m/bitacora', 'bitacora', 'Bitácora', 'bitacora']);
    }
    if (cuenta && cuenta.admin) links.push(['admin', 'escudo', 'Verificación', 'admin']);
    links.push(['cuenta', 'usuario', 'Mi cuenta', 'cuenta']);
    var lat = '<aside class="lateral" aria-label="Menú"><a class="marca" href="#/">' + logo(true) + '</a>' +
      (c ? '<div class="placa cons-placa"><span class="grabado">' + esc(c.nombre) + '</span><small>' + esc(c.especialidad || '') + '</small></div>' : '') +
      '<nav>' + links.map(function (l) { return '<a href="#/' + l[0] + '"' + (sec === l[3] ? ' aria-current="page"' : '') + '>' + ico(l[1]) + l[2] + '</a>'; }).join('') + '</nav>' +
      '<div class="usuario"><b>' + esc((m && m.nombre) || cuenta.correo) + '</b><span>' + (m ? (m.rol === 'medico' ? 'Médico' : 'Asistente') : 'Soporte') + ' · dos pasos activos</span><div style="margin-top:10px"><button class="btn chico fantasma" style="color:var(--tinta-tx2);padding:0" data-a="salir">' + ico('salir') + 'Cerrar sesión</button></div></div></aside>';
    var inf = links.slice(0, 4); if (links.length > 4) inf = inf.slice(0, 3).concat([['cuenta', 'mas', 'Más', 'mas']]);
    var nav = '<nav class="nav-inf' + (inf.length === 3 ? ' n3' : '') + '" aria-label="Menú">' + inf.map(function (l) { return '<a href="#/' + (l[3] === 'mas' ? 'mas' : l[0]) + '"' + (sec === l[3] ? ' aria-current="page"' : '') + '>' + ico(l[1]) + l[2] + '</a>'; }).join('') + '</nav>';
    var top = '<div class="top-movil"><a class="marca" href="#/">' + logo() + '</a><small>' + esc(c ? c.nombre : 'Soporte Altair') + '<br>' + esc(((m && m.nombre) || '').split(' ').slice(0, 2).join(' ')) + '</small></div>';
    var av = c && c.verificacion !== 'verificado' ? '<div style="margin-bottom:18px">' + (c.verificacion === 'rechazado'
      ? nota('anul', '<b>Verificación rechazada.</b> ' + esc(c.nota_verificacion || 'Revisa tus datos profesionales y escríbenos.'))
      : nota('pend', '<b>Verificación profesional pendiente.</b> Mientras soporte revisa tus credenciales puedes configurar todo, pero tu página no se publica.')) + '</div>' : '';
    return '<div class="shell">' + lat + '<main class="principal" id="contenido"><div class="principal-in">' + top + av + contenido + '</div></main>' + nav + '</div>';
  }
  /* Pantallas de acceso: formulario a la izquierda y fotografía a la derecha en escritorio */
  function suelta(contenido, ancho) {
    return '<div class="acceso-ed"><main class="publica" id="contenido" style="max-width:' + (ancho || 480) + 'px"><a class="marca" href="../" style="color:var(--tinta);margin-bottom:24px" aria-label="Altair Health, inicio">' + logo() + '</a>' + contenido +
      '<p class="texto-2 chico" style="margin-top:32px">© ' + new Date().getFullYear() + ' Altair Health · Diseñado por <a href="https://dgpglobalgroup.com" target="_blank" rel="noopener">DGP Global Group</a></p></main>' +
      '<figure class="acceso-foto" aria-hidden="true"><img src="../assets/fotos/consulta-clara-1600.webp" alt="" width="1600" height="1067"><figcaption><span class="grabado">Altair Health</span><b>La consulta, a la vista. La historia clínica, <em class="acento">bajo llave.</em></b></figcaption></figure></div>';
  }
  function bloqueo(t, x) { return '<div class="bloqueo-pantalla caja"><div class="vacio-estado">' + ico('candado') + '<h1 tabindex="-1" style="font-size:20px">' + t + '</h1><p>' + x + '</p><a class="btn sec" href="#/">Volver al inicio</a></div></div>'; }
  function esqueleto(n) { var h = ''; for (var i = 0; i < (n || 3); i++) h += '<div class="esqueleto"></div>'; return h; }

  /* ---------- Rutas ---------- */
  var RUTAS = [], ACC = {}, FORMS = {};
  function ruta(p, fn) { RUTAS.push({ re: new RegExp('^' + p.replace(/:[a-z]+/g, '([^/]+)') + '$'), fn: fn }); }
  function parse() {
    var h = location.hash.replace(/^#\/?/, ''); if (/^(access_token|error)=/.test(h)) h = '';
    var i = h.indexOf('?'), path = i >= 0 ? h.slice(0, i) : h, qs = {};
    if (i >= 0) h.slice(i + 1).split('&').forEach(function (kv) { var a = kv.split('='); if (a[0]) qs[decodeURIComponent(a[0])] = decodeURIComponent(a[1] || ''); });
    return { path: path.replace(/\/$/, ''), q: qs };
  }
  var ultima = '', turno = 0;
  function pintar(o) {
    app.innerHTML = o.html;
    document.title = (o.titulo || 'Altair Health') + ' · Altair Health';
    var r = parse().path;
    if (r !== ultima) { window.scrollTo(0, 0); var h1 = q('h1', app); if (h1) h1.focus({ preventScroll: true }); }
    ultima = r; window.Altair.observar(app); if (o.after) o.after();
  }
  function render() {
    var r = parse(), mio = ++turno, fn = null, args = [];
    for (var i = 0; i < RUTAS.length; i++) { var m = r.path.match(RUTAS[i].re); if (m) { fn = RUTAS[i].fn; args = m.slice(1).concat([r.q]); break; } }
    if (!fn) { pintar({ html: suelta(bloqueo('Esta pantalla no existe', 'Revisa el enlace o vuelve al inicio.')) }); return; }
    if (r.path !== ultima) app.setAttribute('aria-busy', 'true');
    Promise.resolve().then(function () { return fn.apply(null, args); }).then(function (o) {
      if (mio !== turno) return; app.removeAttribute('aria-busy'); if (o && o.ir) { ir(o.ir); return; } pintar(o);
    }, function (e) {
      if (mio !== turno) return; app.removeAttribute('aria-busy');
      if (/JWT|sesión terminó|session/i.test(msg(e))) { salir('Tu sesión terminó. Entra de nuevo.'); return; }
      pintar({ titulo: 'Error', html: suelta(bloqueo('No se pudo cargar', esc(msg(e)))) });
    });
  }
  /* Guardia del personal: cuenta cargada, segundo paso y pertenencia. */
  function personal(sec, permiso, fn) {
    return cargarCuenta().then(function () {
      if (!cuenta) return { ir: 'acceso' };
      if (cuenta.aal !== 'aal2') return { ir: 'dos-pasos' };
      var m = miembro();
      if (permiso === 'admin') { if (!cuenta.admin) return { titulo: 'Sin permiso', html: shell(sec, bloqueo('No tienes permiso para esto', 'Esta sección es solo para soporte de Altair.')) }; }
      else if (!m) return { ir: destino() };
      else if (permiso && !(permiso === 'medico' ? esMedico() : [].concat(permiso).some(puede))) return { titulo: 'Sin permiso', html: shell(sec, bloqueo('No tienes permiso para esto', 'Tu perfil no puede abrir esta sección. Pídele acceso al médico del consultorio.')) };
      return Promise.resolve(fn(m)).then(function (o) { o.html = shell(sec, o.html); return o; });
    });
  }

  /* ---------- Inicio ---------- */
  ruta('', function () { return cargarCuenta().then(function () { return { ir: destino() }; }); });

  /* ---------- Acceso ---------- */
  ruta('acceso', function (qs) {
    var tipo = qs.tipo === 'paciente' ? 'paciente' : 'personal';
    return (tipo === 'paciente' ? window.AltairNube.directorio().catch(function () { return []; }) : Promise.resolve([])).then(function (dir) {
      var h, a = aviso; aviso = null;
      if (tipo === 'personal') {
        h = '<form data-form="acceso-personal" class="rejilla-form" novalidate>' +
          '<label class="campo"><span>Correo</span><input name="correo" type="email" autocomplete="username" required value="' + esc(qs.correo || '') + '"></label>' +
          '<label class="campo"><span>Contraseña</span><input name="clave" type="password" autocomplete="current-password" required></label><div data-err></div>' +
          '<button class="btn" type="submit">Continuar</button><a class="btn fantasma" href="#/recuperar">Olvidé mi contraseña</a></form>';
      } else {
        var opciones = dir.map(function (d) { return [d.slug, d.nombre]; });
        if (qs.c && !opciones.some(function (o) { return o[0] === qs.c; })) opciones.unshift([qs.c, qs.c]);
        h = '<form data-form="acceso-paciente" class="rejilla-form" novalidate>' +
          '<label class="campo"><span>Consultorio</span><select name="slug" required>' + (qs.c ? '' : '<option value="">Elige tu consultorio</option>') + opciones.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === qs.c ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>' +
          '<div style="display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px"><label class="campo"><span>Tipo</span><select name="tipo"><option>V</option><option>E</option><option>P</option></select></label>' +
          '<label class="campo"><span>Cédula</span><input name="cedula" inputmode="numeric" autocomplete="username" required></label></div>' +
          '<label class="campo"><span>Contraseña</span><input name="clave" type="password" autocomplete="current-password" required></label><div data-err></div>' +
          '<button class="btn" type="submit">Entrar al portal</button></form>' +
          '<p class="texto-2 chico" style="margin:14px 0 0">¿Primera vez u olvidaste tu contraseña? Pide al consultorio una invitación: te llega un enlace de un solo uso para crear tu contraseña.</p>';
      }
      return { titulo: 'Entrar', html: suelta((a ? nota('pend', esc(a)) + '<div style="height:14px"></div>' : '') +
        '<div class="pag-cab"><div><h1 tabindex="-1">Entrar</h1></div></div>' +
        '<div class="pestanas" role="tablist"><a role="tab" href="#/acceso?tipo=personal" aria-selected="' + (tipo === 'personal') + '">Personal del consultorio</a><a role="tab" href="#/acceso?tipo=paciente' + (qs.c ? '&c=' + encodeURIComponent(qs.c) : '') + '" aria-selected="' + (tipo === 'paciente') + '">Paciente</a></div>' +
        '<div class="caja caja-cuerpo">' + h + '</div>' +
        (tipo === 'personal' ? '<p class="texto-2 chico" style="margin-top:16px">¿Eres médico y no tienes cuenta? <a href="#/registro">Registra tu consultorio</a>.</p>' : '')) };
    });
  });
  FORMS['acceso-personal'] = function (f, d) {
    return sb.auth.signInWithPassword({ email: d.correo, password: d.clave }).then(falla).then(cargarCuenta).then(function () {
      if (!cuenta.altair) { return sb.auth.signOut({ scope: 'local' }).then(function () { throw new Error('Esta cuenta no es de Altair Health.'); }); }
      ir(destino());
    });
  };
  FORMS['acceso-paciente'] = function (f, d) {
    if (!d.slug) throw new Error('Elige tu consultorio.');
    return sb.auth.signInWithPassword({ email: correoPortal(d.slug, d.tipo, d.cedula), password: d.clave }).then(falla).then(cargarCuenta).then(function () { ir('portal'); });
  };

  /* ---------- Segundo paso (TOTP) obligatorio para el personal ---------- */
  ruta('dos-pasos', function () {
    return cargarCuenta().then(function () {
      if (!cuenta) return { ir: 'acceso' };
      if (cuenta.aal === 'aal2') return { ir: destino() };
      return sb.auth.mfa.listFactors().then(falla).then(function (fs) {
        var hecho = (fs.totp || []).filter(function (x) { return x.status === 'verified'; })[0];
        if (hecho) return { titulo: 'Segundo paso', html: suelta('<div class="pag-cab"><div><h1 tabindex="-1">Segundo paso</h1><p>Escribe el código de 6 dígitos de tu aplicación de verificación.</p></div></div>' +
          '<form class="caja caja-cuerpo rejilla-form" data-form="mfa-verificar" data-factor="' + hecho.id + '" novalidate><label class="campo"><span>Código</span><input name="codigo" class="codigo" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required pattern="\\d{6}"></label><div data-err></div>' +
          '<button class="btn" type="submit">Entrar</button><button class="btn fantasma" type="button" data-a="salir">Usar otra cuenta</button></form>') };
        /* Limpia intentos de inscripción sin terminar y empieza uno nuevo */
        var viejos = (fs.all || []).filter(function (x) { return x.status !== 'verified'; });
        return Promise.all(viejos.map(function (x) { return sb.auth.mfa.unenroll({ factorId: x.id }); })).then(function () {
          return sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Altair ' + Date.now().toString(36) }).then(falla);
        }).then(function (en) {
          return { titulo: 'Activa el segundo paso', html: suelta('<div class="pag-cab"><div><h1 tabindex="-1">Activa el segundo paso</h1><p>Es obligatorio para médicos y asistentes. Protege las fichas aunque alguien conozca tu contraseña.</p></div></div>' +
            '<form class="caja caja-cuerpo rejilla-form" data-form="mfa-verificar" data-factor="' + en.id + '" novalidate>' +
            '<ol class="texto-2" style="margin:0;padding-left:20px;display:grid;gap:6px"><li>Abre Google Authenticator, Microsoft Authenticator o similar.</li><li>Escanea el código o escribe la clave.</li><li>Escribe el código de 6 dígitos que aparece.</li></ol>' +
            '<div class="qr-2p"><img src="' + esc(en.totp.qr_code) + '" alt="Código QR para la aplicación de verificación" width="180" height="180"></div>' +
            '<div><span class="texto-2 chico">Clave para escribir a mano</span><div class="secreto" data-secreto>' + esc(en.totp.secret) + '</div></div>' +
            '<label class="campo"><span>Código de 6 dígitos</span><input name="codigo" class="codigo" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required pattern="\\d{6}"></label><div data-err></div>' +
            '<button class="btn" type="submit">Activar y entrar</button><button class="btn fantasma" type="button" data-a="salir">Salir</button></form>', 520) };
        });
      });
    });
  });
  /* Si la red cambia de IP entre el desafío y la verificación (datos móviles), se reintenta solo */
  function verificarCodigo(factor, codigo, intentos) {
    return sb.auth.mfa.challengeAndVerify({ factorId: factor, code: codigo }).then(function (r) {
      if (r.error && /IP addresses mismatch/i.test(r.error.message) && intentos > 0) return verificarCodigo(factor, codigo, intentos - 1);
      return falla(r);
    });
  }
  FORMS['mfa-verificar'] = function (f, d) {
    return verificarCodigo(f.dataset.factor, d.codigo, 4).then(cargarCuenta).then(function () { avisar('Segundo paso verificado'); ir(destino()); });
  };

  /* ---------- Recuperación de contraseña ---------- */
  ruta('recuperar', function () {
    return { titulo: 'Recuperar contraseña', html: suelta('<div class="pag-cab"><div><h1 tabindex="-1">Recuperar contraseña</h1><p>Te enviamos un enlace a tu correo. El segundo paso se sigue pidiendo después.</p></div></div>' +
      '<form class="caja caja-cuerpo rejilla-form" data-form="recuperar" novalidate><label class="campo"><span>Correo</span><input name="correo" type="email" required autocomplete="username"></label><div data-err></div><button class="btn" type="submit">Enviar enlace</button><a class="btn fantasma" href="#/acceso">Volver</a></form>' +
      '<p class="texto-2 chico" style="margin-top:14px">Los pacientes recuperan el acceso con una nueva invitación del consultorio.</p>') };
  });
  FORMS['recuperar'] = function (f, d) {
    return sb.auth.resetPasswordForEmail(d.correo, { redirectTo: SITIO }).then(falla).then(function () {
      f.innerHTML = nota('libre', 'Si el correo tiene cuenta, te llegará un enlace en unos minutos. Revisa también la carpeta de spam.');
    });
  };
  ruta('nueva-clave', function () {
    return sb.auth.getSession().then(function (s) {
      if (!s.data.session) return { ir: 'recuperar' };
      return { titulo: 'Nueva contraseña', html: suelta('<div class="pag-cab"><div><h1 tabindex="-1">Nueva contraseña</h1></div></div><form class="caja caja-cuerpo rejilla-form" data-form="nueva-clave" novalidate>' +
        '<label class="campo"><span>Nueva contraseña</span><input name="clave" type="password" minlength="8" required autocomplete="new-password"></label><div data-err></div><button class="btn" type="submit">Guardar</button></form>') };
    });
  });
  FORMS['nueva-clave'] = function (f, d) {
    return sb.auth.updateUser({ password: d.clave }).then(falla).then(function () { avisar('Contraseña actualizada'); return salir('Contraseña cambiada. Entra con la nueva.'); });
  };

  /* ---------- Registro de médico ---------- */
  ruta('registro', function (qs) {
    var paso2 = qs.paso === '2';
    return cargarCuenta().then(function () {
      if (cuenta && miembro()) return { ir: destino() };
      if (paso2 && !cuenta) return { ir: 'registro' };
      var pasos = '<ol class="pasos" aria-label="Paso ' + (paso2 ? 2 : 1) + ' de 3"><li class="' + (paso2 ? 'hecho' : 'actual') + '"></li><li class="' + (paso2 ? 'actual' : '') + '"></li><li></li></ol>';
      var h = !paso2
        ? '<form class="caja caja-cuerpo rejilla-form" data-form="registro-cuenta" novalidate>' +
          '<label class="campo"><span>Nombre y apellido</span><input name="nombre" required autocomplete="name" placeholder="Dra. Ana García"></label>' +
          '<label class="campo"><span>Correo</span><input name="correo" type="email" required autocomplete="email"></label>' +
          '<label class="campo"><span>Contraseña</span><input name="clave" type="password" minlength="8" required autocomplete="new-password"><small class="texto-2">Mínimo 8 caracteres.</small></label><div data-err></div>' +
          '<button class="btn" type="submit">Crear cuenta</button></form><p class="texto-2 chico" style="margin-top:14px">¿Ya tienes cuenta? <a href="#/acceso">Entra</a>.</p>'
        : '<form class="caja caja-cuerpo rejilla-form" data-form="registro-consultorio" novalidate>' +
          '<label class="campo"><span>Nombre profesional</span><input name="profesional" required value="' + esc(sessionStorage.getItem('altair-nombre') || '') + '" placeholder="Dra. Ana García"></label>' +
          '<label class="campo"><span>Especialidad</span><input name="especialidad" required value="Medicina general"></label>' +
          '<label class="campo"><span>Credenciales (M.P.P.S., C.M.)</span><input name="credenciales" placeholder="M.P.P.S. 00000 · C.M. 0000"><small class="texto-2">Soporte las verifica a mano antes de publicar tu página.</small></label>' +
          '<label class="campo"><span>Nombre del consultorio (opcional)</span><input name="nombre"></label>' +
          '<label class="campo"><span>Teléfono del consultorio (opcional)</span><input name="telefono" inputmode="tel"></label><div data-err></div>' +
          '<button class="btn" type="submit">Crear consultorio</button></form>' +
          '<p class="texto-2 chico" style="margin-top:14px">Plan piloto: USD 30 al mes por médico + USD 70 de instalación. No se cobra nada desde aquí.</p>';
      return { titulo: 'Registro de médico', html: suelta('<div class="pag-cab"><div><h1 tabindex="-1">Registra tu <em class="acento">consultorio</em></h1></div></div>' + pasos + h, 560) };
    });
  });
  FORMS['registro-cuenta'] = function (f, d) {
    return sb.auth.signUp({ email: d.correo, password: d.clave, options: { data: { app: 'altair', full_name: d.nombre } } }).then(falla).then(function (r) {
      if (!r.session) throw new Error('Revisa tu correo para confirmar la cuenta y luego entra.');
      sessionStorage.setItem('altair-nombre', d.nombre); ir('registro?paso=2');
    });
  };
  FORMS['registro-consultorio'] = function (f, d) {
    return rpc('altair_crear_consultorio', { p_profesional: d.profesional, p_especialidad: d.especialidad, p_credenciales: d.credenciales || null, p_nombre: d.nombre || null, p_telefono: d.telefono || null, p_correo: null, p_direccion: null })
      .then(function () { avisar('Consultorio creado'); ir('dos-pasos'); });
  };

  /* ---------- Invitación de asistente ---------- */
  function pantallaInv(token, tipo) {
    return rpc('altair_ver_invitacion', { p_token: token }).then(function (inv) {
      if (inv.estado !== 'ok' || inv.tipo !== tipo) {
        var t = { usada: 'Esta invitación ya se usó', vencida: 'Esta invitación venció', anulada: 'Esta invitación fue anulada' }[inv.estado] || 'Invitación no válida';
        return { titulo: t, html: suelta(bloqueo(t, 'Las invitaciones sirven una sola vez y vencen a las 48 horas. Pide una nueva al consultorio.')) };
      }
      return inv;
    });
  }
  ruta('invitacion/:token', function (token) {
    return pantallaInv(token, 'asistente').then(function (inv) {
      if (inv.html) return inv;
      return { titulo: 'Invitación', html: suelta('<div class="pag-cab"><div><h1 tabindex="-1">Únete a ' + esc(inv.consultorio) + '</h1><p>Invitación para <b>' + esc(inv.correo) + '</b>. Vence el ' + esc(fecha(inv.vence)) + '.</p></div></div>' +
        '<form class="caja caja-cuerpo rejilla-form" data-form="aceptar-asistente" data-token="' + esc(token) + '" data-correo="' + esc(inv.correo) + '" novalidate>' +
        '<label class="campo"><span>Tu nombre</span><input name="nombre" required autocomplete="name" value="' + esc(inv.nombre || '') + '"></label>' +
        '<label class="campo"><span>Crea tu contraseña</span><input name="clave" type="password" minlength="8" required autocomplete="new-password"><small class="texto-2">Si ya tienes cuenta de Altair con este correo, escribe tu contraseña.</small></label><div data-err></div>' +
        '<button class="btn" type="submit">Aceptar invitación</button></form>' +
        '<p class="texto-2 chico" style="margin-top:14px">Después activarás el segundo paso con una aplicación de verificación.</p>') };
    });
  });
  FORMS['aceptar-asistente'] = function (f, d) {
    var correo = f.dataset.correo;
    return sb.auth.signUp({ email: correo, password: d.clave, options: { data: { app: 'altair', full_name: d.nombre } } }).then(function (r) {
      if (r.error && /already/i.test(r.error.message)) return sb.auth.signInWithPassword({ email: correo, password: d.clave }).then(falla);
      return falla(r);
    }).then(function () { return rpc('altair_aceptar_invitacion', { p_token: f.dataset.token }); }).then(function () { avisar('Invitación aceptada'); ir('dos-pasos'); });
  };

  /* ---------- Activación del portal del paciente ---------- */
  ruta('activar/:token', function (token) {
    return pantallaInv(token, 'paciente').then(function (inv) {
      if (inv.html) return inv;
      return { titulo: 'Activa tu portal', html: suelta('<div class="pag-cab"><div><h1 tabindex="-1">Hola, ' + esc(inv.nombre) + '</h1><p>Activa tu portal en <b>' + esc(inv.consultorio) + '</b>. La invitación sirve una vez y vence el ' + esc(fecha(inv.vence)) + '.</p></div></div>' +
        '<form class="caja caja-cuerpo rejilla-form" data-form="activar-portal" data-token="' + esc(token) + '" data-slug="' + esc(inv.slug) + '" novalidate>' +
        '<div style="display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px"><label class="campo"><span>Tipo</span><select name="tipo">' + ['V', 'E', 'P'].map(function (t) { return '<option' + (t === inv.tipo_doc ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label>' +
        '<label class="campo"><span>Tu cédula</span><input name="cedula" inputmode="numeric" required autocomplete="username"></label></div>' +
        '<label class="campo"><span>Crea tu contraseña</span><input name="clave" type="password" minlength="8" required autocomplete="new-password"></label><div data-err></div>' +
        '<button class="btn" type="submit">Activar mi portal</button></form>' +
        '<p class="texto-2 chico" style="margin-top:14px">Luego entras con tu cédula y esta contraseña. En el portal solo ves lo que tu médico publica para ti.</p>') };
    });
  });
  FORMS['activar-portal'] = function (f, d) {
    var correo = correoPortal(f.dataset.slug, d.tipo, d.cedula);
    return rpc('altair_comprobar_activacion', { p_token: f.dataset.token, p_tipo: d.tipo, p_cedula: d.cedula }).then(function (vale) {
      if (!vale) throw new Error('La cédula no coincide con la invitación.');
      return sb.auth.signUp({ email: correo, password: d.clave, options: { data: { app: 'altair' } } }).then(function (r) {
      if (r.error && /already/i.test(r.error.message)) return sb.auth.signInWithPassword({ email: correo, password: d.clave }).then(falla);
      return falla(r);
    }); }).then(function () { return rpc('altair_activar_portal', { p_token: f.dataset.token, p_tipo: d.tipo, p_cedula: d.cedula }); })
      .then(function () { avisar('Portal activado'); ir('portal'); }, function (e) { return sb.auth.signOut({ scope: 'local' }).then(function () { throw e; }); });
  };

  /* ---------- Portal del paciente ---------- */
  ruta('portal', function () {
    return cargarCuenta().then(function () {
      if (!cuenta) return { ir: 'acceso?tipo=paciente' };
      return rpc('altair_mi_portal').then(function (p) {
        if (!p) return { titulo: 'Portal', html: suelta(bloqueo('Tu portal no está activo', 'El consultorio puede haber retirado el acceso. Pídele una nueva invitación.') + '<div style="text-align:center;margin-top:14px"><button class="btn fantasma" data-a="salir">Cerrar sesión</button></div>') };
        var x = p.paciente, c = p.consultorio;
        return { titulo: 'Mi portal', html: '<main class="publica" id="contenido" style="max-width:760px">' +
          '<div class="pub-top"><a class="marca" href="#/portal">' + logo() + '</a><div class="acc"><button class="chip" data-a="salir">' + ico('salir') + 'Salir</button></div></div>' +
          '<div class="placa ficha-placa"><div class="monograma">' + esc(iniciales(c.profesional)) + '</div><div><span class="grabado">' + esc(c.nombre) + '</span><div class="datos"><span>Hola, ' + esc(x.nombre) + '</span><span>C.I. <b>' + esc(cedulaTxt(x.tipo_doc, x.cedula)) + '</b></span></div></div></div>' +
          '<div class="pila" style="margin-top:20px"><div class="caja"><div class="caja-cab"><h2>Mis documentos</h2></div>' + (p.documentos.length ? '<ul class="lista">' + p.documentos.map(function (d) { return '<li class="item"><span class="t">' + esc(d.titulo) + '</span><span class="s">' + esc(CLASES[d.clase] || 'Documento') + ' · publicado ' + esc(fecha(d.publicado)) + '</span><span class="d">' + (d.ruta ? '<button class="btn chico" data-a="descargar" data-ruta="' + esc(d.ruta) + '" data-nombre="' + esc(d.titulo) + '">' + ico('docs') + 'Descargar</button>' : '') + '</span></li>'; }).join('') + '</ul>' : vacio('docs', 'Aún no hay documentos', 'Cuando tu médico publique un informe o resultado, aparecerá aquí.')) + '</div>' +
          '<div class="caja"><div class="caja-cab"><h2>Mis citas</h2></div>' + (p.citas.length ? '<ul class="lista">' + p.citas.map(function (ci) { return '<li class="item"><span class="t">' + esc(ci.servicio || 'Cita') + '</span><span class="s">' + esc(fecha(ci.inicio)) + '</span><span class="d">' + piloto(ci.estado, ci.estado === 'confirmada' ? 'libre' : '') + '</span></li>'; }).join('') + '</ul>' : vacio('agenda', 'Sin citas enlazadas', 'Puedes reservar desde la página de tu médico.', c.slug ? '<a class="btn sec" href="../demo/#/p/' + esc(c.slug) + '">Ver la página</a>' : '')) + '</div></div>' +
          '<div style="margin-top:20px"><button class="btn sec" data-a="salir" data-salir-portal>' + ico('salir') + 'Cerrar sesión</button></div>' +
          '<p class="texto-2 chico" style="margin-top:32px">© ' + new Date().getFullYear() + ' Altair Health · Diseñado por <a href="https://dgpglobalgroup.com" target="_blank" rel="noopener">DGP Global Group</a></p></main>' };
      });
    });
  });

  /* ---------- Escritorio ---------- */
  ruta('m', function () {
    return personal('escritorio', null, function (m) {
      var c = m.consultorio, cid = m.consultorio_id;
      var pac = (puede('pacientes') || puede('agenda') || puede('clinico')) ? sb.from('altair_pacientes').select('id', { count: 'exact', head: true }).eq('consultorio_id', cid).eq('archivado', false) : Promise.resolve({ count: null });
      var hoy = new Date(); hoy.setHours(0, 0, 0, 0); var man = new Date(hoy.getTime() + 864e5);
      var citas = puede('agenda') ? sb.from('altair_citas').select('id,inicio,estado,nombre,servicio_id').eq('consultorio_id', cid).gte('inicio', hoy.toISOString()).lt('inicio', man.toISOString()).order('inicio') : Promise.resolve({ data: null });
      var borr = esMedico() ? sb.from('altair_consultas').select('id,creada,actualizada,paciente_id,datos').eq('consultorio_id', cid).eq('estado', 'borrador').eq('profesional', cuenta.user_id).order('actualizada', { ascending: false }).limit(10) : Promise.resolve({ data: null });
      var pend = esMedico() ? sb.from('altair_documentos').select('id', { count: 'exact', head: true }).eq('consultorio_id', cid).eq('estado', 'revision') : Promise.resolve({ count: null });
      return Promise.all([pac, citas, borr, pend]).then(function (r) {
        var npac = r[0].count, cs = r[1].data, bs = r[2].data, npend = r[3].count;
        var accesos = [];
        if (esMedico()) accesos.push(['m/consulta/nueva', 'docs', 'Nueva consulta', 'Busca al paciente y documenta la visita']);
        if (esMedico()) accesos.push(['m/documentos', 'docs', 'Documentos pendientes' + (npend ? ' (' + npend + ')' : ''), npend ? 'Resultados que esperan tu revisión' : 'Nada pendiente por revisar']);
        if (puede('pacientes')) accesos.push(['m/pacientes/nuevo', 'nueva', 'Nuevo paciente', 'Ficha con identificación y contacto']);
        if (puede('pacientes') || puede('agenda') || puede('clinico')) accesos.push(['m/pacientes', 'buscar', 'Buscar paciente', 'Por cédula o nombre']);

        return { titulo: 'Escritorio', html: cab('Hola, ' + esc((m.nombre || '').split(' ').slice(0, 2).join(' ')), esc(c.nombre)) +
          '<div class="prioridad">' + accesos.map(function (a) { return '<a class="accion-grande" href="#/' + a[0] + '">' + ico(a[1]) + '<span><b>' + a[2] + '</b><small>' + a[3] + '</small></span></a>'; }).join('') + '</div>' +
          '<div class="cols">' +
          (npac != null ? '<div class="caja caja-cuerpo"><span class="texto-2 chico">Pacientes activos</span><div style="font-size:34px;font-weight:800" class="num" data-contar="' + (npac || 0) + '">' + (npac || 0) + '</div></div>' : '') +
          (cs ? '<div class="caja"><div class="caja-cab"><h2>Citas de hoy</h2></div>' + (cs.length ? '<ul class="lista">' + cs.map(function (x) { return '<li class="item"><span class="t">' + esc(x.nombre) + '</span><span class="s">' + esc(fecha(x.inicio)) + '</span><span class="d">' + piloto(x.estado, x.estado === 'confirmada' ? 'libre' : '') + '</span></li>'; }).join('') + '</ul>' : vacio('agenda', 'Sin citas hoy', 'Las reservas de tu página pública aparecen aquí.')) + '</div>' : '') +
          (bs ? '<div class="caja"><div class="caja-cab"><h2>Consultas sin cerrar</h2></div>' + (bs.length ? '<ul class="lista">' + bs.map(function (b) { return '<li><a class="item apila" href="#/m/consulta/' + b.id + '"><span class="t">' + esc((b.datos && b.datos.motivo) || 'Consulta sin motivo') + '</span><span class="s">Abierta ' + esc(fecha(b.creada)) + '</span><span class="d">' + piloto('Borrador', 'pend') + ico('flecha') + '</span></a></li>'; }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2 chico">Todas tus consultas están cerradas.</div>') + '</div>' : '') +
          '</div>' + '<div style="margin-top:18px">' + nota('', 'Récipes en PDF y la agenda del personal se suman en las próximas etapas. Mientras tanto puedes verlos en el <a href="../demo/">prototipo</a>.') + '</div>',
          after: function () { if (window.Altair.observarContadores) window.Altair.observarContadores(app); } };
      });
    });
  });
  ruta('mas', function () {
    return personal('mas', null, function () {
      var l = [['m/consultorio', 'consultorio', 'Consultorio', esMedico()], ['m/equipo', 'equipo', 'Equipo', esMedico()], ['m/bitacora', 'bitacora', 'Bitácora', esMedico()], ['admin', 'escudo', 'Verificación', cuenta.admin], ['cuenta', 'usuario', 'Mi cuenta', true]].filter(function (x) { return x[3]; });
      return { titulo: 'Más', html: cab('Más') + '<ul class="lista caja">' + l.map(function (x) { return '<li><a class="item" href="#/' + x[0] + '"><span class="t">' + x[2] + '</span><span class="d">' + ico('flecha') + '</span></a></li>'; }).join('') + '</ul>' };
    });
  });

  /* ---------- Pacientes ---------- */
  var COLS = 'id,consultorio_id,tipo_doc,cedula,nombre,apellido,nacimiento,sexo,telefono,correo,archivado,portal,creado';
  var PORTAL = { 'sin acceso': ['Sin portal', ''], invitado: ['Invitado', 'pend'], activo: ['Portal activo', 'libre'], revocado: ['Acceso revocado', 'anul'] };
  ruta('m/pacientes', function (qs) {
    return personal('pacientes', ['pacientes', 'agenda', 'clinico'], function (m) {
      var arch = qs.f === 'archivados', t = (qs.q || '').trim();
      var consulta = sb.from('altair_pacientes').select(COLS).eq('consultorio_id', m.consultorio_id).eq('archivado', arch).order('apellido').limit(100);
      if (t) { var dg = digitos(t); consulta = dg.length >= 3 ? consulta.like('cedula', '%' + dg + '%') : consulta.or('nombre.ilike.%' + t.replace(/[,()%]/g, '') + '%,apellido.ilike.%' + t.replace(/[,()%]/g, '') + '%'); }
      return consulta.then(falla).then(function (lista) {
        return { titulo: 'Pacientes', html: cab('Pacientes', null, puede('pacientes') ? '<a class="btn" href="#/m/pacientes/nuevo">' + ico('nueva') + 'Nuevo paciente</a>' : '') +
          '<form data-form="buscar" class="buscar-grande" role="search">' + ico('buscar') + '<label class="visually-hidden" for="bq">Buscar por cédula o nombre</label><input id="bq" name="q" value="' + esc(t) + '" placeholder="Cédula o nombre" autocomplete="off"><input type="hidden" name="f" value="' + (arch ? 'archivados' : '') + '"></form>' +
          '<div class="chips" style="margin:14px 0"><a class="chip' + (!arch ? ' activo' : '') + '" href="#/m/pacientes">Activos</a><a class="chip' + (arch ? ' activo' : '') + '" href="#/m/pacientes?f=archivados">Archivados</a></div>' +
          '<div class="caja">' + (lista.length ? '<ul class="lista">' + lista.map(function (p) { var e = PORTAL[p.portal] || [p.portal, '']; return '<li><a class="item" href="#/m/paciente/' + p.id + '"><span class="t">' + esc(p.apellido + ', ' + p.nombre) + '</span><span class="s num">C.I. ' + esc(cedulaTxt(p.tipo_doc, p.cedula)) + '</span><span class="d">' + piloto(e[0], e[1]) + ico('flecha') + '</span></a></li>'; }).join('') + '</ul>'
            : vacio('pacientes', t ? 'Sin resultados' : (arch ? 'Sin fichas archivadas' : 'Aún no hay pacientes'), t ? 'Prueba con otra cédula o nombre.' : 'Registra la primera ficha del consultorio.', !t && !arch && puede('pacientes') ? '<a class="btn" href="#/m/pacientes/nuevo">Nuevo paciente</a>' : '')) + '</div>' };
      });
    });
  });
  FORMS['buscar'] = function (f, d) { ir('m/pacientes?q=' + encodeURIComponent(d.q) + (d.f ? '&f=' + d.f : '')); };
  function formPaciente(p, cl, boton) {
    p = p || {}; cl = cl || {};
    return '<form class="caja caja-cuerpo rejilla-form" data-form="paciente" data-id="' + (p.id || '') + '" novalidate>' +
      '<div style="display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px"><label class="campo"><span>Tipo</span><select name="tipo_doc">' + ['V', 'E', 'P'].map(function (t) { return '<option' + (t === p.tipo_doc ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label>' +
      '<label class="campo"><span>Cédula o pasaporte</span><input name="cedula" required inputmode="numeric" value="' + esc(p.cedula || '') + '"></label></div>' +
      '<div class="rejilla-form dos"><label class="campo"><span>Nombre</span><input name="nombre" required value="' + esc(p.nombre || '') + '"></label><label class="campo"><span>Apellido</span><input name="apellido" required value="' + esc(p.apellido || '') + '"></label></div>' +
      '<div class="rejilla-form dos"><label class="campo"><span>Nacimiento</span><input name="nacimiento" type="date" value="' + esc(p.nacimiento || '') + '"></label><label class="campo"><span>Sexo</span><select name="sexo"><option value="">Sin indicar</option>' + ['F', 'M'].map(function (s) { return '<option' + (s === p.sexo ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="rejilla-form dos"><label class="campo"><span>Teléfono</span><input name="telefono" inputmode="tel" value="' + esc(p.telefono || '') + '"></label><label class="campo"><span>Correo</span><input name="correo" type="email" value="' + esc(p.correo || '') + '"></label></div>' +
      (puede('clinico') ? '<label class="campo"><span>Antecedentes</span><textarea name="antecedentes">' + esc(cl.antecedentes || '') + '</textarea></label><label class="campo"><span>Alergias</span><input name="alergias" value="' + esc(cl.alergias || '') + '"></label><label class="campo"><span>Medicamentos habituales</span><input name="medicamentos" value="' + esc(cl.medicamentos || '') + '"></label>'
        : nota('', 'Antecedentes, alergias y medicamentos los registra quien tiene permiso clínico.')) +
      '<div data-err></div><button class="btn" type="submit">' + boton + '</button></form>';
  }
  ruta('m/pacientes/nuevo', function () {
    return personal('pacientes', 'pacientes', function () { return { titulo: 'Nuevo paciente', html: cab('Nuevo paciente', 'La cédula identifica al paciente; el sistema usa además un identificador interno.', null, ['m/pacientes', 'Pacientes']) + formPaciente(null, null, 'Registrar paciente') }; });
  });
  FORMS['paciente'] = function (f, d) {
    var m = miembro(), fila = { tipo_doc: d.tipo_doc, cedula: d.cedula, nombre: d.nombre, apellido: d.apellido, nacimiento: d.nacimiento || null, sexo: d.sexo || null, telefono: d.telefono || null, correo: d.correo || null };
    if (!digitos(d.cedula)) throw new Error('Escribe la cédula con números.');
    if (puede('clinico')) { fila.antecedentes = d.antecedentes || null; fila.alergias = d.alergias || null; fila.medicamentos = d.medicamentos || null; }
    var op = f.dataset.id ? sb.from('altair_pacientes').update(fila).eq('id', f.dataset.id).select('id').single() : sb.from('altair_pacientes').insert(Object.assign({ consultorio_id: m.consultorio_id }, fila)).select('id').single();
    return op.then(falla).then(function (r) { avisar(f.dataset.id ? 'Ficha corregida' : 'Paciente registrado'); ir('m/paciente/' + r.id); });
  };
  function cargarPaciente(id) {
    return sb.from('altair_pacientes').select(COLS).eq('id', id).maybeSingle().then(falla).then(function (p) {
      if (!p) return null; return (puede('clinico') ? rpc('altair_ficha_clinica', { p_id: id }) : Promise.resolve(null)).then(function (cl) { p.clinico = cl; return p; });
    });
  }
  var noEsta = { titulo: 'No encontrado', html: bloqueo('No encontramos este registro en tu consultorio', 'El enlace puede ser de otro consultorio o el registro ya no existe. Cada consultorio solo abre sus propios pacientes.') };
  ruta('m/paciente/:id', function (id, qs) {
    return personal('pacientes', ['pacientes', 'agenda', 'clinico'], function () {
      return Promise.all([cargarPaciente(id), rpc('altair_linea_tiempo', { p_paciente: id }).catch(function () { return null; })]).then(function (r) {
        var p = r[0], lt = r[1];
        if (!p) return noEsta;
        var e = PORTAL[p.portal] || [p.portal, ''], cl = p.clinico;
        var acc = (esMedico() && !p.archivado ? '<a class="btn" href="#/m/consulta/nueva?p=' + p.id + '">' + ico('nueva') + 'Nueva consulta</a>' : '') +
          (puede('cargar') && !p.archivado ? '<a class="btn sec" href="#/m/cargar?p=' + p.id + '">' + ico('archivo') + 'Cargar resultado</a>' : '') +
          (puede('pacientes') ? '<a class="btn sec" href="#/m/paciente/' + p.id + '/editar">' + ico('lapiz') + 'Corregir datos</a>' : '');
        var portal = '<div class="caja"><div class="caja-cab"><div><h2>Portal del paciente</h2><span class="texto-2 chico">Entra con su cédula y una contraseña propia.</span></div>' + piloto(e[0], e[1]) + '</div><div class="caja-cuerpo" style="display:flex;gap:8px;flex-wrap:wrap">' +
          (esMedico() ? (p.archivado ? '<span class="texto-2 chico">Restaura la ficha para gestionar el portal.</span>' :
            '<button class="btn sec chico" data-a="invitar-paciente" data-id="' + p.id + '" data-activo="' + (p.portal === 'activo' ? 1 : '') + '">' + ico('enviar') + (p.portal === 'activo' ? 'Reiniciar acceso' : p.portal === 'invitado' ? 'Nueva invitación' : 'Invitar al portal') + '</button>' +
            (p.portal === 'activo' || p.portal === 'invitado' ? '<button class="btn peligro chico" data-a="revocar-portal" data-id="' + p.id + '">Revocar acceso</button>' : ''))
            : '<span class="texto-2 chico">Solo el médico invita al portal o revoca el acceso.</span>') + '</div></div>';
        return { titulo: p.nombre + ' ' + p.apellido, html: cab(esc(p.nombre + ' ' + p.apellido), '<span class="num">C.I. ' + esc(cedulaTxt(p.tipo_doc, p.cedula)) + '</span>' + (p.archivado ? ' · ' + piloto('Archivada', 'anul') : ''), acc, ['m/pacientes', 'Pacientes']) +
          '<div class="pila"><div class="caja"><div class="caja-cab"><h2>Identificación y contacto</h2></div><dl class="caja-cuerpo" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin:0">' +
          [['Nacimiento', soloFecha(p.nacimiento)], ['Sexo', p.sexo], ['Teléfono', p.telefono], ['Correo', p.correo], ['Registrada', soloFecha(p.creado)]].map(function (x) { return '<div><dt class="texto-2 chico">' + x[0] + '</dt><dd style="margin:2px 0 0;font-weight:600">' + esc(x[1] || '—') + '</dd></div>'; }).join('') + '</dl></div>' +
          (cl ? '<div class="caja"><div class="caja-cab"><h2>Antecedentes</h2><span class="vis">' + ico('candado') + 'Solo personal con permiso clínico</span></div><dl class="caja-cuerpo" style="display:grid;gap:12px;margin:0">' + [['Antecedentes', cl.antecedentes], ['Alergias', cl.alergias], ['Medicamentos habituales', cl.medicamentos]].map(function (x) { return '<div><dt class="texto-2 chico">' + x[0] + '</dt><dd style="margin:2px 0 0">' + esc(x[1] || 'Sin registrar') + '</dd></div>'; }).join('') + '</dl></div>'
            : nota('', 'Los antecedentes son información clínica. Tu perfil no tiene permiso clínico.')) +
          lineaTiempo(p, lt, qs || {}) +
          portal +
          (puede('pacientes') ? '<div>' + (p.archivado ? '<button class="btn sec" data-a="archivar" data-id="' + p.id + '" data-v="">Restaurar ficha</button>' : '<button class="btn fantasma" data-a="archivar" data-id="' + p.id + '" data-v="1">' + ico('archivo') + 'Archivar ficha</button>') + '</div>' : '') + '</div>' };
      });
    });
  });
  ruta('m/paciente/:id/editar', function (id) {
    return personal('pacientes', 'pacientes', function () {
      return cargarPaciente(id).then(function (p) { if (!p) return noEsta; return { titulo: 'Corregir ficha', html: cab('Corregir datos', 'Los cambios quedan en la bitácora.', null, ['m/paciente/' + id, p.nombre + ' ' + p.apellido]) + formPaciente(p, p.clinico, 'Guardar cambios') }; });
    });
  });
  ACC['archivar'] = function (el) {
    var v = !!el.dataset.v;
    dialogo({ titulo: v ? 'Archivar ficha' : 'Restaurar ficha', texto: v ? 'La ficha deja de aparecer en la lista de activos. No se borra nada y se puede restaurar.' : 'La ficha vuelve a la lista de activos.', confirmar: v ? 'Archivar' : 'Restaurar',
      alAceptar: function () { return sb.from('altair_pacientes').update({ archivado: v }).eq('id', el.dataset.id).select('id').single().then(falla).then(function () { avisar(v ? 'Ficha archivada' : 'Ficha restaurada'); render(); }); } });
  };
  function mostrarInvitacion(titulo, url, texto) {
    dialogo({ titulo: titulo, texto: texto, cuerpo: enlaceCopia(url) + nota('', 'Envía el enlace por WhatsApp o correo. Sirve una sola vez y vence en 48 horas.'), confirmar: false, cancelar: 'Listo' });
  }
  ACC['invitar-paciente'] = function (el) {
    var activo = !!el.dataset.activo;
    dialogo({ titulo: activo ? 'Reiniciar acceso al portal' : 'Invitar al portal', texto: activo ? 'Úsalo si el paciente olvidó su contraseña. Confirma su identidad antes: su acceso actual se cierra y crea una contraseña nueva con el enlace.' : 'Se genera un enlace de un solo uso. Anula cualquier invitación anterior.', confirmar: 'Crear enlace',
      alAceptar: function () { return rpc('altair_invitar_paciente', { p_id: el.dataset.id }).then(function (r) { render(); setTimeout(function () { mostrarInvitacion('Enlace de activación', SITIO + '#/activar/' + r.token, 'El paciente crea su contraseña con su cédula.'); }, 50); }); } });
  };
  ACC['revocar-portal'] = function (el) {
    dialogo({ titulo: 'Revocar acceso al portal', texto: 'El paciente ya no podrá entrar y sus sesiones abiertas dejan de funcionar. Queda en la bitácora.', confirmar: 'Revocar', peligro: true,
      alAceptar: function () { return rpc('altair_revocar_portal', { p_id: el.dataset.id }).then(function () { avisar('Acceso al portal revocado'); render(); }); } });
  };


  /* ---------- Historia clínica (Etapa 2) ---------- */
  var CAMPOS = [['motivo', 'Motivo de consulta', 'input'], ['evolucion', 'Enfermedad actual y evolución', 'area'], ['evaluacion', 'Examen físico y evaluación', 'area'], ['diagnostico', 'Diagnóstico (cuando corresponda)', 'input'], ['plan', 'Plan', 'area'], ['indicaciones', 'Indicaciones al paciente', 'area'], ['seguimiento', 'Seguimiento', 'input']];
  var SIGNOS = [['ta', 'Tensión arterial', 'mmHg', 'text'], ['fc', 'Frec. cardíaca', 'lpm', 'decimal'], ['fr', 'Frec. respiratoria', 'rpm', 'decimal'], ['temp', 'Temperatura', '°C', 'decimal'], ['spo2', 'Saturación O₂', '%', 'decimal'], ['peso', 'Peso', 'kg', 'decimal'], ['talla', 'Talla', 'm', 'decimal'], ['imc', 'IMC', 'kg/m²', '']];
  var TIPO_VISITA = { primera: 'Primera consulta', control: 'Control' };
  function num(v) { return parseFloat(String(v || '').replace(',', '.')); }
  function imc(sg) { var p = num(sg && sg.peso), t = num(sg && sg.talla); if (t > 3) t = t / 100; return p && t ? (p / (t * t)).toFixed(1).replace('.', ',') : ''; }
  function lineaTiempo(p, lt, qs) {
    if (!lt) return '';
    var f = qs.f || 'todo', items = [];
    (lt.consultas || []).forEach(function (c) { items.push({ k: 'consulta', fecha: c.creada, tipo: c.tipo, html: '<a class="item apila" href="#/m/consulta/' + c.id + '"><span class="t">' + esc(TIPO_VISITA[c.tipo] || c.tipo) + (c.motivo ? ' · ' + esc(c.motivo) : '') + '</span><span class="s">' + esc(fecha(c.creada)) + (c.profesional ? ' · ' + esc(c.profesional) : '') + (c.diagnostico ? ' · Dx: ' + esc(c.diagnostico) : '') + (c.notas ? ' · ' + c.notas + (c.notas === 1 ? ' nota posterior' : ' notas posteriores') : '') + '</span><span class="d">' + (c.estado === 'borrador' ? piloto('Borrador', 'pend') : piloto('Cerrada', 'info')) + ico('flecha') + '</span></a>' }); });
    (lt.citas || []).forEach(function (c) { items.push({ k: 'cita', fecha: c.inicio, html: '<div class="item apila"><span class="t">Cita · ' + esc(c.servicio || 'Consulta') + '</span><span class="s">' + esc(fecha(c.inicio)) + '</span><span class="d">' + piloto(c.estado, c.estado === 'confirmada' ? 'libre' : c.estado === 'cancelada' || c.estado === 'inasistencia' ? 'anul' : '') + '</span></div>' }); });
    (lt.documentos || []).forEach(function (d) { items.push({ k: 'documento', fecha: d.creado, html: '<div class="item apila"><span class="t">' + esc(d.titulo || d.tipo) + '</span><span class="s">' + esc(fecha(d.creado)) + '</span><span class="d">' + piloto(d.estado, d.estado === 'publicado' ? 'libre' : d.estado === 'revision' ? 'pend' : '') + '</span></div>' }); });
    var desde = qs.desde ? new Date(qs.desde + 'T00:00:00') : null, hasta = qs.hasta ? new Date(qs.hasta + 'T23:59:59') : null;
    var vis = items.filter(function (x) {
      if (f === 'primera' || f === 'control') { if (x.k !== 'consulta' || x.tipo !== f) return false; }
      else if (f !== 'todo' && x.k !== f) return false;
      var d = new Date(x.fecha); if (desde && d < desde) return false; if (hasta && d > hasta) return false; return true;
    }).sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });
    var chips = [['todo', 'Todo'], ['primera', 'Primeras'], ['control', 'Controles'], ['cita', 'Citas']].concat(lt.clinico ? [['documento', 'Documentos']] : []);
    var base = '#/m/paciente/' + p.id + '?';
    return '<div class="caja"><div class="caja-cab"><div><h2>Línea de tiempo</h2><span class="texto-2 chico">' + (lt.clinico ? 'Consultas, citas y documentos, del más reciente al más antiguo.' : 'Citas del paciente. Las consultas requieren permiso clínico.') + '</span></div></div>' +
      '<div class="caja-cuerpo" style="padding-bottom:0"><div class="chips">' + chips.filter(function (c) { return lt.clinico || c[0] === 'todo' || c[0] === 'cita'; }).map(function (c) { return '<a class="chip' + (f === c[0] ? ' activo' : '') + '" href="' + base + 'f=' + c[0] + (qs.desde ? '&desde=' + qs.desde : '') + (qs.hasta ? '&hasta=' + qs.hasta : '') + '">' + c[1] + '</a>'; }).join('') + '</div>' +
      '<form data-form="filtro-fecha" data-p="' + p.id + '" data-f="' + esc(f) + '" class="rejilla-form dos" style="margin-top:12px"><label class="campo"><span>Desde</span><input type="date" name="desde" value="' + esc(qs.desde || '') + '"></label><label class="campo"><span>Hasta</span><input type="date" name="hasta" value="' + esc(qs.hasta || '') + '"></label><button class="btn sec chico" type="submit" style="grid-column:1/-1;justify-self:start">Filtrar por fecha</button></form></div>' +
      (vis.length ? '<ul class="lista" style="margin-top:12px">' + vis.map(function (x) { return '<li>' + x.html + '</li>'; }).join('') + '</ul>' : '<div style="padding:0 18px 18px">' + vacio('reloj', 'Nada en este filtro', esMedico() && !p.archivado ? 'Abre la primera consulta del paciente.' : 'Prueba con otro filtro.') + '</div>') + '</div>';
  }
  FORMS['filtro-fecha'] = function (f, d) { ir('m/paciente/' + f.dataset.p + '?f=' + f.dataset.f + (d.desde ? '&desde=' + d.desde : '') + (d.hasta ? '&hasta=' + d.hasta : '')); };

  ruta('m/consulta/nueva', function (qs) {
    return personal('pacientes', 'medico', function (m) {
      if (!qs.p) return { titulo: 'Nueva consulta', html: cab('Nueva consulta', 'Busca al paciente por cédula o nombre.', null, ['m', 'Escritorio']) +
        '<form data-form="buscar-consulta" class="buscar-grande" role="search">' + ico('buscar') + '<label class="visually-hidden" for="bc">Cédula o nombre</label><input id="bc" name="q" value="' + esc(qs.q || '') + '" placeholder="Cédula o nombre" autocomplete="off"></form>' +
        '<div id="res-consulta" style="margin-top:14px"></div>', after: function () { if (qs.q) buscarParaConsulta(qs.q); q('#bc').focus(); } };
      return sb.from('altair_consultas').select('id', { count: 'exact', head: true }).eq('paciente_id', qs.p).then(function (r) {
        return sb.from('altair_consultas').insert({ consultorio_id: m.consultorio_id, paciente_id: qs.p, tipo: r.count ? 'control' : 'primera', datos: { signos: {} } }).select('id').single().then(falla);
      }).then(function (co) { location.replace('#/m/consulta/' + co.id); return { titulo: 'Abriendo consulta', html: esqueleto(4) }; });
    });
  });
  function buscarParaConsulta(t) {
    var cont = q('#res-consulta'); if (!cont) return;
    var dg = digitos(t), c = sb.from('altair_pacientes').select('id,tipo_doc,cedula,nombre,apellido').eq('consultorio_id', miembro().consultorio_id).eq('archivado', false).limit(20);
    c = dg.length >= 3 ? c.like('cedula', '%' + dg + '%') : c.or('nombre.ilike.%' + t.replace(/[,()%]/g, '') + '%,apellido.ilike.%' + t.replace(/[,()%]/g, '') + '%');
    c.then(falla).then(function (l) {
      cont.innerHTML = '<div class="caja">' + (l.length ? '<ul class="lista">' + l.map(function (p) { return '<li><a class="item" href="#/m/consulta/nueva?p=' + p.id + '"><span class="t">' + esc(p.apellido + ', ' + p.nombre) + '</span><span class="s num">C.I. ' + esc(cedulaTxt(p.tipo_doc, p.cedula)) + '</span><span class="d">' + ico('flecha') + '</span></a></li>'; }).join('') + '</ul>'
        : vacio('pacientes', 'Sin resultados', 'Registra al paciente primero.', '<a class="btn sec chico" href="#/m/pacientes/nuevo">Nuevo paciente</a>')) + '</div>';
    });
  }
  FORMS['buscar-consulta'] = function (f, d) { history.replaceState(null, '', '#/m/consulta/nueva?q=' + encodeURIComponent(d.q)); buscarParaConsulta(d.q); };

  var consultaAbierta = null, tGuardar = null, guardando = Promise.resolve();
  ruta('m/consulta/:id', function (id) {
    return personal('pacientes', 'clinico', function () {
      return sb.from('altair_consultas').select('*').eq('id', id).maybeSingle().then(falla).then(function (co) {
        if (!co) return noEsta;
        return Promise.all([cargarPaciente(co.paciente_id), rpc('altair_linea_tiempo', { p_paciente: co.paciente_id }).catch(function () { return null; })]).then(function (r) {
          var p = r[0], lt = r[1] || {}; if (!p) return noEsta;
          co.datos = co.datos || {}; co.datos.signos = co.datos.signos || {};
          consultaAbierta = co;
          var editable = co.estado === 'borrador' && esMedico() && co.profesional === cuenta.user_id, D = co.datos;
          var campo = function (k) {
            var c = CAMPOS.filter(function (x) { return x[0] === k; })[0];
            if (!editable) return '<div><b style="display:block;font-size:12.5px;color:var(--tx3);text-transform:uppercase;letter-spacing:.06em;margin-bottom:2px">' + c[1] + '</b><p style="margin:0;white-space:pre-wrap">' + (esc(D[k]) || '<span class="texto-2">Sin registrar</span>') + '</p></div>';
            return '<label class="campo"><span>' + c[1] + '</span>' + (c[2] === 'area' ? '<textarea data-auto="' + k + '">' + esc(D[k] || '') + '</textarea>' : '<input data-auto="' + k + '" value="' + esc(D[k] || '') + '"' + (k === 'motivo' ? ' required' : '') + '>') + '</label>';
          };
          var signos = '<div class="signos">' + SIGNOS.map(function (sg) {
            var v = sg[0] === 'imc' ? imc(D.signos) : D.signos[sg[0]];
            if (!editable || sg[0] === 'imc') return '<div class="campo"><span>' + sg[1] + '</span><div class="entrada num" style="display:flex;align-items:center;background:#f5f7f9"' + (sg[0] === 'imc' ? ' data-imc' : '') + '>' + (esc(v) || '–') + ' <small style="margin-left:4px">' + sg[2] + '</small></div></div>';
            return '<label class="campo"><span>' + sg[1] + '</span><input data-auto="signos.' + sg[0] + '" value="' + esc(v || '') + '" inputmode="' + sg[3] + '" placeholder="' + sg[2] + '"></label>';
          }).join('') + '</div>';
          var estado = co.estado === 'cerrada' ? piloto('Cerrada ' + fecha(co.cerrada), 'info') : '<span class="piloto pend" id="estado-guardado" role="status">Borrador guardado · ' + esc(fecha(co.actualizada)) + '</span>';
          var cl = p.clinico || {};
          var docs = (lt.documentos || []).filter(function (d) { return d.consulta_id === co.id; });
          var notas = co.notas || [];
          var html = '<a class="volver" href="#/m/paciente/' + p.id + '">' + ico('atras') + esc(p.nombre + ' ' + p.apellido) + '</a>' +
            cab(esc(TIPO_VISITA[co.tipo] || 'Consulta') + ' · ' + esc(p.nombre + ' ' + p.apellido), '<span class="num">C.I. ' + esc(cedulaTxt(p.tipo_doc, p.cedula)) + ' · ' + esc(fecha(co.creada)) + '</span>', estado) +
            ((cl.alergias || cl.antecedentes || cl.medicamentos) ? '<div style="margin-bottom:16px">' + nota('pend', (cl.alergias ? '<b>Alergias:</b> ' + esc(cl.alergias) + '. ' : '') + (cl.antecedentes ? '<b>Antecedentes:</b> ' + esc(cl.antecedentes) + '. ' : '') + (cl.medicamentos ? '<b>Medicamentos:</b> ' + esc(cl.medicamentos) + '.' : '')) + '</div>' : '') +
            (editable ? '<div class="caja caja-cuerpo" style="margin-bottom:16px"><div class="rejilla-form dos"><label class="campo"><span>Tipo de visita</span><select data-auto="tipo"><option value="primera"' + (co.tipo === 'primera' ? ' selected' : '') + '>Primera consulta</option><option value="control"' + (co.tipo === 'control' ? ' selected' : '') + '>Control</option></select></label>' + campo('motivo') + '</div></div>' : '') +
            '<div class="cols"><div class="pila">' +
            '<div class="caja"><div class="caja-cab"><h2>Signos vitales</h2></div><div class="caja-cuerpo">' + signos + '</div></div>' +
            '<div class="caja"><div class="caja-cab"><h2>Historia de la visita</h2><span class="vis">' + ico('candado') + 'Solo personal</span></div><div class="caja-cuerpo pila">' + (editable ? '' : campo('motivo')) + ['evolucion', 'evaluacion', 'diagnostico', 'plan', 'indicaciones', 'seguimiento'].map(campo).join('') + '</div></div>' +
            (co.estado === 'cerrada' ? '<div class="caja"><div class="caja-cab"><h2>Notas posteriores</h2></div>' + (notas.length ? '<ul class="lista">' + notas.map(function (n) { return '<li class="item apila"><span class="t" style="font-weight:500;white-space:pre-wrap">' + esc(n.texto) + '</span><span class="s">' + esc(n.autor) + ' · ' + esc(fecha(n.fecha)) + '</span></li>'; }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2 chico">Sin notas. La consulta original se conserva tal cual.</div>') +
              (esMedico() ? '<form class="caja-cuerpo rejilla-form" data-form="nota" data-id="' + co.id + '" novalidate><label class="campo"><span>Agregar nota posterior</span><textarea name="texto" required placeholder="Queda con tu nombre y la fecha. La consulta original no cambia."></textarea></label><div data-err></div><button class="btn sec" type="submit">Guardar nota</button></form>' : '') + '</div>' : '') +
            '</div><div class="pila">' +
            (editable ? '<div class="caja caja-cuerpo pila"><p class="sin-margen texto-2 chico">El borrador se guarda solo mientras escribes, en el servidor. Puedes recargar la página o cambiar de equipo: no se pierde.</p><button class="btn" type="button" data-a="cerrar-consulta" data-id="' + co.id + '">' + ico('candado') + 'Cerrar consulta</button><p class="sin-margen texto-2 chico">Al cerrarla ya no se edita. Las correcciones se agregan como notas posteriores con tu nombre y la fecha.</p></div>'
              : co.estado === 'borrador' ? '<div class="caja caja-cuerpo">' + nota('', 'Borrador del médico tratante. Solo él puede editarlo y cerrarlo.') + '</div>' : '') +
            '<div class="caja"><div class="caja-cab"><h2>Documentos de esta visita</h2></div>' + (docs.length ? '<ul class="lista">' + docs.map(function (d) { return '<li class="item apila"><span class="t">' + esc(d.titulo) + '</span><span class="d">' + piloto(d.estado) + '</span></li>'; }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2 chico">Récipes, órdenes y resultados vinculados a esta visita aparecerán aquí (Etapas 3 y 4).</div>') + '</div>' +
            '</div></div>';
          return { titulo: 'Consulta', html: html };
        });
      });
    });
  });
  function guardarBorrador() {
    var co = consultaAbierta; if (!co) return guardando;
    var cambio = { datos: co.datos, tipo: co.tipo };
    guardando = guardando.catch(function () {}).then(function () { return sb.from('altair_consultas').update(cambio).eq('id', co.id).select('actualizada').single().then(falla); }).then(function (r) {
      var e = document.getElementById('estado-guardado'); if (e) e.textContent = 'Borrador guardado · ' + fecha(r.actualizada);
    }, function (err) { var e = document.getElementById('estado-guardado'); if (e) { e.textContent = 'No se pudo guardar: ' + msg(err); e.className = 'piloto anul'; } throw err; });
    return guardando;
  }
  document.addEventListener('input', function (ev) {
    var el = ev.target, k = el.dataset && el.dataset.auto; if (!k || !consultaAbierta || location.hash.indexOf('#/m/consulta/' + consultaAbierta.id) !== 0) return;
    var co = consultaAbierta;
    if (k.indexOf('signos.') === 0) { co.datos.signos[k.slice(7)] = el.value; var im = q('[data-imc]'); if (im) im.innerHTML = (imc(co.datos.signos) || '–') + ' <small style="margin-left:4px">kg/m²</small>'; }
    else if (k === 'tipo') co.tipo = el.value; else co.datos[k] = el.value;
    var e = document.getElementById('estado-guardado'); if (e) { e.textContent = 'Guardando…'; e.className = 'piloto pend'; }
    clearTimeout(tGuardar); tGuardar = setTimeout(guardarBorrador, 700);
  });
  document.addEventListener('change', function (ev) { if (ev.target.dataset && ev.target.dataset.auto === 'tipo') ev.target.dispatchEvent(new Event('input', { bubbles: true })); });
  window.addEventListener('beforeunload', function (ev) { if (tGuardar && document.getElementById('estado-guardado') && /Guardando/.test(document.getElementById('estado-guardado').textContent)) { guardarBorrador(); ev.preventDefault(); ev.returnValue = ''; } });
  ACC['cerrar-consulta'] = function (el) {
    clearTimeout(tGuardar);
    guardarBorrador().then(function () {
      dialogo({ titulo: 'Cerrar la consulta', texto: 'Después ya no se puede editar. Si necesitas corregir algo, agregarás una nota posterior con tu nombre y la fecha.', confirmar: 'Cerrar consulta',
        alAceptar: function () { return rpc('altair_cerrar_consulta', { p_id: el.dataset.id }).then(function () { avisar('Consulta cerrada'); render(); }); } });
    }, function (e) { avisar(msg(e)); });
  };
  FORMS['nota'] = function (f, d) { return rpc('altair_nota_consulta', { p_id: f.dataset.id, p_texto: d.texto }).then(function () { avisar('Nota agregada. La consulta original no cambió.'); render(); }); };


  /* ---------- Archivos y publicación (Etapa 3) ---------- */
  var CLASES = { laboratorio: 'Laboratorio', 'informe-radiologico': 'Informe radiológico', 'imagen-referencia': 'Imagen de referencia', otro: 'Otro' };
  var EST_DOC = { revision: ['Espera aprobación', 'pend'], listo: ['Listo', 'libre'], publicado: ['Publicado', 'libre'], retirado: ['Retirado del portal', 'anul'], anulado: ['Descartado', 'anul'], borrador: ['Borrador', ''], sustituido: ['Sustituido', 'anul'] };
  function pilotoDoc(e) { var x = EST_DOC[e] || [e, '']; return piloto(x[0], x[1]); }
  var LIMITE_MB = 10;
  /* Revisa los primeros bytes: el contenido debe ser de verdad PDF, JPG o PNG */
  function tipoReal(file) {
    return file.slice(0, 8).arrayBuffer().then(function (b) {
      var u = new Uint8Array(b);
      if (u[0] === 0x25 && u[1] === 0x50 && u[2] === 0x44 && u[3] === 0x46) return ['application/pdf', 'pdf'];
      if (u[0] === 0x89 && u[1] === 0x50 && u[2] === 0x4E && u[3] === 0x47) return ['image/png', 'png'];
      if (u[0] === 0xFF && u[1] === 0xD8 && u[2] === 0xFF) return ['image/jpeg', 'jpg'];
      return null;
    });
  }
  function uuid() { return (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); })); }
  ruta('m/cargar', function (qs) {
    return personal('documentos', 'cargar', function (m) {
      if (!qs.p) return { ir: 'm/pacientes' };
      return Promise.all([cargarPaciente(qs.p), rpc('altair_linea_tiempo', { p_paciente: qs.p }).catch(function () { return null; })]).then(function (r) {
        var p = r[0], lt = r[1] || {}; if (!p) return noEsta;
        var visitas = (lt.consultas || []);
        return { titulo: 'Cargar resultado', html: cab('Cargar resultado', 'Para ' + esc(p.nombre + ' ' + p.apellido) + ' · C.I. ' + esc(cedulaTxt(p.tipo_doc, p.cedula)) + '. Queda en espera hasta que el médico lo revise y lo publique.', null, ['m/paciente/' + p.id, p.nombre + ' ' + p.apellido]) +
          '<form class="caja caja-cuerpo rejilla-form" data-form="cargar" data-p="' + p.id + '" novalidate>' +
          '<label class="campo"><span>Archivo (PDF, JPG o PNG, hasta ' + LIMITE_MB + ' MB)</span><input type="file" name="archivo" accept="application/pdf,image/jpeg,image/png" required></label>' +
          '<label class="campo"><span>Título</span><input name="titulo" required placeholder="Hematología completa"></label>' +
          '<div class="rejilla-form dos"><label class="campo"><span>Tipo</span><select name="clase">' + Object.keys(CLASES).map(function (k) { return '<option value="' + k + '">' + CLASES[k] + '</option>'; }).join('') + '</select></label>' +
          '<label class="campo"><span>Fecha del examen</span><input type="date" name="fecha_examen"></label></div>' +
          '<label class="campo"><span>Origen</span><input name="origen" placeholder="Laboratorio, centro de imágenes…"></label>' +
          (visitas.length ? '<label class="campo"><span>Visita vinculada (opcional)</span><select name="consulta"><option value="">Sin vincular</option>' + visitas.map(function (v) { return '<option value="' + v.id + '">' + esc((TIPO_VISITA[v.tipo] || 'Consulta') + ' · ' + fecha(v.creada) + (v.motivo ? ' · ' + v.motivo : '')) + '</option>'; }).join('') + '</select></label>' : '') +
          nota('', 'El informe radiológico es el texto del especialista; la imagen de referencia es la foto o captura del estudio. El visor DICOM llegará más adelante.') +
          '<div data-err></div><button class="btn" type="submit">' + ico('archivo') + 'Subir para revisión</button></form>' };
      });
    });
  });
  FORMS['cargar'] = function (f, d) {
    var file = f.archivo.files[0], m = miembro();
    if (!file) throw new Error('Elige el archivo.');
    if (file.size > LIMITE_MB * 1048576) throw new Error('El archivo pasa de ' + LIMITE_MB + ' MB.');
    return tipoReal(file).then(function (t) {
      if (!t) throw new Error('El archivo no es un PDF, JPG o PNG válido.');
      var ruta = m.consultorio_id + '/' + f.dataset.p + '/' + uuid() + '.' + t[1];
      return sb.storage.from('altair-archivos').upload(ruta, file, { contentType: t[0], upsert: false }).then(falla).then(function () {
        return rpc('altair_registrar_archivo', { p_ruta: ruta, p_titulo: d.titulo, p_clase: d.clase, p_fecha_examen: d.fecha_examen || null, p_origen: d.origen || null, p_consulta: d.consulta || null });
      });
    }).then(function (id) { avisar('Archivo cargado. Espera la aprobación del médico.'); ir('m/documento/' + id); });
  };

  ruta('m/documentos', function (qs) {
    return personal('documentos', ['clinico', 'cargar'], function (m) {
      var f = qs.f || 'revision';
      return rpc('altair_documentos_consultorio', { c: m.consultorio_id, p_estado: f === 'todos' ? null : f }).then(function (l) {
        var chips = [['revision', 'Pendientes'], ['publicado', 'Publicados'], ['retirado', 'Retirados'], ['todos', 'Todos']];
        return { titulo: 'Documentos', html: cab('Documentos', esMedico() ? 'Revisa lo que cargó tu equipo, confirma el destinatario y publícalo en el portal.' : 'Lo que cargaste para revisión del médico.') +
          '<div class="chips" style="margin-bottom:14px">' + chips.map(function (c) { return '<a class="chip' + (f === c[0] ? ' activo' : '') + '" href="#/m/documentos?f=' + c[0] + '">' + c[1] + '</a>'; }).join('') + '</div>' +
          '<div class="caja">' + ((l || []).length ? '<ul class="lista">' + l.map(function (d) { return '<li><a class="item apila" href="#/m/documento/' + d.id + '"><span class="t">' + esc(d.titulo) + '</span><span class="s">' + esc(d.paciente.nombre) + ' · C.I. ' + esc(d.paciente.cedula) + ' · ' + esc(CLASES[d.archivo && d.archivo.clase] || d.tipo) + ' · ' + esc(fecha(d.creado)) + (d.autor ? ' · ' + esc(d.autor) : '') + '</span><span class="d">' + pilotoDoc(d.estado) + ico('flecha') + '</span></a></li>'; }).join('') + '</ul>'
            : vacio('docs', f === 'revision' ? 'Nada pendiente' : 'Sin documentos', f === 'revision' ? 'Cuando tu equipo cargue un resultado, aparecerá aquí para tu revisión.' : 'Prueba con otro filtro.')) + '</div>' };
      });
    });
  });

  ruta('m/documento/:id', function (id) {
    return personal('documentos', ['clinico', 'cargar'], function () {
      return sb.from('altair_documentos').select('*').eq('id', id).maybeSingle().then(falla).then(function (d) {
        if (!d) return noEsta;
        return cargarPaciente(d.paciente_id).then(function (p) {
          if (!p) return noEsta;
          var a = d.archivo || {};
          var acc = '';
          if (esMedico() && (d.estado === 'revision' || d.estado === 'listo')) acc = '<button class="btn libre" data-a="publicar-doc" data-id="' + d.id + '" data-p="' + p.id + '" data-nombre="' + esc(p.nombre + ' ' + p.apellido) + '" data-ci="' + esc(cedulaTxt(p.tipo_doc, p.cedula)) + '">' + ico('enviar') + 'Publicar al paciente</button><button class="btn sec" data-a="descartar-doc" data-id="' + d.id + '">Descartar</button>';
          if (esMedico() && d.estado === 'publicado') acc = '<button class="btn peligro" data-a="retirar-doc" data-id="' + d.id + '">Retirar del portal</button>';
          var vis = d.estado === 'publicado' ? '<span class="vis paciente">' + ico('usuario') + 'Visible para el paciente</span>' : '<span class="vis">' + ico('candado') + 'Solo personal</span>';
          return { titulo: d.titulo, html: cab(esc(d.titulo), esc(p.nombre + ' ' + p.apellido) + ' · C.I. ' + esc(cedulaTxt(p.tipo_doc, p.cedula)), pilotoDoc(d.estado), ['m/documentos', 'Documentos']) +
            '<div class="cols"><div class="pila">' +
            '<div class="caja"><div class="caja-cab"><h2>Archivo</h2>' + vis + '</div><div class="caja-cuerpo" id="vista-archivo">' + (a.ruta ? '<p class="texto-2 chico" style="margin:0">Cargando vista previa…</p>' : '<p class="texto-2" style="margin:0">Sin archivo.</p>') + '</div></div>' +
            (d.motivo ? nota(d.estado === 'retirado' ? 'anul' : '', '<b>Motivo:</b> ' + esc(d.motivo)) : '') +
            '</div><div class="pila"><div class="caja"><div class="caja-cab"><h2>Datos</h2></div><dl class="caja-cuerpo" style="display:grid;gap:10px;margin:0">' +
            [['Tipo', CLASES[a.clase] || d.tipo], ['Fecha del examen', soloFecha(a.fecha_examen)], ['Origen', a.origen], ['Formato', a.mime === 'application/pdf' ? 'PDF' : a.mime === 'image/png' ? 'PNG' : a.mime === 'image/jpeg' ? 'JPG' : a.mime], ['Tamaño', a.tamano ? (a.tamano / 1048576).toFixed(2).replace('.', ',') + ' MB' : ''], ['Cargado', fecha(d.creado)], ['Publicado', fecha(d.publicado)]].filter(function (x) { return x[1]; }).map(function (x) { return '<div><dt class="texto-2 chico">' + x[0] + '</dt><dd style="margin:2px 0 0;font-weight:600">' + esc(x[1]) + '</dd></div>'; }).join('') +
            (d.consulta_id ? '<div><dt class="texto-2 chico">Visita</dt><dd style="margin:2px 0 0"><a href="#/m/consulta/' + d.consulta_id + '">Abrir la consulta</a></dd></div>' : '') + '</dl></div>' +
            (acc ? '<div class="caja caja-cuerpo" style="display:grid;gap:8px">' + acc + '</div>' : (!esMedico() && d.estado === 'revision' ? nota('pend', 'Espera la aprobación del médico. Tú no puedes publicarlo.') : '')) +
            '</div></div>',
            after: function () {
              if (!a.ruta) return;
              sb.storage.from('altair-archivos').createSignedUrl(a.ruta, 300).then(falla).then(function (u) {
                var v = document.getElementById('vista-archivo'); if (!v) return;
                v.innerHTML = (/^image\//.test(a.mime) ? '<img src="' + esc(u.signedUrl) + '" alt="' + esc(d.titulo) + '" style="width:100%;border-radius:8px;border:1px solid var(--linea)">' : '<iframe src="' + esc(u.signedUrl) + '" title="' + esc(d.titulo) + '" style="width:100%;height:520px;border:1px solid var(--linea);border-radius:8px"></iframe>') +
                  '<p style="margin:10px 0 0"><a href="' + esc(u.signedUrl) + '" target="_blank" rel="noopener">Abrir en otra pestaña</a> <span class="texto-2 chico">· el enlace vence en 5 minutos</span></p>';
              }, function (e) { var v = document.getElementById('vista-archivo'); if (v) v.innerHTML = error(e); });
            } };
        });
      });
    });
  });
  ACC['publicar-doc'] = function (el) {
    dialogo({ titulo: 'Publicar al paciente', texto: 'Confirma el destinatario. Al publicar, el documento aparece en su portal y lo puede descargar.',
      cuerpo: '<div class="placa ficha-placa" style="padding:14px"><div><span class="grabado">' + esc(el.dataset.nombre) + '</span><div class="texto-2 chico">C.I. ' + esc(el.dataset.ci) + '</div></div></div>' +
        '<label class="check"><input type="checkbox" name="ok" required> Confirmo que este documento es de ' + esc(el.dataset.nombre) + '.</label>',
      confirmar: 'Publicar', alAceptar: function () { return rpc('altair_publicar_documento', { p_id: el.dataset.id, p_paciente: el.dataset.p }).then(function () { avisar('Publicado en el portal del paciente'); render(); }); } });
  };
  ACC['retirar-doc'] = function (el) {
    dialogo({ titulo: 'Retirar del portal', texto: 'El paciente deja de verlo y de descargarlo. Queda registrado como incidente en la bitácora.', peligro: true, confirmar: 'Retirar',
      cuerpo: '<label class="campo"><span>Motivo</span><textarea name="motivo" required placeholder="Se publicó a otro paciente por error…"></textarea></label>',
      alAceptar: function (d) { return rpc('altair_retirar_documento', { p_id: el.dataset.id, p_motivo: d.motivo }).then(function () { avisar('Retirado del portal'); render(); }); } });
  };
  ACC['descartar-doc'] = function (el) {
    dialogo({ titulo: 'Descartar archivo', texto: 'No se publica. Queda en el historial como descartado.', confirmar: 'Descartar',
      cuerpo: '<label class="campo"><span>Motivo (opcional)</span><input name="motivo"></label>',
      alAceptar: function (d) { return rpc('altair_descartar_documento', { p_id: el.dataset.id, p_motivo: d.motivo || null }).then(function () { avisar('Archivo descartado'); ir('m/documentos'); }); } });
  };
  ACC['descargar'] = function (el) {
    el.disabled = true;
    sb.storage.from('altair-archivos').createSignedUrl(el.dataset.ruta, 60, { download: el.dataset.nombre }).then(falla).then(function (u) {
      el.disabled = false; var a = document.createElement('a'); a.href = u.signedUrl; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    }, function (e) { el.disabled = false; avisar('No se pudo descargar: ' + msg(e)); });
  };

  /* ---------- Consultorio ---------- */
  ruta('m/consultorio', function () {
    return personal('consultorio', 'medico', function (m) {
      return sb.from('altair_consultorios').select('*').eq('id', m.consultorio_id).single().then(falla).then(function (c) {
        var campo = function (n, t, extra) { return '<label class="campo"><span>' + t + '</span><input name="' + n + '" value="' + esc(c[n] || '') + '"' + (extra || '') + '></label>'; };
        return { titulo: 'Consultorio', html: cab('Datos del consultorio', 'Alimentan el membrete de tus documentos y tu página pública.') +
          '<form class="caja caja-cuerpo rejilla-form" data-form="consultorio" novalidate>' + campo('profesional', 'Nombre profesional', ' required') + campo('especialidad', 'Especialidad', ' required') + campo('credenciales', 'Credenciales (M.P.P.S., C.M.)') +
          campo('nombre', 'Nombre del consultorio', ' required') + campo('direccion', 'Dirección') + '<div class="rejilla-form dos">' + campo('piso', 'Piso') + campo('numero', 'Número') + '</div>' +
          '<div class="rejilla-form dos">' + campo('telefono', 'Teléfono', ' inputmode="tel"') + campo('correo', 'Correo', ' type="email"') + '</div>' + campo('logo', 'Logo (enlace a la imagen)', ' type="url" placeholder="https://"') +
          '<label class="campo"><span>Descripción</span><textarea name="descripcion">' + esc(c.descripcion || '') + '</textarea></label><div data-err></div><button class="btn" type="submit">Guardar</button></form>' +
          '<p class="texto-2 chico" style="margin-top:12px">Dirección de tu página: <b>' + esc(c.slug) + '</b> · Verificación: <b>' + esc(c.verificacion) + '</b></p>' };
      });
    });
  });
  FORMS['consultorio'] = function (f, d) { return rpc('altair_editar_consultorio', { c: miembro().consultorio_id, d: d }).then(function () { avisar('Datos guardados'); render(); }); };

  /* ---------- Equipo ---------- */
  var PERMISOS = [['agenda', 'Agenda', 'Ver y manejar citas', 'adm'], ['pacientes', 'Pacientes', 'Registrar, corregir y archivar fichas', 'adm'], ['cargar', 'Cargar archivos', 'Subir resultados para revisión', 'adm'], ['preparar', 'Preparar borradores', 'Dejar documentos listos para aprobar', 'adm'], ['clinico', 'Leer historia clínica', 'Antecedentes, consultas y documentos', 'clin']];
  ruta('m/equipo', function () {
    return personal('equipo', 'medico', function (m) {
      return rpc('altair_equipo', { c: m.consultorio_id }).then(function (eq) {
        var asis = eq.miembros.filter(function (x) { return x.rol === 'asistente' && x.activo; }).length, pend = eq.invitaciones.filter(function (i) { return i.estado === 'ok'; }).length;
        var lleno = asis + pend >= (eq.limite || 0);
        return { titulo: 'Equipo', html: cab('Equipo', 'Cada persona entra con su propia cuenta y segundo paso. Los cambios de permisos aplican de inmediato, también en sesiones abiertas.', '<button class="btn" data-a="invitar-asistente"' + (lleno ? ' disabled' : '') + '>' + ico('enviar') + 'Invitar asistente</button>') +
          '<p class="texto-2 chico" style="margin:-10px 0 16px">Tu plan incluye ' + (eq.limite || 0) + ' asistentes · en uso: ' + asis + (pend ? ' · invitaciones pendientes: ' + pend : '') + '.</p>' +
          '<div class="pila">' + eq.miembros.map(function (u) {
            var c = '<div class="caja-cab"><div><h2>' + esc(u.nombre || u.correo) + '</h2><span class="texto-2 chico">' + esc(u.correo || '') + ' · ' + (u.rol === 'medico' ? 'Médico' : 'Asistente') + ' · dos pasos ' + (u.dos_pasos ? 'activos' : 'pendientes') + ' · sesiones abiertas: ' + u.sesiones + '</span></div>' + (u.activo ? piloto('Activo', 'libre') : piloto('Sin acceso', 'anul')) + '</div>';
            if (u.rol === 'medico') return '<div class="caja">' + c + '<div class="caja-cuerpo texto-2 chico">Todos los permisos. Solo el médico invita, gestiona el equipo y el portal de pacientes.</div></div>';
            return '<form class="caja" data-form="permisos" data-user="' + u.user_id + '">' + c + '<div class="caja-cuerpo" style="padding-bottom:0"><b class="chico" style="text-transform:uppercase;letter-spacing:.06em;color:var(--tx3)">Permisos administrativos</b></div>' +
              PERMISOS.filter(function (x) { return x[3] === 'adm'; }).map(function (x) { return interruptor(x[0], x[1], x[2], u.permisos[x[0]], !u.activo); }).join('') +
              '<div class="caja-cuerpo" style="padding-bottom:0;border-top:1px solid var(--linea-2)"><b class="chico" style="text-transform:uppercase;letter-spacing:.06em;color:var(--tx3)">Permiso clínico</b></div>' +
              PERMISOS.filter(function (x) { return x[3] === 'clin'; }).map(function (x) { return interruptor(x[0], x[1], x[2], u.permisos[x[0]], !u.activo); }).join('') +
              '<div class="caja-cuerpo" style="border-top:1px solid var(--linea-2);display:flex;gap:8px;flex-wrap:wrap">' + (u.activo ? '<button class="btn sec chico" type="button" data-a="cerrar-sesiones" data-user="' + u.user_id + '" data-nombre="' + esc(u.nombre) + '">Cerrar sesiones abiertas</button><button class="btn peligro chico" type="button" data-a="acceso-miembro" data-user="' + u.user_id + '" data-nombre="' + esc(u.nombre) + '" data-v="">Revocar acceso</button>' : '<button class="btn sec chico" type="button" data-a="acceso-miembro" data-user="' + u.user_id + '" data-nombre="' + esc(u.nombre) + '" data-v="1">Restaurar acceso</button>') + '</div></form>';
          }).join('') +
          '<div class="caja"><div class="caja-cab"><h2>Invitaciones</h2></div>' + (eq.invitaciones.length ? '<ul class="lista">' + eq.invitaciones.map(function (i) {
            var est = { ok: ['Pendiente', 'pend'], usada: ['Usada', ''], vencida: ['Vencida', 'anul'], anulada: ['Anulada', 'anul'] }[i.estado];
            return '<li class="item apila"><span class="t">' + esc(i.correo) + '</span><span class="s">Vence ' + esc(fecha(i.vence)) + ' · un solo uso</span><span class="d">' + piloto(est[0], est[1]) + (i.estado === 'ok' ? '<button class="btn chico fantasma" data-a="anular-inv" data-id="' + i.id + '">Anular</button>' : '') + '</span></li>'; }).join('') + '</ul>' : vacio('enviar', 'Sin invitaciones', 'Invita a tu asistente con su correo.')) + '</div></div>' };
      });
    });
  });
  var colaPermisos = Promise.resolve();
  document.addEventListener('change', function (ev) {
    var f = ev.target.form; if (!f || f.dataset.form !== 'permisos') return;
    var p = {}; PERMISOS.forEach(function (x) { p[x[0]] = !!f[x[0]].checked; });
    var nombre = PERMISOS.filter(function (x) { return x[0] === ev.target.name; })[0][1];
    /* En fila: si se tocan dos interruptores seguidos, el último estado es el que queda. */
    colaPermisos = colaPermisos.catch(function () {}).then(function () { return rpc('altair_cambiar_permisos', { c: miembro().consultorio_id, p_user: f.dataset.user, p_permisos: p }); }).then(function () { avisar((ev.target.checked ? 'Permiso otorgado: ' : 'Permiso retirado: ') + nombre); }, function (e) { ev.target.checked = !ev.target.checked; avisar(msg(e)); });
  });
  ACC['invitar-asistente'] = function () {
    dialogo({ titulo: 'Invitar asistente', texto: 'Se genera un enlace de un solo uso que vence en 48 horas. Solo sirve para el correo que escribas.',
      cuerpo: '<label class="campo"><span>Correo de la asistente</span><input type="email" name="correo" required></label><label class="campo"><span>Nombre</span><input name="nombre"></label>' +
        '<b class="chico" style="text-transform:uppercase;letter-spacing:.06em;color:var(--tx3)">Permisos iniciales</b>' + PERMISOS.map(function (x) { return interruptor(x[0], x[1], x[2], x[0] !== 'clinico'); }).join(''),
      confirmar: 'Crear invitación',
      alAceptar: function (d, f) {
        var p = {}; PERMISOS.forEach(function (x) { p[x[0]] = !!f[x[0]].checked; });
        return rpc('altair_invitar_asistente', { c: miembro().consultorio_id, p_correo: d.correo, p_nombre: d.nombre || null, p_permisos: p }).then(function (r) {
          render(); setTimeout(function () { mostrarInvitacion('Invitación creada', SITIO + '#/invitacion/' + r.token, 'Envíale este enlace a ' + esc(d.correo) + '.'); }, 50);
        });
      } });
  };
  ACC['anular-inv'] = function (el) { rpc('altair_anular_invitacion', { p_id: el.dataset.id }).then(function () { avisar('Invitación anulada'); render(); }, function (e) { avisar(msg(e)); }); };
  ACC['cerrar-sesiones'] = function (el) {
    dialogo({ titulo: 'Cerrar sesiones de ' + esc(el.dataset.nombre), texto: 'Todas sus sesiones abiertas dejan de funcionar al instante. Deberá entrar de nuevo con contraseña y segundo paso.', confirmar: 'Cerrar sesiones',
      alAceptar: function () { return rpc('altair_cerrar_sesiones', { c: miembro().consultorio_id, p_user: el.dataset.user }).then(function () { avisar('Sesiones cerradas'); render(); }); } });
  };
  ACC['acceso-miembro'] = function (el) {
    var v = !!el.dataset.v;
    dialogo({ titulo: (v ? 'Restaurar' : 'Revocar') + ' acceso de ' + esc(el.dataset.nombre), texto: v ? 'Podrá entrar de nuevo con sus permisos anteriores.' : 'No podrá entrar y sus sesiones abiertas dejan de funcionar. Lo que hizo queda en la bitácora.', confirmar: v ? 'Restaurar' : 'Revocar', peligro: !v,
      alAceptar: function () { return rpc('altair_acceso_miembro', { c: miembro().consultorio_id, p_user: el.dataset.user, p_activo: v }).then(function () { avisar(v ? 'Acceso restaurado' : 'Acceso revocado'); render(); }); } });
  };

  /* ---------- Bitácora ---------- */
  ruta('m/bitacora', function () {
    return personal('bitacora', 'medico', function (m) {
      return sb.from('altair_auditoria').select('fecha,actor,accion,recurso').eq('consultorio_id', m.consultorio_id).order('fecha', { ascending: false }).limit(200).then(falla).then(function (l) {
        return { titulo: 'Bitácora', html: cab('Bitácora', 'Altas, cambios de permisos, invitaciones, revocaciones y accesos de soporte. No se puede editar.') +
          '<div class="caja">' + (l.length ? '<ul class="lista">' + l.map(function (a) { return '<li class="item apila"><span class="t">' + esc(a.accion) + (a.recurso ? ' · ' + esc(a.recurso) : '') + '</span><span class="s">' + esc(a.actor) + ' · ' + esc(fecha(a.fecha)) + '</span></li>'; }).join('') + '</ul>' : vacio('bitacora', 'Sin registros', 'Aquí aparecerá cada cambio.')) + '</div>' };
      });
    });
  });

  /* ---------- Verificación profesional (soporte) ---------- */
  ruta('admin', function () {
    return personal('admin', 'admin', function () {
      return rpc('altair_admin_consultorios').then(function (l) {
        var E = { pendiente: ['Pendiente', 'pend'], verificado: ['Verificado', 'libre'], rechazado: ['Rechazado', 'anul'] };
        return { titulo: 'Verificación', html: cab('Verificación profesional', 'Revisa las credenciales antes de aprobar. Sin aprobación no se publica la página del médico.') +
          '<div class="pila">' + l.map(function (c) { return '<div class="caja"><div class="caja-cab"><div><h2>' + esc(c.profesional) + '</h2><span class="texto-2 chico">' + esc(c.especialidad) + ' · ' + esc(c.credenciales || 'sin credenciales') + ' · ' + esc(c.correo || 'sin médico enlazado') + '</span></div>' + piloto(E[c.verificacion][0], E[c.verificacion][1]) + '</div>' +
            '<div class="caja-cuerpo" style="display:flex;gap:8px;flex-wrap:wrap">' + (c.nota ? '<span class="texto-2 chico" style="flex-basis:100%">Nota: ' + esc(c.nota) + '</span>' : '') +
            (c.verificacion !== 'verificado' ? '<button class="btn libre chico" data-a="verificar" data-id="' + c.id + '" data-v="verificado" data-n="' + esc(c.profesional) + '">Aprobar</button>' : '') +
            (c.verificacion !== 'rechazado' ? '<button class="btn peligro chico" data-a="verificar" data-id="' + c.id + '" data-v="rechazado" data-n="' + esc(c.profesional) + '">Rechazar</button>' : '') + '</div></div>'; }).join('') + '</div>' };
      });
    });
  });
  ACC['verificar'] = function (el) {
    var ok = el.dataset.v === 'verificado';
    dialogo({ titulo: (ok ? 'Aprobar a ' : 'Rechazar a ') + esc(el.dataset.n), cuerpo: '<label class="campo"><span>' + (ok ? 'Nota interna (opcional)' : 'Motivo (lo ve el médico)') + '</span><textarea name="nota"' + (ok ? '' : ' required') + '></textarea></label>', confirmar: ok ? 'Aprobar' : 'Rechazar', peligro: !ok,
      alAceptar: function (d) { return rpc('altair_verificar', { c: el.dataset.id, p_estado: el.dataset.v, p_nota: d.nota || null }).then(function () { avisar('Verificación actualizada'); render(); }); } });
  };

  /* ---------- Mi cuenta ---------- */
  ruta('cuenta', function () {
    return personal('cuenta', null, function () {
      return { titulo: 'Mi cuenta', html: cab('Mi cuenta') + '<div class="pila"><div class="caja caja-cuerpo"><span class="texto-2 chico">Correo</span><div style="font-weight:600">' + esc(cuenta.correo) + '</div></div>' +
        '<div class="caja"><div class="caja-cab"><h2>Seguridad</h2></div><div class="caja-cuerpo" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sec" data-a="cambiar-clave">' + ico('candado') + 'Cambiar contraseña</button><button class="btn sec" data-a="salir-todo">' + ico('salir') + 'Cerrar todas mis sesiones</button></div></div>' +
        '<div><button class="btn fantasma" data-a="salir">' + ico('salir') + 'Cerrar sesión</button></div></div>' };
    });
  });
  ACC['cambiar-clave'] = function () {
    dialogo({ titulo: 'Cambiar contraseña', cuerpo: '<label class="campo"><span>Nueva contraseña</span><input type="password" name="clave" minlength="8" required autocomplete="new-password"></label>', confirmar: 'Guardar',
      alAceptar: function (d) { return sb.auth.updateUser({ password: d.clave }).then(falla).then(function () { avisar('Contraseña actualizada'); }); } });
  };
  ACC['salir-todo'] = function () { sb.auth.signOut({ scope: 'global' }).then(function () { cuenta = null; aviso = 'Cerraste todas tus sesiones.'; ir('acceso'); }); };
  ruta('sin-acceso', function () {
    return cargarCuenta().then(function () { return { titulo: 'Sin acceso', html: suelta(bloqueo('Tu acceso al consultorio está desactivado', 'El médico del consultorio retiró tu acceso. Si es un error, pídele que lo restaure.') + '<div style="text-align:center;margin-top:14px"><button class="btn fantasma" data-a="salir">Cerrar sesión</button></div>') }; });
  });

  /* ---------- Eventos ---------- */
  ACC['salir'] = function () { salir(); };
  ACC['copiar'] = function (el) {
    var i = el.parentNode.querySelector('[data-enlace]'); i.select();
    (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject()).then(function () { avisar('Enlace copiado'); }, function () { document.execCommand('copy'); avisar('Enlace copiado'); });
  };
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-a]'); if (!el || !ACC[el.dataset.a]) return;
    ev.preventDefault(); ACC[el.dataset.a](el);
  });
  document.addEventListener('submit', function (ev) {
    var f = ev.target; if (!f.dataset || !FORMS[f.dataset.form]) return;
    ev.preventDefault();
    if (!f.checkValidity()) { f.reportValidity(); return; }
    var b = f.querySelector('button[type=submit]'), err = f.querySelector('[data-err]');
    if (b) b.disabled = true; if (err) err.innerHTML = '';
    Promise.resolve().then(function () { return FORMS[f.dataset.form](f, datosForm(f)); }).then(function () { if (b && document.body.contains(b)) b.disabled = false; }, function (e) {
      if (b) b.disabled = false; if (err) err.innerHTML = error(e); else avisar(msg(e));
    });
  });
  window.addEventListener('hashchange', render);
  /* Espera a que supabase-js procese un enlace de recuperación en la dirección */
  sb.auth.getSession().then(render, render);
})();
