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
      Promise.resolve().then(function () { return o.alAceptar ? o.alAceptar(datosForm(f), f) : null; }).then(function (r) { if (r !== false) dl.close(); }, function (e) {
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
      if (revisarInactividad(c)) return sb.auth.signOut({ scope: 'local' }).catch(function () {}).then(function () { cuenta = null; aviso = 'Cerramos tu sesión por inactividad. Entra de nuevo.'; return null; });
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

  /* ---------- Perfil: nombre, saludo y foto ---------- */
  function perfil() { return (cuenta && cuenta.perfil) || {}; }
  function nombreVisible() { var m = miembro(); return perfil().nombre || (m && m.nombre) || (cuenta.admin_info && cuenta.admin_info.nombre) || String(cuenta.correo || '').split('@')[0]; }
  function nombreSaludo() {
    var p = perfil(); if (p.saludo) return p.saludo;
    var w = nombreVisible().split(/\s+/); return /^dra?\.?$/i.test(w[0]) && w[1] ? w[0] + ' ' + w[1] : w[0];
  }
  function sinNombre() { var p = perfil(), m = miembro(); return !p.nombre && !p.saludo && !(m && m.nombre) && !(cuenta.admin_info && cuenta.admin_info.nombre); }
  function saludoHora() { var h = Number(new Date().toLocaleString('en-US', { timeZone: 'America/Caracas', hour: 'numeric', hour12: false })) % 24; return h < 5 ? 'Buenas noches' : h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'; }
  function rolTxt() { var m = miembro(); return m ? (m.rol === 'medico' ? 'Médico' : 'Asistente') : 'Soporte Altair'; }
  function avatar(foto, nombre, clase) { return '<span class="avatar' + (clase ? ' ' + clase : '') + (foto ? ' con-foto' : '') + '"' + (foto ? ' style="background-image:url(' + foto + ')"' : '') + ' aria-hidden="true">' + (foto ? '' : esc(iniciales(nombre) || 'A')) + '</span>'; }
  function miAvatar(clase) { return avatar(perfil().foto, nombreVisible(), clase); }
  function menuCuenta(movil) {
    var n = nombreVisible();
    return '<div class="menu-cuenta' + (movil ? ' movil' : '') + '"><button class="yo" type="button" data-a="menu-cuenta" aria-haspopup="true" aria-expanded="false" aria-label="Menú de tu cuenta">' +
      (movil ? '' : miAvatar() + '<span class="yo-t"><b>' + esc(n) + '</b><small>' + esc(rolTxt()) + '</small></span><svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>') + (movil ? miAvatar() : '') + '</button>' +
      '<div class="menu-pop" role="menu"><div class="menu-cab">' + miAvatar('grande') + '<div><b>' + esc(n) + '</b><small>' + esc(cuenta.correo || '') + '</small><span class="piloto libre">' + esc(rolTxt()) + ' · dos pasos</span></div></div>' +
      '<a role="menuitem" href="#/cuenta">' + ico('usuario') + 'Mi perfil y ajustes</a>' +
      '<a role="menuitem" href="#/cuenta?s=seguridad">' + ico('candado') + 'Seguridad</a>' +
      (cuenta.admin ? '<a role="menuitem" href="#/admin">' + ico('escudo') + 'Centro de control</a>' : '') +
      (cuenta.admin && adminPuede('equipo') ? '<a role="menuitem" href="#/admin/equipo">' + ico('equipo') + 'Equipo de soporte</a>' : '') +
      '<button role="menuitem" type="button" class="salir" data-a="salir">' + ico('salir') + 'Cerrar sesión</button></div></div>';
  }
  function cerrarMenus(salvo) { document.querySelectorAll('.menu-cuenta.abierto').forEach(function (x) { if (x !== salvo) { x.classList.remove('abierto'); x.querySelector('.yo').setAttribute('aria-expanded', 'false'); } }); }
  document.addEventListener('click', function (ev) { if (!ev.target.closest('.menu-cuenta') || ev.target.closest('.menu-pop a, .menu-pop button')) cerrarMenus(); }, true);
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { var a = document.querySelector('.menu-cuenta.abierto'); cerrarMenus(); if (a) a.querySelector('.yo').focus(); } });
  window.addEventListener('hashchange', function () { cerrarMenus(); });

  /* ---------- Estructuras ---------- */
  function shell(sec, contenido) {
    var m = miembro(), c = m ? m.consultorio : null;
    var links = [];
    if (m) {
      links.push(['m', 'inicio', 'Escritorio', 'escritorio']);
      if (puede('pacientes') || puede('agenda') || puede('clinico')) links.push(['m/pacientes', 'pacientes', 'Pacientes', 'pacientes']);
      if (puede('agenda')) links.push(['m/agenda', 'agenda', 'Agenda', 'agenda']);
      if (puede('clinico') || puede('cargar') || puede('preparar')) links.push(['m/documentos', 'docs', 'Documentos', 'documentos']);
      if (esMedico()) links.push(['m/pagina', 'enlace', 'Página pública', 'pagina']);
      if (esMedico()) links.push(['m/catalogo', 'docs', 'Catálogo', 'catalogo']);
      if (esMedico()) links.push(['m/consultorio', 'consultorio', 'Consultorio', 'consultorio'], ['m/equipo', 'equipo', 'Equipo', 'equipo'], ['m/bitacora', 'bitacora', 'Bitácora', 'bitacora']);
    }
    if (esMedico()) links.push(['m/plan', 'reloj', 'Plan y pagos', 'plan']);
    if (cuenta && cuenta.admin) { links.push(['admin', 'escudo', 'Centro de control', 'admin']); if (adminPuede('equipo')) links.push(['admin/equipo', 'equipo', 'Equipo de soporte', 'admin-equipo']); }
    links.push(['cuenta', 'usuario', 'Mi perfil', 'cuenta']);
    var lat = '<aside class="lateral" aria-label="Menú"><a class="marca" href="#/">' + logo(true) + '</a>' +
      (c ? '<div class="placa cons-placa"><span class="grabado">' + esc(c.nombre) + '</span><small>' + esc(c.especialidad || '') + '</small></div>' : '') +
      '<nav>' + links.map(function (l) { return '<a href="#/' + l[0] + '"' + (sec === l[3] ? ' aria-current="page"' : '') + '>' + ico(l[1]) + l[2] + '</a>'; }).join('') + '</nav>' +
      '<div class="usuario"><span class="seguro-lat">' + ico('escudo') + 'Sesión protegida</span><span>Dos pasos activos · se cierra sola tras ' + (cuenta.admin && !m ? 15 : 30) + ' min sin uso</span></div></aside>';
    var nombre = nombreVisible(), rol = rolTxt();
    var barra = '<div class="barra-sup"><div class="barra-ctx"><span class="grabado">' + esc(c ? c.nombre : 'Soporte Altair') + '</span></div>' +
      '<div class="barra-der"><span class="seguro">' + ico('candado') + 'Conexión cifrada</span>' + menuCuenta(false) + '</div></div>';
    var inf = links.slice(0, 4); if (links.length > 4) inf = inf.slice(0, 3).concat([['cuenta', 'mas', 'Más', 'mas']]);
    var nav = '<nav class="nav-inf' + (inf.length === 3 ? ' n3' : '') + '" aria-label="Menú">' + inf.map(function (l) { return '<a href="#/' + (l[3] === 'mas' ? 'mas' : l[0]) + '"' + (sec === l[3] ? ' aria-current="page"' : '') + '>' + ico(l[1]) + l[2] + '</a>'; }).join('') + '</nav>';
    var top = '<div class="top-movil"><a class="marca" href="#/">' + logo() + '</a>' + menuCuenta(true) + '</div>';
    var av = c && c.verificacion !== 'verificado' ? '<div style="margin-bottom:18px">' + (c.verificacion === 'rechazado'
      ? nota('anul', '<b>Verificación rechazada.</b> ' + esc(c.nota_verificacion || 'Revisa tus datos profesionales y escríbenos.'))
      : nota('pend', '<b>Verificación profesional pendiente.</b> Mientras soporte revisa tus credenciales puedes configurar todo, pero tu página no se publica.')) + '</div>' : '';
    return '<div class="shell">' + lat + '<main class="principal" id="contenido">' + barra + '<div class="principal-in">' + top + av + contenido + '</div></main>' + nav + '</div>';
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
  /* Las rutas fijas («m/documento/nuevo») van antes que las que llevan variables («m/documento/:id») */
  function ruta(p, fn) { var r = { re: new RegExp('^' + p.replace(/:[a-z]+/g, '([^/]+)') + '$'), fn: fn }; if (p.indexOf(':') < 0) RUTAS.unshift(r); else RUTAS.push(r); }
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
    if (r !== ultima) { window.scrollTo(0, 0); var h1 = q('h1', app); if (h1) h1.focus({ preventScroll: true }); var pi = q('.principal-in', app) || q('.publica', app); if (pi) pi.classList.add('entra'); }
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
      else if (!m && !(cuenta.admin && permiso == null)) return { ir: destino() };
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
          '<label class="campo"><span>Especialidad</span><input name="especialidad" required value="Medicina general" list="especialidades" autocomplete="off"></label>' + listaEspecialidades() +
          '<label class="campo"><span>Credenciales (M.P.P.S., C.M.)</span><input name="credenciales" placeholder="M.P.P.S. 00000 · C.M. 0000"><small class="texto-2">Soporte las verifica a mano antes de publicar tu página.</small></label>' +
          '<label class="campo"><span>Nombre del consultorio (opcional)</span><input name="nombre"></label>' +
          '<label class="campo"><span>Teléfono del consultorio (opcional)</span><input name="telefono" inputmode="tel"></label><div data-err></div>' +
          '<button class="btn" type="submit">Crear consultorio</button></form>' +
          '<p class="texto-2 chico" style="margin-top:14px">Plan Consultorio: USD 15 al mes por médico + USD 70 de instalación, en bolívares a tasa BCV o en Binance. No se cobra nada desde aquí.</p>';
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
        '<div style="display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px"><label class="campo"><span>Tipo</span><select name="tipo">' + [['V', 'V'], ['E', 'E'], ['P', 'Pasaporte'], ['M', 'Menor']].map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === inv.tipo_doc ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>' +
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
  var portalDocs = [];
  ACC['descargar-emitido'] = function (el) {
    var d = portalDocs.filter(function (x) { return x.id === el.dataset.id; })[0]; if (!d || !d.contenido || !d.contenido.emision) return;
    var em = d.contenido.emision; d.estado = 'publicado';
    window.AltairPDF.descargar(pdfDoc(d, { mb: em.membrete, pac: em.paciente, fecha: em.fecha, est: em.estampado }), (d.folio || 'documento') + '.pdf');
    rpc('altair_registrar_descarga', { p_doc: d.id }).catch(function () {});
  };
  ruta('portal', function () {
    return cargarCuenta().then(function () {
      if (!cuenta) return { ir: 'acceso?tipo=paciente' };
      return rpc('altair_mi_portal').then(function (p) {
        if (!p) return { titulo: 'Portal', html: suelta(bloqueo('Tu portal no está activo', 'El consultorio puede haber retirado el acceso. Pídele una nueva invitación.') + '<div style="text-align:center;margin-top:14px"><button class="btn fantasma" data-a="salir">Cerrar sesión</button></div>') };
        var x = p.paciente, c = p.consultorio; portalDocs = p.documentos;
        return { titulo: 'Mi portal', html: '<main class="publica" id="contenido" style="max-width:760px">' +
          '<div class="pub-top"><a class="marca" href="#/portal">' + logo() + '</a><div class="acc"><button class="chip" data-a="salir">' + ico('salir') + 'Salir</button></div></div>' +
          '<div class="placa ficha-placa"><div class="monograma">' + esc(iniciales(c.profesional)) + '</div><div><span class="grabado">' + esc(c.nombre) + '</span><div class="datos"><span>Hola, ' + esc(x.nombre) + '</span><span>C.I. <b>' + esc(cedulaTxt(x.tipo_doc, x.cedula)) + '</b></span></div></div></div>' +
          '<div class="pila" style="margin-top:20px"><div class="caja"><div class="caja-cab"><h2>Mis documentos</h2></div>' + (p.documentos.length ? '<ul class="lista">' + p.documentos.map(function (d) { return '<li class="item"><span class="t">' + esc(d.titulo) + '</span><span class="s">' + esc(d.folio || CLASES[d.clase] || 'Documento') + ' · publicado ' + esc(fecha(d.publicado)) + '</span><span class="d">' + (d.ruta ? '<button class="btn chico" data-a="descargar" data-id="' + d.id + '" data-ruta="' + esc(d.ruta) + '" data-nombre="' + esc(d.titulo) + '">' + ico('docs') + 'Descargar</button>' : d.contenido ? '<button class="btn chico" data-a="descargar-emitido" data-id="' + d.id + '">' + ico('docs') + 'Descargar PDF</button>' : '') + '</span></li>'; }).join('') + '</ul>' : vacio('docs', 'Aún no hay documentos', 'Cuando tu médico publique un informe o resultado, aparecerá aquí.')) + '</div>' +
          '<div class="caja"><div class="caja-cab"><h2>Mis citas</h2></div>' + (p.citas.length ? '<ul class="lista">' + p.citas.map(function (ci) { return '<li class="item"><span class="t">' + esc(ci.servicio || 'Cita') + '</span><span class="s">' + esc(fecha(ci.inicio)) + '</span><span class="d">' + piloto(ci.estado, ci.estado === 'confirmada' ? 'libre' : '') + '</span></li>'; }).join('') + '</ul>' : vacio('agenda', 'Sin citas enlazadas', 'Puedes reservar desde la página de tu médico.', c.slug ? '<a class="btn sec" href="../medicos/#/p/' + esc(c.slug) + '">Ver la página</a>' : '')) + '</div></div>' +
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
      var plan = esMedico() ? rpc('altair_mi_plan', { c: cid }).catch(function () { return null; }) : Promise.resolve(null);
      var pend = esMedico() ? sb.from('altair_documentos').select('id', { count: 'exact', head: true }).eq('consultorio_id', cid).eq('estado', 'revision') : Promise.resolve({ count: null });
      return Promise.all([pac, citas, borr, pend, plan]).then(function (r) {
        var npac = r[0].count, cs = r[1].data, bs = r[2].data, npend = r[3].count, pl = r[4];
        var accesos = [];
        if (esMedico()) accesos.push(['m/consulta/nueva', 'docs', 'Nueva consulta', 'Busca al paciente y documenta la visita']);
        if (esMedico()) accesos.push(['m/documentos', 'docs', 'Documentos pendientes' + (npend ? ' (' + npend + ')' : ''), npend ? 'Resultados que esperan tu revisión' : 'Nada pendiente por revisar']);
        if (puede('pacientes')) accesos.push(['m/pacientes/nuevo', 'nueva', 'Nuevo paciente', 'Ficha con identificación y contacto']);
        if (puede('pacientes') || puede('agenda') || puede('clinico')) accesos.push(['m/pacientes', 'buscar', 'Buscar paciente', 'Por cédula o nombre']);

        var avisoPlan = pl && pl.efectivo !== 'activa' ? '<div style="margin-bottom:16px">' + nota(pl.efectivo === 'pendiente' || pl.efectivo === 'gracia' ? 'pend' : 'anul', '<b>' + esc((ESTADO_PLAN[pl.efectivo] || [pl.efectivo])[0]) + '.</b> <a href="#/m/plan">Ver plan y pagos</a>') + '</div>' : '';
        return { titulo: 'Escritorio', html: cab(saludoHora() + ', ' + esc(nombreSaludo()), esc(c.nombre) + (sinNombre() ? ' · <a href="#/cuenta">Dinos cómo saludarte</a>' : '')) + avisoPlan +
          '<div class="prioridad">' + accesos.map(function (a, i) { return '<a class="accion-grande' + (i ? ' clara' : '') + '" href="#/' + a[0] + '">' + ico(a[1]) + '<span class="ag-t"><b>' + a[2] + '</b><small>' + a[3] + '</small></span><span class="ag-f">' + ico('flecha') + '</span></a>'; }).join('') + '</div>' +
          '<div class="cols">' +
          (npac != null ? '<div class="caja caja-cuerpo"><span class="texto-2 chico">Pacientes activos</span><div style="font-size:34px;font-weight:800" class="num" data-contar="' + (npac || 0) + '">' + (npac || 0) + '</div></div>' : '') +
          (cs ? '<div class="caja"><div class="caja-cab"><h2>Citas de hoy</h2><a class="texto-2 chico" href="#/m/agenda">Ver agenda</a></div>' + (cs.length ? '<ul class="lista">' + cs.map(function (x) { return '<li class="item"><span class="t">' + esc(x.nombre) + '</span><span class="s">' + esc(fecha(x.inicio)) + '</span><span class="d">' + piloto(x.estado, x.estado === 'confirmada' ? 'libre' : '') + '</span></li>'; }).join('') + '</ul>' : vacio('agenda', 'Sin citas hoy', 'Las reservas de tu página pública aparecen aquí.')) + '</div>' : '') +
          (bs ? '<div class="caja"><div class="caja-cab"><h2>Consultas sin cerrar</h2></div>' + (bs.length ? '<ul class="lista">' + bs.map(function (b) { return '<li><a class="item apila" href="#/m/consulta/' + b.id + '"><span class="t">' + esc((b.datos && b.datos.motivo) || 'Consulta sin motivo') + '</span><span class="s">Abierta ' + esc(fecha(b.creada)) + '</span><span class="d">' + piloto('Borrador', 'pend') + ico('flecha') + '</span></a></li>'; }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2 chico">Todas tus consultas están cerradas.</div>') + '</div>' : '') +
          '</div>' + '<div style="margin-top:18px">' + nota('', 'Récipes en PDF y la agenda del personal se suman en las próximas etapas. Mientras tanto puedes verlos en el <a href="../demo/">prototipo</a>.') + '</div>',
          after: function () { if (window.Altair.observarContadores) window.Altair.observarContadores(app); } };
      });
    });
  });
  ruta('mas', function () {
    return personal('mas', null, function () {
      var l = [['m/agenda', 'agenda', 'Agenda', puede('agenda')], ['m/agenda/ajustes', 'reloj', 'Horarios y servicios', puede('agenda')], ['m/pagina', 'enlace', 'Página pública', esMedico()], ['m/documentos', 'docs', 'Documentos', puede('clinico') || puede('cargar') || puede('preparar')], ['m/catalogo', 'docs', 'Catálogo de medicamentos', esMedico()], ['m/consultorio', 'consultorio', 'Consultorio', esMedico()], ['m/plan', 'reloj', 'Plan y pagos', esMedico()], ['m/equipo', 'equipo', 'Equipo', esMedico()], ['m/bitacora', 'bitacora', 'Bitácora', esMedico()], ['admin', 'escudo', 'Centro de control', cuenta.admin], ['cuenta', 'usuario', 'Mi perfil y ajustes', true]].filter(function (x) { return x[3]; });
      return { titulo: 'Más', html: cab('Más') + '<ul class="lista caja">' + l.map(function (x) { return '<li><a class="item" href="#/' + x[0] + '"><span class="t">' + x[2] + '</span><span class="d">' + ico('flecha') + '</span></a></li>'; }).join('') + '</ul>' };
    });
  });

  /* ---------- Pacientes ---------- */
  var COLS = 'id,consultorio_id,tipo_doc,cedula,nombre,apellido,nacimiento,sexo,telefono,correo,archivado,portal,creado,representante';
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
      '<div style="display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px"><label class="campo"><span>Tipo</span><select name="tipo_doc" data-a-tipo>' + [['V', 'V'], ['E', 'E'], ['P', 'Pasaporte'], ['M', 'Menor sin cédula']].map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === p.tipo_doc ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="campo"><span>Cédula o pasaporte</span><input name="cedula" required inputmode="numeric" value="' + esc(p.cedula || '') + '"><small class="texto-2 ayuda-m"' + (p.tipo_doc === 'M' ? '' : ' hidden') + '>Menor sin cédula: escribe la cédula del representante seguida del número del hijo. Ejemplo: 12345678 y 1 → 123456781. Con ese número activa el portal.</small></label></div>' +
      '<div class="rejilla-form dos"><label class="campo"><span>Nombre</span><input name="nombre" required value="' + esc(p.nombre || '') + '"></label><label class="campo"><span>Apellido</span><input name="apellido" required value="' + esc(p.apellido || '') + '"></label></div>' +
      '<div class="rejilla-form dos"><label class="campo"><span>Nacimiento</span><input name="nacimiento" type="date" value="' + esc(p.nacimiento || '') + '"></label><label class="campo"><span>Sexo</span><select name="sexo"><option value="">Sin indicar</option>' + ['F', 'M'].map(function (s) { return '<option' + (s === p.sexo ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="rejilla-form dos"><label class="campo"><span>Teléfono</span><input name="telefono" inputmode="tel" value="' + esc(p.telefono || '') + '"></label><label class="campo"><span>Correo</span><input name="correo" type="email" value="' + esc(p.correo || '') + '"></label></div>' +
      '<details class="representante"' + (p.representante || p.tipo_doc === 'M' ? ' open' : '') + '><summary>Representante <span class="texto-2 chico">· para menores o pacientes que lo necesiten</span></summary><div class="rejilla-form" style="margin-top:12px">' +
        '<div class="rejilla-form dos"><label class="campo"><span>Nombre y apellido</span><input name="rep_nombre" value="' + esc((p.representante || {}).nombre || '') + '"></label><label class="campo"><span>Parentesco</span><input name="rep_parentesco" value="' + esc((p.representante || {}).parentesco || '') + '" placeholder="Madre, padre, tutor…"></label></div>' +
        '<div style="display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px"><label class="campo"><span>Tipo</span><select name="rep_tipo">' + ['V', 'E', 'P'].map(function (t) { return '<option' + (t === ((p.representante || {}).tipo_doc || 'V') ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label><label class="campo"><span>Cédula del representante</span><input name="rep_cedula" inputmode="numeric" value="' + esc((p.representante || {}).cedula || '') + '"></label></div>' +
        '<label class="campo"><span>Teléfono del representante</span><input name="rep_telefono" inputmode="tel" value="' + esc((p.representante || {}).telefono || '') + '"></label></div></details>' +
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
    var rep = d.rep_nombre || d.rep_cedula ? { nombre: d.rep_nombre || null, parentesco: d.rep_parentesco || null, tipo_doc: d.rep_tipo || 'V', cedula: digitos(d.rep_cedula) || null, telefono: d.rep_telefono || null } : null;
    if (d.tipo_doc === 'M' && !(rep && rep.nombre && rep.cedula)) throw new Error('Para un menor sin cédula, completa el nombre y la cédula del representante.');
    fila.representante = rep;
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
          (puede('preparar') && !p.archivado ? '<button class="btn sec" data-a="nuevo-doc" data-p="' + p.id + '">' + ico('docs') + 'Nuevo documento</button>' : '') +
          (puede('pacientes') ? '<a class="btn sec" href="#/m/paciente/' + p.id + '/editar">' + ico('lapiz') + 'Corregir datos</a>' : '');
        var portal = '<div class="caja"><div class="caja-cab"><div><h2>Portal del paciente</h2><span class="texto-2 chico">Entra con su cédula y una contraseña propia.</span></div>' + piloto(e[0], e[1]) + '</div><div class="caja-cuerpo" style="display:flex;gap:8px;flex-wrap:wrap">' +
          (esMedico() ? (p.archivado ? '<span class="texto-2 chico">Restaura la ficha para gestionar el portal.</span>' :
            '<button class="btn sec chico" data-a="invitar-paciente" data-id="' + p.id + '" data-activo="' + (p.portal === 'activo' ? 1 : '') + '">' + ico('enviar') + (p.portal === 'activo' ? 'Reiniciar acceso' : p.portal === 'invitado' ? 'Nueva invitación' : 'Invitar al portal') + '</button>' +
            (p.portal === 'activo' || p.portal === 'invitado' ? '<button class="btn peligro chico" data-a="revocar-portal" data-id="' + p.id + '">Revocar acceso</button>' : ''))
            : '<span class="texto-2 chico">Solo el médico invita al portal o revoca el acceso.</span>') + '</div></div>';
        return { titulo: p.nombre + ' ' + p.apellido, html: cab(esc(p.nombre + ' ' + p.apellido), '<span class="num">C.I. ' + esc(cedulaTxt(p.tipo_doc, p.cedula)) + '</span>' + (p.archivado ? ' · ' + piloto('Archivada', 'anul') : ''), acc, ['m/pacientes', 'Pacientes']) +
          '<div class="pila"><div class="caja"><div class="caja-cab"><h2>Identificación y contacto</h2></div><dl class="caja-cuerpo" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin:0">' +
          [['Nacimiento', soloFecha(p.nacimiento) + (p.nacimiento ? ' · ' + edad(p.nacimiento) : '')], ['Sexo', p.sexo], ['Teléfono', p.telefono], ['Correo', p.correo], ['Representante', p.representante ? [p.representante.nombre, p.representante.parentesco, p.representante.cedula ? cedulaTxt(p.representante.tipo_doc || 'V', p.representante.cedula) : '', p.representante.telefono].filter(Boolean).join(' · ') : ''], ['Registrada', soloFecha(p.creado)]].map(function (x) { return '<div><dt class="texto-2 chico">' + x[0] + '</dt><dd style="margin:2px 0 0;font-weight:600">' + esc(x[1] || '—') + '</dd></div>'; }).join('') + '</dl></div>' +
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
          var editable = co.estado === 'borrador' && esMedico() && co.profesional === cuenta.user_id;
          var copia = editable ? leerCopia(co.id) : null, recuperada = !!(copia && copia.t > Date.parse(co.actualizada || 0));
          if (recuperada) { co.datos = copia.datos; co.tipo = copia.tipo || co.tipo; setTimeout(function () { guardarBorrador().catch(function () {}); }, 400); }
          else if (copia) borrarCopia(co.id);
          var D = co.datos;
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
          var estado = (co.estado === 'cerrada' ? piloto('Cerrada ' + fecha(co.cerrada), 'info') : '<span class="piloto pend" id="estado-guardado" role="status">Borrador guardado · ' + esc(fecha(co.actualizada)) + '</span>') +
            (recuperada ? '<div style="flex-basis:100%;margin-top:10px">' + nota('libre', '<b>Recuperamos lo que escribiste sin conexión.</b> Estaba guardado en este equipo y ya se está enviando.') + '</div>' : '');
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
            '<div class="caja"><div class="caja-cab"><h2>Documentos de esta visita</h2></div>' + (docs.length ? '<ul class="lista">' + docs.map(function (d) { return '<li><a class="item apila" href="#/m/documento/' + d.id + '"><span class="t">' + esc(d.titulo) + '</span><span class="d">' + pilotoDoc(d.estado) + ico('flecha') + '</span></a></li>'; }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2 chico">Todavía no hay documentos de esta visita.</div>') +
              (puede('preparar') && !p.archivado ? '<div class="caja-cuerpo" style="display:grid;gap:8px;border-top:1px solid var(--linea-2)">' + ['recipe', 'orden-lab', 'orden-imagen', 'informe'].map(function (t) { return '<a class="btn sec" href="#/m/documento/nuevo?tipo=' + t + '&p=' + p.id + '&consulta=' + co.id + '">' + esc(TIPOS_DOC[t]) + '</a>'; }).join('') + '<button class="btn fantasma" data-a="nuevo-doc" data-p="' + p.id + '" data-consulta="' + co.id + '">Otro documento</button></div>' : '') + '</div>' +
            '</div></div>';
          return { titulo: 'Consulta', html: html };
        });
      });
    });
  });
  /* Copia de seguridad del borrador en este equipo, por si se va la conexión */
  function leerCopia(id) { try { return JSON.parse(localStorage.getItem('altair-borrador-' + id) || 'null'); } catch (e) { return null; } }
  function borrarCopia(id) { try { localStorage.removeItem('altair-borrador-' + id); } catch (e) {} }
  window.addEventListener('online', function () { if (consultaAbierta && leerCopia(consultaAbierta.id)) guardarBorrador().catch(function () {}); });
  function guardarBorrador() {
    var co = consultaAbierta; if (!co) return guardando;
    var cambio = { datos: co.datos, tipo: co.tipo };
    try { localStorage.setItem('altair-borrador-' + co.id, JSON.stringify({ datos: co.datos, tipo: co.tipo, t: Date.now() })); } catch (e) {}
    guardando = guardando.catch(function () {}).then(function () { return sb.from('altair_consultas').update(cambio).eq('id', co.id).select('actualizada').single().then(falla); }).then(function (r) {
      borrarCopia(co.id); var e = document.getElementById('estado-guardado'); if (e) { e.textContent = 'Borrador guardado · ' + fecha(r.actualizada); e.className = 'piloto pend'; }
    }, function (err) {
      var e = document.getElementById('estado-guardado'), sinRed = navigator.onLine === false || /fetch|network|Failed/i.test(String(err && err.message));
      if (e) { e.textContent = sinRed ? 'Sin conexión · guardado en este equipo, se enviará al volver la red' : 'No se pudo guardar: ' + msg(err); e.className = sinRed ? 'piloto pend' : 'piloto anul'; }
      throw err;
    });
    return guardando;
  }
  document.addEventListener('input', function (ev) {
    var el = ev.target, k = el.dataset && el.dataset.auto; if (!k || !consultaAbierta || location.hash.indexOf('#/m/consulta/' + consultaAbierta.id) !== 0) return;
    var co = consultaAbierta;
    if (k.indexOf('signos.') === 0) { co.datos.signos[k.slice(7)] = el.value; var im = q('[data-imc]'); if (im) im.innerHTML = (imc(co.datos.signos) || '–') + ' <small style="margin-left:4px">kg/m²</small>'; }
    else if (k === 'tipo') co.tipo = el.value; else co.datos[k] = el.value;
    var e = document.getElementById('estado-guardado'); if (e) { e.textContent = 'Guardando…'; e.className = 'piloto pend'; }
    clearTimeout(tGuardar); tGuardar = setTimeout(function () { guardarBorrador().catch(function () {}); }, 700);
  });
  document.addEventListener('change', function (ev) {
    if (ev.target.matches && ev.target.matches('select[data-a-tipo]')) { var f = ev.target.form, m = ev.target.value === 'M', a = f.querySelector('.ayuda-m'); if (a) a.hidden = !m; if (m) { var r = f.querySelector('details.representante'); if (r) r.open = true; } }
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
    return personal('documentos', ['clinico', 'cargar', 'preparar'], function (m) {
      var f = qs.f || 'revision';
      return rpc('altair_documentos_consultorio', { c: m.consultorio_id, p_estado: f === 'todos' ? null : f }).then(function (l) {
        var chips = [['revision', 'Pendientes'], ['borrador', 'Borradores'], ['listo', 'Listos'], ['publicado', 'Publicados'], ['retirado', 'Retirados'], ['todos', 'Todos']];
        return { titulo: 'Documentos', html: cab('Documentos', esMedico() ? 'Revisa lo que cargó tu equipo, confirma el destinatario y publícalo en el portal.' : 'Lo que cargaste para revisión del médico.') +
          '<div class="chips" style="margin-bottom:14px">' + chips.map(function (c) { return '<a class="chip' + (f === c[0] ? ' activo' : '') + '" href="#/m/documentos?f=' + c[0] + '">' + c[1] + '</a>'; }).join('') + '</div>' +
          '<div class="caja">' + ((l || []).length ? '<ul class="lista">' + l.map(function (d) { return '<li><a class="item apila" href="#/m/documento/' + d.id + '"><span class="t">' + esc(d.titulo) + (d.folio ? ' · ' + esc(d.folio) : '') + '</span><span class="s">' + esc(d.paciente.nombre) + ' · C.I. ' + esc(d.paciente.cedula) + ' · ' + esc(CLASES[d.archivo && d.archivo.clase] || d.tipo) + ' · ' + esc(fecha(d.creado)) + (d.autor ? ' · ' + esc(d.autor) : '') + '</span><span class="d">' + pilotoDoc(d.estado) + ico('flecha') + '</span></a></li>'; }).join('') + '</ul>'
            : vacio('docs', f === 'revision' ? 'Nada pendiente' : 'Sin documentos', f === 'revision' ? 'Cuando tu equipo cargue un resultado, aparecerá aquí para tu revisión.' : 'Prueba con otro filtro.')) + '</div>' };
      });
    });
  });

  ruta('m/documento/:id', function (id) {
    return personal('documentos', ['clinico', 'cargar', 'preparar'], function (m) {
      return sb.from('altair_documentos').select('*').eq('id', id).maybeSingle().then(falla).then(function (d) {
        if (!d) return noEsta;
        if (d.tipo !== 'resultado') return vistaEmitido(d, m);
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
      if (el.dataset.id) rpc('altair_registrar_descarga', { p_doc: el.dataset.id }).catch(function () {});
    }, function (e) { el.disabled = false; avisar('No se pudo descargar: ' + msg(e)); });
  };


  /* ---------- Documentos emitidos y catálogo (Etapa 4) ---------- */
  var TIPOS_DOC = { recipe: 'Récipe', 'orden-lab': 'Orden de laboratorio', 'orden-imagen': 'Orden de imagen', referencia: 'Referencia', informe: 'Informe médico', constancia: 'Constancia', resumen: 'Resumen clínico' };
  var EXAMENES = ['Hematología completa', 'Glicemia en ayunas', 'Hemoglobina glicosilada (HbA1c)', 'Perfil lipídico', 'Urea y creatinina', 'Ácido úrico', 'Transaminasas (TGO, TGP)', 'TSH y T4 libre', 'Examen de orina', 'Examen de heces', 'PSA total', 'VSG y PCR'];
  var ESTUDIOS = ['Radiografía', 'Ecografía', 'Tomografía', 'Resonancia magnética', 'Mamografía', 'Densitometría', 'Electrocardiograma', 'Ecocardiograma'];
  function datosConsultorio(cid) { return sb.from('altair_consultorios').select('nombre,profesional,especialidad,credenciales,direccion,piso,numero,telefono').eq('id', cid).single().then(falla); }
  function edad(nac) { if (!nac) return ''; var a = new Date(nac + 'T12:00:00'), h = new Date(), e = h.getFullYear() - a.getFullYear(); if (h.getMonth() < a.getMonth() || (h.getMonth() === a.getMonth() && h.getDate() < a.getDate())) e--; return e; }
  function lineasMembrete(mb) { return [[mb.especialidad, mb.credenciales].filter(Boolean).join(' · '), [mb.direccion, mb.piso ? 'piso ' + mb.piso : '', mb.numero ? 'cons. ' + mb.numero : '', mb.telefono].filter(Boolean).join(' · ')].filter(Boolean); }
  /* Datos que salen en el documento: si ya se emitió, los congelados; si no, los actuales */
  function fuenteDoc(d, cons, p) {
    var em = (d.contenido || {}).emision;
    if (em) return { mb: em.membrete, pac: em.paciente, fecha: em.fecha, autor: em.autor, est: em.estampado };
    return { mb: cons, pac: { nombre: p.nombre + ' ' + p.apellido, cedula: p.tipo_doc + '-' + p.cedula, nacimiento: p.nacimiento, representante: p.representante }, fecha: d.creado, autor: '' };
  }
  function cuerpoDoc(d) {
    var k = d.contenido || {}, h = '';
    if (d.tipo === 'recipe') {
      h = '<div class="mitades"><div><h3>Récipe</h3>' + (k.items || []).map(function (it) { return '<div style="margin-bottom:10px"><div class="med">' + esc(it.dci + ' ' + (it.concentracion || '')) + '</div><div class="pres">' + esc([it.forma, it.presentacion, it.marca].filter(Boolean).join(' · ') + (it.cantidad ? ' · Cant.: ' + it.cantidad : '')) + (it.fuente === 'Entrada manual' ? ' · <i>entrada manual</i>' : '') + '</div></div>'; }).join('') + '</div>' +
        '<div><h3>Indicaciones</h3>' + (k.items || []).map(function (it) { return '<p style="margin:0 0 8px">' + esc(it.dci + ' ' + (it.concentracion || '') + ': ' + (it.indicacion || '') + (it.duracion ? ' · Duración: ' + it.duracion : '')) + '</p>'; }).join('') + (k.nota ? '<p style="margin-top:8px;color:var(--tx2)">' + esc(k.nota) + '</p>' : '') + '</div></div>';
    } else if (d.tipo === 'orden-lab') {
      h = '<ul style="margin:12px 0;padding-left:18px">' + (k.examenes || []).map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>' + (k.otros ? '<p>' + esc(k.otros) + '</p>' : '') + (k.indicacion ? '<p><b>Indicación clínica:</b> ' + esc(k.indicacion) + '</p>' : '');
    } else if (d.tipo === 'orden-imagen') {
      h = '<p style="margin-top:12px"><b>' + esc((k.estudio || '') + ' ' + (k.region || '')) + '</b></p>' + (k.indicacion ? '<p><b>Indicación clínica:</b> ' + esc(k.indicacion) + '</p>' : '');
    } else if (d.tipo === 'referencia') {
      h = '<p style="margin-top:12px"><b>Referido a:</b> ' + esc(k.destino || '') + '</p><p style="white-space:pre-wrap">' + esc(k.texto || '') + '</p>';
    } else h = '<p style="margin-top:12px;white-space:pre-wrap">' + esc(k.texto || '') + '</p>';
    return h;
  }
  function ciTxt(c) { var m = /^([VEPM])-(\d+)$/.exec(String(c || '')); return m ? cedulaTxt(m[1], m[2]) : c; }
  function hojaDoc(d, f) {
    var pac = f.pac || {};
    return '<figure class="hoja-doc" style="margin:0;background:#fff;border:1px solid var(--linea);border-radius:4px;padding:clamp(18px,3vw,32px);font-size:14px;position:relative">' +
      '<div style="display:flex;justify-content:space-between;gap:16px;padding-bottom:12px;border-bottom:2px solid var(--tinta)"><div><strong style="display:block;font-size:17px;color:var(--tinta)">' + esc(f.mb.profesional || f.mb.nombre) + '</strong>' + lineasMembrete(f.mb).map(function (l) { return '<span style="display:block;color:var(--tx2);font-size:12.5px">' + esc(l) + '</span>'; }).join('') + '</div>' +
      '<div style="text-align:right;flex:none"><span class="texto-2 chico">Folio</span><b style="display:block;color:var(--tinta)" class="num">' + esc(d.folio || 'Sin emitir') + '</b><span class="texto-2 chico">' + esc(soloFecha(String(f.fecha || '').slice(0, 10))) + '</span></div></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px 18px;padding:10px 0;border-bottom:1px solid var(--linea);color:var(--tx2);font-size:13px"><span>Paciente <b style="color:var(--tinta)">' + esc(pac.nombre) + '</b></span><span>C.I. <b class="num" style="color:var(--tinta)">' + esc(ciTxt(pac.cedula)) + '</b></span>' + (pac.nacimiento ? '<span>Edad <b class="num" style="color:var(--tinta)">' + edad(pac.nacimiento) + '</b></span>' : '') + (pac.representante && pac.representante.nombre ? '<span>Representante <b style="color:var(--tinta)">' + esc(pac.representante.nombre) + '</b>' + (pac.representante.cedula ? ' · C.I. <b class="num" style="color:var(--tinta)">' + esc(cedulaTxt(pac.representante.tipo_doc || 'V', pac.representante.cedula)) + '</b>' : '') + '</span>' : '') + '</div>' +
      (d.tipo === 'recipe' ? '' : '<h2 style="margin:14px 0 0;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:var(--tx3)">' + esc(TIPOS_DOC[d.tipo] || d.titulo) + '</h2>') + cuerpoDoc(d) +
      '<div style="margin-top:40px;display:flex;justify-content:flex-end"><div style="min-width:200px;text-align:center">' + (f.est ? '<div style="display:flex;gap:10px;justify-content:center;align-items:flex-end;margin-bottom:4px">' + ['firma', 'sello'].filter(function (k) { return f.est[k]; }).map(function (k) { return '<img src="' + esc(f.est[k].datos) + '" alt="' + (k === 'firma' ? 'Firma' : 'Sello') + ' del médico" style="max-height:64px;width:auto">'; }).join('') + '</div>' : '') + '<span style="display:block;border-top:1px solid var(--tx3);padding-top:6px;font-size:12px;color:var(--tx3)">Firma y sello del médico</span></div></div>' +
      (d.estado === 'anulado' || d.estado === 'sustituido' ? '<p style="margin:16px 0 0;color:var(--anul);font-weight:700">DOCUMENTO ' + esc(d.estado.toUpperCase()) + (d.motivo ? ': ' + esc(d.motivo) : '') + '</p>' : '') + '</figure>';
  }
  function pdfDoc(d, f) {
    var k = d.contenido || {}, b = [], pac = f.pac || {};
    b.push({ t: (TIPOS_DOC[d.tipo] || 'Documento').toUpperCase(), tam: 15, neg: true, antes: 0 });
    b.push({ t: 'Paciente: ' + pac.nombre + '    C.I.: ' + ciTxt(pac.cedula) + (pac.nacimiento ? '    Edad: ' + edad(pac.nacimiento) : ''), tam: 10.5, antes: 8 });
    if (pac.representante && pac.representante.nombre) b.push({ t: 'Representante: ' + pac.representante.nombre + (pac.representante.cedula ? '    C.I.: ' + ciTxt((pac.representante.tipo_doc || 'V') + '-' + pac.representante.cedula) : ''), tam: 10, antes: 2 });
    b.push({ regla: true });
    if (d.tipo === 'recipe') {
      b.push({ t: 'RÉCIPE', neg: true, tam: 10, color: [0.4, 0.47, 0.54] });
      (k.items || []).forEach(function (it) { b.push({ t: it.dci + ' ' + (it.concentracion || ''), neg: true, antes: 6 }); b.push({ t: [it.forma, it.presentacion, it.marca].filter(Boolean).join(' · ') + (it.cantidad ? ' · Cant.: ' + it.cantidad : '') + (it.fuente === 'Entrada manual' ? ' · entrada manual' : ''), tam: 9.5, color: [0.29, 0.36, 0.43] }); });
      b.push({ regla: true }); b.push({ t: 'INDICACIONES', neg: true, tam: 10, color: [0.4, 0.47, 0.54] });
      (k.items || []).forEach(function (it) { b.push({ t: it.dci + ' ' + (it.concentracion || '') + ': ' + (it.indicacion || '') + (it.duracion ? ' · Duración: ' + it.duracion : ''), antes: 6 }); });
      if (k.nota) b.push({ t: k.nota, antes: 8 });
    } else if (d.tipo === 'orden-lab') {
      (k.examenes || []).forEach(function (e) { b.push({ t: '•  ' + e, antes: 2 }); }); if (k.otros) b.push({ t: k.otros, antes: 6 }); if (k.indicacion) b.push({ t: 'Indicación clínica: ' + k.indicacion, antes: 8 });
    } else if (d.tipo === 'orden-imagen') {
      b.push({ t: (k.estudio || '') + ' ' + (k.region || ''), neg: true }); if (k.indicacion) b.push({ t: 'Indicación clínica: ' + k.indicacion, antes: 6 });
    } else if (d.tipo === 'referencia') { b.push({ t: 'Referido a: ' + (k.destino || ''), neg: true }); b.push({ t: k.texto || '', antes: 6 }); }
    else b.push({ t: k.texto || '' });
    var imagenes = [];
    if (f.est && f.est.firma) imagenes.push({ nombre: 'Firma', datos: f.est.firma.datos, w: f.est.firma.w, h: f.est.firma.h });
    if (f.est && f.est.sello) imagenes.push({ nombre: 'Sello', datos: f.est.sello.datos, w: f.est.sello.w, h: f.est.sello.h });
    b.push({ firma: 'Firma y sello del médico', sub: f.mb.profesional || f.mb.nombre, imagenes: imagenes.map(function (i) { return i.nombre; }) });
    if (d.estado === 'anulado' || d.estado === 'sustituido') b.push({ t: 'DOCUMENTO ' + d.estado.toUpperCase() + ': ' + (d.motivo || ''), neg: true, color: [0.66, 0.25, 0.23], antes: 12 });
    return { titulo: (TIPOS_DOC[d.tipo] || 'Documento') + ' ' + (d.folio || ''), marca: d.folio ? '' : 'BORRADOR SIN EMITIR', pie: 'Altair Health', imagenes: imagenes, membrete: { nombre: f.mb.profesional || f.mb.nombre, lineas: lineasMembrete(f.mb) }, folio: d.folio || '', fecha: soloFecha(String(f.fecha || '').slice(0, 10)), bloques: b };
  }
  var docAbierto = null;
  function vistaEmitido(d, m) {
    return Promise.all([cargarPaciente(d.paciente_id), datosConsultorio(d.consultorio_id)]).then(function (r) {
      var p = r[0], cons = r[1]; if (!p) return noEsta;
      var f = fuenteDoc(d, cons, p), med = esMedico(), acc = [];
      docAbierto = { d: d, f: f };
      if ((d.estado === 'borrador' || d.estado === 'revision') && puede('preparar')) acc.push('<a class="btn sec" href="#/m/documento/' + d.id + '/editar">' + ico('lapiz') + 'Editar borrador</a>');
      if (d.estado === 'borrador' && !med) acc.push('<button class="btn" data-a="doc-revision" data-id="' + d.id + '">' + ico('enviar') + 'Enviar a revisión del médico</button>');
      if ((d.estado === 'borrador' || d.estado === 'revision') && med) acc.push('<button class="btn" data-a="doc-aprobar" data-id="' + d.id + '">' + ico('check') + 'Aprobar y emitir</button>');
      if (['listo', 'retirado'].indexOf(d.estado) >= 0 && med) acc.push('<button class="btn libre" data-a="publicar-doc" data-id="' + d.id + '" data-p="' + p.id + '" data-nombre="' + esc(p.nombre + ' ' + p.apellido) + '" data-ci="' + esc(cedulaTxt(p.tipo_doc, p.cedula)) + '">' + ico('enviar') + 'Publicar al paciente</button>');
      if (d.estado === 'publicado' && med) acc.push('<button class="btn peligro" data-a="retirar-doc" data-id="' + d.id + '">Retirar del portal</button>');
      acc.push('<button class="btn sec" data-a="doc-imprimir">Imprimir</button><button class="btn sec" data-a="doc-pdf">' + ico('docs') + 'Descargar PDF</button>');
      if (['listo', 'publicado', 'retirado'].indexOf(d.estado) >= 0 && med) acc.push('<button class="btn sec" data-a="doc-sustituir" data-id="' + d.id + '">Sustituir</button><button class="btn peligro" data-a="doc-anular" data-id="' + d.id + '">Anular</button>');
      var aviso = d.estado === 'borrador' ? nota('', '<b>Borrador.</b> Al aprobarlo se le asigna folio y se congelan el membrete y los datos del paciente.') :
        d.estado === 'revision' ? nota('pend', '<b>Espera la aprobación del médico.</b>') :
        d.estado === 'listo' ? nota('libre', '<b>Emitido ' + esc(d.folio) + '.</b> Listo para imprimir y firmar. Aún no lo ve el paciente.') :
        d.estado === 'publicado' ? nota('libre', '<b>Visible para el paciente</b> desde el ' + esc(fecha(d.publicado)) + '.') :
        d.estado === 'sustituido' ? nota('anul', '<b>Sustituido.</b> ' + esc(d.motivo || '')) : d.estado === 'anulado' ? nota('anul', '<b>Anulado.</b> ' + esc(d.motivo || '')) : d.estado === 'retirado' ? nota('anul', '<b>Retirado del portal.</b> ' + esc(d.motivo || '')) : '';
      return { titulo: d.titulo, html: cab(esc(d.titulo) + (d.folio ? ' · <span class="num">' + esc(d.folio) + '</span>' : ''), esc(p.nombre + ' ' + p.apellido) + ' · C.I. ' + esc(cedulaTxt(p.tipo_doc, p.cedula)) + (d.version > 1 ? ' · versión ' + d.version : ''), pilotoDoc(d.estado), ['m/documentos?f=todos', 'Documentos']) +
        '<div style="margin-bottom:16px">' + aviso + '</div>' +
        '<div class="cols"><div>' + hojaDoc(d, f) + '</div><div class="pila"><div class="caja caja-cuerpo no-imprimir" style="display:grid;gap:8px">' + acc.join('') + '</div>' +
        (d.consulta_id && puede('clinico') ? '<a class="btn fantasma no-imprimir" href="#/m/consulta/' + d.consulta_id + '">' + ico('atras') + 'Volver a la consulta</a>' : '') + '</div></div>' };
    });
  }
  ACC['doc-pdf'] = function () { if (!docAbierto) return; var d = docAbierto.d; window.AltairPDF.descargar(pdfDoc(d, docAbierto.f), (d.folio || d.tipo) + '.pdf'); };
  ACC['doc-imprimir'] = function () { document.body.classList.add('imprimiendo'); window.print(); setTimeout(function () { document.body.classList.remove('imprimiendo'); }, 500); };
  ACC['doc-revision'] = function (el) { rpc('altair_enviar_revision', { p_id: el.dataset.id }).then(function () { avisar('Enviado a revisión del médico'); render(); }, function (e) { avisar(msg(e)); }); };
  ACC['doc-aprobar'] = function (el) {
    sb.from('altair_firmas').select('firma').eq('consultorio_id', miembro().consultorio_id).maybeSingle().then(function (r) {
      var hay = !!(r.data && r.data.firma);
      dialogo({ titulo: 'Aprobar y emitir', texto: 'Se asigna folio y se guarda una versión final con tu nombre y la fecha. Ya no se edita: para corregir, se anula o se sustituye.', confirmar: 'Aprobar y emitir',
        cuerpo: hay ? '<label class="check"><input type="checkbox" name="firma"> Estampar mi firma y sello cargados</label><p class="texto-2 chico" style="margin:0">Si no lo marcas, se imprime para firmar y sellar a mano.</p>' : '<p class="texto-2 chico" style="margin:0">Se imprime para firmar y sellar a mano. Puedes cargar tu firma y sello en Consultorio.</p>',
        alAceptar: function (d, f) { return rpc('altair_aprobar_documento', { p_id: el.dataset.id, p_con_firma: !!(f.firma && f.firma.checked) }).then(function (fol) { avisar('Emitido ' + fol); render(); }); } });
    });
  };
  ACC['doc-anular'] = function (el) {
    dialogo({ titulo: 'Anular documento', texto: 'Queda marcado como anulado, con el motivo y tu nombre. Si estaba publicado, el paciente deja de verlo.', peligro: true, confirmar: 'Anular',
      cuerpo: '<label class="campo"><span>Motivo</span><textarea name="motivo" required></textarea></label>',
      alAceptar: function (d) { return rpc('altair_anular_documento', { p_id: el.dataset.id, p_motivo: d.motivo }).then(function () { avisar('Documento anulado'); render(); }); } });
  };
  ACC['doc-sustituir'] = function (el) {
    dialogo({ titulo: 'Sustituir documento', texto: 'El documento actual queda como sustituido y se abre un borrador nuevo con el mismo contenido para corregirlo.', confirmar: 'Sustituir',
      cuerpo: '<label class="campo"><span>Motivo</span><textarea name="motivo" required></textarea></label>',
      alAceptar: function (d) { return rpc('altair_sustituir_documento', { p_id: el.dataset.id, p_motivo: d.motivo }).then(function (nid) { avisar('Borrador de sustitución creado'); ir('m/documento/' + nid + '/editar'); }); } });
  };
  ACC['nuevo-doc'] = function (el) {
    dialogo({ titulo: 'Nuevo documento', cuerpo: '<label class="campo"><span>Tipo</span><select name="tipo">' + Object.keys(TIPOS_DOC).map(function (t) { return '<option value="' + t + '">' + TIPOS_DOC[t] + '</option>'; }).join('') + '</select></label>', confirmar: 'Crear',
      alAceptar: function (d) { ir('m/documento/nuevo?tipo=' + d.tipo + '&p=' + el.dataset.p + (el.dataset.consulta ? '&consulta=' + el.dataset.consulta : '')); } });
  };

  ruta('m/documento/nuevo', function (qs) {
    return personal('documentos', 'preparar', function () {
      if (!qs.p || !TIPOS_DOC[qs.tipo]) return { ir: 'm/documentos' };
      var co = qs.consulta && puede('clinico') ? sb.from('altair_consultas').select('datos,creada').eq('id', qs.consulta).maybeSingle().then(falla) : Promise.resolve(null);
      return Promise.all([co, cargarPaciente(qs.p)]).then(function (r) {
        var c = r[0] && r[0].datos || {}, p = r[1], k = {}; if (!p) return noEsta;
        if (qs.tipo === 'recipe') k = { items: [], nota: c.seguimiento || '' };
        if (qs.tipo === 'orden-lab') k = { examenes: [], otros: '', indicacion: c.diagnostico || c.motivo || '' };
        if (qs.tipo === 'orden-imagen') k = { estudio: 'Radiografía', region: '', indicacion: c.diagnostico || c.motivo || '' };
        if (qs.tipo === 'informe' || qs.tipo === 'resumen') k = { texto: [c.motivo && 'Motivo de consulta: ' + c.motivo, c.evolucion && 'Enfermedad actual: ' + c.evolucion, c.evaluacion && 'Evaluación: ' + c.evaluacion, c.diagnostico && 'Diagnóstico: ' + c.diagnostico, c.plan && 'Plan: ' + c.plan, c.indicaciones && 'Indicaciones: ' + c.indicaciones].filter(Boolean).join('\n\n') };
        if (qs.tipo === 'constancia') k = { texto: 'Se hace constar que ' + p.nombre + ' ' + p.apellido + ', C.I. ' + cedulaTxt(p.tipo_doc, p.cedula) + ', asistió a consulta médica el día ' + soloFecha(String((r[0] && r[0].creada) || new Date().toISOString()).slice(0, 10)) + '.' };
        if (qs.tipo === 'referencia') k = { destino: '', texto: c.diagnostico || c.motivo ? 'Paciente con ' + (c.diagnostico || c.motivo) + '. Se refiere para evaluación.' : '' };
        return rpc('altair_crear_documento', { p_paciente: p.id, p_consulta: qs.consulta || null, p_tipo: qs.tipo, p_contenido: k }).then(function (id) { location.replace('#/m/documento/' + id + '/editar'); return { titulo: 'Creando', html: esqueleto(3) }; });
      });
    });
  });

  var edDoc = null, tDoc = null;
  function guardarDoc() {
    if (!edDoc) return Promise.resolve();
    var e = document.getElementById('estado-doc'); if (e) e.textContent = 'Guardando…';
    return rpc('altair_guardar_documento', { p_id: edDoc.id, p_contenido: edDoc.contenido }).then(function (t) { var e2 = document.getElementById('estado-doc'); if (e2) e2.textContent = 'Borrador guardado · ' + fecha(t); }, function (err) { var e3 = document.getElementById('estado-doc'); if (e3) { e3.textContent = 'No se pudo guardar: ' + msg(err); e3.className = 'piloto anul'; } throw err; });
  }
  function programarGuardado() { var e = document.getElementById('estado-doc'); if (e) { e.textContent = 'Guardando…'; e.className = 'piloto pend'; } clearTimeout(tDoc); tDoc = setTimeout(guardarDoc, 700); }
  function itemsHtml(k) {
    return (k.items || []).length ? (k.items || []).map(function (it, i) {
      return '<div class="renglon" data-i="' + i + '"><div class="renglon-cab"><div><b>' + esc(it.dci + ' ' + (it.concentracion || '')) + '</b><div class="texto-2 chico">' + esc([it.forma, it.presentacion, it.marca, it.laboratorio].filter(Boolean).join(' · ')) + ' · <span class="' + (it.fuente === 'Entrada manual' ? 'piloto pend' : '') + '">' + esc(it.fuente || '') + '</span></div></div><button class="btn chico fantasma" type="button" data-a="quitar-item" data-i="' + i + '" aria-label="Quitar">Quitar</button></div>' +
        (controlado(it.dci) ? '<div style="margin-top:10px">' + nota('anul', '<b>Medicamento controlado.</b> No se puede emitir en este récipe. Quítalo y usa el récipe especial oficial.') + '</div>' : '') +
        '<div class="renglon-campos"><label class="campo"><span>Cantidad</span><input data-item="' + i + '" data-k="cantidad" value="' + esc(it.cantidad || '') + '" placeholder="1 caja"></label><label class="campo"><span>Indicación</span><input data-item="' + i + '" data-k="indicacion" value="' + esc(it.indicacion || '') + '" placeholder="1 tableta cada 24 horas" required></label><label class="campo"><span>Duración</span><input data-item="' + i + '" data-k="duracion" value="' + esc(it.duracion || '') + '" placeholder="30 días"></label></div></div>';
    }).join('') : '<p class="texto-2" style="margin:0">Busca un medicamento en el catálogo o agrégalo a mano.</p>';
  }
  ruta('m/documento/:id/editar', function (id) {
    return personal('documentos', 'preparar', function () {
      return cargarControlados().then(function () { return sb.from('altair_documentos').select('*').eq('id', id).maybeSingle().then(falla); }).then(function (d) {
        if (!d) return noEsta;
        if ((d.estado !== 'borrador' && d.estado !== 'revision') || d.tipo === 'resultado') return { ir: 'm/documento/' + d.id };
        return cargarPaciente(d.paciente_id).then(function (p) {
          if (!p) return noEsta;
          edDoc = d; d.contenido = d.contenido || {}; var k = d.contenido, cuerpo = '';
          if (d.tipo === 'recipe') {
            cuerpo = '<div class="caja"><div class="caja-cab"><h2>Catálogo</h2><a class="texto-2 chico" href="#/m/catalogo">Catálogo y favoritos</a></div><div class="caja-cuerpo"><div class="rejilla-form dos"><label class="campo"><span>Genérico o marca</span><input id="busca-med" autocomplete="off" placeholder="losartán, metformina…"></label><label class="campo"><span>Laboratorio (opcional)</span><select id="filtro-lab"><option value="">Todos</option></select></label></div><ul class="cat-res" id="res-med" aria-live="polite"></ul>' +
              '<button class="btn sec chico" type="button" data-a="item-manual" style="margin-top:10px">Agregar entrada manual</button></div></div>' +
              '<div class="caja"><div class="caja-cab"><h2>Medicamentos e indicaciones</h2></div><div class="caja-cuerpo pila" id="items">' + itemsHtml(k) + '</div></div>' +
              '<div class="caja caja-cuerpo"><label class="campo"><span>Nota (opcional)</span><textarea data-doc="nota">' + esc(k.nota || '') + '</textarea></label></div>';
          } else if (d.tipo === 'orden-lab') {
            cuerpo = '<div class="caja caja-cuerpo pila"><fieldset style="border:0;padding:0;margin:0;display:grid;gap:8px"><legend class="texto-2 chico" style="margin-bottom:6px">Exámenes</legend>' + EXAMENES.map(function (e) { return '<label class="check"><input type="checkbox" data-examen="' + esc(e) + '"' + ((k.examenes || []).indexOf(e) >= 0 ? ' checked' : '') + '> ' + esc(e) + '</label>'; }).join('') + '</fieldset>' +
              '<label class="campo"><span>Otros exámenes</span><textarea data-doc="otros">' + esc(k.otros || '') + '</textarea></label><label class="campo"><span>Indicación clínica</span><input data-doc="indicacion" value="' + esc(k.indicacion || '') + '"></label></div>';
          } else if (d.tipo === 'orden-imagen') {
            cuerpo = '<div class="caja caja-cuerpo pila"><label class="campo"><span>Estudio</span><select data-doc="estudio">' + ESTUDIOS.map(function (e) { return '<option' + (k.estudio === e ? ' selected' : '') + '>' + e + '</option>'; }).join('') + '</select></label><label class="campo"><span>Región</span><input data-doc="region" value="' + esc(k.region || '') + '" placeholder="Tórax PA y lateral"></label><label class="campo"><span>Indicación clínica</span><input data-doc="indicacion" value="' + esc(k.indicacion || '') + '"></label></div>';
          } else if (d.tipo === 'referencia') {
            cuerpo = '<div class="caja caja-cuerpo pila"><label class="campo"><span>Referido a</span><input data-doc="destino" value="' + esc(k.destino || '') + '" placeholder="Cardiología"></label><label class="campo"><span>Resumen</span><textarea data-doc="texto" style="min-height:180px">' + esc(k.texto || '') + '</textarea></label></div>';
          } else cuerpo = '<div class="caja caja-cuerpo"><label class="campo"><span>Texto</span><textarea data-doc="texto" style="min-height:260px">' + esc(k.texto || '') + '</textarea></label></div>';
          return { titulo: 'Editar ' + d.titulo, html: cab('Editar ' + esc(TIPOS_DOC[d.tipo] || d.titulo), esc(p.nombre + ' ' + p.apellido) + ' · C.I. ' + esc(cedulaTxt(p.tipo_doc, p.cedula)) + ' · los datos del paciente ya están puestos', '<span class="piloto pend" id="estado-doc" role="status">Borrador guardado · ' + esc(fecha(d.actualizado)) + '</span>', ['m/documento/' + d.id, 'Ver documento']) +
            '<div class="pila">' + cuerpo + '<div><a class="btn" href="#/m/documento/' + d.id + '" data-a="doc-listo">Listo, ver documento</a></div></div>',
            after: function () { if (d.tipo === 'recipe') iniciarCatalogo(); } };
        });
      });
    });
  });
  ACC['doc-listo'] = function (el) { clearTimeout(tDoc); guardarDoc().then(function () { ir(el.getAttribute('href').slice(2)); }, function (e) { avisar(msg(e)); }); };
  document.addEventListener('input', function (ev) {
    var el = ev.target; if (!edDoc || location.hash.indexOf('#/m/documento/' + edDoc.id + '/editar') !== 0) return;
    if (el.id === 'busca-med') { buscarMed(); return; }
    var k = edDoc.contenido;
    if (el.dataset.doc) { k[el.dataset.doc] = el.value; programarGuardado(); }
    else if (el.dataset.item) { k.items[Number(el.dataset.item)][el.dataset.k] = el.value; programarGuardado(); }
    else if (el.dataset.examen !== undefined) { k.examenes = Array.prototype.map.call(document.querySelectorAll('[data-examen]:checked'), function (x) { return x.dataset.examen; }); programarGuardado(); }
  });
  document.addEventListener('change', function (ev) {
    if (!edDoc) return; var el = ev.target;
    if (el.dataset.examen !== undefined || (el.tagName === 'SELECT' && el.dataset.doc)) el.dispatchEvent(new Event('input', { bubbles: true }));
    if (el.id === 'filtro-lab') buscarMed();
  });
  var catalogo = [], favs = {};
  function iniciarCatalogo() {
    Promise.all([sb.from('altair_medicamentos').select('*').neq('estado', 'inactivo').order('dci').limit(1000).then(falla), sb.from('altair_favoritos').select('medicamento_id').then(falla), cargarControlados()]).then(function (r) {
      catalogo = r[0]; favs = {}; r[1].forEach(function (x) { favs[x.medicamento_id] = true; });
      var labs = {}; catalogo.forEach(function (m) { if (m.laboratorio) labs[m.laboratorio] = 1; });
      var sel = document.getElementById('filtro-lab'); if (sel) sel.innerHTML = '<option value="">Todos</option>' + Object.keys(labs).sort().map(function (l) { return '<option>' + esc(l) + '</option>'; }).join('');
      buscarMed();
    });
  }
  function sinTilde(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function buscarMed() {
    var ul = document.getElementById('res-med'); if (!ul) return;
    var t = sinTilde((document.getElementById('busca-med') || {}).value), lab = (document.getElementById('filtro-lab') || {}).value;
    var r = catalogo.filter(function (m) {
      if (lab && m.laboratorio !== lab) return false;
      if (!t) return favs[m.id];
      return [m.dci, m.marca].concat(m.sinonimos || []).some(function (x) { return sinTilde(x).indexOf(t) >= 0; });
    }).sort(function (a, b) { return (favs[b.id] ? 1 : 0) - (favs[a.id] ? 1 : 0); }).slice(0, 12);
    ul.innerHTML = r.length ? r.map(function (m) { return '<li><button type="button" class="opcion" data-a="agregar-med" data-id="' + m.id + '" style="width:100%;text-align:left"><span><span class="t"><b>' + esc(m.dci) + ' ' + esc(m.concentracion || '') + '</b>' + (favs[m.id] ? ' · favorito' : '') + (controlado(m.dci) ? ' ' + piloto('Controlado', 'anul') : '') + '</span><span class="s" style="display:block">' + esc([m.forma, m.presentacion, m.marca, m.laboratorio].filter(Boolean).join(' · ')) + ' · ' + esc(m.fuente) + '</span></span></button></li>'; }).join('')
      : '<li class="texto-2 chico" style="padding:8px 0">' + (t ? 'Sin resultados. Puedes agregarlo como entrada manual.' : 'Escribe para buscar. Tus favoritos aparecen primero.') + '</li>';
  }
  var CONTROLADOS = null;
  function cargarControlados() { if (CONTROLADOS) return Promise.resolve(CONTROLADOS); return sb.from('altair_controlados').select('termino,grupo').then(falla).then(function (l) { CONTROLADOS = l || []; return CONTROLADOS; }, function () { return []; }); }
  function controlado(dci) { var t = sinTilde(dci); return (CONTROLADOS || []).filter(function (c) { return t.indexOf(sinTilde(c.termino)) >= 0; })[0] || null; }
  function avisoControlado(c, dci) { dialogo({ titulo: 'Medicamento controlado', texto: esc(dci) + ' es un ' + esc(c.grupo) + '. Se receta en el récipe especial oficial, no en un récipe común, así que Altair no lo agrega.', confirmar: false, cancelar: 'Entendido' }); }
  function repintarItems() { var c = document.getElementById('items'); if (c) c.innerHTML = itemsHtml(edDoc.contenido); }
  ACC['agregar-med'] = function (el) {
    var m = catalogo.filter(function (x) { return x.id === el.dataset.id; })[0]; if (!m) return;
    var ctl = controlado(m.dci); if (ctl) { avisoControlado(ctl, m.dci); return; }
    edDoc.contenido.items = (edDoc.contenido.items || []).concat([{ medicamento_id: m.id, dci: m.dci, concentracion: m.concentracion, forma: m.forma, presentacion: m.presentacion, marca: m.marca, laboratorio: m.laboratorio, fuente: m.fuente, cantidad: '', indicacion: '' }]);
    repintarItems(); programarGuardado(); var ult = document.querySelector('#items .renglon:last-child [data-k="indicacion"]'); if (ult) ult.focus();
  };
  ACC['quitar-item'] = function (el) { edDoc.contenido.items.splice(Number(el.dataset.i), 1); repintarItems(); programarGuardado(); };
  ACC['item-manual'] = function () {
    dialogo({ titulo: 'Entrada manual', texto: 'Queda identificada como «entrada manual» en el récipe.',
      cuerpo: '<label class="campo"><span>Principio activo (DCI)</span><input name="dci" required></label><div class="rejilla-form dos"><label class="campo"><span>Concentración</span><input name="concentracion"></label><label class="campo"><span>Forma</span><input name="forma"></label></div><label class="campo"><span>Presentación</span><input name="presentacion"></label>',
      confirmar: 'Agregar', alAceptar: function (d) { var ctl = controlado(d.dci); if (ctl) throw new Error(d.dci + ' es un medicamento controlado (' + ctl.grupo + '): va en el récipe especial oficial, no en uno común.'); edDoc.contenido.items = (edDoc.contenido.items || []).concat([{ dci: d.dci, concentracion: d.concentracion, forma: d.forma, presentacion: d.presentacion, fuente: 'Entrada manual', cantidad: '', indicacion: '' }]); repintarItems(); programarGuardado(); } });
  };

  ruta('m/catalogo', function () {
    return personal('catalogo', 'medico', function (m) {
      return Promise.all([sb.from('altair_medicamentos').select('*').order('dci').limit(1000).then(falla), sb.from('altair_favoritos').select('medicamento_id').then(falla), cargarControlados()]).then(function (r) {
        var fav = {}; r[1].forEach(function (x) { fav[x.medicamento_id] = true; });
        return { titulo: 'Catálogo', html: cab('Catálogo de medicamentos', 'Agrega las presentaciones que usas y marca tus favoritos. Aparecen al preparar un récipe.', '<button class="btn" data-a="nuevo-med">' + ico('nueva') + 'Agregar medicamento</button>') +
          (r[0].some(function (x) { return x.estado === 'muestra'; }) ? nota('pend', 'Las entradas «Muestra (sin verificar)» no son una fuente oficial. Revisa cada presentación antes de recetar.') : '') +
          '<div class="caja" style="margin-top:16px"><ul class="lista">' + r[0].map(function (x) { return '<li class="item apila"><span class="t">' + esc(x.dci + ' ' + (x.concentracion || '')) + (x.estado === 'inactivo' ? ' · inactivo' : '') + '</span><span class="s">' + esc([x.forma, x.presentacion, x.marca, x.laboratorio, x.fuente].filter(Boolean).join(' · ')) + (x.registro ? ' · Reg. ' + esc(x.registro) : '') + '</span><span class="d"><button class="btn chico ' + (fav[x.id] ? '' : 'sec') + '" data-a="fav" data-id="' + x.id + '" data-on="' + (fav[x.id] ? 1 : '') + '" aria-pressed="' + !!fav[x.id] + '">' + (fav[x.id] ? 'Favorito' : 'Marcar favorito') + '</button>' + (x.consultorio_id ? '<button class="btn chico fantasma" data-a="estado-med" data-id="' + x.id + '" data-v="' + (x.estado === 'inactivo' ? 'activo' : 'inactivo') + '">' + (x.estado === 'inactivo' ? 'Reactivar' : 'Desactivar') + '</button>' : '') + '</span></li>'; }).join('') + '</ul></div>' };
      });
    });
  });
  ACC['fav'] = function (el) {
    var op = el.dataset.on ? sb.from('altair_favoritos').delete().eq('user_id', cuenta.user_id).eq('medicamento_id', el.dataset.id) : sb.from('altair_favoritos').insert({ user_id: cuenta.user_id, medicamento_id: el.dataset.id });
    op.then(falla).then(function () { render(); }, function (e) { avisar(msg(e)); });
  };
  ACC['estado-med'] = function (el) { sb.from('altair_medicamentos').update({ estado: el.dataset.v }).eq('id', el.dataset.id).then(falla).then(function () { render(); }, function (e) { avisar(msg(e)); }); };
  ACC['nuevo-med'] = function () {
    dialogo({ titulo: 'Agregar medicamento', texto: 'Queda en el catálogo de tu consultorio.',
      cuerpo: '<label class="campo"><span>Principio activo (DCI)</span><input name="dci" required></label><label class="campo"><span>Sinónimos de búsqueda (separados por coma)</span><input name="sinonimos"></label><div class="rejilla-form dos"><label class="campo"><span>Marca</span><input name="marca"></label><label class="campo"><span>Laboratorio</span><input name="laboratorio"></label></div><div class="rejilla-form dos"><label class="campo"><span>Forma</span><input name="forma"></label><label class="campo"><span>Concentración</span><input name="concentracion"></label></div><label class="campo"><span>Presentación</span><input name="presentacion"></label><div class="rejilla-form dos"><label class="campo"><span>Registro sanitario</span><input name="registro"></label><label class="campo"><span>Fuente</span><input name="fuente" value="Consultorio" required></label></div>',
      confirmar: 'Agregar', alAceptar: function (d) {
        return sb.from('altair_medicamentos').insert({ consultorio_id: miembro().consultorio_id, dci: d.dci, sinonimos: (d.sinonimos || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean), marca: d.marca || null, laboratorio: d.laboratorio || null, forma: d.forma || null, concentracion: d.concentracion || null, presentacion: d.presentacion || null, registro: d.registro || null, fuente: d.fuente, revisado: new Date().toISOString().slice(0, 10), estado: 'activo' }).then(falla).then(function () { avisar('Medicamento agregado'); render(); });
      } });
  };


  /* ---------- Firma y sello (Etapa 5) ---------- */
  function pintarFirmas() {
    var cont = document.getElementById('firmas'); if (!cont) return;
    sb.from('altair_firmas').select('firma,sello,actualizado').eq('consultorio_id', miembro().consultorio_id).maybeSingle().then(falla).then(function (f) {
      f = f || {};
      cont.innerHTML = '<div class="rejilla-form dos">' + [['firma', 'Firma'], ['sello', 'Sello']].map(function (x) {
        var v = f[x[0]];
        return '<div class="campo"><span>' + x[1] + '</span><div style="border:1px dashed var(--linea);border-radius:10px;min-height:110px;display:grid;place-items:center;background:#fff;padding:8px">' + (v ? '<img src="' + esc(v.datos) + '" alt="' + x[1] + ' cargada" style="max-height:96px;width:auto">' : '<span class="texto-2 chico">Sin cargar</span>') + '</div>' +
          '<label class="btn sec chico" style="margin-top:8px;justify-self:start">' + (v ? 'Cambiar' : 'Cargar imagen') + '<input type="file" accept="image/png,image/jpeg" data-firma="' + x[0] + '" class="visually-hidden"></label>' +
          (v ? '<button class="btn chico fantasma" data-a="quitar-firma" data-k="' + x[0] + '">Quitar</button>' : '') + '</div>';
      }).join('') + '</div>' + (f.actualizado ? '<p class="texto-2 chico" style="margin:10px 0 0">Actualizado ' + esc(fecha(f.actualizado)) + '. Los documentos ya emitidos conservan la firma con la que se emitieron.</p>' : '<p class="texto-2 chico" style="margin:10px 0 0">Usa una foto o escaneo con fondo blanco. Se guarda reducida, en JPEG.</p>');
    }, function (e) { cont.innerHTML = error(e); });
  }
  /* Convierte la imagen a JPEG con fondo blanco, máximo 600 px de ancho */
  function aJpeg(file) {
    return new Promise(function (ok, mal) {
      var img = new Image(), url = window.URL.createObjectURL(file);
      img.onload = function () {
        var esc_ = Math.min(1, 600 / img.naturalWidth), w = Math.round(img.naturalWidth * esc_), h = Math.round(img.naturalHeight * esc_);
        var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
        window.URL.revokeObjectURL(url); ok({ datos: c.toDataURL('image/jpeg', 0.86), w: w, h: h });
      };
      img.onerror = function () { window.URL.revokeObjectURL(url); mal(new Error('La imagen no se pudo leer.')); };
      img.src = url;
    });
  }
  document.addEventListener('change', function (ev) {
    var el = ev.target; if (!el.dataset || !el.dataset.firma || !el.files[0]) return;
    var k = el.dataset.firma, file = el.files[0];
    if (file.size > 5 * 1048576) { avisar('La imagen pasa de 5 MB.'); return; }
    tipoReal(file).then(function (t) {
      if (!t || t[0] === 'application/pdf') throw new Error('Usa una imagen PNG o JPG.');
      return aJpeg(file);
    }).then(function (j) {
      var fila = { consultorio_id: miembro().consultorio_id, actualizado: new Date().toISOString() }; fila[k] = j;
      return sb.from('altair_firmas').upsert(fila, { onConflict: 'consultorio_id' }).then(falla);
    }).then(function () { avisar(k === 'firma' ? 'Firma cargada' : 'Sello cargado'); pintarFirmas(); }, function (e) { avisar(msg(e)); });
  });
  ACC['quitar-firma'] = function (el) {
    var fila = { consultorio_id: miembro().consultorio_id, actualizado: new Date().toISOString() }; fila[el.dataset.k] = null;
    sb.from('altair_firmas').upsert(fila, { onConflict: 'consultorio_id' }).then(falla).then(function () { avisar('Quitado'); pintarFirmas(); }, function (e) { avisar(msg(e)); });
  };


  /* ---------- Agenda del personal y página pública (Etapa 7) ---------- */
  var DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  function hoyCaracas() { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Caracas' }); }
  function sumarDias(f, n) { var d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function hora12(h) { var p = String(h).split(':'), x = Number(p[0]); return ((x % 12) || 12) + ':' + p[1] + (x < 12 ? ' am' : ' pm'); }
  var EST_CITA = { confirmada: ['Confirmada', 'libre'], atendida: ['Atendida', 'info'], inasistencia: ['Inasistencia', 'anul'], cancelada: ['Cancelada', ''] };
  var agendaCfg = null;
  ruta('m/agenda', function (qs) {
    return personal('agenda', 'agenda', function (m) {
      var f = /^\d{4}-\d{2}-\d{2}$/.test(qs.f || '') ? qs.f : hoyCaracas();
      return Promise.all([rpc('altair_agenda_dia', { c: m.consultorio_id, p_fecha: f }), rpc('altair_config_agenda', { c: m.consultorio_id })]).then(function (r) {
        var a = r[0], cfg = r[1]; agendaCfg = cfg;
        var dia = DIAS[new Date(f + 'T12:00:00Z').getUTCDay()];
        var items = a.citas.map(function (c) { return { t: c.hora, html: filaCita(c) }; }).concat(a.bloqueos.map(function (b) { return { t: b.desde, html: '<li class="item apila"><span class="t">' + esc(hora12(b.desde)) + '–' + esc(hora12(b.hasta)) + ' · Bloqueado' + (b.motivo ? ' · ' + esc(b.motivo) : '') + '</span><span class="s">No se ofrece en la página pública</span><span class="d">' + piloto('Bloqueo', 'anul') + '<button class="btn chico fantasma" data-a="desbloquear" data-id="' + b.id + '">Quitar</button></span></li>' }; })).sort(function (x, y) { return x.t < y.t ? -1 : 1; });
        return { titulo: 'Agenda', html: cab('Agenda', dia + ' ' + esc(soloFecha(f)) + ' · hora de Venezuela' + (a.horario.length ? ' · atiende ' + a.horario.map(function (h) { return hora12(h.desde) + ' a ' + hora12(h.hasta); }).join(' y ') : ' · sin horario este día'), '<button class="btn" data-a="cita-manual" data-f="' + f + '">' + ico('nueva') + 'Nueva cita</button><button class="btn sec" data-a="bloquear" data-f="' + f + '">Bloquear horas</button>') +
          '<div class="chips" style="margin-bottom:14px;align-items:center"><a class="chip" href="#/m/agenda?f=' + sumarDias(f, -1) + '">' + ico('atras') + 'Anterior</a><a class="chip' + (f === hoyCaracas() ? ' activo' : '') + '" href="#/m/agenda">Hoy</a><a class="chip" href="#/m/agenda?f=' + sumarDias(f, 1) + '">Siguiente</a>' +
          '<form data-form="ir-fecha" style="display:flex;gap:6px;align-items:center"><label class="visually-hidden" for="fa">Fecha</label><input id="fa" type="date" name="f" value="' + f + '" class="entrada" style="min-height:38px;padding:6px 10px"><button class="btn sec chico" type="submit">Ir</button></form></div>' +
          (a.feriado ? nota('pend', '<b>Feriado:</b> ' + esc(a.feriado) + '. La página pública no ofrece turnos este día.') : '') +
          '<div class="caja" style="margin-top:12px">' + (items.length ? '<ul class="lista">' + items.map(function (x) { return x.html; }).join('') + '</ul>' : vacio('agenda', 'Sin citas este día', 'Las reservas de tu página y las que agendes aquí aparecen en esta lista.')) + '</div>' +
          '<p style="margin-top:14px"><a class="enlace-sub" href="#/m/agenda/ajustes">Horarios, servicios y feriados</a></p>' };
      });
    });
  });
  function filaCita(c) {
    var e = EST_CITA[c.estado] || [c.estado, ''];
    return '<li class="item apila"><span class="t"><span class="num">' + esc(hora12(c.hora)) + '</span> · ' + esc(c.paciente ? c.paciente.nombre : c.nombre) + '</span><span class="s">' + esc(c.servicio || '') + ' · ' + (c.origen === 'web' ? 'Reserva web' : 'Manual') + (c.contacto ? ' · ' + esc(c.contacto) : '') + (c.paciente ? '' : ' · sin ficha vinculada') + '</span>' +
      '<span class="d" style="flex-wrap:wrap;gap:6px">' + piloto(e[0], e[1]) +
      (c.estado === 'confirmada' ? '<button class="btn chico sec" data-a="estado-cita" data-id="' + c.id + '" data-v="atendida">Atendida</button><button class="btn chico sec" data-a="estado-cita" data-id="' + c.id + '" data-v="inasistencia">No vino</button><button class="btn chico fantasma" data-a="estado-cita" data-id="' + c.id + '" data-v="cancelada">Cancelar</button>' : '') +
      (c.paciente ? '<a class="btn chico fantasma" href="#/m/paciente/' + c.paciente.id + '">Ver ficha</a>' : '<button class="btn chico fantasma" data-a="vincular-cita" data-id="' + c.id + '" data-n="' + esc(c.nombre) + '">Vincular a ficha</button>') + '</span></li>';
  }
  FORMS['ir-fecha'] = function (f, d) { ir('m/agenda?f=' + d.f); };
  ACC['estado-cita'] = function (el) {
    var v = el.dataset.v, hacer = function () { return rpc('altair_estado_cita', { p_id: el.dataset.id, p_estado: v }).then(function () { avisar({ atendida: 'Marcada como atendida', inasistencia: 'Marcada como inasistencia', cancelada: 'Cita cancelada. El horario vuelve a estar libre.' }[v]); render(); }); };
    if (v === 'cancelada') dialogo({ titulo: 'Cancelar la cita', texto: 'El horario vuelve a ofrecerse en la página pública. Queda en el historial de la cita.', peligro: true, confirmar: 'Cancelar cita', cancelar: 'Volver', alAceptar: hacer });
    else hacer().catch(function (e) { avisar(msg(e)); });
  };
  ACC['cita-manual'] = function (el) {
    var cfg = agendaCfg || { servicios: [] };
    dialogo({ titulo: 'Nueva cita', texto: 'Reserva manual. Si el horario choca con otra cita o un bloqueo, el sistema no la guarda.',
      cuerpo: '<label class="campo"><span>Servicio</span><select name="servicio">' + cfg.servicios.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.nombre) + ' · ' + s.minutos + ' min</option>'; }).join('') + '</select></label>' +
        '<div class="rejilla-form dos"><label class="campo"><span>Fecha</span><input type="date" name="fecha" value="' + esc(el.dataset.f) + '" required></label><label class="campo"><span>Hora</span><input type="time" name="hora" required step="300"></label></div>' +
        '<label class="campo"><span>Paciente (cédula o nombre)</span><input name="busca" data-buscar-cita autocomplete="off" placeholder="Busca una ficha existente"></label><input type="hidden" name="paciente"><div id="res-cita" class="texto-2 chico"></div>' +
        '<label class="campo"><span>Nombre (si no tiene ficha)</span><input name="nombre"></label><label class="campo"><span>Teléfono o correo</span><input name="contacto"></label>',
      confirmar: 'Agendar', alAceptar: function (d) { return rpc('altair_cita_manual', { c: miembro().consultorio_id, p_servicio: d.servicio, p_fecha: d.fecha, p_hora: d.hora.slice(0, 5), p_nombre: d.nombre || null, p_contacto: d.contacto || null, p_paciente: d.paciente || null }).then(function () { avisar('Cita agendada'); ir('m/agenda?f=' + d.fecha); render(); }); } });
  };
  var tBuscaCita = null;
  document.addEventListener('input', function (ev) {
    var el = ev.target; if (!el.hasAttribute || !el.hasAttribute('data-buscar-cita')) return;
    clearTimeout(tBuscaCita); var t = el.value.trim(), out = document.getElementById('res-cita'), form = el.form;
    form.paciente.value = '';
    if (t.length < 2) { out.innerHTML = ''; return; }
    tBuscaCita = setTimeout(function () {
      var dg = digitos(t), c = sb.from('altair_pacientes').select('id,tipo_doc,cedula,nombre,apellido').eq('consultorio_id', miembro().consultorio_id).eq('archivado', false).limit(6);
      c = dg.length >= 3 ? c.like('cedula', '%' + dg + '%') : c.or('nombre.ilike.%' + t.replace(/[,()%]/g, '') + '%,apellido.ilike.%' + t.replace(/[,()%]/g, '') + '%');
      c.then(falla).then(function (l) { out.innerHTML = l.length ? l.map(function (p) { return '<button type="button" class="chip" data-a="elegir-pac" data-id="' + p.id + '" data-n="' + esc(p.nombre + ' ' + p.apellido) + '" style="margin:4px 4px 0 0">' + esc(p.nombre + ' ' + p.apellido) + ' · ' + esc(cedulaTxt(p.tipo_doc, p.cedula)) + '</button>'; }).join('') : 'Sin fichas con ese dato.'; });
    }, 250);
  });
  ACC['elegir-pac'] = function (el) { var f = el.closest('form'); f.paciente.value = el.dataset.id; f.busca.value = el.dataset.n; f.nombre.value = el.dataset.n; document.getElementById('res-cita').innerHTML = 'Ficha elegida: ' + esc(el.dataset.n); };
  ACC['vincular-cita'] = function (el) {
    dialogo({ titulo: 'Vincular a una ficha', texto: 'La reserva web no da acceso a la historia. Vincúlala a la ficha del paciente cuando llegue.',
      cuerpo: '<label class="campo"><span>Cédula o nombre</span><input name="busca" data-buscar-cita autocomplete="off" value="' + esc(el.dataset.n || '') + '"></label><input type="hidden" name="paciente"><input type="hidden" name="nombre"><div id="res-cita" class="texto-2 chico"></div>',
      confirmar: 'Vincular', alAceptar: function (d) { if (!d.paciente) throw new Error('Elige la ficha en la lista.'); return rpc('altair_vincular_cita', { p_id: el.dataset.id, p_paciente: d.paciente }).then(function () { avisar('Cita vinculada a la ficha'); render(); }); },
      despues: function (dl) { var i = dl.querySelector('[data-buscar-cita]'); i.dispatchEvent(new Event('input', { bubbles: true })); } });
  };
  ACC['bloquear'] = function (el) {
    dialogo({ titulo: 'Bloquear horas', texto: 'Pausas, ausencias o reuniones: esas horas desaparecen de la página pública.',
      cuerpo: '<label class="campo"><span>Fecha</span><input type="date" name="fecha" value="' + esc(el.dataset.f) + '" required></label><div class="rejilla-form dos"><label class="campo"><span>Desde</span><input type="time" name="desde" required></label><label class="campo"><span>Hasta</span><input type="time" name="hasta" required></label></div><label class="campo"><span>Motivo (solo personal)</span><input name="motivo"></label>',
      confirmar: 'Bloquear', alAceptar: function (d) { return rpc('altair_bloquear', { c: miembro().consultorio_id, p_fecha: d.fecha, p_desde: d.desde.slice(0, 5), p_hasta: d.hasta.slice(0, 5), p_motivo: d.motivo || null }).then(function () { avisar('Horas bloqueadas'); ir('m/agenda?f=' + d.fecha); render(); }); } });
  };
  ACC['desbloquear'] = function (el) { rpc('altair_desbloquear', { p_id: el.dataset.id }).then(function () { avisar('Bloqueo quitado'); render(); }, function (e) { avisar(msg(e)); }); };

  ruta('m/agenda/ajustes', function () {
    return personal('agenda', 'agenda', function (m) {
      return rpc('altair_config_agenda', { c: m.consultorio_id }).then(function (cfg) {
        var porDia = {}; cfg.horarios.forEach(function (h) { (porDia[h.dia] = porDia[h.dia] || []).push(h); });
        var r = cfg.reglas || {};
        var tramo = function (d, i, h) { return '<input type="time" name="h' + d + '_' + i + '_desde" value="' + esc(h ? h.desde : '') + '" class="entrada" style="min-height:40px;padding:6px 8px" aria-label="' + DIAS[d] + ' desde, tramo ' + (i + 1) + '"> a <input type="time" name="h' + d + '_' + i + '_hasta" value="' + esc(h ? h.hasta : '') + '" class="entrada" style="min-height:40px;padding:6px 8px" aria-label="' + DIAS[d] + ' hasta, tramo ' + (i + 1) + '">'; };
        return { titulo: 'Horarios y servicios', html: cab('Horarios y servicios', 'La página pública solo ofrece turnos dentro de estos horarios, sin feriados ni bloqueos. Hora de Venezuela.', null, ['m/agenda', 'Agenda']) +
          '<form data-form="ajustes-agenda" class="pila" novalidate>' +
          '<div class="caja"><div class="caja-cab"><h2>Días y horas de atención</h2></div><div class="caja-cuerpo pila">' + [1, 2, 3, 4, 5, 6, 0].map(function (d) { var hs = porDia[d] || []; return '<div style="display:grid;gap:6px"><b>' + DIAS[d] + '</b><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' + tramo(d, 0, hs[0]) + '<span class="texto-2 chico">y</span>' + tramo(d, 1, hs[1]) + '</div></div>'; }).join('') + '<p class="texto-2 chico" style="margin:0">Deja vacío lo que no atiendas. El segundo tramo sirve para la tarde.</p></div></div>' +
          '<div class="caja"><div class="caja-cab"><h2>Servicios</h2></div><div class="caja-cuerpo pila">' + cfg.servicios.concat([{ id: '', nombre: '', minutos: 20, publico: true }]).map(function (s, i) { return '<div class="rejilla-form dos" style="align-items:end"><label class="campo"><span>' + (s.id ? 'Servicio' : 'Nuevo servicio') + '</span><input name="s' + i + '_nombre" value="' + esc(s.nombre) + '"' + (s.id ? ' required' : ' placeholder="Opcional"') + '><input type="hidden" name="s' + i + '_id" value="' + esc(s.id) + '"></label><div style="display:flex;gap:10px;align-items:end"><label class="campo" style="flex:1"><span>Minutos</span><input type="number" min="5" max="240" step="5" name="s' + i + '_min" value="' + s.minutos + '"></label><label class="check" style="padding-bottom:12px"><input type="checkbox" name="s' + i + '_pub"' + (s.publico ? ' checked' : '') + '> En la web</label></div></div>'; }).join('') + '</div></div>' +
          '<div class="caja"><div class="caja-cab"><h2>Reglas de reserva</h2></div><div class="caja-cuerpo rejilla-form dos">' +
          '<label class="campo"><span>Cada cuántos minutos empieza un turno</span><input type="number" name="paso" min="5" max="120" step="5" value="' + (r.paso_min || 20) + '"></label>' +
          '<label class="campo"><span>Anticipación mínima (minutos)</span><input type="number" name="antic" min="0" step="15" value="' + (r.anticipacion_min != null ? r.anticipacion_min : 120) + '"></label>' +
          '<label class="campo"><span>Reservar hasta (días)</span><input type="number" name="ventana" min="1" max="120" value="' + (r.ventana_dias || 30) + '"></label>' +
          '<label class="campo"><span>Cancelar hasta (horas antes)</span><input type="number" name="plazo" min="0" max="168" value="' + (r.plazo_cancelacion_h != null ? r.plazo_cancelacion_h : 12) + '"></label></div></div>' +
          '<div class="caja"><div class="caja-cab"><h2>Feriados y ausencias de día completo</h2></div><div class="caja-cuerpo pila"><label class="campo"><span>Una fecha por línea: AAAA-MM-DD nombre</span><textarea name="feriados" placeholder="2026-12-24 Nochebuena">' + esc(cfg.feriados.map(function (x) { return x.fecha + ' ' + x.nombre; }).join('\n')) + '</textarea></label></div></div>' +
          '<div data-err></div><div><button class="btn" type="submit">Guardar</button></div></form>' };
      });
    });
  });
  FORMS['ajustes-agenda'] = function (f, d) {
    var horarios = [];
    [0, 1, 2, 3, 4, 5, 6].forEach(function (dd) { [0, 1].forEach(function (i) { var a = d['h' + dd + '_' + i + '_desde'], b = d['h' + dd + '_' + i + '_hasta']; if (a && b) horarios.push({ dia: dd, desde: a.slice(0, 5), hasta: b.slice(0, 5) }); else if (a || b) throw new Error('Completa las dos horas de ' + DIAS[dd] + '.'); }); });
    var servicios = [];
    for (var i = 0; d['s' + i + '_min'] !== undefined; i++) { if (!d['s' + i + '_nombre']) continue; servicios.push({ id: d['s' + i + '_id'] || '', nombre: d['s' + i + '_nombre'], minutos: Number(d['s' + i + '_min']), publico: !!f['s' + i + '_pub'].checked }); }
    var feriados = (d.feriados || '').split('\n').map(function (l) { var m = /^(\d{4}-\d{2}-\d{2})\s*(.*)$/.exec(l.trim()); return m ? { fecha: m[1], nombre: m[2] } : null; }).filter(Boolean);
    return rpc('altair_guardar_agenda', { c: miembro().consultorio_id, p_horarios: horarios, p_servicios: servicios, p_reglas: { paso_min: Number(d.paso), anticipacion_min: Number(d.antic), ventana_dias: Number(d.ventana), plazo_cancelacion_h: Number(d.plazo) }, p_feriados: feriados })
      .then(function () { avisar('Agenda guardada'); ir('m/agenda'); });
  };

  var CAMPOS_PAG = [['nombre', 'Nombre profesional'], ['especialidad', 'Especialidad'], ['credenciales', 'Credenciales (M.P.P.S., C.M.)'], ['descripcion', 'Descripción'], ['servicios', 'Servicios y duración'], ['ubicacion', 'Dirección'], ['telefono', 'Teléfono'], ['correo', 'Correo'], ['logo', 'Logo']];
  ruta('m/pagina', function () {
    return personal('pagina', 'medico', function (m) {
      return Promise.all([rpc('altair_config_agenda', { c: m.consultorio_id }), datosConsultorio(m.consultorio_id), sb.from('altair_consultorios').select('slug,verificacion,descripcion,correo').eq('id', m.consultorio_id).single().then(falla)]).then(function (r) {
        var pg = r[0].pagina || { campos: {} }, c = r[1], x = r[2], url = location.origin + location.pathname.replace(/app\/?$/, '') + 'medicos/' + x.slug;
        var ver = x.verificacion === 'verificado';
        return { titulo: 'Página pública', html: cab('Página pública', 'Elige qué se muestra. Nunca se publican fichas, cédulas, citas ajenas ni tu firma.', pg.publicada ? piloto('Publicada', 'libre') : piloto('Oculta', '')) +
          (ver ? '' : nota('pend', '<b>Tu página se publica cuando soporte apruebe tu verificación profesional.</b> Mientras tanto puedes prepararla.')) +
          '<div class="cols" style="margin-top:14px"><form class="caja" data-form="pagina"><div class="caja-cab"><h2>Campos visibles</h2></div>' + CAMPOS_PAG.map(function (k) { return interruptor(k[0], k[1], '', pg.campos && pg.campos[k[0]]); }).join('') +
          '<div class="caja-cuerpo" style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid var(--linea-2)"><button class="btn" type="submit" name="accion" value="publicar"' + (ver ? '' : ' disabled') + '>' + (pg.publicada ? 'Guardar cambios' : 'Publicar página') + '</button>' + (pg.publicada ? '<button class="btn sec" type="submit" name="accion" value="ocultar">Ocultar página</button>' : '<button class="btn sec" type="submit" name="accion" value="guardar">Guardar sin publicar</button>') + '</div><div data-err style="padding:0 18px 18px"></div></form>' +
          '<div class="pila"><div class="caja"><div class="caja-cab"><h2>Vista previa</h2></div><div class="caja-cuerpo" id="vista-pagina"></div></div>' +
          '<div class="caja caja-cuerpo"><span class="texto-2 chico">Tu dirección</span>' + enlaceCopia(url) + '<p class="texto-2 chico" style="margin:8px 0 0">' + (pg.publicada ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">Abrir mi página</a>' : 'Se activa al publicar.') + '</p></div></div></div>',
          after: function () { vistaPagina(c, x, pg.campos || {}, r[0].servicios); } };
      });
    });
  });
  var vistaDatos = null;
  function vistaPagina(c, x, campos, servicios) {
    vistaDatos = { c: c, x: x, servicios: servicios };
    var v = document.getElementById('vista-pagina'); if (!v) return;
    var k = campos;
    v.innerHTML = '<div style="border:1px solid var(--linea);border-radius:10px;padding:16px;background:#fff"><span class="grabado" style="font-size:13px;color:var(--tx3)">' + esc(c.nombre) + '</span>' +
      '<h3 style="margin:6px 0 2px;font-size:22px;letter-spacing:-.02em">' + esc(k.nombre ? c.profesional : c.nombre) + '</h3>' + (k.especialidad ? '<p style="margin:0;color:var(--tx2)">' + esc(c.especialidad) + '</p>' : '') +
      (k.credenciales && c.credenciales ? '<p class="texto-2 chico" style="margin:6px 0 0">' + esc(c.credenciales) + '</p>' : '') + (k.descripcion && x.descripcion ? '<p style="margin:10px 0 0">' + esc(x.descripcion) + '</p>' : '') +
      (k.servicios ? '<ul style="margin:10px 0 0;padding-left:18px">' + servicios.filter(function (s) { return s.publico; }).map(function (s) { return '<li>' + esc(s.nombre) + ' · ' + s.minutos + ' min</li>'; }).join('') + '</ul>' : '') +
      (k.ubicacion && c.direccion ? '<p class="texto-2 chico" style="margin:10px 0 0">' + esc(c.direccion) + '</p>' : '') + (k.telefono && c.telefono ? '<p class="texto-2 chico" style="margin:4px 0 0">' + esc(c.telefono) + '</p>' : '') + (k.correo && x.correo ? '<p class="texto-2 chico" style="margin:4px 0 0">' + esc(x.correo) + '</p>' : '') +
      '<div style="display:flex;gap:8px;margin-top:14px"><span class="btn chico">Agendar cita</span><span class="btn chico sec">Entrar al portal</span></div></div>';
  }
  document.addEventListener('change', function (ev) {
    var f = ev.target.form; if (!f || f.dataset.form !== 'pagina' || !vistaDatos) return;
    var k = {}; CAMPOS_PAG.forEach(function (c) { k[c[0]] = !!f[c[0]].checked; }); vistaPagina(vistaDatos.c, vistaDatos.x, k, vistaDatos.servicios);
  });
  FORMS['pagina'] = function (f) {
    var accion = f.dataset.accion || 'guardar', k = {};
    CAMPOS_PAG.forEach(function (c) { k[c[0]] = !!f[c[0]].checked; });
    var pub = accion === 'publicar' ? true : accion === 'ocultar' ? false : false;
    return rpc('altair_guardar_pagina', { c: miembro().consultorio_id, p_publicada: pub, p_campos: k }).then(function () { avisar(pub ? 'Página publicada' : accion === 'ocultar' ? 'Página oculta' : 'Cambios guardados'); render(); });
  };


  /* ---------- Suscripción, exportación y soporte (Etapa 6) ---------- */
  var ESTADO_PLAN = { pendiente: ['Pendiente del primer pago', 'pend'], activa: ['Activo', 'libre'], gracia: ['En período de gracia', 'pend'], suspendida: ['Suspendido', 'anul'], cancelada: ['Cancelado', 'anul'] };
  var TIPO_PAGO = { alta: 'Alta (instalación + primer mes)', renovacion: 'Renovación mensual', cobro_fallido: 'Cobro fallido', cancelacion: 'Cancelación', reactivacion: 'Reactivación' };
  function pestanasAdmin(act) {
    var t = [['admin', 'control', 'Centro de control', true], ['admin/consultorios', 'consultorios', 'Consultorios', true], ['admin/solicitudes', 'solicitudes', 'Solicitudes', true], ['admin/metricas', 'metricas', 'Métricas', true],
      ['admin/planes', 'planes', 'Planes y cobro', adminPuede('planes')], ['admin/controlados', 'controlados', 'Controlados', true], ['admin/equipo', 'equipo', 'Equipo', adminPuede('equipo')], ['admin/soporte', 'soporte', 'Acceso de soporte', adminPuede('acceso_clinico')]];
    return '<nav class="chips pestanas-admin" aria-label="Secciones de soporte">' + t.filter(function (x) { return x[3]; }).map(function (x) { return '<a class="chip' + (act === x[1] ? ' activo' : '') + '" href="#/' + x[0] + '"' + (act === x[1] ? ' aria-current="page"' : '') + '>' + x[2] + '</a>'; }).join('') + '</nav>';
  }
  function dinero(n, m) { return n == null ? '' : (m || 'USD') + ' ' + Number(n).toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: 2 }); }
  ruta('m/plan', function () {
    return personal('plan', 'medico', function (m) {
      return Promise.all([rpc('altair_mi_plan', { c: m.consultorio_id }), tasaBCV(), rpc('altair_cobro').catch(function () { return null; }), rpc('altair_mis_pagos_reportados', { c: m.consultorio_id }).catch(function () { return []; })]).then(function (rr) {
        var pl = rr[0], tasa = rr[1], cobro = rr[2] || {}, rep = rr[3] || [];
        var e = ESTADO_PLAN[pl.efectivo] || [pl.efectivo, ''], P = pl.plan;
        var aviso = pl.efectivo === 'pendiente' ? nota('pend', '<b>Tu plan espera el primer pago</b> (instalación más el primer mes: ' + esc(dinero(Number(P.instalacion) + Number(P.precio_mensual), P.moneda)) + '). Puedes configurar todo; la página se publica cuando el pago esté registrado y tu verificación aprobada.') :
          pl.efectivo === 'gracia' ? nota('pend', '<b>Período de gracia.</b> Registra tu pago antes del ' + esc(soloFecha(pl.gracia_hasta || pl.renueva)) + ' para no suspender tu página.') :
          pl.efectivo === 'suspendida' ? nota('anul', '<b>Plan suspendido por falta de pago.</b> Tus datos siguen guardados y puedes exportarlos. Escríbenos para reactivar.') :
          pl.efectivo === 'cancelada' ? nota('anul', '<b>Plan cancelado.</b> Tu página está oculta. Tus datos se conservan: expórtalos cuando quieras o reactiva el plan.') :
          nota('libre', '<b>Plan activo.</b> Próxima renovación: ' + esc(soloFecha(pl.renueva)) + '.');
        return { titulo: 'Plan y pagos', html: cab('Plan y pagos', esc(P.nombre), piloto(e[0], e[1])) + aviso +
          '<div class="cols" style="margin-top:16px"><div class="pila"><div class="caja caja-cuerpo"><div style="display:flex;align-items:baseline;gap:8px"><span class="texto-2">' + esc(P.moneda) + '</span><b style="font-size:48px;letter-spacing:-.04em;line-height:1">' + esc(String(P.precio_mensual)) + '</b><span class="texto-2">/ mes</span></div>' +
          '<p class="texto-2 chico" style="margin:6px 0 0">Instalación: ' + esc(dinero(P.instalacion, P.moneda)) + ' (pago único) · hasta ' + P.asistentes + ' asistentes · ' + P.almacenamiento_gb + ' GB para archivos</p></div>' +
          htmlPagar(P, pl, tasa, cobro, m) +
          '<div class="caja"><div class="caja-cab"><div><h2>Tus datos son tuyos</h2><span class="texto-2 chico">Si cancelas, tu página se oculta pero nada se borra. Puedes exportar todo en cualquier momento.</span></div></div><div class="caja-cuerpo" style="display:grid;gap:8px"><button class="btn sec" data-a="exportar">' + ico('docs') + 'Exportar mis datos (JSON y CSV)</button><p class="texto-2 chico" style="margin:0">Incluye pacientes, consultas, documentos emitidos, citas y bitácora. Los archivos cargados se descargan uno por uno desde Documentos.</p></div></div></div>' +
          (rep.length ? '<div class="caja"><div class="caja-cab"><h2>Pagos que reportaste</h2></div><ul class="lista">' + rep.map(function (x) { var e = { pendiente: ['En verificación', 'pend'], aprobado: ['Aprobado', 'libre'], rechazado: ['Rechazado', 'anul'] }[x.estado] || [x.estado, '']; return '<li class="item apila"><span class="t">' + esc(dinero(x.monto, x.moneda)) + ' · ' + esc(x.metodo) + ' ' + piloto(e[0], e[1]) + '</span><span class="s">Ref. ' + esc(x.referencia) + ' · ' + esc(soloFecha(x.fecha_pago)) + (x.nota && x.estado === 'rechazado' ? ' · Motivo: ' + esc(x.nota) : '') + '</span></li>'; }).join('') + '</ul></div>' : '') +
          '<div class="caja"><div class="caja-cab"><h2>Pagos registrados</h2></div>' + (pl.pagos.length ? '<ul class="lista">' + pl.pagos.map(function (x) { return '<li class="item apila"><span class="t">' + esc(TIPO_PAGO[x.tipo] || x.tipo) + (x.monto != null ? ' · ' + esc(dinero(x.monto, x.moneda)) : '') + '</span><span class="s">' + esc(fecha(x.fecha)) + (x.metodo ? ' · ' + esc(x.metodo) : '') + '</span></li>'; }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2 chico">Aún no hay pagos registrados.</div>') + '</div></div>' };
      });
    });
  });
  function bajar(nombre, tipo, texto) { var b = new Blob([texto], { type: tipo }), u = window.URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(function () { window.URL.revokeObjectURL(u); a.remove(); }, 1500); }
  function csv(filas, cols) { var q = function (v) { v = v == null ? '' : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; return '﻿' + cols.join(';') + '\n' + filas.map(function (f) { return cols.map(function (c) { return q(f[c]); }).join(';'); }).join('\n'); }
  ACC['exportar'] = function (el) {
    el.disabled = true; var c = miembro().consultorio_id, dia = hoyCaracas();
    rpc('altair_exportar', { c: c }).then(function (x) {
      bajar('altair-health-' + dia + '.json', 'application/json', JSON.stringify(x, null, 2));
      setTimeout(function () { bajar('pacientes-' + dia + '.csv', 'text/csv', csv(x.pacientes, ['tipo_doc', 'cedula', 'nombre', 'apellido', 'nacimiento', 'sexo', 'telefono', 'correo', 'antecedentes', 'alergias', 'medicamentos', 'archivado', 'creado'])); }, 600);
      return rpc('altair_registrar_exportacion', { c: c });
    }).then(function () { el.disabled = false; avisar('Exportación descargada'); }, function (e) { el.disabled = false; avisar(msg(e)); });
  };

  ruta('admin/consultorio/:id', function (id) {
    return personal('admin', 'admin', function () {
      return Promise.all([rpc('altair_admin_consultorios'), rpc('altair_admin_pagos', { c: id })]).then(function (r) {
        var c = (r[0] || []).filter(function (x) { return x.id === id; })[0], pg = r[1]; if (!c) return noEsta;
        var e = ESTADO_PLAN[(c.plan || {}).efectivo] || ['Sin plan', ''];
        return { titulo: 'Plan · ' + c.profesional, html: cab(esc(c.profesional), esc(c.nombre) + ' · ' + esc(c.correo || ''), piloto(e[0], e[1]), ['admin/consultorios', 'Consultorios']) +
          '<div class="cols"><form class="caja caja-cuerpo rejilla-form" data-form="evento-pago" data-c="' + c.id + '" novalidate><h2 style="margin:0;font-size:18px">Registrar evento de pago</h2>' +
          '<label class="campo"><span>Tipo</span><select name="tipo">' + Object.keys(TIPO_PAGO).map(function (k) { return '<option value="' + k + '">' + TIPO_PAGO[k] + '</option>'; }).join('') + '</select></label>' +
          '<div class="rejilla-form dos"><label class="campo"><span>Monto</span><input name="monto" inputmode="decimal" placeholder="100"></label><label class="campo"><span>Moneda</span><select name="moneda"><option>USD</option><option>VES</option><option>USDT</option></select></label></div>' +
          '<div class="rejilla-form dos"><label class="campo"><span>Método</span><select name="metodo"><option>Zelle</option><option>PayPal</option><option>Binance</option><option>Transferencia</option><option>Pago Móvil</option><option>Western Union</option><option>Otro</option></select></label><label class="campo"><span>Referencia del comprobante</span><input name="referencia" required placeholder="Número o código del pago"></label></div>' +
          '<p class="texto-2 chico" style="margin:0">La referencia identifica el evento: si se registra dos veces, no se duplica el cobro ni cambia el estado.</p><div data-err></div><button class="btn" type="submit">Registrar</button></form>' +
          '<div class="pila"><div class="caja caja-cuerpo"><dl style="display:grid;gap:8px;margin:0">' + [['Estado', e[0]], ['Renueva', soloFecha((c.plan || {}).renueva)], ['Gracia hasta', soloFecha((c.plan || {}).gracia_hasta)], ['Página', c.publicada ? 'Publicada' : 'Oculta'], ['Pacientes', String(c.pacientes)]].filter(function (x) { return x[1]; }).map(function (x) { return '<div style="display:flex;justify-content:space-between;gap:12px"><dt class="texto-2 chico">' + x[0] + '</dt><dd style="margin:0;font-weight:600">' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl></div>' +
          '<div class="caja"><div class="caja-cab"><h2>Eventos</h2></div>' + ((pg.pagos || []).length ? '<ul class="lista">' + pg.pagos.map(function (x) { return '<li class="item apila"><span class="t">' + esc(TIPO_PAGO[x.tipo] || x.tipo) + (x.monto != null ? ' · ' + esc(dinero(x.monto, x.moneda)) : '') + '</span><span class="s">' + esc(fecha(x.fecha)) + ' · ' + esc(x.metodo || '') + ' · ref. ' + esc(x.referencia || x.id) + '</span></li>'; }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2 chico">Sin eventos.</div>') + '</div></div></div>' };
      });
    });
  });
  FORMS['evento-pago'] = function (f, d) {
    var clave = d.tipo + ':' + (d.metodo || '').toLowerCase() + ':' + d.referencia.toLowerCase().replace(/\s+/g, '');
    return rpc('altair_registrar_evento_pago', { p_id: clave, c: f.dataset.c, p_tipo: d.tipo, p_monto: d.monto ? Number(String(d.monto).replace(',', '.')) : null, p_moneda: d.moneda, p_metodo: d.metodo, p_referencia: d.referencia })
      .then(function (r) { avisar(r.repetido ? 'Ese pago ya estaba registrado. No se duplicó.' : 'Evento registrado · estado: ' + (ESTADO_PLAN[r.estado] || [r.estado])[0]); render(); });
  };
  ruta('admin/planes', function () {
    return personal('admin', 'admin', function () {
      return Promise.all([sb.from('altair_planes').select('*').then(falla), rpc('altair_cobro'), tasaBCV()]).then(function (rr) {
        var l = rr[0], cb = rr[1] || {}, tasa = rr[2], v = function (o, k) { return esc((o || {})[k] || ''); };
        var campo = function (n, t, val, ph) { return '<label class="campo"><span>' + t + '</span><input name="' + n + '" value="' + val + '"' + (ph ? ' placeholder="' + ph + '"' : '') + '></label>'; };
        var formCobro = '<form class="caja caja-cuerpo rejilla-form" data-form="cobro" novalidate style="margin-bottom:16px"><h2 style="margin:0;font-size:18px">Datos de cobro</h2><p class="texto-2 chico" style="margin:0">Los médicos los ven en Plan y pagos, con el monto en bolívares a la tasa BCV del día' + (tasa ? ' (hoy Bs. ' + esc(Number(tasa.bs_por_usd).toLocaleString('es-VE', { maximumFractionDigits: 4 })) + ' por dólar)' : '') + '. Deja vacío lo que no uses.</p>' +
          '<b>Pago Móvil</b><div class="rejilla-form dos">' + campo('pm_banco', 'Banco', v(cb.pago_movil, 'banco'), 'Banco de Venezuela (0102)') + campo('pm_telefono', 'Teléfono', v(cb.pago_movil, 'telefono'), '0414-0000000') + campo('pm_documento', 'Cédula o RIF', v(cb.pago_movil, 'documento')) + campo('pm_titular', 'Titular', v(cb.pago_movil, 'titular')) + '</div>' +
          '<b>Transferencia</b><div class="rejilla-form dos">' + campo('tr_banco', 'Banco', v(cb.transferencia, 'banco')) + campo('tr_cuenta', 'Número de cuenta', v(cb.transferencia, 'cuenta')) + campo('tr_documento', 'Cédula o RIF', v(cb.transferencia, 'documento')) + campo('tr_titular', 'Titular', v(cb.transferencia, 'titular')) + '</div>' +
          '<b>Binance (USDT)</b><div class="rejilla-form dos">' + campo('bn_pay_id', 'Binance Pay ID', v(cb.binance, 'pay_id')) + campo('bn_correo', 'Correo de Binance', v(cb.binance, 'correo')) + campo('bn_red', 'Red (si aceptas depósitos)', v(cb.binance, 'red'), 'TRC20') + '</div>' +
          '<label class="campo"><span>Nota para el médico (opcional)</span><input name="nota" value="' + esc(cb.nota || '') + '"></label><div data-err></div><button class="btn" type="submit">Guardar datos de cobro</button></form>';
        return { titulo: 'Planes', html: cab('Planes y cobro', 'Precio del plan y las cuentas donde recibes los pagos.') + pestanasAdmin('planes') + formCobro + l.map(function (p) {
          return '<form class="caja caja-cuerpo rejilla-form" data-form="plan" data-id="' + esc(p.id) + '" novalidate style="margin-bottom:16px"><label class="campo"><span>Nombre</span><input name="nombre" value="' + esc(p.nombre) + '" required></label>' +
            '<div class="rejilla-form dos"><label class="campo"><span>Precio mensual</span><input name="precio" inputmode="decimal" value="' + esc(String(p.precio_mensual)) + '" required></label><label class="campo"><span>Instalación</span><input name="instalacion" inputmode="decimal" value="' + esc(String(p.instalacion)) + '" required></label></div>' +
            '<div class="rejilla-form dos"><label class="campo"><span>Moneda</span><input name="moneda" value="' + esc(p.moneda) + '" required maxlength="4"></label><label class="campo"><span>Asistentes incluidos</span><input type="number" name="asistentes" min="0" value="' + p.asistentes + '"></label></div>' +
            '<label class="campo"><span>Almacenamiento (GB)</span><input type="number" name="gb" min="1" value="' + p.almacenamiento_gb + '"></label><div data-err></div><button class="btn" type="submit">Guardar plan</button><p class="texto-2 chico" style="margin:0">El precio de la página principal se actualiza a mano en el sitio.</p></form>';
        }).join('') };
      });
    });
  });
  FORMS['plan'] = function (f, d) { return rpc('altair_admin_guardar_plan', { p_id: f.dataset.id, p_nombre: d.nombre, p_precio: Number(String(d.precio).replace(',', '.')), p_instalacion: Number(String(d.instalacion).replace(',', '.')), p_moneda: d.moneda, p_asistentes: Number(d.asistentes), p_almacenamiento: Number(d.gb) }).then(function () { avisar('Plan guardado'); }); };
  ruta('admin/soporte', function () {
    return personal('admin', 'admin', function () {
      return rpc('altair_admin_consultorios').then(function (l) {
        return { titulo: 'Acceso de soporte', html: cab('Acceso de soporte') + pestanasAdmin('soporte') + nota('pend', '<b>Acceso clínico excepcional.</b> Úsalo solo para resolver un caso que pidió el consultorio. Exige motivo y queda en la bitácora del médico, con fecha y motivo.') +
          '<form class="caja caja-cuerpo rejilla-form" data-form="soporte-buscar" style="margin-top:16px" novalidate><label class="campo"><span>Consultorio</span><select name="c" required>' + l.map(function (c) { return '<option value="' + c.id + '">' + esc(c.profesional + ' · ' + c.nombre) + '</option>'; }).join('') + '</select></label><label class="campo"><span>Cédula del paciente</span><input name="cedula" inputmode="numeric" required></label><div data-err></div><button class="btn sec" type="submit">Buscar</button></form><div id="soporte-res" style="margin-top:16px"></div>' };
      });
    });
  });
  FORMS['soporte-buscar'] = function (f, d) {
    return rpc('altair_soporte_buscar', { c: d.c, p_cedula: d.cedula }).then(function (l) {
      document.getElementById('soporte-res').innerHTML = '<div class="caja">' + (l.length ? '<ul class="lista">' + l.map(function (p) { return '<li class="item"><span class="t">' + esc(p.nombre) + '</span><span class="s">' + esc(p.cedula) + '</span><span class="d"><button class="btn chico peligro" data-a="soporte-abrir" data-c="' + esc(d.c) + '" data-p="' + p.id + '" data-n="' + esc(p.nombre) + '">Abrir con motivo</button></span></li>'; }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2">Sin pacientes con esa cédula en ese consultorio.</div>') + '</div>';
    });
  };
  ACC['soporte-abrir'] = function (el) {
    dialogo({ titulo: 'Acceso excepcional a ' + esc(el.dataset.n), texto: 'El médico verá en su bitácora que entraste, cuándo y por qué.', peligro: true, confirmar: 'Abrir ficha',
      cuerpo: '<label class="campo"><span>Motivo</span><textarea name="motivo" required minlength="10" placeholder="El consultorio pidió revisar…"></textarea></label>',
      alAceptar: function (d) { return rpc('altair_soporte_ficha', { c: el.dataset.c, p_paciente: el.dataset.p, p_motivo: d.motivo }).then(function (x) {
        var p = x.paciente;
        document.getElementById('soporte-res').innerHTML = '<div class="caja"><div class="caja-cab"><div><h2>' + esc(p.nombre + ' ' + p.apellido) + '</h2><span class="texto-2 chico">C.I. ' + esc(cedulaTxt(p.tipo_doc, p.cedula)) + ' · solo lectura · acceso registrado</span></div>' + piloto('Acceso de soporte', 'pend') + '</div><div class="caja-cuerpo pila">' +
          '<p style="margin:0"><b>Antecedentes:</b> ' + esc(p.antecedentes || '—') + ' · <b>Alergias:</b> ' + esc(p.alergias || '—') + '</p>' +
          (x.consultas.length ? x.consultas.map(function (q) { return '<div style="border-top:1px solid var(--linea-2);padding-top:10px"><b>' + esc(fecha(q.creada)) + ' · ' + esc(q.tipo) + ' · ' + esc(q.estado) + '</b><p style="margin:4px 0 0;white-space:pre-wrap">' + esc([q.datos.motivo, q.datos.diagnostico, q.datos.plan].filter(Boolean).join('\n')) + '</p></div>'; }).join('') : '<p class="texto-2" style="margin:0">Sin consultas.</p>') +
          '<p class="texto-2 chico" style="margin:0">Documentos: ' + x.documentos.length + '</p></div></div>';
      }); } });
  };


  /* ---------- Piloto: métricas, solicitudes y ayuda (Etapa 8) ---------- */
  var METRICAS = [['reservas_web', 'Reservas desde la página'], ['reservas_confirmadas', 'Reservas confirmadas'], ['atendidas', 'Citas atendidas'], ['inasistencias', 'Inasistencias'], ['consultas_cerradas', 'Consultas cerradas'], ['minutos_por_visita', 'Minutos por visita (mediana)'], ['documentos_emitidos', 'Documentos emitidos'], ['publicados', 'Publicados al portal'], ['pacientes_invitados', 'Pacientes invitados'], ['pacientes_activados', 'Pacientes que activaron su portal'], ['descargas', 'Descargas del portal'], ['solicitudes_soporte', 'Solicitudes de soporte'], ['renovaciones', 'Renovaciones'], ['cobros_fallidos', 'Cobros fallidos']];
  ruta('admin/metricas', function (qs) {
    return personal('admin', 'admin', function () {
      var hasta = qs.hasta || hoyCaracas(), desde = qs.desde || sumarDias(hasta, -29);
      return rpc('altair_metricas', { p_desde: desde, p_hasta: hasta }).then(function (x) {
        return { titulo: 'Métricas', html: cab('Métricas', 'Uso de la plataforma por período.') + pestanasAdmin('metricas') +
          '<form data-form="metricas" class="rejilla-form dos" style="margin-bottom:16px;align-items:end"><label class="campo"><span>Desde</span><input type="date" name="desde" value="' + desde + '"></label><label class="campo"><span>Hasta</span><input type="date" name="hasta" value="' + hasta + '"></label><button class="btn sec chico" type="submit" style="justify-self:start">Ver período</button></form>' +
          '<div class="caja caja-cuerpo" style="display:flex;gap:24px;flex-wrap:wrap;margin-bottom:16px"><div><span class="texto-2 chico">Consultorios</span><div style="font-size:32px;font-weight:700" class="num">' + x.consultorios + '</div></div><div><span class="texto-2 chico">Con plan activo</span><div style="font-size:32px;font-weight:700" class="num">' + x.consultorios_activos + '</div></div><div><span class="texto-2 chico">Solicitudes abiertas</span><div style="font-size:32px;font-weight:700" class="num">' + x.solicitudes_abiertas + '</div></div></div>' +
          '<div class="caja"><ul class="lista">' + METRICAS.map(function (k) { return '<li class="item"><span class="t">' + k[1] + '</span><span class="d num" style="font-weight:700;font-size:18px">' + (x[k[0]] == null ? '—' : esc(String(x[k[0]]))) + '</span></li>'; }).join('') + '</ul></div>' +
          '<p class="texto-2 chico" style="margin-top:12px">Solo conteos y tiempos. Ningún dato clínico sale de la base ni se envía a herramientas de análisis.</p>' };
      });
    });
  });
  FORMS['metricas'] = function (f, d) { ir('admin/metricas?desde=' + d.desde + '&hasta=' + d.hasta); };
  ruta('admin/solicitudes', function () {
    return personal('admin', 'admin', function () {
      return rpc('altair_admin_solicitudes').then(function (l) {
        return { titulo: 'Solicitudes', html: cab('Solicitudes de ayuda') + pestanasAdmin('solicitudes') + '<div class="caja">' + (l.length ? '<ul class="lista">' + l.map(function (x) { return '<li class="item apila"><span class="t">' + esc(x.asunto) + ' · ' + esc(x.consultorio) + '</span><span class="s" style="white-space:pre-wrap">' + esc(x.texto) + (x.respuesta ? '\nRespuesta: ' + esc(x.respuesta) : '') + '\n' + esc((x.autor || '') + ' · ' + fecha(x.creada)) + '</span><span class="d">' + (x.estado === 'abierta' ? piloto('Abierta', 'pend') + (adminPuede('soporte') ? '<button class="btn chico" data-a="responder-sol" data-id="' + x.id + '">Responder</button>' : '') : piloto('Resuelta', 'libre')) + '</span></li>'; }).join('') + '</ul>' : vacio('info', 'Sin solicitudes', 'Cuando un consultorio pida ayuda, aparecerá aquí.')) + '</div>' };
      });
    });
  });
  ACC['responder-sol'] = function (el) {
    dialogo({ titulo: 'Responder y cerrar', cuerpo: '<label class="campo"><span>Respuesta (la ve el médico)</span><textarea name="respuesta"></textarea></label>', confirmar: 'Marcar resuelta',
      alAceptar: function (d) { return rpc('altair_responder_solicitud', { p_id: el.dataset.id, p_respuesta: d.respuesta || null }).then(function () { avisar('Solicitud resuelta'); render(); }); } });
  };
  ACC['pedir-ayuda'] = function () {
    dialogo({ titulo: 'Pedir ayuda', texto: 'Llega al equipo de soporte de Altair. No escribas datos clínicos de pacientes.',
      cuerpo: '<label class="campo"><span>Asunto</span><input name="asunto" required maxlength="120"></label><label class="campo"><span>Qué pasó</span><textarea name="texto" required minlength="5"></textarea></label>',
      confirmar: 'Enviar', alAceptar: function (d) { return rpc('altair_pedir_ayuda', { c: miembro().consultorio_id, p_asunto: d.asunto, p_texto: d.texto }).then(function () { avisar('Solicitud enviada. Te respondemos pronto.'); render(); }); } });
  };


  var ESPECIALIDADES = ['Medicina general', 'Medicina interna', 'Medicina familiar', 'Pediatría', 'Ginecología y obstetricia', 'Cardiología', 'Dermatología', 'Endocrinología', 'Gastroenterología', 'Neumonología', 'Neurología', 'Nefrología', 'Urología', 'Traumatología y ortopedia', 'Oftalmología', 'Otorrinolaringología', 'Psiquiatría', 'Reumatología', 'Oncología', 'Hematología', 'Infectología', 'Geriatría', 'Cirugía general', 'Medicina física y rehabilitación', 'Nutrición clínica', 'Alergología e inmunología', 'Medicina deportiva', 'Medicina ocupacional'];
  function listaEspecialidades() { return '<datalist id="especialidades">' + ESPECIALIDADES.map(function (e) { return '<option value="' + e + '">'; }).join('') + '</datalist>'; }
  /* ---------- Tasa BCV y datos de cobro ---------- */
  var tasaCache = null;
  function tasaBCV() {
    if (tasaCache) return Promise.resolve(tasaCache);
    return fetch(URL + '/functions/v1/altair-tasa', { headers: { apikey: CLAVE } }).then(function (r) { return r.ok ? r.json() : null; }).then(function (t) { tasaCache = t && t.bs_por_usd ? t : null; return tasaCache; }, function () { return null; });
  }
  function bs(usd, tasa) { return tasa ? 'Bs. ' + (Number(usd) * Number(tasa.bs_por_usd)).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''; }
  function htmlPagar(P, pl, tasa, cobro, m) {
    var primer = pl.efectivo === 'pendiente', usd = primer ? Number(P.instalacion) + Number(P.precio_mensual) : Number(P.precio_mensual);
    var dato = function (t, o, campos) { var f = campos.filter(function (k) { return o && o[k[0]]; }); return f.length ? '<div style="border-top:1px solid var(--linea-2);padding-top:12px"><b>' + t + '</b><dl style="display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:6px 0 0;font-size:14.5px">' + f.map(function (k) { return '<dt class="texto-2">' + k[1] + '</dt><dd style="margin:0;font-weight:600" class="num">' + esc(o[k[0]]) + '</dd>'; }).join('') + '</dl></div>' : ''; };
    var metodos = dato('Pago Móvil', cobro.pago_movil, [['banco', 'Banco'], ['telefono', 'Teléfono'], ['documento', 'Cédula o RIF'], ['titular', 'Titular']]) +
      dato('Transferencia en bolívares', cobro.transferencia, [['banco', 'Banco'], ['cuenta', 'Cuenta'], ['documento', 'Cédula o RIF'], ['titular', 'Titular']]) +
      dato('Binance (USDT)', cobro.binance, [['pay_id', 'Binance Pay ID'], ['correo', 'Correo'], ['red', 'Red']]);
    return '<div class="caja"><div class="caja-cab"><div><h2>Cómo pagar</h2><span class="texto-2 chico">' + (primer ? 'Primer pago: instalación más el primer mes' : 'Mensualidad') + '</span></div></div><div class="caja-cuerpo pila">' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px 24px;align-items:baseline"><div><span class="texto-2 chico">En dólares o USDT</span><div style="font-size:26px;font-weight:700" class="num">' + esc(dinero(usd, 'USD')) + '</div></div>' +
      (tasa ? '<div><span class="texto-2 chico">En bolívares, tasa BCV ' + esc(Number(tasa.bs_por_usd).toLocaleString('es-VE', { maximumFractionDigits: 4 })) + ' del ' + esc(soloFecha(tasa.fecha)) + '</span><div style="font-size:26px;font-weight:700" class="num">' + esc(bs(usd, tasa)) + '</div></div>' : '<div class="texto-2 chico">La tasa del BCV no respondió. Te confirmamos el monto en bolívares por WhatsApp.</div>') + '</div>' +
      (metodos || '<p class="texto-2" style="margin:0">Pagas en bolívares (Pago Móvil o transferencia) o en Binance (USDT). Escríbenos y te enviamos los datos.</p>') +
      (cobro.nota ? '<p class="texto-2 chico" style="margin:0">' + esc(cobro.nota) + '</p>' : '') +
      formReportar(usd, tasa) +
      '<a class="texto-2 chico" href="https://wa.me/12398231738?text=' + encodeURIComponent('Hola, tengo una duda con el pago de mi plan de Altair Health (' + m.consultorio.nombre + ').') + '" target="_blank" rel="noopener">¿Dudas con el pago? Escríbenos por WhatsApp</a></div></div>';
  }
  function formReportar(usd, tasa) {
    var hoy = hoyCaracas(), bsN = tasa ? (usd * Number(tasa.bs_por_usd)).toFixed(2) : '';
    return '<form class="rejilla-form reportar" data-form="reportar-pago" novalidate><div><b>¿Ya pagaste? Repórtalo aquí</b><p class="texto-2 chico" style="margin:4px 0 0">Soporte lo verifica y tu plan se actualiza solo.</p></div>' +
      '<div class="rejilla-form dos"><label class="campo"><span>Moneda</span><select name="moneda" data-usd="' + usd + '" data-bs="' + bsN + '"><option value="VES">Bolívares</option><option value="USDT">USDT (Binance)</option><option value="USD">Dólares</option></select></label><label class="campo"><span>Monto</span><input name="monto" inputmode="decimal" required value="' + (bsN || '') + '"></label></div>' +
      '<div class="rejilla-form dos"><label class="campo"><span>Método</span><select name="metodo"><option>Pago Móvil</option><option>Transferencia</option><option>Binance</option><option>Otro</option></select></label><label class="campo"><span>Referencia</span><input name="referencia" required maxlength="60" autocomplete="off" placeholder="Número de la operación"></label></div>' +
      '<div class="rejilla-form dos"><label class="campo"><span>Fecha del pago</span><input type="date" name="fecha" required value="' + hoy + '" max="' + hoy + '"></label><label class="campo"><span>Comprobante (foto o PDF)</span><input type="file" name="comprobante" accept="image/jpeg,image/png,application/pdf" required></label></div>' +
      '<div data-err></div><button class="btn" type="submit">' + ico('enviar') + 'Enviar para verificar</button></form>';
  }
  ACC['guardar-cobro'] = function () {};
  document.addEventListener('change', function (ev) {
    var sel = ev.target; if (!sel.matches || !sel.matches('select[name=moneda][data-usd]')) return;
    var m = sel.form.monto; m.value = sel.value === 'VES' ? (sel.dataset.bs || '') : sel.dataset.usd;
  });
  function numero(t) { t = String(t || '').trim(); if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.'); return Number(t); }
  FORMS['reportar-pago'] = function (f, d) {
    var c = miembro().consultorio_id, file = d.comprobante, monto = numero(d.monto);
    if (!(monto > 0)) throw new Error('Escribe el monto que pagaste.');
    if (!file || !file.size) throw new Error('Adjunta la foto o el PDF del comprobante.');
    if (file.size > 5 * 1024 * 1024) throw new Error('El comprobante pesa más de 5 MB. Envía una foto más liviana o una captura de pantalla.');
    var ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' })[file.type];
    if (!ext) throw new Error('El comprobante debe ser una foto (JPG o PNG) o un PDF.');
    var ruta = c + '/' + (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)) + '.' + ext;
    return sb.storage.from('altair-comprobantes').upload(ruta, file, { contentType: file.type, upsert: false }).then(falla)
      .then(function () { return rpc('altair_reportar_pago', { c: c, p_monto: monto, p_moneda: d.moneda, p_metodo: d.metodo, p_referencia: d.referencia, p_fecha: d.fecha, p_comprobante: ruta }); })
      .then(function () { avisar('Pago enviado. Soporte lo verifica y tu plan se actualiza solo.'); render(); });
  };
  FORMS['cobro'] = function (f, d) {
    var g = function (pre, ks) { var o = {}; ks.forEach(function (k) { if (d[pre + k]) o[k] = d[pre + k]; }); return o; };
    return rpc('altair_admin_guardar_cobro', { p_pago_movil: g('pm_', ['banco', 'telefono', 'documento', 'titular']), p_transferencia: g('tr_', ['banco', 'cuenta', 'documento', 'titular']), p_binance: g('bn_', ['pay_id', 'correo', 'red']), p_nota: d.nota || null }).then(function () { avisar('Datos de cobro guardados'); });
  };

  /* ---------- Consultorio ---------- */
  ruta('m/consultorio', function () {
    return personal('consultorio', 'medico', function (m) {
      return sb.from('altair_consultorios').select('*').eq('id', m.consultorio_id).single().then(falla).then(function (c) {
        var campo = function (n, t, extra) { return '<label class="campo"><span>' + t + '</span><input name="' + n + '" value="' + esc(c[n] || '') + '"' + (extra || '') + '></label>'; };
        return { titulo: 'Consultorio', html: cab('Datos del consultorio', 'Alimentan el membrete de tus documentos y tu página pública.') +
          '<form class="caja caja-cuerpo rejilla-form" data-form="consultorio" novalidate>' + campo('profesional', 'Nombre profesional', ' required') + campo('especialidad', 'Especialidad', ' required list="especialidades" autocomplete="off"') + listaEspecialidades() + campo('credenciales', 'Credenciales (M.P.P.S., C.M.)') +
          campo('nombre', 'Nombre del consultorio', ' required') + campo('direccion', 'Dirección') + '<div class="rejilla-form dos">' + campo('piso', 'Piso') + campo('numero', 'Número') + '</div>' +
          '<div class="rejilla-form dos">' + campo('telefono', 'Teléfono', ' inputmode="tel"') + campo('correo', 'Correo', ' type="email"') + '</div>' + campo('logo', 'Logo (enlace a la imagen)', ' type="url" placeholder="https://"') +
          '<label class="campo"><span>Descripción</span><textarea name="descripcion">' + esc(c.descripcion || '') + '</textarea></label><div data-err></div><button class="btn" type="submit">Guardar</button></form>' +
          '<p class="texto-2 chico" style="margin-top:12px">Dirección de tu página: <b>' + esc(c.slug) + '</b> · Verificación: <b>' + esc(c.verificacion) + '</b></p>' +
          '<div class="caja" style="margin-top:24px"><div class="caja-cab"><div><h2>Firma y sello cargados</h2><span class="texto-2 chico">Solo tú los ves. Al aprobar un documento decides si se estampan; si no, se imprime para firmar a mano.</span></div><span class="vis">' + ico('candado') + 'Solo el médico</span></div>' +
          '<div class="caja-cuerpo" id="firmas"><p class="texto-2 chico" style="margin:0">Cargando…</p></div>' +
          '<div class="caja-cuerpo" style="border-top:1px solid var(--linea-2)">' + nota('', '<b>Firma electrónica: desactivada.</b> Se activará cuando se valide su uso en Venezuela para cada tipo de documento.') + '</div></div>',
          after: pintarFirmas };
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
  ruta('admin/consultorios', function () {
    return personal('admin', 'admin', function () {
      return Promise.all([rpc('altair_admin_consultorios'), rpc('altair_admin_espacio').catch(function () { return {}; })]).then(function (rr) {
        var l = rr[0], esp = rr[1] || {};
        var E = { pendiente: ['Pendiente', 'pend'], verificado: ['Verificado', 'libre'], rechazado: ['Rechazado', 'anul'] };
        return { titulo: 'Consultorios', html: cab('Consultorios', 'Verifica médicos y revisa el plan de cada consultorio.') + pestanasAdmin('consultorios') + (l.length ? '' : vacio('consultorio', 'Todavía no hay consultorios', 'Cuando un médico se registre en altairhealth.dgp-link.com/app, aparece aquí para verificarlo.')) +
          '<div class="pila">' + l.map(function (c) { return '<div class="caja"><div class="caja-cab"><div><h2>' + esc(c.profesional) + '</h2><span class="texto-2 chico">' + esc(c.especialidad) + ' · ' + esc(c.credenciales || 'sin credenciales') + ' · ' + esc(c.correo || 'sin médico enlazado') + '</span></div>' + piloto(E[c.verificacion][0], E[c.verificacion][1]) + '</div>' +
            '<div class="caja-cuerpo" style="display:flex;gap:8px;flex-wrap:wrap">' + (c.nota ? '<span class="texto-2 chico" style="flex-basis:100%">Nota: ' + esc(c.nota) + '</span>' : '') +
            (c.verificacion !== 'verificado' && adminPuede('verificacion') ? '<button class="btn libre chico" data-a="verificar" data-id="' + c.id + '" data-v="verificado" data-n="' + esc(c.profesional) + '">Aprobar</button>' : '') +
            '<span class="espacio" style="flex-basis:100%">' + barraEspacio(esp[c.id] || 0) + '</span>' +
            (c.correo && adminPuede('soporte') ? '<button class="btn fantasma chico" data-a="restablecer-2p" data-correo="' + esc(c.correo) + '">' + ico('escudo') + 'Restablecer segundo paso</button>' : '') +
            '<a class="btn sec chico" href="#/admin/consultorio/' + c.id + '">Plan y pagos · ' + esc(ESTADO_PLAN[(c.plan || {}).efectivo] ? ESTADO_PLAN[c.plan.efectivo][0] : 'sin plan') + '</a>' +
            (c.verificacion !== 'rechazado' && adminPuede('verificacion') ? '<button class="btn peligro chico" data-a="verificar" data-id="' + c.id + '" data-v="rechazado" data-n="' + esc(c.profesional) + '">Rechazar</button>' : '') + '</div></div>'; }).join('') + '</div>' };
      });
    });
  });
  ACC['verificar'] = function (el) {
    var ok = el.dataset.v === 'verificado';
    dialogo({ titulo: (ok ? 'Aprobar a ' : 'Rechazar a ') + esc(el.dataset.n), cuerpo: '<label class="campo"><span>' + (ok ? 'Nota interna (opcional)' : 'Motivo (lo ve el médico)') + '</span><textarea name="nota"' + (ok ? '' : ' required') + '></textarea></label>', confirmar: ok ? 'Aprobar' : 'Rechazar', peligro: !ok,
      alAceptar: function (d) { return rpc('altair_verificar', { c: el.dataset.id, p_estado: el.dataset.v, p_nota: d.nota || null }).then(function () { avisar('Verificación actualizada'); render(); }); } });
  };

  /* ---------- Centro de control (soporte) ---------- */
  var PERM_ADMIN = [['cobros', 'Pagos y cobros', 'Verifica los pagos que reportan los médicos y registra cobros.'], ['verificacion', 'Verificación de médicos', 'Aprueba o rechaza las credenciales profesionales.'],
    ['soporte', 'Solicitudes de ayuda', 'Responde y cierra lo que piden los consultorios.'], ['planes', 'Planes y datos de cobro', 'Cambia precios y las cuentas donde recibes los pagos.'],
    ['acceso_clinico', 'Acceso clínico excepcional', 'Abre una ficha con motivo. Queda en la bitácora del médico.'], ['equipo', 'Equipo de soporte', 'Invita personas, cambia permisos y ve la bitácora de soporte.']];
  function adminPuede(p) { var a = cuenta && cuenta.admin_info; return !!(a && (a.principal || (a.permisos || {})[p])); }
  function usd(n) { return 'USD ' + Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 0, maximumFractionDigits: 2 }); }
  function nTasa(v) { return Number(v).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function mesTxt(ym, largo) { var p = ym.split('-'); return MESES[Number(p[1]) - 1] + (largo ? ' ' + p[0] : ''); }
  function diaCorto(f) { var p = String(f).slice(0, 10).split('-'); return Number(p[2]) + ' ' + MESES[Number(p[1]) - 1]; }

  /* Barras de ingresos: una sola serie, extremo redondeado de 4 px apoyado en la base, etiqueta directa solo en el mes actual */
  function grafIngresos(l) {
    var W = 560, H = 210, pt = 26, pb = 30, n = l.length || 1, max = Math.max.apply(null, l.map(function (x) { return Number(x.usd); }).concat([1]));
    var paso = W / n, bw = Math.min(46, paso * 0.5), alto = H - pt - pb;
    var barras = l.map(function (x, i) {
      var v = Number(x.usd), h = v > 0 ? Math.max(3, v / max * alto) : 0, x0 = i * paso + (paso - bw) / 2, y = H - pb - h, r = Math.min(4, h);
      var d = h ? 'M' + x0 + ' ' + (H - pb) + 'V' + (y + r) + 'Q' + x0 + ' ' + y + ' ' + (x0 + r) + ' ' + y + 'H' + (x0 + bw - r) + 'Q' + (x0 + bw) + ' ' + y + ' ' + (x0 + bw) + ' ' + (y + r) + 'V' + (H - pb) + 'Z' : '';
      var tip = mesTxt(x.mes, true) + ' · ' + usd(v) + ' · ' + x.pagos + (x.pagos === 1 ? ' pago' : ' pagos'), ult = i === l.length - 1;
      return '<g class="barra' + (ult ? ' actual' : '') + '" tabindex="0" data-tip="' + esc(tip) + '" data-x="' + (x0 + bw / 2) + '" data-y="' + (h ? y : H - pb) + '" aria-label="' + esc(tip) + '">' +
        '<rect class="golpe" x="' + (i * paso) + '" y="' + pt + '" width="' + paso + '" height="' + (alto + pb) + '"></rect>' + (d ? '<path d="' + d + '"></path>' : '') +
        '<text class="eje" x="' + (x0 + bw / 2) + '" y="' + (H - 9) + '" text-anchor="middle">' + mesTxt(x.mes) + '</text>' +
        (ult ? '<text class="valor" x="' + (x0 + bw / 2) + '" y="' + ((h ? y : H - pb) - 8) + '" text-anchor="middle">' + esc(usd(v)) + '</text>' : '') + '</g>';
    }).join('');
    return '<div class="graf" data-graf><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Ingresos de los últimos seis meses en dólares"><line class="base" x1="0" x2="' + W + '" y1="' + (H - pb) + '" y2="' + (H - pb) + '"></line>' + barras + '</svg><div class="tip-graf" aria-hidden="true"></div>' +
      '<table class="sr"><caption>Ingresos por mes</caption><tr><th>Mes</th><th>USD</th><th>Pagos</th></tr>' + l.map(function (x) { return '<tr><td>' + mesTxt(x.mes, true) + '</td><td>' + x.usd + '</td><td>' + x.pagos + '</td></tr>'; }).join('') + '</table></div>';
  }
  /* Tasa BCV de 30 días: línea de 2 px, área suave y punto final; al pasar el dedo se lee cada día */
  function grafTasa(l) {
    if (l.length < 2) return '<p class="texto-2 chico" style="margin:8px 0 0">La gráfica aparece desde el segundo día con tasa guardada.</p>';
    var W = 300, H = 76, p = 6, vs = l.map(function (x) { return Number(x.v); }), mn = Math.min.apply(null, vs), mx = Math.max.apply(null, vs), rg = (mx - mn) || 1;
    var pts = l.map(function (x, i) { return [p + i * (W - 2 * p) / (l.length - 1), p + (1 - (Number(x.v) - mn) / rg) * (H - 2 * p)]; });
    var linea = pts.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('');
    var u = pts[pts.length - 1];
    return '<div class="graf spark" data-spark=\'' + esc(JSON.stringify(l.map(function (x, i) { return [pts[i][0], pts[i][1], diaCorto(x.fecha) + ' · Bs. ' + nTasa(x.v)]; }))) + '\'><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Tasa BCV de los últimos ' + l.length + ' días, de ' + nTasa(vs[0]) + ' a ' + nTasa(vs[vs.length - 1]) + ' bolívares por dólar">' +
      '<path class="a" d="' + linea + 'L' + u[0] + ' ' + H + 'L' + pts[0][0] + ' ' + H + 'Z"></path><path class="l" pathLength="1" d="' + linea + '"></path><line class="cruz" y1="0" y2="' + H + '"></line><circle class="pto" r="4" cx="' + u[0] + '" cy="' + u[1] + '"></circle><rect class="golpe" width="' + W + '" height="' + H + '"></rect></svg><div class="tip-graf" aria-hidden="true"></div></div>';
  }
  function activarGraficas() {
    document.querySelectorAll('[data-graf]').forEach(function (g) {
      var tip = g.querySelector('.tip-graf'), svg = g.querySelector('svg');
      function mostrar(b) { var k = svg.getBoundingClientRect().width / 560; tip.textContent = b.dataset.tip; tip.style.left = (18 + Number(b.dataset.x) * k) + 'px'; tip.style.top = (8 + Number(b.dataset.y) * k - 6) + 'px'; tip.classList.add('ver'); }
      g.querySelectorAll('.barra').forEach(function (b) {
        b.addEventListener('pointerenter', function () { mostrar(b); }); b.addEventListener('focus', function () { mostrar(b); });
        b.addEventListener('pointerleave', function () { tip.classList.remove('ver'); }); b.addEventListener('blur', function () { tip.classList.remove('ver'); });
      });
    });
    document.querySelectorAll('[data-spark]').forEach(function (g) {
      var d = JSON.parse(g.dataset.spark), svg = g.querySelector('svg'), tip = g.querySelector('.tip-graf'), pto = g.querySelector('.pto'), cruz = g.querySelector('.cruz'), fin = d[d.length - 1];
      function en(ev) {
        var r = svg.getBoundingClientRect(), k = r.width / 300, x = (ev.clientX - r.left) / k, m = d[0];
        d.forEach(function (q) { if (Math.abs(q[0] - x) < Math.abs(m[0] - x)) m = q; });
        pto.setAttribute('cx', m[0]); pto.setAttribute('cy', m[1]); cruz.setAttribute('x1', m[0]); cruz.setAttribute('x2', m[0]); g.classList.add('activa');
        tip.textContent = m[2]; tip.style.left = (m[0] * k) + 'px'; tip.style.top = (m[1] * k - 8) + 'px'; tip.classList.add('ver');
      }
      svg.addEventListener('pointermove', en); svg.addEventListener('pointerdown', en);
      svg.addEventListener('pointerleave', function () { pto.setAttribute('cx', fin[0]); pto.setAttribute('cy', fin[1]); g.classList.remove('activa'); tip.classList.remove('ver'); });
    });
  }
  function kpi(i, et, val, sub, href, clase) {
    var a = href.charAt(0) === '@' ? '<button type="button" data-a="saltar" data-t="' + href.slice(1) + '"' : '<a href="#/' + href + '"';
    return a.replace(/^<(\w+)/, '<$1 class="kpi ' + (clase || '') + '" style="--i:' + i + '"') + '><span class="kpi-et">' + et + '</span><b class="kpi-v num">' + val + '</b><span class="kpi-s">' + sub + '</span></' + (href.charAt(0) === '@' ? 'button' : 'a') + '>';
  }
  function tipoSugerido(plan) { return plan === 'pendiente' ? 'alta' : (plan === 'suspendida' || plan === 'cancelada') ? 'reactivacion' : 'renovacion'; }
  function cajaCola(id, t, n, cuerpo, extra) { return '<section class="caja" id="' + id + '"><div class="caja-cab"><h2>' + t + '</h2><span class="contador' + (n ? '' : ' cero') + '">' + n + '</span>' + (extra || '') + '</div>' + cuerpo + '</section>'; }

  ruta('admin', function () {
    return personal('admin', 'admin', function () {
      return Promise.all([rpc('altair_admin_tablero'), rpc('altair_admin_espacio').catch(function () { return {}; })]).then(function (rr) {
        var x = rr[0], espT = 0; Object.keys(rr[1] || {}).forEach(function (k) { espT += Number(rr[1][k]) || 0; });
        var C = x.consultorios || {}, ant = Number(x.ingresos_mes_anterior), act = Number(x.ingresos_mes);
        var delta = ant > 0 ? ((act - ant) / ant * 100) : null;
        var deltaTxt = delta == null ? (act > 0 ? 'Primer mes con ingresos' : 'Sin ingresos todavía') : (delta >= 0 ? '+' : '−') + Math.abs(delta).toFixed(0) + ' % frente a ' + mesTxt((x.ingresos_meses[x.ingresos_meses.length - 2] || {}).mes || '2000-01');
        var pv = x.pagos_por_verificar || [], vf = x.por_verificar || [], vc = x.vencen || [], so = x.solicitudes || [], up = x.ultimos_pagos || [], t = x.tasa;
        var pend = pv.length + vf.length + so.length;
        var anima = !tableroVisto; var kpis = '<div class="kpis' + (anima ? ' entra' : '') + '">' + ''; tableroVisto = true; kpis +=
          kpi(0, 'Ingresos del mes', cifra(act, 'usd'), esc(deltaTxt), '@ingresos', 'oscuro') +
          kpi(1, 'Ingreso mensual recurrente', cifra(x.mrr, 'usd'), (C.activos || 0) + ' activos × plan', 'admin/planes') +
          kpi(2, 'Consultorios', cifra(C.activos || 0) + '<small> / ' + (C.total || 0) + '</small>', 'activos · ' + (C.pendientes_pago || 0) + ' esperan primer pago', 'admin/consultorios') +
          kpi(3, 'Pagos por verificar', cifra(pv.length), pv.length ? piloto('Revisar hoy', 'pend') : 'Todo al día', '@cola-pagos', pv.length ? 'atencion' : '') +
          kpi(4, 'Médicos por verificar', cifra(vf.length), vf.length ? piloto('Credenciales', 'pend') : 'Todo al día', '@cola-medicos', vf.length ? 'atencion' : '') +
          kpi(5, 'Solicitudes abiertas', cifra(so.length), so.length ? piloto('Responder', 'pend') : 'Sin pendientes', 'admin/solicitudes', so.length ? 'atencion' : '') + '</div>';
        var graf = '<div class="graf-fila"><section class="caja" id="ingresos"><div class="caja-cab"><div><h2>Ingresos</h2><span class="texto-2 chico">Últimos 6 meses, en dólares (los pagos en bolívares a la tasa BCV del día)</span></div></div>' + grafIngresos(x.ingresos_meses || []) + '</section>' +
          '<section class="caja"><div class="caja-cab"><div><h2>Tasa BCV</h2><span class="texto-2 chico">Bolívares por dólar · se actualiza sola cada día</span></div></div><div class="caja-cuerpo">' +
          (t ? '<div class="tasa-v num">Bs. ' + esc(nTasa(t.bs_por_usd)) + '</div><span class="texto-2 chico">Del ' + esc(soloFecha(String(t.fecha))) + '. Plan mensual: <b class="num">Bs. ' + esc(nTasa(15 * Number(t.bs_por_usd))) + '</b></span>' + grafTasa(x.tasas || []) : '<p class="texto-2" style="margin:0">El BCV todavía no respondió hoy.</p>') + '</div></section></div>';
        var colaPagos = pv.length ? '<ul class="cola">' + pv.map(function (p) {
          return '<li class="pago"><div class="cola-t"><b>' + esc(p.profesional) + '</b><span class="texto-2 chico">' + esc(p.metodo) + ' · ref. ' + esc(p.referencia) + ' · pagó el ' + esc(soloFecha(p.fecha_pago)) + ' · ' + esc((ESTADO_PLAN[p.plan] || [p.plan])[0]) + '</span></div>' +
            '<div class="cola-m num"><b>' + esc(dinero(p.monto, p.moneda)) + '</b>' + (p.moneda === 'VES' && p.monto_usd ? '<span class="texto-2 chico">≈ ' + esc(usd(p.monto_usd)) + ' a Bs. ' + esc(nTasa(p.tasa)) + '</span>' : '') + '</div>' +
            '<div class="cola-acc">' + (p.comprobante ? '<button class="btn chico sec" data-a="ver-comprobante" data-r="' + esc(p.comprobante) + '">' + ico('docs') + 'Ver comprobante</button>' : '<span class="texto-2 chico">Sin comprobante</span>') +
            (adminPuede('cobros') ? '<button class="btn chico libre" data-a="aprobar-pago" data-id="' + p.id + '" data-tipo="' + tipoSugerido(p.plan) + '" data-n="' + esc(p.profesional) + '" data-m="' + esc(dinero(p.monto, p.moneda)) + '">' + ico('check') + 'Aprobar</button><button class="btn chico peligro" data-a="rechazar-pago" data-id="' + p.id + '" data-n="' + esc(p.profesional) + '">Rechazar</button>' : '') + '</div></li>';
        }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2 chico">Cuando un médico reporte un pago con su comprobante, aparece aquí para que lo apruebes.</div>';
        var colaMed = vf.length ? '<ul class="cola">' + vf.map(function (m) {
          return '<li><div class="cola-t"><b>' + esc(m.profesional) + '</b><span class="texto-2 chico">' + esc(m.nombre) + '</span></div><div class="cola-acc"><a class="btn chico sec" href="#/admin/consultorios">Ver credenciales</a>' +
            (adminPuede('verificacion') ? '<button class="btn chico libre" data-a="verificar" data-id="' + m.id + '" data-v="verificado" data-n="' + esc(m.profesional) + '">Aprobar</button><button class="btn chico peligro" data-a="verificar" data-id="' + m.id + '" data-v="rechazado" data-n="' + esc(m.profesional) + '">Rechazar</button>' : '') + '</div></li>';
        }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2 chico">Ningún médico espera verificación.</div>';
        var colaVence = vc.length ? '<ul class="cola">' + vc.map(function (v) { var e = ESTADO_PLAN[v.efectivo] || [v.efectivo, '']; return '<li class="fila-simple"><a href="#/admin/consultorio/' + v.id + '"><b>' + esc(v.profesional) + '</b><span class="texto-2 chico">' + (v.efectivo === 'activa' ? 'Renueva el ' + esc(soloFecha(v.renueva)) : v.gracia_hasta ? 'Gracia hasta el ' + esc(soloFecha(v.gracia_hasta)) : '') + '</span></a>' + piloto(e[0], e[1]) + '</li>'; }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2 chico">Ningún plan vence en los próximos 7 días.</div>';
        var colaSol = so.length ? '<ul class="cola">' + so.slice(0, 5).map(function (s) { return '<li class="fila-simple"><a href="#/admin/solicitudes"><b>' + esc(s.asunto) + '</b><span class="texto-2 chico">' + esc(s.consultorio) + ' · ' + esc(fecha(s.creada)) + '</span></a></li>'; }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2 chico">Sin solicitudes abiertas.</div>';
        var ultimos = up.length ? '<ul class="cola">' + up.map(function (p) { return '<li class="fila-simple"><span><b>' + esc(p.consultorio) + '</b><span class="texto-2 chico">' + esc(TIPO_PAGO[p.tipo] || p.tipo) + ' · ' + esc(p.metodo || '') + ' · ' + esc(fecha(p.fecha)) + '</span></span><b class="num">' + esc(dinero(p.monto, p.moneda)) + '</b></li>'; }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2 chico">Todavía no hay pagos registrados.</div>';
        var U = x.uso || {};
        var uso = '<section class="caja"><div class="caja-cab"><h2>Uso este mes</h2></div><dl class="uso">' + [['Pacientes en total', U.pacientes || 0], ['Consultas', U.consultas_mes || 0], ['Documentos', U.documentos_mes || 0], ['Citas', U.citas_mes || 0], ['Archivos guardados', tamano(espT)], ['Consultorios con datos', Object.keys(rr[1] || {}).length]].map(function (u) { return '<div><dt>' + u[0] + '</dt><dd class="num">' + u[1] + '</dd></div>'; }).join('') + '</dl></section>';
        var seg = '<div class="seguridad">' + ico('escudo') + '<span>Dos pasos obligatorio</span><span>Datos cifrados en tránsito y en reposo</span><span>Cada consultorio aislado por permisos en el servidor</span><span>Se cierra solo tras 15 min sin uso</span>' + (adminPuede('equipo') ? '<a href="#/admin/equipo">Ver bitácora de soporte</a>' : '') + '</div>';
        return { titulo: 'Centro de control', html: cab(saludoHora() + ', ' + esc(nombreSaludo()), 'Centro de control · ' + esc(new Date().toLocaleDateString('es-VE', { timeZone: 'America/Caracas', weekday: 'long', day: 'numeric', month: 'long' })) + ' · ' + (pend ? '<b>' + pend + (pend === 1 ? ' pendiente' : ' pendientes') + '</b>' : 'todo al día') + (sinNombre() ? ' · <a href="#/cuenta">Dinos cómo saludarte</a>' : ''), '<button class="btn sec chico" data-a="refrescar">' + ico('reloj') + 'Actualizar</button>') +
          pestanasAdmin('control') + kpis + graf +
          '<div class="tab-cols"><div class="pila">' + cajaCola('cola-pagos', 'Pagos por verificar', pv.length, colaPagos) + cajaCola('cola-medicos', 'Médicos por verificar', vf.length, colaMed) + cajaCola('cola-ultimos', 'Últimos pagos', up.length, ultimos) + '</div>' +
          '<div class="pila">' + cajaCola('cola-vence', 'Planes por vencer', vc.length, colaVence) + cajaCola('cola-sol', 'Solicitudes abiertas', so.length, colaSol, so.length ? '<a class="texto-2 chico" href="#/admin/solicitudes">Ver todas</a>' : '') + uso + '</div></div>' + seg,
          after: function () { activarGraficas(); if (anima) { contarCifras(); var g = document.querySelectorAll('[data-graf], [data-spark]'); g.forEach(function (x) { x.classList.add('anima'); }); } } };
      });
    });
  });
  var tableroVisto = false;
  function cifra(n, f) { n = Number(n) || 0; return '<span data-n="' + n + '" data-f="' + (f || '') + '">' + (f === 'usd' ? esc(usd(n)) : String(n)) + '</span>'; }
  /* Las cifras suben desde cero la primera vez que se abre el tablero */
  function contarCifras() {
    if (window.Altair.reducido || document.documentElement.classList.contains('quieto')) return;
    document.querySelectorAll('.kpis [data-n]').forEach(function (el) {
      var fin = Number(el.dataset.n), f = el.dataset.f, t0 = null; if (!fin) return;
      function pinta(v) { el.textContent = f === 'usd' ? usd(Math.round(v)) : String(Math.round(v)); }
      pinta(0); requestAnimationFrame(function paso(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 900); pinta(fin * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(paso); else el.textContent = f === 'usd' ? usd(fin) : String(fin); });
    });
  }
  ACC['refrescar'] = function () { render(); };
  ACC['saltar'] = function (el) { var t = document.getElementById(el.dataset.t); if (t) { t.scrollIntoView({ behavior: window.Altair.reducido ? 'auto' : 'smooth', block: 'start' }); var h = t.querySelector('h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } } };
  ACC['ver-comprobante'] = function (el) {
    var r = el.dataset.r;
    sb.storage.from('altair-comprobantes').createSignedUrl(r, 300).then(falla).then(function (s) {
      var img = /\.(jpe?g|png|webp)$/i.test(r);
      dialogo({ titulo: 'Comprobante', texto: 'Enlace privado que vence en 5 minutos.', confirmar: false, cancelar: 'Cerrar',
        cuerpo: img ? '<img src="' + esc(s.signedUrl) + '" alt="Comprobante de pago" style="width:100%;height:auto;border-radius:10px;border:1px solid var(--linea)">' : '<a class="btn sec" href="' + esc(s.signedUrl) + '" target="_blank" rel="noopener">' + ico('docs') + 'Abrir el PDF</a>' });
    }, function (e) { avisar(msg(e)); });
  };
  ACC['aprobar-pago'] = function (el) {
    dialogo({ titulo: 'Aprobar pago de ' + esc(el.dataset.n), texto: esc(el.dataset.m) + '. Revisa que la referencia aparezca en tu banco o en Binance antes de aprobar.',
      cuerpo: '<label class="campo"><span>Este pago es</span><select name="tipo">' + ['alta', 'renovacion', 'reactivacion'].map(function (k) { return '<option value="' + k + '"' + (k === el.dataset.tipo ? ' selected' : '') + '>' + TIPO_PAGO[k] + '</option>'; }).join('') + '</select></label>',
      confirmar: 'Aprobar y actualizar el plan', alAceptar: function (d) { return rpc('altair_revisar_pago', { p_id: el.dataset.id, p_aprobar: true, p_tipo: d.tipo, p_nota: null }).then(function () { avisar('Pago aprobado. El plan se actualizó.'); render(); }); } });
  };
  ACC['rechazar-pago'] = function (el) {
    dialogo({ titulo: 'Rechazar pago de ' + esc(el.dataset.n), cuerpo: '<label class="campo"><span>Motivo (lo ve el médico)</span><textarea name="nota" required placeholder="No encontramos la referencia en el banco."></textarea></label>', confirmar: 'Rechazar', peligro: true,
      alAceptar: function (d) { return rpc('altair_revisar_pago', { p_id: el.dataset.id, p_aprobar: false, p_tipo: null, p_nota: d.nota }).then(function () { avisar('Pago rechazado. El médico ve el motivo.'); render(); }); } });
  };

  /* ---------- Espacio, segundo paso y controlados ---------- */
  var LIMITE_GB = 5;
  function tamano(b) { b = Number(b) || 0; return b >= 1073741824 ? (b / 1073741824).toLocaleString('es-VE', { maximumFractionDigits: 2 }) + ' GB' : b >= 1048576 ? (b / 1048576).toLocaleString('es-VE', { maximumFractionDigits: 1 }) + ' MB' : Math.round(b / 1024) + ' KB'; }
  function barraEspacio(b) {
    var pct = Math.min(100, (Number(b) || 0) / (LIMITE_GB * 1073741824) * 100), tono = pct >= 90 ? 'anul' : pct >= 75 ? 'pend' : '';
    return '<span class="espacio-t texto-2 chico">Espacio: <b class="num">' + tamano(b) + '</b> de ' + LIMITE_GB + ' GB' + (tono ? ' · ' + piloto(pct >= 90 ? 'Casi lleno' : 'Más de 75 %', tono) : '') + '</span><span class="espacio-b ' + tono + '"><i style="width:' + pct.toFixed(1) + '%"></i></span>';
  }
  ACC['restablecer-2p'] = function (el) {
    dialogo({ titulo: 'Restablecer el segundo paso', texto: 'Para ' + esc(el.dataset.correo) + '. Úsalo solo si perdió su teléfono y confirmaste su identidad (por ejemplo, videollamada con su cédula). Se cierran sus sesiones y al entrar activará el segundo paso de nuevo.',
      cuerpo: '<label class="campo"><span>Cómo confirmaste su identidad</span><textarea name="motivo" required placeholder="Videollamada el 1 de diciembre, mostró su cédula y su carnet del Colegio."></textarea></label>', confirmar: 'Restablecer', peligro: true,
      alAceptar: function (d) { return rpc('altair_admin_restablecer_2p', { p_correo: el.dataset.correo, p_motivo: d.motivo }).then(function () { avisar('Segundo paso restablecido. Queda en la bitácora.'); render(); }); } });
  };
  ruta('admin/controlados', function () {
    return personal('admin', 'admin', function () {
      return sb.from('altair_controlados').select('termino,grupo').order('termino').then(falla).then(function (l) {
        var g = function (k) { return l.filter(function (x) { return x.grupo === k; }).map(function (x) { return x.termino; }).join('\n'); }, ed = adminPuede('verificacion');
        return { titulo: 'Medicamentos controlados', html: cab('Medicamentos controlados', 'Lo que está en esta lista no se puede emitir en un récipe común: el médico ve un aviso y el servidor lo bloquea.') + pestanasAdmin('controlados') +
          nota('pend', '<b>Lista inicial de referencia.</b> Confírmala con el abogado o con la lista oficial del Ministerio de Salud y ajústala aquí. Escribe el principio activo, uno por línea; se reconoce aunque lleve tilde o mayúsculas.') +
          '<form class="caja caja-cuerpo rejilla-form" data-form="controlados" style="margin-top:16px" novalidate><div class="rejilla-form dos">' +
          '<label class="campo"><span>Psicotrópicos (' + l.filter(function (x) { return x.grupo === 'psicotrópico'; }).length + ')</span><textarea name="psico" rows="14"' + (ed ? '' : ' readonly') + '>' + esc(g('psicotrópico')) + '</textarea></label>' +
          '<label class="campo"><span>Estupefacientes (' + l.filter(function (x) { return x.grupo === 'estupefaciente'; }).length + ')</span><textarea name="estu" rows="14"' + (ed ? '' : ' readonly') + '>' + esc(g('estupefaciente')) + '</textarea></label></div>' +
          '<div data-err></div>' + (ed ? '<div><button class="btn" type="submit">' + ico('check') + 'Guardar lista</button></div>' : '<p class="texto-2 chico" style="margin:0">Para editarla necesitas el permiso de verificación.</p>') + '</form>' };
      });
    });
  });
  FORMS['controlados'] = function (f, d) {
    var lista = function (t, g) { return String(t || '').split(/[\n,;]+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length >= 3; }).map(function (x) { return { termino: x.toLowerCase(), grupo: g }; }); };
    var todo = lista(d.psico, 'psicotrópico').concat(lista(d.estu, 'estupefaciente'));
    if (!todo.length) throw new Error('La lista no puede quedar vacía.');
    return rpc('altair_admin_guardar_controlados', { p_terminos: todo }).then(function (n) { CONTROLADOS = null; avisar('Lista guardada: ' + n + ' principios activos'); render(); });
  };

  /* ---------- Equipo de soporte ---------- */
  function permisosChips(p, principal) {
    if (principal) return '<span class="perm fuerte">Todo · cuenta principal</span>';
    var l = PERM_ADMIN.filter(function (x) { return p && p[x[0]]; });
    return l.length ? l.map(function (x) { return '<span class="perm">' + x[1] + '</span>'; }).join('') : '<span class="perm nada">Solo ver el centro de control</span>';
  }
  function formPermisos(p) { return '<fieldset class="pila" style="gap:8px;border:0;padding:0;margin:0"><legend class="texto-2 chico" style="margin-bottom:6px">Todos ven el centro de control. Marca lo que además puede hacer:</legend>' + PERM_ADMIN.map(function (x) { return interruptor('p_' + x[0], x[1], x[2], !!(p && p[x[0]])); }).join('') + '</fieldset>'; }
  function leerPermisos(d) { var o = {}; PERM_ADMIN.forEach(function (x) { o[x[0]] = d['p_' + x[0]] === 'on'; }); return o; }
  ruta('admin/equipo', function () {
    return personal('admin-equipo', 'admin', function () {
      if (!adminPuede('equipo')) return { titulo: 'Sin permiso', html: pestanasAdmin('equipo') + bloqueo('No gestionas el equipo', 'Pídele a la cuenta principal el permiso «Equipo de soporte».') };
      return rpc('altair_admin_equipo').then(function (x) {
        var miembros = '<ul class="cola">' + x.miembros.map(function (a) {
          var yo = a.user_id === x.yo;
          return '<li class="miembro' + (a.activo ? '' : ' inactivo') + '">' + avatar(a.foto, a.nombre || a.correo) + '<div class="cola-t"><b>' + esc(a.nombre || a.correo) + (yo ? ' <span class="texto-2 chico">(tú)</span>' : '') + '</b><span class="texto-2 chico">' + esc(a.correo) + ' · ' + (a.dos_pasos ? 'dos pasos activos' : 'sin dos pasos todavía') + ' · ' + (a.ultimo_acceso ? 'último acceso ' + esc(fecha(a.ultimo_acceso)) : 'nunca ha entrado') + '</span><div class="permisos-chips">' + permisosChips(a.permisos, a.principal) + '</div></div>' +
            '<div class="cola-acc">' + (a.activo ? '' : piloto('Desactivado', 'anul')) + (a.principal || yo ? '' : '<button class="btn chico sec" data-a="editar-admin" data-u="' + a.user_id + '" data-n="' + esc(a.nombre || a.correo) + '" data-p=\'' + esc(JSON.stringify(a.permisos || {})) + '\'>' + ico('lapiz') + 'Permisos</button>' +
              '<button class="btn chico sec" data-a="activo-admin" data-u="' + a.user_id + '" data-v="' + (a.activo ? '0' : '1') + '" data-n="' + esc(a.nombre || a.correo) + '">' + (a.activo ? 'Desactivar' : 'Reactivar') + '</button><button class="btn chico peligro" data-a="quitar-admin" data-u="' + a.user_id + '" data-n="' + esc(a.nombre || a.correo) + '">Quitar</button>' + (a.dos_pasos ? '<button class="btn chico fantasma" data-a="restablecer-2p" data-correo="' + esc(a.correo) + '">' + ico('escudo') + 'Restablecer segundo paso</button>' : '')) + '</div></li>';
        }).join('') + '</ul>';
        var inv = x.invitaciones.length ? '<ul class="cola">' + x.invitaciones.map(function (i) { return '<li class="fila-simple"><span><b>' + esc(i.nombre || i.correo) + '</b><span class="texto-2 chico">' + esc(i.correo) + ' · vence ' + esc(fecha(i.vence)) + '</span><span class="permisos-chips" style="margin-top:6px">' + permisosChips(i.permisos) + '</span></span><button class="btn chico fantasma" data-a="anular-inv-admin" data-id="' + i.id + '">Anular</button></li>'; }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2 chico">No hay invitaciones pendientes.</div>';
        var bit = x.bitacora.length ? '<ul class="cola bitacora-admin">' + x.bitacora.map(function (b) { var det = String(b.detalle || ''); if (det.indexOf(b.accion + ': ') === 0) det = det.slice(b.accion.length + 2); if (det === b.accion) det = ''; return '<li><b>' + esc(b.accion) + '</b>' + (det ? '<span class="bit-det">' + esc(det) + '</span>' : '') + '<span class="texto-2 chico">' + esc(fecha(b.creado)) + ' · ' + esc(b.actor_correo || 'Sistema') + '</span></li>'; }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2 chico">Aquí queda cada acción del equipo: pagos aprobados, verificaciones, cambios de planes y de permisos.</div>';
        return { titulo: 'Equipo de soporte', html: cab('Equipo de soporte', 'Quién entra al centro de control y qué puede hacer. Cada persona usa su propia cuenta con dos pasos.', '<button class="btn" data-a="invitar-admin">' + ico('nueva') + 'Agregar persona</button>') + pestanasAdmin('equipo') +
          '<div class="tab-cols"><div class="pila">' + cajaCola('equipo-miembros', 'Personas', x.miembros.length, miembros) + cajaCola('equipo-inv', 'Invitaciones pendientes', x.invitaciones.length, inv) + '</div><div class="pila">' + cajaCola('equipo-bit', 'Bitácora de soporte', x.bitacora.length, bit) + '</div></div>' };
      });
    });
  });
  ACC['invitar-admin'] = function () {
    dialogo({ titulo: 'Agregar al equipo de soporte', texto: 'Recibe un enlace de un solo uso que vence en 48 horas. Crea su contraseña y activa los dos pasos.',
      cuerpo: '<label class="campo"><span>Nombre</span><input name="nombre" required autocomplete="off"></label><label class="campo"><span>Correo</span><input name="correo" type="email" required autocomplete="off"></label>' + formPermisos({ cobros: true, verificacion: true, soporte: true }),
      confirmar: 'Crear invitación', alAceptar: function (d) {
        return rpc('altair_admin_invitar', { p_correo: d.correo, p_nombre: d.nombre, p_permisos: leerPermisos(d) }).then(function (r) {
          var url = SITIO + '#/equipo/' + r.token;
          dialogo({ titulo: 'Invitación lista', texto: 'Envíale este enlace a ' + esc(d.correo) + ' por un medio seguro. Solo funciona con ese correo y vence en 48 horas.', cuerpo: enlaceCopia(url) +
            '<a class="btn libre" style="margin-top:12px" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent('Te invito al equipo de soporte de Altair Health. Entra aquí para crear tu acceso: ' + url) + '">Enviar por WhatsApp</a>', confirmar: false, cancelar: 'Listo' });
          render();
        });
      } });
  };
  ACC['editar-admin'] = function (el) {
    var p = {}; try { p = JSON.parse(el.dataset.p); } catch (e) {}
    dialogo({ titulo: 'Permisos de ' + esc(el.dataset.n), texto: 'El cambio aplica en su próxima acción.', cuerpo: formPermisos(p), confirmar: 'Guardar permisos',
      alAceptar: function (d) { return rpc('altair_admin_actualizar', { p_user: el.dataset.u, p_permisos: leerPermisos(d), p_activo: null }).then(function () { avisar('Permisos guardados'); render(); }); } });
  };
  ACC['activo-admin'] = function (el) {
    var on = el.dataset.v === '1';
    dialogo({ titulo: (on ? 'Reactivar a ' : 'Desactivar a ') + esc(el.dataset.n), texto: on ? 'Vuelve a entrar con su misma cuenta y sus permisos.' : 'Se cierran sus sesiones al instante y no puede entrar al centro de control. Puedes reactivarlo cuando quieras.', confirmar: on ? 'Reactivar' : 'Desactivar', peligro: !on,
      alAceptar: function () { return rpc('altair_admin_actualizar', { p_user: el.dataset.u, p_permisos: null, p_activo: on }).then(function () { avisar(on ? 'Acceso reactivado' : 'Acceso desactivado y sesiones cerradas'); render(); }); } });
  };
  ACC['quitar-admin'] = function (el) {
    dialogo({ titulo: 'Quitar a ' + esc(el.dataset.n) + ' del equipo', texto: 'Pierde el acceso al centro de control y se cierran sus sesiones. Su cuenta no se borra.', confirmar: 'Quitar del equipo', peligro: true,
      alAceptar: function () { return rpc('altair_admin_quitar', { p_user: el.dataset.u }).then(function () { avisar('Quitado del equipo'); render(); }); } });
  };
  ACC['anular-inv-admin'] = function (el) { rpc('altair_admin_anular_invitacion', { p_id: el.dataset.id }).then(function () { avisar('Invitación anulada'); render(); }, function (e) { avisar(msg(e)); }); };

  ruta('equipo/:token', function (token) {
    return rpc('altair_admin_ver_invitacion', { p_token: token }).then(function (inv) {
      var mal = { no: 'Este enlace no es válido', usada: 'Esta invitación ya se usó', vencida: 'Esta invitación venció', anulada: 'Esta invitación fue anulada' };
      if (inv.estado !== 'ok') return { titulo: 'Invitación', html: suelta(bloqueo(mal[inv.estado] || mal.no, 'Pide una nueva a quien te invitó al equipo de soporte.')) };
      return { titulo: 'Equipo de soporte', html: suelta('<div class="pag-cab"><div><h1 tabindex="-1">Únete al equipo de soporte</h1><p>Invitación para <b>' + esc(inv.correo) + '</b>. Vence el ' + esc(fecha(inv.vence)) + '.</p></div></div>' +
        '<form class="caja caja-cuerpo rejilla-form" data-form="aceptar-admin" data-token="' + esc(token) + '" data-correo="' + esc(inv.correo) + '" novalidate>' +
        '<label class="campo"><span>Tu nombre</span><input name="nombre" required autocomplete="name" value="' + esc(inv.nombre || '') + '"></label>' +
        '<label class="campo"><span>Crea tu contraseña</span><input name="clave" type="password" minlength="10" required autocomplete="new-password"><small class="texto-2">Mínimo 10 caracteres. Si ya tienes cuenta de Altair con este correo, escribe tu contraseña.</small></label><div data-err></div>' +
        '<button class="btn" type="submit">Aceptar invitación</button></form>' +
        '<p class="texto-2 chico" style="margin-top:14px">Después activarás el segundo paso con una aplicación de verificación. Sin él no se abre el centro de control.</p>') };
    });
  });
  FORMS['aceptar-admin'] = function (f, d) {
    var correo = f.dataset.correo;
    return sb.auth.signUp({ email: correo, password: d.clave, options: { data: { app: 'altair', full_name: d.nombre } } }).then(function (r) {
      if (r.error && /already/i.test(r.error.message)) return sb.auth.signInWithPassword({ email: correo, password: d.clave }).then(falla);
      return falla(r);
    }).then(function () { return rpc('altair_admin_aceptar', { p_token: f.dataset.token }); }).then(function () { avisar('Ya eres parte del equipo de soporte'); ir('dos-pasos'); });
  };

  /* ---------- Cierre por inactividad: 15 min en soporte, 30 min en el consultorio ---------- */
  var INACT = 'altair-ultima-actividad', ultimaAct = 0, cargaPagina = Date.now(), inactRevisada = false;
  function limiteInact() { return (cuenta && cuenta.admin ? 15 : 30) * 60000; }
  function marcarAct() { var n = Date.now(); if (n - ultimaAct > 10000) { ultimaAct = n; try { localStorage.setItem(INACT, String(n)); } catch (e) {} } }
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (e) { window.addEventListener(e, marcarAct, { passive: true }); });
  function inactivo() { var u = Math.max(ultimaAct, cargaPagina); try { u = Math.max(u, Number(localStorage.getItem(INACT)) || 0); } catch (e) {} return Date.now() - u > limiteInact(); }
  setInterval(function () { if (cuenta && cuenta.aal === 'aal2' && inactivo()) salir('Cerramos tu sesión tras ' + limiteInact() / 60000 + ' minutos sin actividad.'); }, 30000);
  /* Al abrir la app con una sesión guardada, si pasó el límite sin uso, se pide entrar de nuevo */
  function revisarInactividad(c) {
    if (inactRevisada || !c || c.aal !== 'aal2') return false; inactRevisada = true;
    var u0 = 0; try { u0 = Number(localStorage.getItem(INACT)) || 0; } catch (e) {}
    if (u0 && Date.now() - u0 > (c.admin ? 15 : 30) * 60000) return true;
    try { localStorage.setItem(INACT, String(Date.now())); } catch (e) {} return false;
  }

  /* ---------- Mi cuenta ---------- */
  ruta('cuenta', function (qs) {
    return personal('cuenta', null, function () {
      var p = perfil(), m = miembro(), n = nombreVisible(), lim = cuenta.admin && !m ? 15 : 30;
      fotoNueva = null; fotoQuitar = false;
      var fila = function (ic, t, s, acc) { return '<li class="ajuste">' + ico(ic) + '<div><b>' + t + '</b><span>' + s + '</span></div>' + (acc || '') + '</li>'; };
      return { titulo: 'Mi perfil', html: cab('Mi perfil y ajustes', 'Tu nombre, tu foto y la seguridad de tu cuenta.') +
        '<div class="perfil-grid"><form class="caja perfil-form" data-form="perfil" novalidate>' +
          '<div class="perfil-portada"><div class="perfil-foto"><span id="prev-foto">' + avatar(p.foto, n, 'xl') + '</span>' +
            '<label class="foto-cambiar" title="Cambiar foto">' + ico('lapiz') + '<span class="sr">Cambiar foto</span><input type="file" id="in-foto" accept="image/jpeg,image/png,image/webp"></label></div>' +
            '<div><b class="perfil-nombre" id="prev-nombre">' + esc(n) + '</b><span class="texto-2 chico">' + esc(cuenta.correo || '') + '</span><span class="piloto libre" style="margin-top:8px">' + esc(rolTxt()) + '</span></div></div>' +
          '<div class="caja-cuerpo rejilla-form">' +
            '<div class="foto-acc"><label class="btn sec chico" for="in-foto">' + ico('nueva') + (p.foto ? 'Cambiar foto' : 'Subir foto') + '</label>' + (p.foto ? '<button class="btn fantasma chico" type="button" data-a="quitar-foto">Quitar foto</button>' : '') + '<span class="texto-2 chico">JPG o PNG. Se recorta en cuadrado.</span></div>' +
            '<label class="campo"><span>Nombre completo</span><input name="nombre" maxlength="120" required autocomplete="name" value="' + esc(p.nombre || (m && m.nombre) || (cuenta.admin_info && cuenta.admin_info.nombre) || '') + '" placeholder="Paúl Espina"></label>' +
            '<label class="campo"><span>¿Cómo quieres que te saludemos?</span><input name="saludo" maxlength="40" value="' + esc(p.saludo || '') + '" placeholder="' + esc(nombreSaludo()) + '"><small class="texto-2">Así te recibimos al entrar: <b id="prev-saludo">' + esc(saludoHora() + ', ' + nombreSaludo()) + '</b></small></label>' +
            '<div data-err></div><div><button class="btn" type="submit">' + ico('check') + 'Guardar cambios</button></div></div></form>' +
        '<div class="pila"><section class="caja" id="seguridad"><div class="caja-cab"><h2>Seguridad</h2>' + piloto('Protegida', 'libre') + '</div><ul class="ajustes">' +
          fila('candado', 'Contraseña', 'Usa una larga que no uses en otro sitio.', '<button class="btn sec chico" data-a="cambiar-clave">Cambiar</button>') +
          fila('escudo', 'Segundo paso', 'Activo con tu aplicación de códigos.', piloto('Activo', 'libre')) +
          fila('salir', 'Sesiones abiertas', 'Cierra tu cuenta en todos los equipos donde entraste.', '<button class="btn sec chico" data-a="salir-todo">Cerrar todas</button>') +
          fila('reloj', 'Cierre automático', 'Tu sesión se cierra sola tras ' + lim + ' minutos sin uso.', '') + '</ul></section>' +
        '<section class="caja"><div class="caja-cab"><h2>Preferencias</h2></div><div class="caja-cuerpo">' + interruptor('quieto', 'Reducir animaciones', 'Quita los movimientos de la app en este equipo.', quieto()) + '</div></section>' +
        (m ? '<section class="caja"><div class="caja-cab"><div><h2>Ayuda</h2><span class="texto-2 chico">Escríbele al equipo de soporte de Altair. Te respondemos aquí y por correo.</span></div></div><div class="caja-cuerpo"><button class="btn sec" data-a="pedir-ayuda">' + ico('enviar') + 'Pedir ayuda</button></div></section>' : '') +
        '<div><button class="btn fantasma" data-a="salir">' + ico('salir') + 'Cerrar sesión</button></div></div></div>',
        after: function () {
          if (qs && qs.s === 'seguridad') { var sg = document.getElementById('seguridad'); if (sg) sg.scrollIntoView({ block: 'start' }); }
          var f = q('form[data-form=perfil]'), ps = document.getElementById('prev-saludo'), pn = document.getElementById('prev-nombre');
          f.saludo.addEventListener('input', function () { var v = f.saludo.value.trim() || (f.nombre.value.trim().split(/\s+/)[0]) || nombreSaludo(); ps.textContent = saludoHora() + ', ' + v; });
          f.nombre.addEventListener('input', function () { pn.textContent = f.nombre.value.trim() || nombreVisible(); f.saludo.dispatchEvent(new Event('input')); });
          document.getElementById('in-foto').addEventListener('change', function (ev) {
            var file = ev.target.files[0]; if (!file) return;
            if (!/^image\//.test(file.type)) { avisar('Elige una foto (JPG o PNG).'); return; }
            if (file.size > 15 * 1024 * 1024) { avisar('La foto pesa más de 15 MB.'); return; }
            recortarFoto(file).then(function (url) { fotoNueva = url; fotoQuitar = false; document.getElementById('prev-foto').innerHTML = avatar(url, nombreVisible(), 'xl'); avisar('Foto lista. Toca «Guardar cambios».'); }, function () { avisar('No pudimos leer esa foto. Prueba con otra.'); });
          });
          var t = q('input[name=quieto]'); if (t) t.addEventListener('change', function () { ponerQuieto(t.checked); avisar(t.checked ? 'Animaciones reducidas' : 'Animaciones activas'); });
        } };
    });
  });
  var fotoNueva = null, fotoQuitar = false;
  /* La foto se recorta en un cuadrado de 256 px y se guarda como JPEG liviano */
  function recortarFoto(file) {
    return new Promise(function (ok, mal) {
      var img = new Image(), u = window.URL.createObjectURL(file);
      img.onload = function () {
        var lado = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 256;
        var x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
        x.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, 256, 256);
        window.URL.revokeObjectURL(u); var d = c.toDataURL('image/jpeg', 0.86); if (d.length > 290000) d = c.toDataURL('image/jpeg', 0.6); ok(d);
      };
      img.onerror = function () { window.URL.revokeObjectURL(u); mal(); }; img.src = u;
    });
  }
  ACC['quitar-foto'] = function () { fotoNueva = null; fotoQuitar = true; document.getElementById('prev-foto').innerHTML = avatar(null, nombreVisible(), 'xl'); avisar('Foto quitada. Toca «Guardar cambios».'); };
  FORMS['perfil'] = function (f, d) {
    if (!d.nombre) throw new Error('Escribe tu nombre.');
    return rpc('altair_guardar_perfil', { p_nombre: d.nombre, p_saludo: d.saludo || null, p_foto: fotoNueva, p_quitar_foto: fotoQuitar }).then(function () { avisar('Perfil guardado'); render(); });
  };
  function quieto() { try { return localStorage.getItem('altair-quieto') === '1'; } catch (e) { return false; } }
  function ponerQuieto(on) { document.documentElement.classList.toggle('quieto', on); try { localStorage.setItem('altair-quieto', on ? '1' : '0'); } catch (e) {} }
  if (quieto()) document.documentElement.classList.add('quieto');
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
  ACC['menu-cuenta'] = function (el) {
    var box = el.parentNode, abre = !box.classList.contains('abierto'); cerrarMenus(box);
    box.classList.toggle('abierto', abre); el.setAttribute('aria-expanded', String(abre));
    if (abre) { var p = box.querySelector('.menu-pop a'); if (p) setTimeout(function () { p.focus({ preventScroll: true }); }, 60); }
  };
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
    f.dataset.accion = (ev.submitter && ev.submitter.value) || '';
    var b = ev.submitter || f.querySelector('button[type=submit]'), err = f.querySelector('[data-err]');
    if (b) b.disabled = true; if (err) err.innerHTML = '';
    Promise.resolve().then(function () { return FORMS[f.dataset.form](f, datosForm(f)); }).then(function () { if (b && document.body.contains(b)) b.disabled = false; }, function (e) {
      if (b) b.disabled = false; if (err) err.innerHTML = error(e); else avisar(msg(e));
    });
  });
  window.addEventListener('hashchange', render);
  /* Espera a que supabase-js procese un enlace de recuperación en la dirección */
  sb.auth.getSession().then(render, render);
})();
