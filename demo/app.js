/* Altair Health · prototipo navegable (Etapa 0)
   Núcleo: rutas, sesión de demostración, permisos, estructura, guía de recorridos,
   página pública, reservas, acceso y portal del paciente.
   Las vistas del personal y de administración están en personal.js. */
(function () {
  'use strict';
  var D = window.AltairDatos; D.cargar();
  /* Modo público (/medicos/): solo página del médico, reserva y gestión de la cita, sin barra del prototipo ni datos ficticios */
  var PUB = !!window.ALTAIR_PUBLICO;
  var S = D.S;
  var app = document.getElementById('app');

  /* ---------- Utilidades ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function q(sel, raiz) { return (raiz || document).querySelector(sel); }
  function qa(sel, raiz) { return Array.prototype.slice.call((raiz || document).querySelectorAll(sel)); }
  function por(lista, id) { return (S()[lista] || []).filter(function (x) { return x.id === id; })[0] || null; }
  function avisar(t) { window.Altair.avisar(t); }
  function ir(ruta) { if (location.hash === '#/' + ruta) render(); else location.hash = '#/' + ruta; }
  function datosForm(f) { var o = {}; new FormData(f).forEach(function (v, k) { o[k] = typeof v === 'string' ? v.trim() : v; }); return o; }
  function edad(nac) { if (!nac) return ''; var a = nac.split('-').map(Number), h = D.hoy().split('-').map(Number); var e = h[0] - a[0]; if (h[1] < a[1] || (h[1] === a[1] && h[2] < a[2])) e--; return e; }
  function nombreP(p) { return p ? p.nombre + ' ' + p.apellido : ''; }
  function cedula(p) { return p ? p.tipoDoc + '-' + p.cedula : ''; }
  function logo(inv) { return '<img class="logo-img" src="../assets/logo/altair-health' + (inv ? '-inverso' : '') + '.svg" alt="Altair Health" width="155" height="30">'; }
  function hc(h) { return D.hora12(h).replace(' a. m.', ' am').replace(' p. m.', ' pm'); }
  function iniciales(n) { return n.replace(/^(Dra?\.)\s*/i, '').split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); }

  var TRAZO = 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';
  var ICONOS = {
    inicio: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    pacientes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.5 3.5 5.2"/>',
    agenda: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="M7.5 13.5h2M11 13.5h2M14.5 13.5h2M7.5 17h2M11 17h2"/>',
    docs: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    mas: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    nueva: '<path d="M12 5v14M5 12h14"/>',
    globo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/>',
    equipo: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/>',
    tarjeta: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
    bitacora: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>',
    flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    atras: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v4h1"/>',
    alerta: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
    candado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    ojo: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    oculto: '<path d="M9.9 4.2A10 10 0 0 1 12 4c6.4 0 10 8 10 8a17 17 0 0 1-2.2 3.2M6.6 6.6A17 17 0 0 0 2 12s3.6 8 10 8a10 10 0 0 0 5.4-1.6"/><path d="M2 2l20 20M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    imprimir: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    descargar: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>',
    subir: '<path d="M12 21V9M7 14l5-5 5 5"/><path d="M5 3h14"/>',
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lapiz: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
    enviar: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z"/>',
    escudo: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    telefono: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/>',
    ubicacion: '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/>',
    correo: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    pastilla: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
    matraz: '<path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3"/><path d="M7 15h10"/>',
    estrella: '<path d="M12 1.5c.7 5.6 3.4 8.6 10.5 10.5-7.1 1.9-9.8 4.9-10.5 10.5-.7-5.6-3.4-8.6-10.5-10.5C8.6 10.1 11.3 7.1 12 1.5Z" fill="currentColor" stroke="none"/>',
    enlace: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    archivo: '<path d="m21 12-8.5 8.5a6 6 0 0 1-8.5-8.5L12.5 3.5a4 4 0 0 1 5.7 5.7l-8.6 8.5a2 2 0 0 1-2.8-2.8L14.5 7"/>',
    guia: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2Z"/><path d="M8 7h8M8 11h6"/>',
    minimizar: '<path d="M5 12h14"/>',
    reiniciar: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    bloquear: '<circle cx="12" cy="12" r="9"/><path d="m5.7 5.7 12.6 12.6"/>',
    usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/>'
  };
  function ico(n, cls) { return '<svg viewBox="0 0 24 24" ' + TRAZO + ' aria-hidden="true"' + (cls ? ' class="' + cls + '"' : '') + '>' + (ICONOS[n] || '') + '</svg>'; }

  /* ---------- Sesión y permisos ---------- */
  function usuario() { var s = S().sesion; return s.usuario ? por('usuarios', s.usuario) : null; }
  function pacienteSesion() { var s = S().sesion; return s.paciente ? por('pacientes', s.paciente) : null; }
  function consultorio() { var u = usuario(); if (u && u.consultorio) return por('consultorios', u.consultorio); var p = pacienteSesion(); return p ? por('consultorios', p.consultorio) : null; }
  function esMedico() { var u = usuario(); return !!(u && u.rol === 'medico' && u.activo); }
  function esAsistente() { var u = usuario(); return !!(u && u.rol === 'asistente' && u.activo); }
  function esPersonal() { return esMedico() || esAsistente(); }
  /* Comprobación de permiso en cada acción. En producción la hace el servidor. */
  function puede(accion) {
    var u = usuario(); if (!u || !u.activo) return false;
    if (u.rol === 'admin') return accion === 'admin';
    if (u.rol === 'medico') return accion !== 'admin';
    var p = u.permisos || {};
    switch (accion) {
      case 'agenda': return !!p.agenda;
      case 'pacientes': return !!p.pacientes;
      case 'cargar': return !!p.cargar;
      case 'preparar': return !!p.preparar;
      case 'leer-clinico': return !!p.clinico;
      default: return false; /* publicar, aprobar, cerrar, anular, pagina, equipo, facturacion */
    }
  }
  function propio(recurso) { var c = consultorio(); return !!(recurso && c && recurso.consultorio === c.id); }
  function actor() { var u = usuario(); if (u) return u.nombre; var p = pacienteSesion(); return p ? nombreP(p) + ' (paciente)' : 'Visitante'; }
  function entrar(tipo, idx) {
    var st = S();
    st.sesion = tipo === 'paciente' ? { usuario: null, paciente: idx } : tipo === 'usuario' ? { usuario: idx, paciente: null } : { usuario: null, paciente: null };
    D.guardar();
  }

  /* ---------- Estados de documentos ---------- */
  var TIPOS = { recipe: 'Récipe', informe: 'Informe médico', 'orden-lab': 'Orden de laboratorio', 'orden-imagen': 'Orden de imagen', referencia: 'Referencia', constancia: 'Constancia', resumen: 'Resumen clínico', resultado: 'Resultado' };
  var ESTADOS = {
    borrador: ['Borrador', ''], revision: ['Espera aprobación', 'pend'], listo: ['Listo para imprimir', 'libre'], publicado: ['Publicado', 'libre'],
    retirado: ['Retirado del portal', 'anul'], anulado: ['Anulado', 'anul'], sustituido: ['Sustituido', 'anul']
  };
  function pilotoDoc(d) { var e = ESTADOS[d.estado] || [d.estado, '']; return '<span class="piloto ' + e[1] + '">' + e[0] + '</span>'; }
  function visDoc(d) {
    if (d.estado === 'publicado') return '<span class="vis paciente">' + ico('ojo') + 'Visible para el paciente</span>';
    return '<span class="vis">' + ico('candado') + 'Solo personal</span>';
  }

  /* ---------- Piezas ---------- */
  function transparencia(guarda, ve, publica) {
    return '<div class="transparencia" aria-label="Qué pasa con esta información">' +
      '<div>' + ico('archivo') + '<b>Qué se guarda</b><span>' + guarda + '</span></div>' +
      '<div>' + ico('ojo') + '<b>Quién lo ve</b><span>' + ve + '</span></div>' +
      '<div>' + ico('globo') + '<b>Cuándo se publica</b><span>' + publica + '</span></div></div>';
  }
  function nota(tipo, html, icono) { return '<div class="nota ' + (tipo || '') + '">' + ico(icono || (tipo === 'pend' || tipo === 'anul' ? 'alerta' : tipo === 'libre' ? 'check' : 'info')) + '<div>' + html + '</div></div>'; }
  function simulado(html) { if (PUB) return ''; return '<div class="nota sim">' + ico('info') + '<div><b>Integración simulada.</b> ' + html + '</div></div>'; }
  function cab(titulo, sub, acciones, volver) {
    return (volver ? '<a class="volver" href="#/' + volver[0] + '">' + ico('atras') + esc(volver[1]) + '</a>' : '') +
      '<div class="pag-cab"><div><h1 tabindex="-1">' + titulo + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (acciones ? '<div class="acciones">' + acciones + '</div>' : '') + '</div>';
  }
  function vacio(icono, titulo, texto, extra, nivel) { nivel = nivel || 'h3'; return '<div class="vacio-estado">' + ico(icono) + '<' + nivel + (nivel === 'h1' ? ' tabindex="-1" style="font-size:20px"' : '') + '>' + titulo + '</' + nivel + '><p>' + texto + '</p>' + (extra || '') + '</div>'; }
  function sinPermiso(texto) {
    return '<div class="bloqueo-pantalla caja"><div class="vacio-estado">' + ico('candado') + '<h1 tabindex="-1" style="font-size:20px">No tienes permiso para esto</h1><p>' + (texto || 'Tu perfil no puede abrir esta sección. Si crees que es un error, pídele acceso al médico del consultorio.') + '</p><a class="btn sec" href="#/">Volver al inicio</a></div></div>';
  }
  function noEncontrado() {
    return '<div class="bloqueo-pantalla caja"><div class="vacio-estado">' + ico('candado') + '<h1 tabindex="-1" style="font-size:20px">No encontramos este registro en tu consultorio</h1><p>El enlace puede ser de otro consultorio o el registro ya no existe. Cada consultorio solo abre sus propios pacientes, consultas y documentos.</p><a class="btn sec" href="#/m">Ir al escritorio</a></div></div>';
  }
  function interruptor(nombre, titulo, sub, marcado, deshab) {
    return '<label class="interruptor' + (deshab ? ' deshab' : '') + '"><span><span class="t">' + titulo + '</span>' + (sub ? '<span class="s">' + sub + '</span>' : '') + '</span><input type="checkbox" name="' + nombre + '"' + (marcado ? ' checked' : '') + (deshab ? ' disabled' : '') + '><span class="riel" aria-hidden="true"></span></label>';
  }

  /* ---------- Diálogo ---------- */
  function dialogo(o) {
    var dl = document.createElement('dialog');
    dl.className = 'modal';
    dl.innerHTML = '<form method="dialog"><div class="modal-cab"><h2>' + o.titulo + '</h2>' + (o.texto ? '<p>' + o.texto + '</p>' : '') + '</div>' +
      (o.cuerpo ? '<div class="modal-cuerpo">' + o.cuerpo + '</div>' : '<div style="height:16px"></div>') +
      '<div class="modal-pie"><button class="btn sec" value="cancelar" type="submit" formnovalidate>Cancelar</button><button class="btn ' + (o.peligro ? 'peligro' : '') + '" value="ok" type="submit">' + (o.confirmar || 'Confirmar') + '</button></div></form>';
    document.body.appendChild(dl);
    var form = dl.querySelector('form');
    form.addEventListener('submit', function (ev) {
      var sub = ev.submitter && ev.submitter.value;
      if (sub === 'ok') {
        if (!form.checkValidity()) { ev.preventDefault(); form.reportValidity(); return; }
        var res = o.alAceptar ? o.alAceptar(datosForm(form), form) : true;
        if (res === false) { ev.preventDefault(); return; }
      }
    });
    dl.addEventListener('close', function () { dl.remove(); });
    dl.showModal();
    var primero = dl.querySelector('input, textarea, select'); if (primero) primero.focus();
  }

  /* ---------- Recorridos guiados ---------- */
  var RECORRIDOS = [
    { id: 'medico-alta', titulo: 'El médico abre su consultorio', sub: 'Se registra, configura su consultorio y elige un plan de prueba.', pasos: [
      { r: 'registro?paso=1', s: 'nadie', t: 'Crea tu cuenta de médico', x: 'Cuenta de personal con correo y contraseña propia. Luego se activa el segundo paso.', g: 'Tu nombre, correo y contraseña cifrada.', v: 'Solo tú.', p: 'Nunca. Es tu acceso privado.' },
      { r: 'registro?paso=2', s: 'nadie', t: 'Datos profesionales', x: 'Especialidad y números de colegio y M.P.P.S. Soporte los verifica a mano antes de que puedas publicar.', g: 'Tus credenciales y el documento de verificación.', v: 'Tú y el equipo de verificación.', p: 'Solo los campos que elijas mostrar en tu página.' },
      { r: 'registro?paso=3', s: 'nadie', t: 'Tu consultorio', x: 'Nombre, dirección, teléfono y logo. Esto alimenta el membrete de tus documentos.', g: 'Datos del consultorio y su marca.', v: 'Tu equipo. El público, solo lo que apruebes.', p: 'Cuando publiques tu página.' },
      { r: 'registro?paso=4', s: 'nadie', t: 'Elige el plan', x: 'Plan mensual del piloto. Es una prueba: no se cobra dinero.', g: 'El plan elegido y su estado.', v: 'Tú y facturación.', p: 'Nunca.' },
      { r: 'm/pagina', s: 'nuevo', t: 'Arma tu página pública', x: 'Elige qué campos se muestran. La vista previa enseña exactamente lo que verá un visitante.', g: 'Los campos que apruebes para publicar.', v: 'Cualquier visitante, solo esos campos.', p: 'Al tocar Publicar, y si tu verificación está aprobada.' },
      { r: 'm/equipo', s: 'nuevo', t: 'Invita a tu asistente', x: 'La invitación sirve una sola vez y vence. Los permisos administrativos y clínicos van por separado.', g: 'La invitación y los permisos de tu asistente.', v: 'Tú y tu asistente.', p: 'Nunca.' }
    ] },
    { id: 'asistente', titulo: 'La asistente prepara el día', sub: 'Da de alta a un paciente y carga un resultado para revisión del médico.', pasos: [
      { r: 'acceso?tipo=personal&correo=carla@ejemplo.test', s: 'nadie', t: 'Entra con tu cuenta', x: 'Correo, contraseña y un código de segundo paso. Cada persona tiene su propia cuenta.', g: 'El inicio de sesión queda en la bitácora.', v: 'Solo tú y el médico, en la bitácora.', p: 'Nunca.' },
      { r: 'm', s: 'u2', t: 'Tu escritorio', x: 'Ves la agenda, los pacientes y lo que espera revisión. No puedes publicar al paciente.', g: 'Nada nuevo.', v: 'Personal del consultorio.', p: 'Nada se publica desde aquí.' },
      { r: 'm/pacientes/nuevo', s: 'u2', t: 'Da de alta a un paciente', x: 'Identificación, contacto y antecedentes. La cédula identifica; el sistema usa además un identificador interno.', g: 'La ficha del paciente en este consultorio.', v: 'El personal con permiso. El paciente no ve su ficha.', p: 'Nunca. La ficha no se publica.' },
      { r: 'm/cargar?p=p1', s: 'u2', t: 'Carga un resultado para revisión', x: 'PDF, JPG o PNG. Se clasifica por tipo, fecha, origen y visita.', g: 'El archivo en almacenamiento privado.', v: 'Personal del consultorio.', p: 'Solo cuando el médico lo revise y lo publique.' },
      { r: 'm/documentos?f=pendientes', s: 'u2', t: 'Queda esperando al médico', x: 'El piloto ámbar indica que falta la aprobación. Tú no puedes saltarte ese paso.', g: 'El estado del documento.', v: 'Personal del consultorio.', p: 'Cuando el médico lo publique.' }
    ] },
    { id: 'medico-consulta', titulo: 'El médico atiende y publica', sub: 'Documenta la visita, genera un récipe de demostración y publica un resultado.', pasos: [
      { r: 'm', s: 'u1', t: 'Tu escritorio', x: 'Buscar paciente, Nueva consulta y Documentos pendientes, siempre a un toque.', g: 'Nada nuevo.', v: 'Solo personal.', p: 'Nada.' },
      { r: 'm/consulta/co-3', s: 'u1', t: 'Documenta la visita', x: 'Escribe y recarga la página: el borrador se recupera. Al cerrar, la consulta ya no se edita; solo admite notas posteriores.', g: 'El borrador, cada pocos segundos.', v: 'Tú y el personal con permiso clínico.', p: 'Nunca. La historia clínica no se publica.' },
      { r: 'm/documento/nuevo?tipo=recipe&consulta=co-3', s: 'u1', t: 'Genera el récipe', x: 'Busca por genérico o marca y distingue presentaciones. Los datos del paciente ya están puestos.', g: 'Una versión final con autor, fecha, folio y los datos usados.', v: 'Tú y tu equipo.', p: 'Solo si decides publicarlo. Se imprime para firmar a mano.' },
      { r: 'm/documentos?f=pendientes', s: 'u1', t: 'Revisa y publica el resultado', x: 'Abre el resultado que cargó la asistente, confirma el destinatario y publícalo.', g: 'El documento y el registro de quién lo publicó.', v: 'Al publicar: el paciente, en su portal.', p: 'En el momento en que confirmas.' },
      { r: 'm/paciente/p1', s: 'u1', t: 'La línea de tiempo', x: 'Consultas, resultados y documentos en orden, cada uno con su placa de visibilidad.', g: 'Nada nuevo.', v: 'Personal con permiso.', p: 'Cada placa dice si ya es visible para el paciente.' }
    ] },
    { id: 'paciente', titulo: 'El paciente reserva y descarga', sub: 'Abre la página pública, reserva un turno, activa su cuenta y descarga su informe.', pasos: [
      { r: 'p/dra-garcia', s: 'nadie', t: 'La página pública del médico', x: 'Solo los campos que el médico aprobó. En el teléfono, Agendar cita y Entrar al portal quedan siempre a la vista.', g: 'Nada.', v: 'Cualquier visitante.', p: 'Ya está publicada.' },
      { r: 'p/dra-garcia/reservar', s: 'nadie', t: 'Reserva un turno', x: 'Elige servicio, fecha y hora. Confirma tu teléfono o correo con un código.', g: 'Tu nombre, tu contacto y la cita.', v: 'El personal del consultorio.', p: 'Nunca. La web no muestra quién ocupa los turnos.' },
      { r: 'activar/INV-JOSE', s: 'nadie', t: 'Activa tu cuenta clínica', x: 'El consultorio te envía una invitación de un solo uso. Creas tu contraseña con tu cédula.', g: 'Tu contraseña cifrada.', v: 'Solo tú.', p: 'Nunca.' },
      { r: 'portal', s: 'p1', t: 'Mis documentos', x: 'Solo ves lo que el médico publicó para ti. Toca Descargar PDF.', g: 'El registro de la descarga.', v: 'Solo tú y tu médico.', p: 'Lo publicó el médico.' }
    ] }
  ];
  function guia() { var g = S().guia; if (!g) return null; var r = RECORRIDOS.filter(function (x) { return x.id === g.id; })[0]; return r ? { r: r, paso: g.paso, mini: g.mini } : null; }
  function irPaso(rid, n) {
    var r = RECORRIDOS.filter(function (x) { return x.id === rid; })[0]; if (!r) return;
    var p = r.pasos[n]; S().guia = { id: rid, paso: n, mini: false };
    if (p.s === 'nadie') entrar('nadie');
    else if (p.s === 'nuevo') { var nuevo = S().usuarios.filter(function (u) { return u.registrado; }).slice(-1)[0]; entrar('usuario', nuevo ? nuevo.id : 'u1'); }
    else if (p.s[0] === 'p') entrar('paciente', p.s);
    else entrar('usuario', p.s);
    D.guardar();
    ir(p.r);
  }
  function htmlGuia(sinNav) {
    var g = guia(); if (!g) return '';
    var p = g.r.pasos[g.paso], n = g.r.pasos.length;
    return '<aside class="guia' + (g.mini ? ' mini' : '') + (sinNav ? ' sin-nav' : '') + '" aria-label="Guía del recorrido">' +
      '<div class="guia-cab"><small>' + esc(g.r.titulo) + ' · ' + (g.paso + 1) + '/' + n + '</small><span class="sep"></span>' +
      '<button type="button" data-a="guia-mini" aria-label="' + (g.mini ? 'Mostrar guía' : 'Minimizar guía') + '">' + ico(g.mini ? 'guia' : 'minimizar') + '</button>' +
      '<button type="button" data-a="guia-cerrar" aria-label="Cerrar guía">' + ico('x') + '</button></div>' +
      '<div class="guia-barra" aria-hidden="true">' + g.r.pasos.map(function (_, i) { return '<i class="' + (i <= g.paso ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
      '<div class="guia-cuerpo"><h2>' + esc(p.t) + '</h2><p>' + esc(p.x) + '</p><dl>' +
      '<div><dt>Se guarda</dt><dd>' + esc(p.g) + '</dd></div><div><dt>Lo ve</dt><dd>' + esc(p.v) + '</dd></div><div><dt>Se publica</dt><dd>' + esc(p.p) + '</dd></div></dl></div>' +
      '<div class="guia-pie">' + (g.paso > 0 ? '<button class="btn sec" type="button" data-a="guia-paso" data-n="' + (g.paso - 1) + '">Anterior</button>' : '') +
      (g.paso < n - 1 ? '<button class="btn claro" type="button" data-a="guia-paso" data-n="' + (g.paso + 1) + '">Siguiente paso</button>' : '<button class="btn claro" type="button" data-a="guia-fin">Terminar recorrido</button>') + '</div></aside>';
  }

  /* ---------- Barra del prototipo ---------- */
  function barraDemo() {
    var s = S().sesion, val = s.paciente ? 'p:' + s.paciente : s.usuario ? 'u:' + s.usuario : 'nadie';
    var opciones = [['nadie', 'Visitante'], ['u:u1', 'Dra. Ana García · médico'], ['u:u2', 'Carla Méndez · asistente'], ['p:p1', 'José Rodríguez · paciente'], ['p:p3', 'Luisa Herrera · paciente'], ['u:u3', 'Dr. Luis Pérez · otro consultorio'], ['u:u9', 'Soporte Altair · administración']];
    S().usuarios.filter(function (u) { return u.registrado || u.invitado; }).forEach(function (u) { opciones.push(['u:' + u.id, u.nombre + (u.rol === 'asistente' ? ' · asistente' : ' · médico nuevo')]); });
    return '<div class="demo-barra"><div class="demo-barra-in">' +
      '<a href="#/" class="etq" style="border:0;padding:0" aria-label="Inicio del prototipo"><span>Prototipo · </span>datos ficticios</a><span class="sep"></span>' +
      '<label class="visually-hidden" for="ver-como">Ver como</label><select id="ver-como" data-cambio="ver-como">' +
      opciones.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === val ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' +
      '<a href="#/" class="ocultar-movil">' + ico('guia') + 'Recorridos</a>' +
      '<button type="button" data-a="reiniciar" aria-label="Reiniciar datos de demostración">' + ico('reiniciar') + '<span class="ocultar-movil">Reiniciar</span></button>' +
      '</div></div>';
  }

  /* ---------- Estructuras ---------- */
  function pendientes() { var c = consultorio(); return c ? S().documentos.filter(function (d) { return d.consultorio === c.id && (d.estado === 'revision' || d.estado === 'borrador'); }).length : 0; }
  function shellPersonal(seccion, contenido) {
    var u = usuario(), c = consultorio(), np = pendientes();
    var links = [['m', 'inicio', 'Escritorio', 'escritorio'], ['m/pacientes', 'pacientes', 'Pacientes', 'pacientes'], ['m/agenda', 'agenda', 'Agenda', 'agenda'], ['m/documentos', 'docs', 'Documentos', 'documentos']];
    if (esMedico()) links.push(['m/pagina', 'globo', 'Página pública', 'pagina'], ['m/equipo', 'equipo', 'Equipo', 'equipo'], ['m/facturacion', 'tarjeta', 'Plan y pagos', 'facturacion'], ['m/auditoria', 'bitacora', 'Bitácora', 'auditoria']);
    var lat = '<aside class="lateral" aria-label="Menú del consultorio"><a class="marca" href="#/m">' + logo(true) + '</a>' +
      '<div class="placa cons-placa"><span class="grabado">' + esc(c.nombre) + '</span><small>' + esc(c.especialidad) + ' · piso ' + esc(c.piso || '-') + '</small></div>' +
      '<nav>' + links.map(function (l) { return '<a href="#/' + l[0] + '"' + (seccion === l[3] ? ' aria-current="page"' : '') + '>' + ico(l[1]) + l[2] + (l[3] === 'documentos' && np ? '<span class="cuenta">' + np + '</span>' : '') + '</a>'; }).join('') + '</nav>' +
      '<div class="usuario"><b>' + esc(u.nombre) + '</b><span>' + (u.rol === 'medico' ? 'Médico' : 'Asistente') + ' · dos pasos activos</span><div style="margin-top:10px"><button class="btn chico fantasma" style="color:var(--tinta-tx2);padding:0" data-a="salir">' + ico('salir') + 'Cerrar sesión</button></div></div></aside>';
    var inf = '<nav class="nav-inf" aria-label="Menú">' + [['m', 'inicio', 'Inicio', 'escritorio'], ['m/pacientes', 'pacientes', 'Pacientes', 'pacientes'], ['m/agenda', 'agenda', 'Agenda', 'agenda'], ['m/documentos', 'docs', 'Documentos', 'documentos'], ['m/mas', 'mas', 'Más', 'mas']].map(function (l) {
      return '<a href="#/' + l[0] + '"' + (seccion === l[3] ? ' aria-current="page"' : '') + '>' + ico(l[1]) + l[2] + (l[3] === 'documentos' && np ? '<span class="cuenta">' + np + '</span>' : '') + '</a>';
    }).join('') + '</nav>';
    var top = '<div class="top-movil"><a class="marca" href="#/m">' + logo() + '</a><small>' + esc(c.nombre) + '<br>' + esc(u.nombre.split(' ').slice(0, 2).join(' ')) + '</small></div>';
    var aviso = c.verificacion === 'pendiente' ? '<div style="margin-bottom:18px">' + nota('pend', '<b>Verificación profesional pendiente.</b> Mientras soporte revisa tus credenciales puedes configurar todo, pero no publicar tu página ni documentos al paciente.') + '</div>' : '';
    return '<div class="shell">' + lat + '<main class="principal" id="contenido"><div class="principal-in">' + top + aviso + contenido + '</div></main>' + inf + '</div>' + htmlGuia();
  }
  function shellPortal(seccion, contenido) {
    var p = pacienteSesion(), c = consultorio();
    var inf = '<nav class="nav-inf n3" aria-label="Menú del portal">' + [['portal', 'docs', 'Mis documentos', 'docs'], ['portal/citas', 'agenda', 'Mis citas', 'citas'], ['portal/cuenta', 'usuario', 'Mi cuenta', 'cuenta']].map(function (l) {
      return '<a href="#/' + l[0] + '"' + (seccion === l[3] ? ' aria-current="page"' : '') + '>' + ico(l[1]) + l[2] + '</a>'; }).join('') + '</nav>';
    return '<main class="publica" id="contenido" style="max-width:760px">' +
      '<div class="pub-top"><span class="marca">' + ico('estrella') + '<span>Portal del paciente</span></span><div class="acc">' +
      '<a class="chip' + (seccion === 'docs' ? ' activo' : '') + '" href="#/portal">Mis documentos</a><a class="chip' + (seccion === 'citas' ? ' activo' : '') + '" href="#/portal/citas">Mis citas</a><a class="chip' + (seccion === 'cuenta' ? ' activo' : '') + '" href="#/portal/cuenta">Mi cuenta</a></div></div>' +
      '<div class="placa ficha-placa"><div class="monograma">' + esc(iniciales(c.profesional)) + '</div><div><span class="grabado">' + esc(c.nombre) + '</span><div class="datos"><span>Hola, ' + esc(p.nombre) + '</span><span>C.I. <b>' + esc(cedula(p)) + '</b></span></div></div></div>' +
      contenido + '</main>' + inf.replace('nav-inf n3', 'nav-inf n3 portal') + htmlGuia();
  }

  /* ---------- Rutas ---------- */
  var RUTAS = [];
  function ruta(patron, fn) { RUTAS.push({ re: new RegExp('^' + patron.replace(/:[a-z]+/g, '([^/]+)') + '$'), fn: fn }); }
  function parse() {
    var h = location.hash.replace(/^#\/?/, ''), i = h.indexOf('?'), path = i >= 0 ? h.slice(0, i) : h, qs = {};
    if (i >= 0) h.slice(i + 1).split('&').forEach(function (kv) { var a = kv.split('='); if (a[0]) qs[decodeURIComponent(a[0])] = decodeURIComponent(a[1] || ''); });
    return { path: path.replace(/\/$/, ''), q: qs };
  }
  var ultimaRuta = '', entrando = false;
  function render() {
    var r = parse(), html = '', after = null, titulo = 'Prototipo';
    if (PUB && !/^(p\/[^/]+(\/reservar)?|gestion\/[^/]+)$/.test(r.path)) { location.replace('../'); return; }
    if (PUB && nube.caida) { app.innerHTML = '<main class="publica" id="contenido" style="max-width:520px"><div class="caja">' + vacio('info', 'No pudimos cargar la agenda', 'Revisa tu conexión e intenta de nuevo en unos minutos.', '<button class="btn" type="button" onclick="location.reload()">Reintentar</button>', 'h1') + '</div></main>'; return; }
    entrando = r.path !== ultimaRuta;
    for (var i = 0; i < RUTAS.length; i++) {
      var m = r.path.match(RUTAS[i].re);
      if (m) { var out = RUTAS[i].fn.apply(null, m.slice(1).concat([r.q])); if (typeof out === 'string') html = out; else { html = out.html; after = out.after; titulo = out.titulo || titulo; } break; }
    }
    if (!html) html = '<main class="lobby" id="contenido">' + vacio('info', 'Esta pantalla no existe', 'Vuelve al inicio del prototipo.', '<a class="btn" href="#/">Ir al inicio</a>', 'h1') + '</main>';
    app.innerHTML = (PUB ? '' : barraDemo()) + html;
    document.title = titulo + ' · Altair Health';
    var cambio = r.path !== ultimaRuta; ultimaRuta = r.path;
    if (cambio) { window.scrollTo(0, 0); var h1 = q('h1', app); if (h1 && document.activeElement === document.body) h1.focus({ preventScroll: true }); }
    window.Altair.observar(app);
    if (after) after();
  }

  /* ---------- Lobby ---------- */
  ruta('', function () {
    return { titulo: 'Inicio del prototipo', html: '<main class="lobby" id="contenido">' +
      '<a class="marca" href="../" style="color:var(--tinta);margin-bottom:28px">' + logo() + '</a>' +
      '<h1 tabindex="-1">Recorre el consultorio <em class="acento">digital.</em></h1>' +
      '<p class="bajada">Elige un recorrido. Una guía te acompaña y en cada paso te dice qué se guarda, quién lo ve y cuándo se publica. Todo es ficticio y se queda en este navegador: no se registran pacientes reales ni se cobra dinero.</p>' +
      '<ol class="recorridos">' + RECORRIDOS.map(function (r, i) {
        return '<li><button class="placa" type="button" data-a="recorrido" data-id="' + r.id + '"><span class="n">' + ['Médico', 'Asistente', 'Médico', 'Paciente'][i] + '</span><span><span class="t">' + esc(r.titulo) + '</span><span class="s">' + esc(r.sub) + ' ' + r.pasos.length + ' pasos.</span></span><span class="ir">' + ico('flecha') + '</span></button></li>';
      }).join('') + '</ol>' +
      '<h2 style="margin:48px 0 4px;font-size:20px">O entra directo como</h2><p class="texto-2" style="margin:0">Atajo de demostración. En el producto cada persona entra con su propia cuenta.</p>' +
      '<div class="lobby-roles">' +
      [['u:u1', 'pacientes', 'Médico', 'Dra. Ana García'], ['u:u2', 'agenda', 'Asistente', 'Carla Méndez'], ['p:p1', 'docs', 'Paciente', 'José Rodríguez'], ['nadie|p/dra-garcia', 'globo', 'Visitante', 'Página pública'], ['u:u9', 'escudo', 'Administración', 'Soporte Altair']].map(function (x) {
        return '<button class="rol-btn" type="button" data-a="ver-como" data-v="' + x[0] + '">' + ico(x[1]) + '<b>' + x[2] + '</b>' + x[3] + '</button>';
      }).join('') + '</div>' +
      '<div class="caja" style="margin-top:40px"><div class="caja-cab"><h2>Otras pantallas del prototipo</h2></div><ul class="lista">' +
      [['acceso', 'Acceso del personal y de pacientes', 'Correo y segundo paso para el personal; cédula y contraseña para el paciente'], ['registro', 'Registro de un médico nuevo', 'Cuenta, datos profesionales, consultorio y plan'], ['activar/INV-VENCIDA', 'Invitación vencida', 'Prueba que una invitación vencida no activa una cuenta'], ['invitacion/INV-USADA', 'Invitación ya usada', 'Prueba que una invitación de un solo uso no sirve dos veces'], ['m/paciente/p9', 'Ficha de otro consultorio', 'Entra como la Dra. García y abre este enlace: no se abre'], ['alcance', 'Alcance de la Etapa 0', 'Campos de las plantillas de medicina general y acciones que requieren aprobación del médico']].map(function (x) {
        return '<li><a class="item" href="#/' + x[0] + '"><span class="t">' + x[1] + '</span><span class="s">' + x[2] + '</span><span class="d">' + ico('flecha') + '</span></a></li>';
      }).join('') + '</ul></div>' +
      '<p class="texto-2 chico" style="margin-top:32px">© ' + new Date().getFullYear() + ' Altair Health · Diseñado por <a href="https://dgpglobalgroup.com" target="_blank" rel="noopener">DGP Global Group</a></p>' +
      '</main>' + htmlGuia(true) };
  });

  /* ---------- Página pública ---------- */
  /* ---------- Capa pública: Supabase con respaldo local ---------- */
  function consPorSlug(slug) { return S().consultorios.filter(function (c) { return c.slug === slug; })[0]; }
  var NUBE = window.AltairNube || null, nube = { pag: {}, disp: {}, cita: {}, caida: false, pend: {} };
  function usaNube() { return !!NUBE && !nube.caida; }
  function caer(e) { if (window.console) console.warn(PUB ? 'Supabase no respondió.' : 'Supabase no respondió; se usan datos locales.', e); nube.caida = true; render(); }
  function pedir(clave, prom, guardar) {
    if (nube.pend[clave]) return; nube.pend[clave] = true;
    prom.then(function (r) { delete nube.pend[clave]; guardar(r); render(); }, function (e) { delete nube.pend[clave]; caer(e); });
  }
  function enlacePortal(c, slug) { return PUB ? '../app/#/acceso?tipo=paciente&c=' + encodeURIComponent(slug) : '#/acceso?tipo=paciente&c=' + c.portal; }
  function textoHorario(hs) {
    var NOM = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], por = {};
    (hs || []).forEach(function (h) { (por[h.dia] = por[h.dia] || []).push(D.hora12(h.desde) + ' a ' + D.hora12(h.hasta)); });
    var grupos = [];
    for (var d = 1; d <= 7; d++) { var k = d % 7, t = (por[k] || []).join(' y '); if (!t) continue; var g = grupos[grupos.length - 1]; if (g && g.t === t && g.hasta === (k + 6) % 7) g.hasta = k; else grupos.push({ desde: k, hasta: k, t: t }); }
    return grupos.map(function (g) { var n = NOM[g.desde] + (g.hasta !== g.desde ? ' a ' + NOM[g.hasta] : ''); return n.charAt(0).toUpperCase() + n.slice(1) + ', ' + g.t; }).join('<br>');
  }
  var P = {
    fuente: function (slug) {
      if (usaNube()) {
        var r = nube.pag[slug];
        if (r === undefined) { pedir('pag:' + slug, NUBE.pagina(slug), function (x) { nube.pag[slug] = x || null; }); return { estado: 'cargando' }; }
        if (!r) return { estado: 'no' };
        var loc = consPorSlug(slug);
        return { estado: 'ok', nube: true, campos: r.campos, c: { id: 'nube:' + slug, slug: slug, portal: loc ? loc.id : 'c1', profesional: r.profesional || r.nombre, nombre: r.nombre, especialidad: r.especialidad, credenciales: r.credenciales, descripcion: r.descripcion, direccion: r.direccion, telefono: r.telefono, correo: r.correo,
          servicios: (r.servicios || []).map(function (s) { return { id: s.id, nombre: s.nombre, min: s.minutos }; }), horarioTexto: textoHorario(r.horario), feriados: r.feriados || [], plazo: r.reglas && r.reglas.plazo_cancelacion_h } };
      }
      var c = consPorSlug(slug), pag = c && S().pagina[c.id];
      if (!c || !pag || !pag.publicada) return { estado: 'no' };
      var cc = Object.assign({}, c, { portal: c.id, servicios: S().agenda.servicios.filter(function (s) { return s.publico; }), horarioTexto: 'Lunes a jueves, 8:00 a. m. a 12:00 m. y 2:00 a 5:00 p. m.<br>Viernes, 8:00 a. m. a 12:00 m.', feriados: S().agenda.feriados, plazo: S().agenda.plazoCancelacionH });
      return { estado: 'ok', campos: pag.campos, c: cc };
    },
    mapa: function (slug, svc) {
      var k = slug + '|' + svc;
      if (nube.disp[k] === undefined) { pedir('disp:' + k, NUBE.disponibilidad(slug, svc, null, 14), function (x) { nube.disp[k] = x || {}; }); return null; }
      return nube.disp[k];
    },
    olvidar: function (slug) { Object.keys(nube.disp).forEach(function (k) { if (k.indexOf(slug + '|') === 0) delete nube.disp[k]; }); },
    libres: function (slug, svc, f) {
      if (usaNube()) { var m = P.mapa(slug, svc); return m ? (m[f] || []) : null; }
      var c = consPorSlug(slug); return D.disponibles(c.id, f, svc);
    },
    proximos: function (slug, svc, desde, n) {
      if (usaNube()) {
        var m = P.mapa(slug, svc); if (!m) return null; var out = [];
        Object.keys(m).sort().forEach(function (f) { if (f >= desde) m[f].forEach(function (h) { if (out.length < n) out.push({ fecha: f, hora: h }); }); });
        return out;
      }
      return D.proximosDisponibles(consPorSlug(slug).id, desde, svc, n);
    },
    feriado: function (src, f) { return (src.c.feriados || []).filter(function (x) { return x.fecha === f; })[0] || null; },
    servicio: function (src, id) { return src.c.servicios.filter(function (s) { return s.id === id; })[0] || src.c.servicios[0]; }
  };
  function cargandoHtml(t) { return '<main class="publica" id="contenido" style="max-width:640px"><div class="caja"><div class="vacio-estado" aria-live="polite">' + ico('reloj') + '<h1 tabindex="-1" style="font-size:20px">' + (t || 'Cargando…') + '</h1><p>Consultando la agenda en línea.</p></div></div></main>'; }

  function bloquePublico(c, campos) {
    var h = '', servicios = c.servicios || S().agenda.servicios.filter(function (s) { return s.publico; });
    if (campos.descripcion && c.descripcion) h += '<div class="pub-sec"><h2>Sobre la consulta</h2><p>' + esc(c.descripcion) + '</p></div>';
    if (campos.servicios) h += '<div class="pub-sec"><h2>Servicios</h2><p>' + servicios.map(function (s) { return esc(s.nombre) + ' <span class="texto-2">(' + s.min + ' min)</span>'; }).join('<br>') + '</p></div>';
    if (campos.ubicacion && c.direccion) h += '<div class="pub-sec"><h2>Ubicación</h2><p>' + esc(c.direccion) + '</p></div>';
    var cont = [];
    if (campos.telefono && c.telefono) cont.push('<a href="tel:' + esc(c.telefono.replace(/\D/g, '')) + '">' + esc(c.telefono) + '</a> <span class="texto-2">(ficticio)</span>');
    if (campos.correo && c.correo) cont.push(esc(c.correo));
    if (cont.length) h += '<div class="pub-sec"><h2>Contacto</h2><p>' + cont.join('<br>') + '</p></div>';
    h += '<div class="pub-sec"><h2>Horario</h2><p>' + (c.horarioTexto || 'Lunes a jueves, 8:00 a. m. a 12:00 m. y 2:00 a 5:00 p. m.<br>Viernes, 8:00 a. m. a 12:00 m.') + '<br><span class="texto-2">Hora de Venezuela.</span></p></div>';
    return h;
  }
  function placaPublica(c, campos) {
    return '<div class="placa pub-placa">' + (campos.logo ? '<div class="monograma" aria-hidden="true">' + esc(iniciales(c.profesional)) + '</div>' : '<div></div>') +
      '<div><h1 tabindex="-1">' + esc(campos.nombre ? c.profesional : c.nombre) + '</h1>' + (campos.especialidad ? '<div class="esp">' + esc(c.especialidad) + '</div>' : '') + (campos.credenciales ? '<div class="cred">' + esc(c.credenciales) + '</div>' : '') + '</div></div>';
  }
  function proximosHtml(c) {
    var prox = P.proximos(c.slug, 'control', D.hoy(), 6);
    if (prox === null) return '<p class="texto-2">Cargando turnos…</p>';
    if (!prox.length) return '<p class="texto-2">No hay horarios disponibles en los próximos días.</p>';
    return '<div class="horas" style="grid-template-columns:repeat(2,minmax(0,1fr))">' + prox.map(function (x) {
      return '<a class="hora-btn" style="text-decoration:none;font-size:14px" href="#/p/' + c.slug + '/reservar?s=control&f=' + x.fecha + '&h=' + x.hora + '">' + D.DIAS_C[D.diaSemana(x.fecha)] + ' ' + Number(x.fecha.slice(8)) + ' · ' + hc(x.hora) + '</a>'; }).join('') + '</div>';
  }
  function sello(src) { return src.nube ? '<span class="piloto libre" title="Turnos calculados en el servidor">En línea</span>' : '<span class="piloto">Datos locales</span>'; }
  ruta('p/:slug', function (slug) {
    var src = P.fuente(slug);
    if (src.estado === 'cargando') return { titulo: 'Cargando', html: cargandoHtml('Cargando la página…') };
    if (src.estado === 'no') return { titulo: 'Página no disponible', html: '<main class="publica" id="contenido">' + vacio('oculto', 'Esta página no está publicada', 'El médico la ocultó o todavía la está preparando.', '<a class="btn sec" href="#/">Volver</a>', 'h1') + '</main>' };
    var c = src.c, cmp = src.campos;
    return { titulo: c.profesional, html: '<main class="publica" id="contenido">' +
      '<div class="pub-top"><a class="marca" href="' + (PUB ? '../' : '#/') + '">' + logo() + '</a><div class="acc"><a class="btn sec chico" href="' + enlacePortal(c, slug) + '">Entrar al portal</a><a class="btn chico" href="#/p/' + slug + '/reservar">Agendar cita</a></div></div>' +
      placaPublica(c, cmp) +
      '<div class="pub-grid"><div class="caja caja-cuerpo">' + bloquePublico(c, cmp) + '</div>' +
      '<div class="caja reserva-lateral"><div class="caja-cab"><h2>Próximos turnos libres</h2>' + sello(src) + '</div><div class="caja-cuerpo">' + proximosHtml(c) +
      '<a class="btn ancho" style="margin-top:14px" href="#/p/' + slug + '/reservar">Agendar cita</a><p class="texto-2 chico" style="margin:12px 0 0">Hora de Caracas. Reservar no crea una cuenta clínica. Tus documentos se ven en el portal cuando el consultorio te invite.</p></div></div></div>' +
      '<p class="texto-2 chico" style="margin-top:28px">Página de muestra con datos ficticios · Hecha con Altair Health</p>' +
      '</main><div class="barra-acciones"><a class="btn sec" href="' + enlacePortal(c, slug) + '">Entrar al portal</a><a class="btn" href="#/p/' + slug + '/reservar">Agendar cita</a></div>' + htmlGuia(true) };
  });

  /* ---------- Reserva ---------- */
  var reserva = null;
  function nuevaReserva(slug, qs) {
    return { slug: slug, paso: qs.f && qs.h ? 4 : 1, servicio: qs.s || 'control', fecha: qs.f || null, hora: qs.h || null, nombre: '', contacto: '', codigo: null, intentos: 0, clave: null, alternativas: null, resultado: null, enviando: false };
  }
  ruta('p/:slug/reservar', function (slug, qs) {
    var src = P.fuente(slug);
    if (src.estado === 'cargando') return { titulo: 'Cargando', html: cargandoHtml() };
    if (src.estado === 'no') return '<main class="publica" id="contenido">' + vacio('oculto', 'Esta página no está publicada', 'No se pueden reservar turnos por ahora.', '', 'h1') + '</main>';
    var c = src.c;
    if (!reserva || reserva.slug !== slug || entrando) reserva = nuevaReserva(slug, qs);
    var R = reserva, pac = pacienteSesion(), propioPac = pac && pac.consultorio === c.portal && !src.nube;
    if (propioPac) { R.nombre = nombreP(pac); R.contacto = pac.telefono || pac.correo; }
    var svc = P.servicio(src, R.servicio);
    var pasosN = 5, h = '';
    var barra = '<ol class="pasos" aria-label="Paso ' + Math.min(R.paso, pasosN) + ' de ' + pasosN + '">' + [1, 2, 3, 4, 5].map(function (i) { return '<li class="' + (i < R.paso ? 'hecho' : i === R.paso ? 'actual' : '') + '"></li>'; }).join('') + '</ol>';

    if (R.paso === 1) {
      h = '<h2 style="margin:0 0 14px;font-size:20px">¿Qué tipo de consulta?</h2><form data-form="res-servicio" class="pila">' +
        c.servicios.map(function (s) { return '<label class="opcion"><input type="radio" name="servicio" value="' + s.id + '"' + (s.id === R.servicio ? ' checked' : '') + '><span><span class="t">' + esc(s.nombre) + '</span><span class="s">' + s.min + ' minutos</span></span></label>'; }).join('') +
        '<button class="btn" type="submit">Elegir fecha</button></form>';
    } else if (R.paso === 2 || R.paso === 3) {
      var dias = [], f = D.hoy();
      for (var i = 0; i < 14; i++, f = D.sumarDias(f, 1)) dias.push(f);
      if (P.libres(slug, R.servicio, D.hoy()) === null) return { titulo: 'Agendar cita', html: cargandoHtml('Buscando turnos libres…') };
      if (!R.fecha) { R.fecha = dias.filter(function (x) { return P.libres(slug, R.servicio, x).length; })[0] || D.hoy(); }
      var libres = P.libres(slug, R.servicio, R.fecha) || [], fer = P.feriado(src, R.fecha);
      h = '<h2 style="margin:0 0 4px;font-size:20px">Elige fecha y hora</h2><p class="texto-2" style="margin:0 0 14px">' + esc(svc.nombre) + ' · ' + svc.min + ' min · hora de Venezuela</p>' +
        '<div class="dias" role="group" aria-label="Fechas">' + dias.map(function (x) {
          var n = (P.libres(slug, R.servicio, x) || []).length;
          return '<button type="button" class="dia-btn" data-a="res-fecha" data-f="' + x + '" aria-pressed="' + (x === R.fecha) + '"><small>' + D.DIAS_C[D.diaSemana(x)] + '</small><b>' + Number(x.slice(8)) + '</b><span class="' + (n ? '' : 'no') + '">' + (n ? n + ' libres' : 'Sin cupo') + '</span></button>';
        }).join('') + '</div>' +
        '<h3 class="cap" style="font-size:15.5px;margin:18px 0 10px">' + D.fechaLarga(R.fecha) + '</h3>' +
        (libres.length ? '<div class="horas">' + libres.map(function (x, k) { return '<button type="button" class="hora-btn" style="animation-delay:' + Math.min(k * 25, 300) + 'ms" data-a="res-hora" data-h="' + x + '" aria-pressed="' + (x === R.hora) + '" aria-label="' + D.hora12(x) + '">' + hc(x) + '</button>'; }).join('') + '</div>'
          : '<div class="caja caja-cuerpo" style="text-align:center"><b style="display:block;font-size:17px">No hay horarios disponibles</b><p class="texto-2" style="margin:6px 0 14px">' + (fer ? 'Feriado: ' + esc(fer.nombre) + '. ' : '') + 'Prueba con otra fecha.</p><button class="btn sec" type="button" data-a="res-otra-fecha">Buscar otra fecha</button></div>') +
        '<div style="display:flex;gap:10px;margin-top:20px"><button class="btn sec" type="button" data-a="res-paso" data-n="1">Atrás</button>' + (R.hora && libres.indexOf(R.hora) >= 0 ? '<button class="btn" type="button" data-a="res-paso" data-n="4" style="flex:1">Continuar con ' + D.hora12(R.hora) + '</button>' : '') + '</div>';
    } else if (R.paso === 4) {
      var resumen = '<div class="placa" style="padding:14px 16px;margin-bottom:16px"><span class="grabado" style="font-size:15px;display:block">' + esc(svc.nombre) + '</span><span class="num cap" style="color:#3f5265;font-size:14.5px">' + D.fechaLarga(R.fecha) + ' · ' + D.hora12(R.hora) + '</span></div>';
      if (propioPac) {
        h = '<h2 style="margin:0 0 14px;font-size:20px">Confirma tu cita</h2>' + resumen + '<p>Reservas como <b>' + esc(nombreP(pac)) + '</b> desde tu cuenta.</p><button class="btn ancho" type="button" data-a="res-confirmar">Confirmar cita</button>';
      } else {
        h = '<h2 style="margin:0 0 14px;font-size:20px">Tus datos</h2>' + resumen +
          '<form data-form="res-datos" class="rejilla-form" novalidate><label class="campo"><span>Nombre y apellido</span><input name="nombre" autocomplete="name" required value="' + esc(R.nombre) + '"></label>' +
          '<label class="campo"><span>Teléfono o correo</span><input name="contacto" required value="' + esc(R.contacto) + '" placeholder="0414-000-0000 o nombre@correo.com" inputmode="email"><small>Te enviaremos un código para confirmar que es tuyo. No pedimos tu cédula para reservar.</small></label>' +
          '<div style="display:flex;gap:10px"><button class="btn sec" type="button" data-a="res-paso" data-n="2">Atrás</button><button class="btn" type="submit" style="flex:1">Enviar código</button></div></form>';
      }
    } else if (R.paso === 5) {
      h = '<h2 style="margin:0 0 4px;font-size:20px">Confirma tu contacto</h2><p class="texto-2" style="margin:0 0 14px">Escribe el código de 6 dígitos que enviamos a ' + esc(R.contacto) + '.</p>' +
        simulado('No se envía ningún mensaje. Tu código es <b class="num">' + R.codigo + '</b>.') +
        '<form data-form="res-codigo" class="rejilla-form" style="margin-top:14px" novalidate><label class="campo"><span>Código</span><input name="codigo" class="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label>' +
        (R.intentos ? '<p class="msg-error" style="color:var(--anul);font-weight:600;margin:0">Código incorrecto. Te quedan ' + (5 - R.intentos) + ' intentos.</p>' : '') +
        (R.error ? '<p class="msg-error" style="color:var(--anul);font-weight:600;margin:0">' + esc(R.error) + '</p>' : '') +
        '<button class="btn' + (R.enviando ? ' cargando' : '') + '" type="submit">' + (R.enviando ? 'Confirmando…' : 'Confirmar cita') + '</button></form>' +
        (PUB ? '' : '<details style="margin-top:22px" class="caja caja-cuerpo"><summary style="cursor:pointer;font-weight:600">Pruebas del prototipo</summary><p class="texto-2 chico">Simula que otra persona confirma este mismo turno mientras completas el formulario. Al confirmar verás alternativas.</p><button class="btn sec chico" type="button" data-a="res-ocupar">Otra persona toma este turno</button></details>');
    } else if (R.paso === 6) {
      var ci = R.resultado, s2 = P.servicio(src, ci.servicio);
      h = '<div style="text-align:center;padding:8px 0 4px"><span class="piloto libre" style="font-size:14px">Cita confirmada</span><h2 style="font-size:24px;margin:14px 0 4px">Te esperamos</h2><p class="texto-2" style="margin:0">Guarda este enlace para cancelar o reprogramar.</p></div>' +
        '<div class="placa" style="padding:16px;margin:18px 0"><span class="grabado" style="font-size:15px;display:block">' + esc(s2.nombre) + ' · ' + esc(c.profesional) + '</span><span class="num cap" style="color:#3f5265">' + D.fechaLarga(ci.fecha) + ' · ' + D.hora12(ci.hora) + '</span>' + (c.direccion ? '<br><span style="color:#3f5265;font-size:14px">' + esc(c.direccion) + '</span>' : '') + '</div>' +
        (src.nube ? nota('libre', '<b>Guardada en la agenda en línea.</b> El servidor comprobó el turno y lo reservó sin choques.') + '<div style="height:12px"></div>' : '') +
        simulado('Se enviaría a ' + esc(ci.contacto) + ': «Tu cita del ' + D.fechaCorta(ci.fecha) + ' a las ' + D.hora12(ci.hora) + ' está confirmada. Gestiónala aquí: [enlace]». Sin datos clínicos. Un día antes llegaría un recordatorio.') +
        '<div class="pila" style="margin-top:16px"><a class="btn" href="#/gestion/' + ci.token + '">' + ico('enlace') + 'Abrir enlace de gestión</a><a class="btn sec" href="#/p/' + slug + '">Volver a la página</a></div>' +
        '<p class="texto-2 chico" style="margin-top:16px">Esta reserva no te da acceso al portal clínico. El consultorio vincula tu cita a tu ficha cuando llegues.</p>';
    }
    if (R.alternativas) {
      h = '<div class="nota pend" style="margin-bottom:16px">' + ico('alerta') + '<div><b>Ese turno se acaba de ocupar.</b> Otra persona lo confirmó primero. Estas horas siguen libres:</div></div>' +
        (R.alternativas.length ? '<div class="horas">' + R.alternativas.map(function (x) { return '<button type="button" class="hora-btn" data-a="res-alt" data-f="' + x.fecha + '" data-h="' + x.hora + '">' + D.DIAS_C[D.diaSemana(x.fecha)] + ' ' + Number(x.fecha.slice(8)) + ' · ' + hc(x.hora) + '</button>'; }).join('') + '</div>' : '<p>No hay horarios disponibles.</p>') +
        '<button class="btn sec" style="margin-top:14px" type="button" data-a="res-paso" data-n="2">Ver todas las fechas</button>';
    }
    return { titulo: 'Agendar cita', html: '<main class="publica" id="contenido" style="max-width:640px">' +
      '<a class="volver" href="#/p/' + slug + '">' + ico('atras') + esc(c.profesional) + '</a><div class="pag-cab"><div><h1 tabindex="-1">Agendar cita</h1></div>' + sello(src) + '</div>' + (R.paso <= 5 ? barra : '') +
      '<div class="caja caja-cuerpo">' + h + '</div>' +
      (R.paso === 4 && !propioPac ? '<div style="margin-top:16px">' + transparencia('Tu nombre, tu contacto y la cita.', 'Solo el personal del consultorio.', 'Nunca. La web no muestra quién ocupa los turnos.') + '</div>' : '') +
      '</main>' + htmlGuia(true) };
  });

  /* ---------- Gestión de cita (enlace verificado) ---------- */
  var reprog = null;
  function esTokenNube(t) { return t.length >= 16 && t.indexOf('GES-') !== 0; }
  function citaGestion(token) {
    if (!esTokenNube(token) || !usaNube()) {
      var ci = S().citas.filter(function (x) { return x.token === token; })[0]; if (!ci) return { estado: 'no' };
      var c = por('consultorios', ci.consultorio), svc = D.servicio(c.id, ci.servicio);
      return { estado: 'ok', local: true, id: ci.id, slug: c.slug, profesional: c.profesional, servicio: ci.servicio, servicioNombre: svc.nombre, fecha: ci.fecha, hora: ci.hora, est: ci.estado, historial: ci.historial, plazo: S().agenda.plazoCancelacionH };
    }
    var r = nube.cita[token];
    if (r === undefined) { pedir('cita:' + token, NUBE.cita(token), function (x) { nube.cita[token] = x || null; }); return { estado: 'cargando' }; }
    if (!r) return { estado: 'no' };
    return { estado: 'ok', local: false, id: token, slug: r.slug, profesional: r.profesional, servicio: r.servicio_id, servicioNombre: r.servicio, fecha: r.fecha, hora: r.hora, est: r.estado, historial: r.historial || [], plazo: r.plazo_cancelacion_h, puedeCancelar: r.puede_cancelar };
  }
  ruta('gestion/:token', function (token) {
    var g = citaGestion(token);
    if (g.estado === 'cargando') return { titulo: 'Cargando', html: cargandoHtml('Buscando tu cita…') };
    if (g.estado === 'no') return '<main class="publica" id="contenido" style="max-width:640px">' + vacio('candado', 'Enlace no válido', 'Este enlace de gestión no existe o ya no sirve.', '', 'h1') + '</main>';
    var estado = { confirmada: ['Confirmada', 'libre'], cancelada: ['Cancelada', 'anul'], atendida: ['Atendida', 'libre'], inasistencia: ['Inasistencia', 'anul'] }[g.est];
    var h = '<div class="placa" style="padding:16px;margin-bottom:16px"><span class="grabado" style="font-size:15px;display:block">' + esc(g.servicioNombre) + ' · ' + esc(g.profesional) + '</span><span class="num cap" style="color:#3f5265">' + D.fechaLarga(g.fecha) + ' · ' + D.hora12(g.hora) + '</span></div>' +
      '<p><span class="piloto ' + estado[1] + '">' + estado[0] + '</span></p>';
    if (g.est === 'confirmada') {
      if (reprog && reprog.cita === g.id) {
        var lib = function (x) { return g.local ? D.disponibles(por('citas', g.id) ? por('citas', g.id).consultorio : 'c1', x, g.servicio, { excluir: g.id }) : (P.libres(g.slug, g.servicio, x) || []); };
        if (!g.local && P.libres(g.slug, g.servicio, D.hoy()) === null) return { titulo: 'Cargando', html: cargandoHtml('Buscando turnos libres…') };
        var libres = lib(reprog.fecha), dias = [], f = D.hoy();
        for (var i = 0; i < 14; i++, f = D.sumarDias(f, 1)) dias.push(f);
        h += '<h2 style="font-size:18px;margin:18px 0 6px">Elige el nuevo horario</h2><p class="texto-2 chico" style="margin:0 0 12px">Tu turno actual se conserva hasta que el nuevo quede confirmado.</p>' +
          '<div class="dias">' + dias.map(function (x) { var n = lib(x).length; return '<button type="button" class="dia-btn" data-a="rep-fecha" data-f="' + x + '" aria-pressed="' + (x === reprog.fecha) + '"><small>' + D.DIAS_C[D.diaSemana(x)] + '</small><b>' + Number(x.slice(8)) + '</b><span class="' + (n ? '' : 'no') + '">' + (n ? n + ' libres' : 'Sin cupo') + '</span></button>'; }).join('') + '</div>' +
          (libres.length ? '<div class="horas" style="margin-top:12px">' + libres.map(function (x) { return '<button type="button" class="hora-btn" data-a="rep-hora" data-cita="' + esc(g.id) + '" data-h="' + x + '">' + hc(x) + '</button>'; }).join('') + '</div>' : '<p style="margin-top:12px"><b>No hay horarios disponibles.</b> Prueba otra fecha.</p>') +
          '<button class="btn sec" style="margin-top:14px" type="button" data-a="rep-cancelar">Mantener mi turno actual</button>';
      } else {
        h += '<div class="pila" style="margin-top:16px"><button class="btn" type="button" data-a="rep-iniciar" data-cita="' + esc(g.id) + '" data-f="' + g.fecha + '">Reprogramar</button><button class="btn peligro" type="button" data-a="cita-cancelar-pub" data-cita="' + esc(g.id) + '">Cancelar cita</button></div>' +
          '<p class="texto-2 chico" style="margin-top:12px">Puedes cancelar hasta ' + g.plazo + ' horas antes. Después, escribe al consultorio.</p>';
      }
    }
    h += '<h2 style="font-size:16px;margin:22px 0 8px">Historial</h2><ul class="lista caja">' + g.historial.slice().reverse().map(function (x) { return '<li class="item"><span class="t" style="font-weight:500;font-size:14.5px">' + esc(x.texto) + '</span>' + (x.fecha ? '<span class="s">' + D.fechaHoraISO(x.fecha) + '</span>' : '') + '</li>'; }).join('') + '</ul>';
    return { titulo: 'Gestionar cita', html: '<main class="publica" id="contenido" style="max-width:640px"><a class="volver" href="#/p/' + g.slug + '">' + ico('atras') + esc(g.profesional) + '</a>' + cab('Tu cita', 'Enlace de gestión verificado. Solo muestra los datos mínimos de tu reserva.') + '<div class="caja caja-cuerpo">' + h + '</div></main>' + htmlGuia(true) };
  });

  /* ---------- Acceso ---------- */
  var acceso = { intentos: 0, bloqueoHasta: 0, paso2: null };
  ruta('acceso', function (qs) {
    var tipo = qs.tipo === 'paciente' ? 'paciente' : 'personal';
    var cId = qs.c || 'c1', c = por('consultorios', cId) || por('consultorios', 'c1');
    var bloqueado = acceso.bloqueoHasta > Date.now();
    var h;
    if (tipo === 'personal' && acceso.paso2) {
      h = '<form data-form="acceso-2" class="rejilla-form" novalidate><p style="margin:0">Hola, <b>' + esc(por('usuarios', acceso.paso2.u).nombre) + '</b>. Escribe el código de tu aplicación de verificación.</p>' +
        simulado('El código de segundo paso del prototipo es <b class="num">' + acceso.paso2.codigo + '</b>.') +
        '<label class="campo"><span>Código de 6 dígitos</span><input name="codigo" class="codigo" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required></label>' +
        '<button class="btn" type="submit">Entrar</button><button class="btn fantasma" type="button" data-a="acceso-reset">Usar otra cuenta</button></form>';
    } else if (tipo === 'personal') {
      h = '<form data-form="acceso-personal" class="rejilla-form" novalidate>' +
        '<label class="campo"><span>Correo</span><input name="correo" type="email" autocomplete="username" required value="' + esc(qs.correo || '') + '"></label>' +
        '<label class="campo"><span>Contraseña</span><input name="clave" type="password" autocomplete="current-password" required value="' + (qs.correo ? 'demo1234' : '') + '"></label>' +
        (acceso.error ? '<p class="msg-error" style="color:var(--anul);font-weight:600;margin:0">' + esc(acceso.error) + '</p>' : '') +
        '<button class="btn" type="submit"' + (bloqueado ? ' disabled' : '') + '>Continuar</button>' +
        '<button class="btn fantasma" type="button" data-a="recuperar">Olvidé mi contraseña</button></form>' +
        '<div class="nota sim" style="margin-top:16px">' + ico('info') + '<div><b>Cuentas de prueba</b> (contraseña <span class="num">demo1234</span>): ana.garcia@ejemplo.test · carla@ejemplo.test · soporte@ejemplo.test</div></div>';
    } else {
      h = '<form data-form="acceso-paciente" class="rejilla-form" novalidate><input type="hidden" name="c" value="' + esc(c.id) + '">' +
        '<p style="margin:0" class="texto-2">Portal de <b style="color:var(--tx)">' + esc(c.nombre) + '</b></p>' +
        '<div style="display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px"><label class="campo"><span>Tipo</span><select name="tipoDoc"><option value="V">V</option><option value="E">E</option></select></label>' +
        '<label class="campo"><span>Cédula</span><input name="cedula" inputmode="numeric" autocomplete="username" required placeholder="00.000.000"></label></div>' +
        '<label class="campo"><span>Contraseña</span><input name="clave" type="password" autocomplete="current-password" required></label>' +
        (acceso.error ? '<p class="msg-error" style="color:var(--anul);font-weight:600;margin:0">' + esc(acceso.error) + '</p>' : '') +
        '<button class="btn" type="submit"' + (bloqueado ? ' disabled' : '') + '>Entrar al portal</button><button class="btn fantasma" type="button" data-a="recuperar">Olvidé mi contraseña</button></form>' +
        '<div class="nota sim" style="margin-top:16px">' + ico('info') + '<div><b>Paciente de prueba:</b> V-00.345.678 con contraseña <span class="num">demo1234</span>. ¿Primera vez? Abre la invitación que te envió el consultorio: <a href="#/activar/INV-JOSE">activar cuenta de José Rodríguez</a>.</div></div>';
    }
    if (bloqueado) h = nota('anul', '<b>Demasiados intentos.</b> El acceso queda en pausa unos minutos para proteger la cuenta. Puedes recuperar tu contraseña.') + '<div style="height:14px"></div>' + h;
    return { titulo: 'Entrar', html: '<main class="publica" id="contenido" style="max-width:480px">' +
      '<a class="marca" href="#/" style="color:var(--tinta);margin-bottom:24px">' + logo() + '</a>' +
      '<div class="pag-cab"><div><h1 tabindex="-1">Entrar</h1></div></div>' +
      '<div class="pestanas" role="tablist"><a role="tab" href="#/acceso?tipo=personal" aria-selected="' + (tipo === 'personal') + '">Personal del consultorio</a><a role="tab" href="#/acceso?tipo=paciente&c=' + c.id + '" aria-selected="' + (tipo === 'paciente') + '">Paciente</a></div>' +
      '<div class="caja caja-cuerpo">' + h + '</div>' +
      (tipo === 'personal' ? '<p class="texto-2 chico" style="margin-top:16px">¿Eres médico y no tienes cuenta? <a href="#/registro">Registra tu consultorio</a>.</p>' : '') +
      '</main>' + htmlGuia(true) };
  });

  /* ---------- Activar cuenta de paciente ---------- */
  function invitacion(token) { return S().invitaciones.filter(function (i) { return i.token === token; })[0]; }
  function estadoInv(inv) { if (!inv) return 'no'; if (inv.usada) return 'usada'; if (new Date(inv.vence).getTime() < Date.now()) return 'vencida'; return 'ok'; }
  function invInvalida(est) {
    var t = est === 'usada' ? ['Esta invitación ya se usó', 'Cada invitación sirve una sola vez. Si no fuiste tú, avísale al consultorio. Si ya tienes cuenta, entra con tu contraseña.'] :
      est === 'vencida' ? ['Esta invitación venció', 'Por seguridad las invitaciones vencen. Pide una nueva al consultorio.'] : ['Invitación no válida', 'El enlace no existe. Revisa que esté completo.'];
    return '<main class="publica" id="contenido" style="max-width:520px"><div class="caja">' + vacio('candado', t[0], t[1], '<a class="btn sec" href="#/acceso">Ir a Entrar</a>', 'h1') + '</div></main>' + htmlGuia(true);
  }
  ruta('activar/:token', function (token) {
    var inv = invitacion(token), est = estadoInv(inv);
    if (est !== 'ok' || inv.tipo !== 'paciente') return { titulo: 'Invitación', html: invInvalida(est) };
    var p = por('pacientes', inv.pacienteId), c = por('consultorios', inv.consultorio);
    return { titulo: 'Activar cuenta', html: '<main class="publica" id="contenido" style="max-width:520px">' +
      '<a class="marca" href="#/" style="color:var(--tinta);margin-bottom:24px">' + logo() + '</a>' +
      cab('Activa tu cuenta', 'Te invitó <b>' + esc(c.nombre) + '</b>. La invitación vence el ' + D.fechaHoraISO(inv.vence) + ' y sirve una sola vez.') +
      '<form class="caja caja-cuerpo rejilla-form" data-form="activar" data-token="' + esc(token) + '" novalidate>' +
      '<div style="display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px"><label class="campo"><span>Tipo</span><select name="tipoDoc"><option value="V">V</option><option value="E">E</option></select></label>' +
      '<label class="campo"><span>Tu cédula</span><input name="cedula" inputmode="numeric" required placeholder="00.000.000" value="' + esc(p.cedula) + '"><small>Prellenada en la demo.</small></label></div>' +
      '<label class="campo"><span>Crea tu contraseña</span><input name="clave" type="password" autocomplete="new-password" minlength="8" required value="demo1234"><small>Mínimo 8 caracteres.</small></label>' +
      '<label class="campo"><span>Repite la contraseña</span><input name="clave2" type="password" autocomplete="new-password" minlength="8" required value="demo1234"></label>' +
      '<div class="msg-activar"></div><button class="btn" type="submit">Activar y entrar</button></form>' +
      '<div style="margin-top:16px">' + transparencia('Tu contraseña cifrada. Tu ficha ya existía.', 'Solo tú. El consultorio no conoce tu contraseña.', 'Nunca.') + '</div>' +
      '</main>' + htmlGuia(true) };
  });

  /* ---------- Invitación de asistente ---------- */
  ruta('invitacion/:token', function (token) {
    var inv = invitacion(token), est = estadoInv(inv);
    if (est !== 'ok' || inv.tipo !== 'asistente') return { titulo: 'Invitación', html: invInvalida(est) };
    var c = por('consultorios', inv.consultorio);
    return { titulo: 'Únete al equipo', html: '<main class="publica" id="contenido" style="max-width:520px">' +
      cab('Únete a ' + esc(c.nombre), 'Invitación para ' + esc(inv.para) + '. Vence el ' + D.fechaHoraISO(inv.vence) + ' y sirve una sola vez.') +
      '<form class="caja caja-cuerpo rejilla-form" data-form="unirse" data-token="' + esc(token) + '" novalidate>' +
      '<label class="campo"><span>Tu nombre</span><input name="nombre" required value="' + esc(inv.nombre || '') + '"></label>' +
      '<label class="campo"><span>Crea tu contraseña</span><input name="clave" type="password" minlength="8" required value="demo1234"></label>' +
      simulado('Al continuar configurarías la verificación en dos pasos con una aplicación de códigos.') +
      '<button class="btn" type="submit">Crear mi cuenta</button></form></main>' };
  });

  /* ---------- Registro de médico ---------- */
  var registro = {};
  ruta('registro', function (qs) {
    var paso = Math.max(1, Math.min(4, Number(qs.paso) || 1)), R = registro, h = '';
    var barra = '<ol class="pasos" aria-label="Paso ' + paso + ' de 4">' + [1, 2, 3, 4].map(function (i) { return '<li class="' + (i < paso ? 'hecho' : i === paso ? 'actual' : '') + '"></li>'; }).join('') + '</ol>';
    if (paso === 1) h = '<h2 style="margin:0 0 14px;font-size:20px">Tu cuenta</h2><form data-form="reg" data-paso="1" class="rejilla-form" novalidate>' +
      '<label class="campo"><span>Nombre profesional</span><input name="nombre" required value="' + esc(R.nombre || 'Dra. Elena Marcano') + '"><small>Así aparecerá en tus documentos. Ficticio en la demo.</small></label>' +
      '<label class="campo"><span>Correo</span><input name="correo" type="email" required value="' + esc(R.correo || 'elena@ejemplo.test') + '"></label>' +
      '<label class="campo"><span>Contraseña</span><input name="clave" type="password" minlength="8" required value="demo1234"></label>' +
      '<button class="btn" type="submit">Continuar</button></form>';
    if (paso === 2) h = '<h2 style="margin:0 0 14px;font-size:20px">Datos profesionales</h2><form data-form="reg" data-paso="2" class="rejilla-form dos" novalidate>' +
      '<label class="campo todo"><span>Especialidad</span><select name="especialidad"><option>Medicina general</option><option' + (R.especialidad === 'Medicina interna' ? ' selected' : '') + '>Medicina interna</option></select></label>' +
      '<label class="campo"><span>Número M.P.P.S.</span><input name="mpps" required value="' + esc(R.mpps || '000.010') + '"></label>' +
      '<label class="campo"><span>Número de colegio (C.M.)</span><input name="cm" required value="' + esc(R.cm || '0010') + '"></label>' +
      '<label class="campo todo"><span>Documento de verificación</span><input type="file" name="verif" accept=".pdf,.jpg,.jpeg,.png"><small>Por definir qué documentos se piden. Soporte los revisa a mano. En la demo puedes seguir sin archivo.</small></label>' +
      '<div class="todo" style="display:flex;gap:10px"><a class="btn sec" href="#/registro?paso=1">Atrás</a><button class="btn" type="submit" style="flex:1">Continuar</button></div></form>';
    if (paso === 3) h = '<h2 style="margin:0 0 14px;font-size:20px">Tu consultorio</h2><form data-form="reg" data-paso="3" class="rejilla-form" novalidate>' +
      '<label class="campo"><span>Nombre del consultorio</span><input name="consultorio" required value="' + esc(R.consultorio || 'Consultorio Dra. Elena Marcano') + '"></label>' +
      '<label class="campo"><span>Dirección</span><input name="direccion" required value="' + esc(R.direccion || 'Torre Médica de Muestra, piso 3, consultorio 3-D') + '"></label>' +
      '<label class="campo"><span>Teléfono del consultorio</span><input name="telefono" inputmode="tel" value="' + esc(R.telefono || '0212-000-0010') + '"></label>' +
      '<label class="campo"><span>Logo (opcional)</span><input type="file" name="logo" accept=".png,.jpg,.jpeg"><small>Sin logo usamos tus iniciales.</small></label>' +
      '<div style="display:flex;gap:10px"><a class="btn sec" href="#/registro?paso=2">Atrás</a><button class="btn" type="submit" style="flex:1">Continuar</button></div></form>';
    if (paso === 4) h = '<h2 style="margin:0 0 14px;font-size:20px">Elige tu plan</h2><form data-form="reg" data-paso="4" class="pila" novalidate>' +
      '<label class="opcion"><input type="radio" name="plan" value="piloto" checked><span><span class="t">Piloto mensual</span><span class="s">USD 30 al mes por médico · instalación y creación de tu consultorio USD 70, pago único</span></span></label>' +
      nota('libre', '<b>Entorno de prueba.</b> En el producto aquí se pagan la instalación (USD 70) y el primer mes (USD 30). En la demo no se cobra ni se piden datos de pago.') +
      '<div style="display:flex;gap:10px"><a class="btn sec" href="#/registro?paso=3">Atrás</a><button class="btn" type="submit" style="flex:1">Crear mi consultorio</button></div></form>';
    var tr = [['Tu nombre, correo y contraseña cifrada.', 'Solo tú.', 'Nunca.'], ['Tus credenciales y el documento de verificación.', 'Tú y el equipo de verificación de Altair.', 'Solo los campos que elijas mostrar.'], ['Los datos de tu consultorio y su marca.', 'Tu equipo.', 'Cuando publiques tu página.'], ['El plan y su estado.', 'Tú.', 'Nunca.']][paso - 1];
    return { titulo: 'Registro', html: '<main class="publica" id="contenido" style="max-width:600px">' +
      '<a class="marca" href="#/" style="color:var(--tinta);margin-bottom:24px">' + logo() + '</a>' +
      cab('Registra tu consultorio') + barra + '<div class="caja caja-cuerpo">' + h + '</div><div style="margin-top:16px">' + transparencia(tr[0], tr[1], tr[2]) + '</div></main>' + htmlGuia(true) };
  });

  /* ---------- Portal del paciente ---------- */
  function exigirPaciente() { var p = pacienteSesion(); if (!p) return '<main class="publica" id="contenido" style="max-width:520px"><div class="caja">' + vacio('candado', 'Entra para ver tus documentos', 'Usa tu cédula y tu contraseña.', '<a class="btn" href="#/acceso?tipo=paciente">Entrar al portal</a>', 'h1') + '</div></main>' + htmlGuia(true); return null; }
  function docsPaciente(p) { return S().documentos.filter(function (d) { return d.paciente === p.id && d.consultorio === p.consultorio && d.estado === 'publicado'; }); }
  ruta('portal', function () {
    var x = exigirPaciente(); if (x) return x;
    var p = pacienteSesion(), docs = docsPaciente(p);
    var lista = docs.length ? '<ul class="lista caja">' + docs.map(function (d) {
      return '<li><div class="item apila"><span class="t">' + esc(d.titulo) + '</span><span class="s">Publicado el ' + D.fechaHoraISO(d.publicado) + (d.folio ? ' · Folio ' + esc(d.folio) : '') + '</span><span class="d"><a class="btn chico sec" href="#/portal/documento/' + d.id + '">Ver</a><button class="btn chico" type="button" data-a="pdf" data-id="' + d.id + '">' + ico('descargar') + 'Descargar PDF</button></span></div></li>';
    }).join('') + '</ul>' : '<div class="caja">' + vacio('docs', 'Todavía no tienes documentos', 'Cuando tu médico publique un informe, un resultado o un récipe para ti, aparecerá aquí.') + '</div>';
    return { titulo: 'Mis documentos', html: shellPortal('docs', cab('Mis documentos', 'Solo ves lo que tu médico publicó para ti.') + lista +
      '<div style="margin-top:18px">' + transparencia('El registro de cada descarga.', 'Solo tú y tu consultorio.', 'Lo decide tu médico, documento por documento.') + '</div>') };
  });
  ruta('portal/documento/:id', function (id) {
    var x = exigirPaciente(); if (x) return x;
    var p = pacienteSesion(), d = por('documentos', id);
    if (!d || d.paciente !== p.id || d.estado !== 'publicado') return { titulo: 'Documento no disponible', html: shellPortal('docs', '<div class="caja">' + vacio('candado', 'Este documento no está disponible', 'Puede que el consultorio lo haya retirado o que el enlace no sea tuyo. Si lo necesitas, escribe a tu consultorio.', '<a class="btn sec" href="#/portal">Mis documentos</a>', 'h1') + '</div>') };
    return { titulo: d.titulo, html: shellPortal('docs', '<a class="volver" href="#/portal">' + ico('atras') + 'Mis documentos</a>' + cab(esc(d.titulo), null, '<button class="btn" type="button" data-a="pdf" data-id="' + d.id + '">' + ico('descargar') + 'Descargar PDF</button>') + window.AltairVistas.hoja(d)) };
  });
  ruta('portal/citas', function () {
    var x = exigirPaciente(); if (x) return x;
    var p = pacienteSesion(), c = consultorio();
    var citas = S().citas.filter(function (ci) { return ci.pacienteId === p.id && ci.consultorio === p.consultorio; }).sort(function (a, b) { return (a.fecha + a.hora).localeCompare(b.fecha + b.hora); });
    var lista = citas.length ? '<ul class="lista caja">' + citas.map(function (ci) {
      var e = { confirmada: ['Confirmada', 'libre'], cancelada: ['Cancelada', 'anul'], atendida: ['Atendida', 'libre'], inasistencia: ['Inasistencia', 'anul'] }[ci.estado];
      return '<li><div class="item apila"><span class="t" class="cap">' + D.fechaLarga(ci.fecha) + ' · ' + D.hora12(ci.hora) + '</span><span class="s">' + esc(D.servicio(c.id, ci.servicio).nombre) + '</span><span class="d"><span class="piloto ' + e[1] + '">' + e[0] + '</span>' + (ci.estado === 'confirmada' && ci.token ? '<a class="btn chico sec" href="#/gestion/' + ci.token + '">Gestionar</a>' : '') + '</span></div></li>';
    }).join('') + '</ul>' : '<div class="caja">' + vacio('agenda', 'No tienes citas', 'Reserva desde la página de tu médico.') + '</div>';
    return { titulo: 'Mis citas', html: shellPortal('citas', cab('Mis citas', null, '<a class="btn" href="#/p/' + c.slug + '/reservar?nueva=1">Agendar cita</a>') + lista) };
  });
  ruta('portal/cuenta', function () {
    var x = exigirPaciente(); if (x) return x;
    var p = pacienteSesion();
    return { titulo: 'Mi cuenta', html: shellPortal('cuenta', cab('Mi cuenta') + '<div class="caja"><ul class="lista"><li class="item"><span class="t">Nombre</span><span class="s">' + esc(nombreP(p)) + '</span></li><li class="item"><span class="t">Cédula</span><span class="s num">' + esc(cedula(p)) + '</span></li><li class="item"><span class="t">Contacto para avisos</span><span class="s">' + esc(p.correo || p.telefono) + '</span></li></ul></div>' +
      '<div class="pila" style="margin-top:16px"><button class="btn sec" type="button" data-a="recuperar">Cambiar contraseña</button><button class="btn peligro" type="button" data-a="salir">' + ico('salir') + 'Cerrar sesión</button></div>' +
      '<p class="texto-2 chico" style="margin-top:16px">Para corregir tus datos o pedir una copia de tu historia, escribe a tu consultorio.</p>') };
  });

  /* ---------- Acciones ---------- */
  var ACC = {}, FORMS = {}, CAMBIOS = {};
  ACC['reiniciar'] = function () {
    dialogo({ titulo: 'Reiniciar la demostración', texto: 'Se borran los cambios que hiciste en este navegador y vuelven los datos ficticios iniciales.', confirmar: 'Reiniciar', peligro: true, alAceptar: function () { D.reiniciar(); reserva = null; registro = {}; acceso = { intentos: 0, bloqueoHasta: 0, paso2: null }; avisar('Datos de demostración reiniciados'); ir(''); } });
  };
  ACC['recorrido'] = function (el) { irPaso(el.dataset.id, 0); };
  ACC['guia-paso'] = function (el) { irPaso(S().guia.id, Number(el.dataset.n)); };
  ACC['guia-mini'] = function () { S().guia.mini = !S().guia.mini; D.guardar(); render(); };
  ACC['guia-cerrar'] = function () { S().guia = null; D.guardar(); render(); };
  ACC['guia-fin'] = function () { S().guia = null; D.guardar(); avisar('Recorrido terminado'); ir(''); };
  function verComo(v) {
    var destino = null; if (v.indexOf('|') > 0) { destino = v.split('|')[1]; v = v.split('|')[0]; }
    if (v === 'nadie') entrar('nadie'); else if (v[0] === 'p') entrar('paciente', v.slice(2)); else entrar('usuario', v.slice(2));
    var u = usuario();
    D.auditar(actor(), 'Inició sesión (atajo de demo)', 'Sesión', u ? u.consultorio : (pacienteSesion() || {}).consultorio);
    D.guardar();
    if (destino) return ir(destino);
    if (pacienteSesion()) return ir('portal');
    if (u && u.rol === 'admin') return ir('admin');
    if (u) return ir('m');
    ir('p/dra-garcia');
  }
  ACC['ver-como'] = function (el) { verComo(el.dataset.v); };
  CAMBIOS['ver-como'] = function (el) { verComo(el.value); };
  ACC['salir'] = function () { D.auditar(actor(), 'Cerró sesión', 'Sesión', (usuario() || pacienteSesion() || {}).consultorio); entrar('nadie'); avisar('Sesión cerrada'); ir('acceso'); };
  ACC['recuperar'] = function () {
    dialogo({ titulo: 'Recuperar contraseña', texto: 'Te enviaremos un enlace de un solo uso, válido por 30 minutos, a tu correo o teléfono registrado.', cuerpo: '<label class="campo"><span>Correo, teléfono o cédula</span><input name="dato" required></label>' + simulado('No se envía ningún mensaje.'), confirmar: 'Enviar enlace', alAceptar: function () { avisar('Si los datos existen, enviaríamos el enlace de recuperación'); } });
  };
  ACC['acceso-reset'] = function () { acceso.paso2 = null; render(); };

  FORMS['acceso-personal'] = function (f, d) {
    if (acceso.bloqueoHasta > Date.now()) return;
    var u = S().usuarios.filter(function (x) { return x.correo.toLowerCase() === d.correo.toLowerCase(); })[0];
    if (!u || d.clave !== 'demo1234' || !u.activo) {
      acceso.intentos++; acceso.error = u && !u.activo ? 'Esta cuenta fue desactivada por el consultorio.' : 'Correo o contraseña incorrectos.';
      if (acceso.intentos >= 5) { acceso.bloqueoHasta = Date.now() + 5 * 60e3; acceso.intentos = 0; }
      return render();
    }
    acceso.error = null; acceso.intentos = 0; acceso.paso2 = { u: u.id, codigo: String(100000 + Math.floor(Math.random() * 899999)) }; render();
  };
  FORMS['acceso-2'] = function (f, d) {
    if (d.codigo !== acceso.paso2.codigo) { avisar('Código incorrecto'); return; }
    var u = por('usuarios', acceso.paso2.u); acceso.paso2 = null;
    entrar('usuario', u.id); D.auditar(u.nombre, 'Inició sesión con dos pasos', 'Sesión', u.consultorio); D.guardar();
    var g = guia(); if (g && g.r.id === 'asistente' && g.paso === 0) { S().guia.paso = 1; D.guardar(); }
    ir(u.rol === 'admin' ? 'admin' : 'm');
  };
  FORMS['acceso-paciente'] = function (f, d) {
    if (acceso.bloqueoHasta > Date.now()) return;
    var ced = d.cedula.replace(/[^\d]/g, '');
    var p = S().pacientes.filter(function (x) { return x.consultorio === d.c && x.tipoDoc === d.tipoDoc && x.cedula.replace(/\D/g, '') === ced; })[0];
    if (!p || p.portal !== 'activo' || p.clave !== d.clave || p.archivado) {
      acceso.intentos++; acceso.error = p && p.portal === 'invitado' ? 'Aún no activas tu cuenta. Abre la invitación que te envió el consultorio.' : 'Cédula o contraseña incorrectas.';
      if (acceso.intentos >= 5) { acceso.bloqueoHasta = Date.now() + 5 * 60e3; acceso.intentos = 0; }
      return render();
    }
    acceso.error = null; entrar('paciente', p.id); D.auditar(nombreP(p), 'Entró al portal', 'Portal del paciente', p.consultorio); D.guardar(); ir('portal');
  };
  FORMS['activar'] = function (f, d) {
    var inv = invitacion(f.dataset.token), msg = q('.msg-activar', f);
    if (estadoInv(inv) !== 'ok') return render();
    var p = por('pacientes', inv.pacienteId);
    if (d.tipoDoc !== p.tipoDoc || d.cedula.replace(/\D/g, '') !== p.cedula.replace(/\D/g, '')) { msg.innerHTML = '<p style="color:var(--anul);font-weight:600;margin:0">La cédula no coincide con la de la invitación.</p>'; return; }
    if (d.clave.length < 8 || d.clave !== d.clave2) { msg.innerHTML = '<p style="color:var(--anul);font-weight:600;margin:0">Las contraseñas deben coincidir y tener al menos 8 caracteres.</p>'; return; }
    inv.usada = true; p.portal = 'activo'; p.clave = d.clave;
    D.auditar(nombreP(p), 'Activó su cuenta del portal', 'Invitación ' + inv.token, p.consultorio);
    entrar('paciente', p.id); D.guardar();
    var g = guia(); if (g && g.r.id === 'paciente') { S().guia.paso = 3; D.guardar(); }
    avisar('Cuenta activada'); ir('portal');
  };
  FORMS['unirse'] = function (f, d) {
    var inv = invitacion(f.dataset.token); if (estadoInv(inv) !== 'ok') return render();
    var u = { id: D.id('u'), nombre: d.nombre || inv.para, rol: 'asistente', consultorio: inv.consultorio, correo: inv.para, dosPasos: true, permisos: inv.permisos || { agenda: true, pacientes: true, cargar: true, preparar: true }, activo: true, invitado: true };
    S().usuarios.push(u); inv.usada = true;
    D.auditar(u.nombre, 'Aceptó invitación de asistente', inv.para, inv.consultorio);
    entrar('usuario', u.id); D.guardar(); avisar('Cuenta creada'); ir('m');
  };
  FORMS['reg'] = function (f, d) {
    var paso = Number(f.dataset.paso);
    Object.keys(d).forEach(function (k) { if (typeof d[k] === 'string') registro[k] = d[k]; });
    var g = guia();
    if (paso < 4) { if (g && g.r.id === 'medico-alta') { S().guia.paso = paso; D.guardar(); } return ir('registro?paso=' + (paso + 1)); }
    var cid = D.id('c'), uid = D.id('u'), slug = (registro.nombre || 'medico').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    S().consultorios.push({ id: cid, nombre: registro.consultorio, slug: slug, profesional: registro.nombre, especialidad: registro.especialidad || 'Medicina general', credenciales: 'M.P.P.S. ' + (registro.mpps || '') + ' · C.M. ' + (registro.cm || '') + ' (ficticio)', direccion: registro.direccion, piso: '3', numero: '3-D', telefono: registro.telefono, correo: registro.correo, descripcion: '', serviciosTexto: '', verificacion: 'pendiente', plan: 's-' + cid });
    S().usuarios.push({ id: uid, nombre: registro.nombre, rol: 'medico', consultorio: cid, correo: registro.correo, dosPasos: true, permisos: { clinico: true, admin: true }, activo: true, registrado: true });
    S().pagina[cid] = { publicada: false, campos: { nombre: true, especialidad: true, logo: true, descripcion: true, servicios: true, ubicacion: true, telefono: false, correo: false, credenciales: false } };
    S().suscripciones.push({ id: 's-' + cid, consultorio: cid, plan: 'Piloto mensual', estado: 'activa', precio: 30, moneda: 'USD', instalacion: 70, asistentes: 2, almacenamientoGB: 5, inicio: D.hoy(), renueva: D.sumarDias(D.hoy(), 30), historial: [{ fecha: D.ahoraISO(), evento: 'alta', detalle: 'Alta del plan piloto: instalación USD 70 + primer mes USD 30 (simulado, sin cobro)' }] });
    D.auditar(registro.nombre, 'Registró consultorio', registro.consultorio, cid);
    entrar('usuario', uid); D.guardar(); registro = {};
    if (g && g.r.id === 'medico-alta') { S().guia.paso = 4; D.guardar(); }
    avisar('Consultorio creado. Verificación pendiente'); ir('m/pagina');
  };

  /* Reserva */
  FORMS['res-servicio'] = function (f, d) { reserva.servicio = d.servicio; reserva.paso = 2; reserva.hora = null; reserva.fecha = null; render(); };
  ACC['res-fecha'] = function (el) { reserva.fecha = el.dataset.f; reserva.hora = null; reserva.paso = 2; render(); };
  ACC['res-hora'] = function (el) { reserva.hora = el.dataset.h; reserva.paso = 3; render(); var b = q('[data-a="res-paso"][data-n="4"]'); if (b) b.focus(); };
  ACC['res-paso'] = function (el) { reserva.paso = Number(el.dataset.n); reserva.alternativas = null; render(); };
  ACC['res-otra-fecha'] = function () { var p = (P.proximos(reserva.slug, reserva.servicio, D.sumarDias(reserva.fecha, 1), 1) || [])[0]; if (p) { reserva.fecha = p.fecha; reserva.hora = null; } else avisar('No hay horarios en los próximos días'); render(); };
  ACC['res-alt'] = function (el) { reserva.fecha = el.dataset.f; reserva.hora = el.dataset.h; reserva.alternativas = null; reserva.paso = reserva.clave && !reserva.resultado && reserva.codigo ? 5 : 4; render(); };
  FORMS['res-datos'] = function (f, d) {
    var ok = true;
    qa('.campo', f).forEach(function (c) { c.classList.remove('error'); var m = q('.msg-error', c); if (m) m.remove(); });
    function err(nombre, t) { ok = false; var c = q('[name=' + nombre + ']', f).closest('.campo'); c.classList.add('error'); c.insertAdjacentHTML('beforeend', '<span class="msg-error">' + t + '</span>'); }
    if (d.nombre.length < 3) err('nombre', 'Escribe tu nombre y apellido.');
    var esCorreo = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.contacto), esTel = d.contacto.replace(/\D/g, '').length >= 10;
    if (!esCorreo && !esTel) err('contacto', 'Escribe un teléfono de 11 dígitos o un correo válido.');
    if (!ok) return;
    reserva.nombre = d.nombre; reserva.contacto = d.contacto; reserva.codigo = String(100000 + Math.floor(Math.random() * 899999)); reserva.intentos = 0; reserva.clave = D.id('idem') + D.id('k'); reserva.paso = 5; reserva.error = null;
    /* En la página pública real no hay proveedor de SMS o correo todavía: se confirma sin código (límite de reservas por contacto en el servidor) */
    if (PUB) { confirmarReserva(reserva.nombre, reserva.contacto, null); return; }
    render();
  };
  var ERRORES_RES = { limite: 'Ya tienes varias citas activas con este consultorio. Cancela una o escribe al consultorio.', contacto: 'Revisa tu teléfono o correo.', nombre: 'Revisa tu nombre.', consultorio: 'Este consultorio ya no recibe reservas en línea.' };
  function confirmarReserva(nombre, contacto, pacienteId) {
    var slug = reserva.slug;
    if (usaNube()) {
      if (reserva.enviando) return;
      reserva.enviando = true; reserva.error = null; render();
      NUBE.reservar({ slug: slug, servicio: reserva.servicio, fecha: reserva.fecha, hora: reserva.hora, nombre: nombre, contacto: contacto, clave: reserva.clave }).then(function (r) {
        reserva.enviando = false; P.olvidar(slug);
        if (!r.ok) { if (r.error === 'ocupado') reserva.alternativas = r.alternativas || []; else reserva.error = ERRORES_RES[r.error] || 'No se pudo reservar. Intenta de nuevo.'; return render(); }
        if (r.repetida) avisar('Ya habías confirmado esta cita. No se creó otra.');
        reserva.resultado = { fecha: r.fecha, hora: r.hora, servicio: reserva.servicio, token: r.token, contacto: contacto }; reserva.paso = 6; render();
      }, function () { reserva.enviando = false; reserva.error = 'Sin conexión con la agenda. Revisa tu internet e intenta de nuevo.'; render(); });
      return;
    }
    var c = consPorSlug(slug);
    var r = D.reservar({ consultorio: c.id, fecha: reserva.fecha, hora: reserva.hora, servicio: reserva.servicio, nombre: nombre, contacto: contacto, pacienteId: pacienteId, clave: reserva.clave, origen: 'web' });
    if (!r.ok) { reserva.alternativas = r.alternativas; render(); return; }
    if (r.repetida) avisar('Ya habías confirmado esta cita. No se creó otra.');
    reserva.resultado = r.cita; reserva.paso = 6; render();
  }
  FORMS['res-codigo'] = function (f, d) {
    if (reserva.paso !== 5) { if (reserva.resultado) avisar('Ya habías confirmado esta cita. No se creó otra.'); return; }
    if (d.codigo !== reserva.codigo) { reserva.intentos++; if (reserva.intentos >= 5) { reserva.paso = 4; reserva.intentos = 0; avisar('Demasiados intentos. Pide un código nuevo.'); } render(); return; }
    confirmarReserva(reserva.nombre, reserva.contacto, null);
  };
  ACC['res-confirmar'] = function () { var p = pacienteSesion(); if (!reserva.clave) reserva.clave = D.id('idem') + D.id('k'); confirmarReserva(nombreP(p), p.telefono || p.correo, p.id); };
  ACC['res-ocupar'] = function () {
    if (usaNube()) {
      NUBE.reservar({ slug: reserva.slug, servicio: reserva.servicio, fecha: reserva.fecha, hora: reserva.hora, nombre: 'Otro visitante (prueba)', contacto: 'prueba' + Math.floor(Math.random() * 1e6) + '@ejemplo.test', clave: D.id('otro') + D.id('k') })
        .then(function () { P.olvidar(reserva.slug); avisar('Otra persona confirmó ese turno. Ahora toca Confirmar cita.'); });
      return;
    }
    D.reservar({ consultorio: consPorSlug(reserva.slug).id, fecha: reserva.fecha, hora: reserva.hora, servicio: reserva.servicio, nombre: 'Otro visitante (prueba)', contacto: 'oculto', origen: 'web', clave: D.id('otro'), actor: 'Otro visitante (prueba)' });
    avisar('Otra persona confirmó ese turno. Ahora toca Confirmar cita.');
  };
  /* Gestión */
  ACC['rep-iniciar'] = function (el) { reprog = { cita: el.dataset.cita, fecha: el.dataset.f }; render(); };
  ACC['rep-fecha'] = function (el) { reprog.fecha = el.dataset.f; render(); };
  ACC['rep-cancelar'] = function () { reprog = null; render(); };
  ACC['rep-hora'] = function (el) {
    var id = el.dataset.cita;
    if (esTokenNube(id) && usaNube()) {
      var g = citaGestion(id);
      NUBE.reprogramar(id, reprog.fecha, el.dataset.h).then(function (r) {
        P.olvidar(g.slug); delete nube.cita[id];
        if (!r.ok) { avisar('Ese horario ya no está libre. Elige otro.'); return render(); }
        reprog = null; avisar('Cita reprogramada. El turno anterior quedó libre.'); render();
      }, function () { avisar('Sin conexión. Tu turno actual se mantiene.'); });
      return;
    }
    var r = D.reprogramar(id, reprog.fecha, el.dataset.h, actor());
    if (!r.ok) { avisar(r.error || 'Ese horario ya no está libre. Elige otro.'); return render(); }
    reprog = null; avisar('Cita reprogramada. El turno anterior quedó libre.'); render();
  };
  ACC['cita-cancelar-pub'] = function (el) {
    var id = el.dataset.cita;
    dialogo({ titulo: 'Cancelar la cita', texto: 'El horario vuelve a quedar disponible para otras personas.', confirmar: 'Cancelar cita', peligro: true, alAceptar: function () {
      if (esTokenNube(id) && usaNube()) {
        var g = citaGestion(id);
        NUBE.cancelar(id).then(function (r) { P.olvidar(g.slug); delete nube.cita[id]; avisar(r.ok ? 'Cita cancelada' : r.error === 'plazo' ? 'El consultorio permite cancelar hasta ' + r.plazo_cancelacion_h + ' horas antes. Escribe al consultorio.' : 'La cita ya no está activa.'); render(); });
        return;
      }
      var r = D.cancelar(id, actor()); if (!r.ok) avisar(r.error); else avisar('Cita cancelada'); render(); } });
  };

  /* PDF */
  ACC['pdf'] = function (el) {
    var d = por('documentos', el.dataset.id), p = pacienteSesion();
    if (p && (!d || d.paciente !== p.id || d.estado !== 'publicado')) { avisar('Este documento ya no está disponible'); return render(); }
    if (!p && !(esPersonal() && d && propio(d))) { avisar('No tienes permiso para descargar este documento'); return; }
    window.AltairVistas.descargarPDF(d);
    D.auditar(actor(), 'Descargó PDF', (d.folio || d.titulo), d.consultorio); D.guardar();
  };

  /* ---------- Delegación de eventos ---------- */
  document.addEventListener('click', function (ev) {
    var salto = ev.target.closest('a.saltar');
    if (salto) { ev.preventDefault(); var m = document.getElementById('contenido'); if (m) { m.setAttribute('tabindex', '-1'); m.focus(); } return; }
    var el = ev.target.closest('[data-a]'); if (!el || !app.contains(el) && !el.closest('dialog')) return;
    var fn = ACC[el.dataset.a]; if (!fn) return;
    ev.preventDefault(); fn(el, ev);
  });
  document.addEventListener('submit', function (ev) {
    var f = ev.target; if (!f.dataset || !f.dataset.form) return;
    ev.preventDefault(); var fn = FORMS[f.dataset.form]; if (fn) fn(f, datosForm(f), ev);
  });
  document.addEventListener('change', function (ev) { var el = ev.target.closest('[data-cambio]'); if (el && CAMBIOS[el.dataset.cambio]) CAMBIOS[el.dataset.cambio](el, ev); });
  window.addEventListener('hashchange', render);
  window.addEventListener('storage', function (e) { if (e.key === 'altair-demo-v1') { D.cargar(); render(); } });

  /* ---------- API para personal.js ---------- */
  window.AltairApp = {
    D: D, S: S, esc: esc, q: q, qa: qa, por: por, avisar: avisar, ir: ir, render: render, ruta: ruta, ico: ico, edad: edad, nombreP: nombreP, cedula: cedula, iniciales: iniciales,
    usuario: usuario, pacienteSesion: pacienteSesion, consultorio: consultorio, esMedico: esMedico, esAsistente: esAsistente, esPersonal: esPersonal, puede: puede, propio: propio, actor: actor, entrar: entrar,
    TIPOS: TIPOS, ESTADOS: ESTADOS, pilotoDoc: pilotoDoc, visDoc: visDoc, transparencia: transparencia, nota: nota, simulado: simulado, cab: cab, vacio: vacio, sinPermiso: sinPermiso, noEncontrado: noEncontrado, interruptor: interruptor,
    dialogo: dialogo, shellPersonal: shellPersonal, placaPublica: placaPublica, bloquePublico: bloquePublico, htmlGuia: htmlGuia, guia: guia, ACC: ACC, logo: logo, FORMS: FORMS, CAMBIOS: CAMBIOS, datosForm: datosForm, invitacion: invitacion
  };
  window.AltairVistas = window.AltairVistas || {};
  document.addEventListener('DOMContentLoaded', render);
  if (document.readyState !== 'loading') setTimeout(render, 0);
})();
