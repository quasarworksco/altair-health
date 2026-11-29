/* Altair Health · prototipo · vistas del personal (médico y asistente), documentos,
   agenda, página pública, equipo, plan, bitácora, administración de plataforma y alcance. */
(function () {
  'use strict';
  var X = window.AltairApp, D = X.D, S = X.S, esc = X.esc, ico = X.ico, por = X.por, ruta = X.ruta, ACC = X.ACC, FORMS = X.FORMS, CAMBIOS = X.CAMBIOS;
  var V = window.AltairVistas;

  /* ---------- Guardias ---------- */
  function conPersonal(seccion, permiso, fn, titulo) {
    if (!X.esPersonal()) {
      if (X.pacienteSesion()) return { titulo: 'Sin permiso', html: '<main class="publica" id="contenido">' + X.sinPermiso('Estás en el portal del paciente. El área del personal es solo para el médico y su equipo.') + '</main>' };
      var u = X.usuario();
      if (u && u.rol === 'admin') return { titulo: 'Sin permiso', html: '<main class="publica" id="contenido">' + X.sinPermiso('El soporte no abre consultorios directamente. Usa el acceso clínico excepcional desde Soporte.') + '</main>' };
      return { titulo: 'Entrar', html: '<main class="publica" id="contenido" style="max-width:520px"><div class="caja">' + X.vacio('candado', 'Entra con tu cuenta', 'Esta sección es del personal del consultorio.', '<a class="btn" href="#/acceso?tipo=personal">Entrar</a>', 'h1') + '</div></main>' + X.htmlGuia(true) };
    }
    if (permiso && !X.puede(permiso)) return { titulo: 'Sin permiso', html: X.shellPersonal(seccion, X.sinPermiso(permiso === 'leer-clinico' ? 'Tu perfil no tiene permiso clínico. El médico puede dártelo desde Equipo.' : 'Esta acción es solo del médico del consultorio.')) };
    var out = fn();
    if (typeof out === 'string') out = { html: out };
    return { titulo: out.titulo || titulo, html: X.shellPersonal(seccion, out.html), after: out.after };
  }
  function pac(id) { var p = por('pacientes', id); return p && X.propio(p) ? p : null; }
  function pacientesCons() { var c = X.consultorio(); return S().pacientes.filter(function (p) { return p.consultorio === c.id; }); }
  function docsCons() { var c = X.consultorio(); return S().documentos.filter(function (d) { return d.consultorio === c.id; }); }
  function hist(d, t) { d.historial = d.historial || []; d.historial.push({ fecha: D.ahoraISO(), texto: t, autor: X.actor() }); }
  function audit(accion, recurso) { D.auditar(X.actor(), accion, recurso, (X.consultorio() || {}).id); }
  function horaCorta(iso) { return new Intl.DateTimeFormat('es-VE', { timeZone: D.ZONA, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso)); }

  /* ---------- Documento: hoja y PDF ---------- */
  function membreteActual(c) { return { nombre: c.profesional, especialidad: c.especialidad, credenciales: c.credenciales, direccion: c.direccion, telefono: c.telefono }; }
  function pacSnap(p) { return { nombre: X.nombreP(p), cedula: X.cedula(p), edad: X.edad(p.nacimiento) }; }
  function datosDoc(d) {
    var c = por('consultorios', d.consultorio), p = por('pacientes', d.paciente);
    return { m: (d.contenido && d.contenido.membrete) || membreteActual(c), p: (d.contenido && d.contenido.paciente) || pacSnap(p), fecha: d.emitido ? d.emitido.slice(0, 10) : (d.creado || D.ahoraISO()).slice(0, 10) };
  }
  function cuerpoHoja(d) {
    var k = d.contenido || {};
    if (d.tipo === 'recipe') {
      var items = k.items || [];
      return '<div class="mitades"><div><h3 class="tipo">Récipe</h3>' + (items.length ? items.map(function (it) { return '<div class="med">' + esc(it.dci) + ' ' + esc(it.concentracion || '') + '</div><div class="pres">' + esc([it.forma, it.presentacion].filter(Boolean).join(' · ')) + (it.cantidad ? ' · Cant.: ' + esc(it.cantidad) : '') + (it.manual ? ' · entrada manual' : '') + '</div>'; }).join('') : '<p class="texto-2">Sin medicamentos todavía.</p>') + '</div>' +
        '<div><h3 class="tipo">Indicaciones</h3>' + (items.length ? items.map(function (it) { return '<p><b>' + esc(it.dci) + ' ' + esc(it.concentracion || '') + ':</b> ' + (esc(it.indicacion) || '<span class="texto-2">Falta completar.</span>') + '</p>'; }).join('') : '') + (k.nota ? '<p class="texto-2">' + esc(k.nota) + '</p>' : '') + '</div></div>';
    }
    if (d.tipo === 'orden-lab') return '<h3 class="tipo">Orden de laboratorio</h3><ul>' + (k.examenes || []).map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>' + (k.otros ? '<p style="margin-top:8px">' + esc(k.otros) + '</p>' : '') + (k.indicacion ? '<p><b>Indicación clínica:</b> ' + esc(k.indicacion) + '</p>' : '') + (k.nota ? '<p class="texto-2">' + esc(k.nota) + '</p>' : '');
    if (d.tipo === 'orden-imagen') return '<h3 class="tipo">Orden de imagen</h3><p><b>' + esc(k.estudio || '') + '</b> ' + esc(k.region || '') + '</p>' + (k.indicacion ? '<p><b>Indicación clínica:</b> ' + esc(k.indicacion) + '</p>' : '');
    if (d.tipo === 'referencia') return '<h3 class="tipo">Referencia</h3><p><b>Referido a:</b> ' + esc(k.destino || '') + '</p><p>' + esc(k.texto || '') + '</p>';
    if (d.tipo === 'resultado') {
      var a = d.archivo || {};
      return '<h3 class="tipo">' + esc(a.clase || 'Resultado') + '</h3><p><b>Archivo:</b> ' + esc(a.nombre || '') + ' · ' + esc(a.tipo || '') + ' · ' + esc(a.tam || '') + '</p><p><b>Fecha del examen:</b> ' + (a.fechaExamen ? D.fechaCorta(a.fechaExamen) : '-') + ' · <b>Procedencia:</b> ' + esc(a.procedencia || '-') + '</p>' + (a.clase === 'Imagen de referencia' ? '<p class="texto-2">Imagen de referencia. No sustituye al informe radiológico.</p>' : '') + '<p class="texto-2">' + esc(k.texto || '') + '</p>';
    }
    return '<h3 class="tipo">' + esc(X.TIPOS[d.tipo] || 'Documento') + '</h3><p>' + esc(k.texto || '') + '</p>';
  }
  V.hoja = function (d) {
    var x = datosDoc(d), agua = { anulado: 'Anulado', sustituido: 'Sustituido', borrador: 'Borrador', revision: 'Borrador', retirado: 'Retirado' }[d.estado];
    return '<article class="doc-hoja" aria-label="Vista del documento">' + (agua ? '<div class="marca-agua" aria-hidden="true"><span>' + agua + '</span></div>' : '') +
      '<span class="piloto pend demo-sello">Datos ficticios</span>' +
      '<div class="hoja-cab"><div><strong>' + esc(x.m.nombre) + '</strong><span>' + esc(x.m.especialidad) + ' · ' + esc(x.m.credenciales) + '</span><span>' + esc(x.m.direccion) + (x.m.telefono ? ' · ' + esc(x.m.telefono) : '') + '</span></div>' +
      '<div class="folio"><span>' + esc(X.TIPOS[d.tipo]) + '</span><b>' + esc(d.folio || 'Sin folio') + '</b><span class="num">' + D.fechaCorta(x.fecha) + (d.version > 1 ? ' · v' + d.version : '') + '</span></div></div>' +
      '<div class="hoja-pac"><span>Paciente <b>' + esc(x.p.nombre) + '</b></span><span>C.I. <b class="num">' + esc(x.p.cedula) + '</b></span><span>Edad <b class="num">' + esc(x.p.edad) + '</b></span></div>' +
      cuerpoHoja(d) + (d.tipo !== 'resultado' ? '<div class="firma"><span>Firma y sello del médico</span></div>' : '') +
      (d.estado === 'anulado' || d.estado === 'sustituido' ? '<p class="texto-2" style="margin-top:14px;color:var(--anul)"><b>' + (d.estado === 'anulado' ? 'Anulado' : 'Sustituido') + ':</b> ' + esc(d.motivo || '') + '</p>' : '') + '</article>';
  };
  V.descargarPDF = function (d) {
    var x = datosDoc(d), k = d.contenido || {}, b = [];
    b.push({ t: (X.TIPOS[d.tipo] || 'Documento').toUpperCase(), tam: 15, neg: true, antes: 0 });
    b.push({ t: 'Paciente: ' + x.p.nombre + '    C.I.: ' + x.p.cedula + '    Edad: ' + x.p.edad, tam: 10.5, antes: 8 });
    b.push({ regla: true });
    if (d.tipo === 'recipe') {
      b.push({ t: 'RÉCIPE', neg: true, tam: 10, color: [0.4, 0.47, 0.54] });
      (k.items || []).forEach(function (it) { b.push({ t: it.dci + ' ' + (it.concentracion || ''), neg: true, antes: 6 }); b.push({ t: [it.forma, it.presentacion].filter(Boolean).join(' · ') + (it.cantidad ? ' · Cant.: ' + it.cantidad : ''), tam: 9.5, color: [0.29, 0.36, 0.43] }); });
      b.push({ regla: true });
      b.push({ t: 'INDICACIONES', neg: true, tam: 10, color: [0.4, 0.47, 0.54] });
      (k.items || []).forEach(function (it) { b.push({ t: it.dci + ' ' + (it.concentracion || '') + ': ' + (it.indicacion || ''), antes: 6 }); });
      if (k.nota) b.push({ t: k.nota, antes: 8 });
    } else if (d.tipo === 'orden-lab') {
      (k.examenes || []).forEach(function (e) { b.push({ t: '•  ' + e, antes: 2 }); });
      if (k.otros) b.push({ t: k.otros, antes: 6 });
      if (k.indicacion) b.push({ t: 'Indicación clínica: ' + k.indicacion, antes: 8 });
    } else if (d.tipo === 'orden-imagen') {
      b.push({ t: (k.estudio || '') + ' ' + (k.region || ''), neg: true }); if (k.indicacion) b.push({ t: 'Indicación clínica: ' + k.indicacion, antes: 6 });
    } else if (d.tipo === 'referencia') {
      b.push({ t: 'Referido a: ' + (k.destino || ''), neg: true }); b.push({ t: k.texto || '', antes: 6 });
    } else if (d.tipo === 'resultado') {
      var a = d.archivo || {};
      b.push({ t: (a.clase || 'Resultado') + ': ' + d.titulo, neg: true });
      b.push({ t: 'Archivo original: ' + (a.nombre || '') + ' (' + (a.tipo || '') + ', ' + (a.tam || '') + ')', antes: 6 });
      b.push({ t: 'Fecha del examen: ' + (a.fechaExamen ? D.fechaCorta(a.fechaExamen) : '-') + '   Procedencia: ' + (a.procedencia || '-'), antes: 2 });
      b.push({ t: 'En el producto, aquí se descarga el archivo original que cargó el consultorio. El prototipo no guarda archivos.', antes: 10, tam: 9.5, color: [0.4, 0.47, 0.54] });
    } else b.push({ t: k.texto || '' });
    if (d.tipo !== 'resultado') b.push({ firma: 'Firma y sello del médico', sub: x.m.nombre });
    if (d.estado === 'anulado' || d.estado === 'sustituido') b.push({ t: 'DOCUMENTO ' + d.estado.toUpperCase() + ': ' + (d.motivo || ''), neg: true, color: [0.66, 0.25, 0.23], antes: 12 });
    window.AltairPDF.descargar({ titulo: X.TIPOS[d.tipo] + ' ' + (d.folio || ''), membrete: { nombre: x.m.nombre, lineas: [x.m.especialidad + ' · ' + x.m.credenciales, x.m.direccion + (x.m.telefono ? ' · ' + x.m.telefono : '')] }, folio: d.folio, fecha: D.fechaCorta(x.fecha), bloques: b },
      (d.folio || d.tipo) + '-demo.pdf');
  };

  /* ---------- Escritorio ---------- */
  function filaPaciente(p) {
    var portal = { activo: ['Portal activo', 'libre'], invitado: ['Invitación enviada', 'pend'], 'sin acceso': ['Sin portal', ''], revocado: ['Acceso revocado', 'anul'] }[p.portal] || ['', ''];
    return '<li><a class="item apila" href="#/m/paciente/' + p.id + '"><span class="t">' + esc(X.nombreP(p)) + '</span><span class="s num">C.I. ' + esc(X.cedula(p)) + ' · ' + X.edad(p.nacimiento) + ' años' + (p.archivado ? ' · Archivada' : '') + '</span><span class="d"><span class="piloto ' + portal[1] + '">' + portal[0] + '</span></span></a></li>';
  }
  function buscarPacientes(t, archivados) {
    t = (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    var dig = t.replace(/\D/g, '');
    return pacientesCons().filter(function (p) {
      if (!!p.archivado !== !!archivados) return false;
      if (!t) return true;
      var n = (p.nombre + ' ' + p.apellido).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      return n.indexOf(t) >= 0 || (dig && p.cedula.replace(/\D/g, '').indexOf(dig) >= 0);
    });
  }
  ruta('m', function () {
    return conPersonal('escritorio', null, function () {
      var u = X.usuario(), c = X.consultorio(), hoy = D.hoy();
      var pend = docsCons().filter(function (d) { return d.estado === 'revision' || d.estado === 'borrador'; });
      var citas = S().citas.filter(function (ci) { return ci.consultorio === c.id && ci.fecha === hoy && ci.estado !== 'cancelada'; }).sort(function (a, b) { return a.hora.localeCompare(b.hora); });
      var prox = citas.length ? null : S().citas.filter(function (ci) { return ci.consultorio === c.id && ci.fecha > hoy && ci.estado === 'confirmada' && ci.nombre.indexOf('Paciente de muestra') !== 0; }).sort(function (a, b) { return (a.fecha + a.hora).localeCompare(b.fecha + b.hora); }).slice(0, 3);
      var saludo = D.ahoraMin() < 720 ? 'Buenos días' : D.ahoraMin() < 1140 ? 'Buenas tardes' : 'Buenas noches';
      var listaCitas = function (arr, conFecha) {
        return '<ul class="lista">' + arr.map(function (ci) {
          var p = ci.pacienteId && por('pacientes', ci.pacienteId);
          return '<li><a class="item" href="#/m/agenda?f=' + ci.fecha + '"><span class="t num">' + (conFecha ? D.DIAS_C[D.diaSemana(ci.fecha)] + ' ' + Number(ci.fecha.slice(8)) + ' · ' : '') + D.hora12(ci.hora) + ' · ' + esc(p ? X.nombreP(p) : ci.nombre) + '</span><span class="s">' + esc(D.servicio(c.id, ci.servicio).nombre) + (ci.origen === 'web' ? ' · reservada en la web' : '') + '</span><span class="d">' + (p ? '' : '<span class="piloto pend">Sin ficha</span>') + '</span></a></li>';
        }).join('') + '</ul>';
      };
      var html = X.cab(saludo + ', ' + esc(u.nombre.split(' ').slice(0, 2).join(' ')), '<span class="cap">' + D.fechaLarga(hoy) + '</span> · hora de Caracas') +
        '<div class="prioridad">' +
        '<label class="buscar-grande">' + ico('buscar') + '<span class="visually-hidden">Buscar paciente</span><input type="search" placeholder="Buscar paciente por cédula o nombre" data-buscar="escritorio" autocomplete="off"></label>' +
        (X.esMedico() ? '<a class="accion-grande" href="#/m/consulta/nueva">' + ico('nueva') + 'Nueva consulta</a>' : '<a class="accion-grande" href="#/m/pacientes/nuevo">' + ico('nueva') + 'Nuevo paciente</a>') +
        '<a class="accion-grande clara" href="#/m/documentos?f=pendientes">' + ico('docs') + 'Documentos pendientes<span class="n">' + pend.length + '</span></a></div>' +
        '<div class="caja resultados-busqueda" id="res-escritorio" hidden><ul class="lista"></ul></div>' +
        '<div class="cols" style="margin-top:18px"><div class="caja"><div class="caja-cab"><h2>' + (citas.length ? 'Citas de hoy' : 'Próximas citas') + '</h2><a class="btn chico sec" href="#/m/agenda">Ver agenda</a></div>' +
        (citas.length ? listaCitas(citas) : prox.length ? listaCitas(prox, true) : X.vacio('agenda', 'Sin citas próximas', 'Las reservas de tu página pública aparecen aquí.')) + '</div>' +
        '<div class="caja"><div class="caja-cab"><h2>Esperan aprobación</h2></div>' + (pend.length ? '<ul class="lista">' + pend.slice(0, 5).map(function (d) {
          var p = por('pacientes', d.paciente);
          return '<li><a class="item apila" href="#/m/documento/' + d.id + '"><span class="t">' + esc(d.titulo) + '</span><span class="s">' + esc(X.nombreP(p)) + ' · ' + (d.origen === 'asistente' ? 'preparado por la asistente' : 'borrador') + '</span><span class="d">' + X.pilotoDoc(d) + '</span></a></li>'; }).join('') + '</ul>' : X.vacio('check', 'Todo al día', 'No hay documentos esperando revisión.')) + '</div></div>' +
        (X.esAsistente() ? '<div style="margin-top:18px">' + X.nota('', 'Como asistente puedes registrar pacientes, manejar la agenda, cargar resultados y preparar borradores. <b>Publicar al paciente y aprobar documentos es solo del médico.</b>') + '</div>' : '');
      return { titulo: 'Escritorio', html: html };
    }, 'Escritorio');
  });
  /* Búsqueda en vivo */
  document.addEventListener('input', function (ev) {
    var el = ev.target;
    if (el.dataset && el.dataset.buscar) {
      var cont = document.getElementById('res-' + el.dataset.buscar); if (!cont) return;
      var r = el.value.trim() ? buscarPacientes(el.value) : [];
      if (el.dataset.buscar === 'lista') { X.q('.lista', cont).innerHTML = (el.value.trim() ? r : buscarPacientes('', X.q('[data-arch]') && X.q('[data-arch]').dataset.arch === '1')).map(filaPaciente).join('') || '<li>' + X.vacio('buscar', 'Sin resultados', 'Prueba con la cédula sin puntos o con el apellido.') + '</li>'; return; }
      cont.hidden = !el.value.trim();
      X.q('.lista', cont).innerHTML = r.length ? r.map(filaPaciente).join('') : '<li>' + X.vacio('buscar', 'Sin resultados', 'Prueba con la cédula sin puntos o con el apellido.', X.puede('pacientes') ? '<a class="btn sec chico" href="#/m/pacientes/nuevo">Registrar paciente</a>' : '') + '</li>';
    }
  });

  ruta('m/mas', function () {
    return conPersonal('mas', null, function () {
      var l = [];
      if (X.esMedico()) l.push(['m/pagina', 'globo', 'Página pública', 'Qué campos se publican'], ['m/equipo', 'equipo', 'Equipo', 'Asistentes, permisos e invitaciones'], ['m/facturacion', 'tarjeta', 'Plan y pagos', 'Suscripción del piloto (entorno de prueba)'], ['m/auditoria', 'bitacora', 'Bitácora', 'Acciones sensibles del consultorio']);
      l.push(['alcance', 'guia', 'Alcance de la Etapa 0', 'Plantillas y aprobaciones'], ['', 'inicio', 'Recorridos del prototipo', 'Volver al inicio de la demostración']);
      return { titulo: 'Más', html: X.cab('Más') + '<div class="caja"><ul class="lista">' + l.map(function (x) { return '<li><a class="item" href="#/' + x[0] + '"><span class="t">' + x[2] + '</span><span class="s">' + x[3] + '</span><span class="d">' + ico('flecha') + '</span></a></li>'; }).join('') + '</ul></div><button class="btn peligro ancho" style="margin-top:16px" data-a="salir">' + ico('salir') + 'Cerrar sesión</button>' };
    });
  });

  /* ---------- Pacientes ---------- */
  ruta('m/pacientes', function (qs) {
    return conPersonal('pacientes', null, function () {
      var arch = qs.archivados === '1', lista = buscarPacientes('', arch);
      return { titulo: 'Pacientes', html: X.cab('Pacientes', 'Busca por cédula o por nombre.', X.puede('pacientes') ? '<a class="btn" href="#/m/pacientes/nuevo">' + ico('nueva') + 'Nuevo paciente</a>' : '') +
        '<label class="buscar-grande" style="margin-bottom:14px">' + ico('buscar') + '<span class="visually-hidden">Buscar</span><input type="search" placeholder="Cédula o nombre" data-buscar="lista" autocomplete="off"></label>' +
        '<div class="chips" style="margin-bottom:14px" data-arch="' + (arch ? 1 : 0) + '"><a class="chip' + (arch ? '' : ' activo') + '" href="#/m/pacientes">Activos</a><a class="chip' + (arch ? ' activo' : '') + '" href="#/m/pacientes?archivados=1">Archivados</a></div>' +
        '<div class="caja" id="res-lista"><ul class="lista">' + (lista.length ? lista.map(filaPaciente).join('') : '<li>' + X.vacio('pacientes', arch ? 'No hay fichas archivadas' : 'Aún no hay pacientes', arch ? 'Las fichas archivadas se conservan y se pueden reactivar.' : 'Registra el primero.') + '</li>') + '</ul></div>' };
    });
  });
  function formPaciente(p, accion) {
    p = p || { tipoDoc: 'V' };
    var cl = X.puede('leer-clinico') || X.esMedico();
    return '<form data-form="paciente" data-id="' + (p.id || '') + '" class="pila" novalidate>' +
      '<div class="caja"><div class="caja-cab"><h2>Identificación</h2>' + (p.id ? '<span class="texto-2 chico num">ID interno ' + esc(p.id) + '</span>' : '') + '</div><div class="caja-cuerpo rejilla-form dos">' +
      '<label class="campo"><span>Nombre</span><input name="nombre" required value="' + esc(p.nombre || '') + '"></label><label class="campo"><span>Apellido</span><input name="apellido" required value="' + esc(p.apellido || '') + '"></label>' +
      '<div style="display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px"><label class="campo"><span>Tipo</span><select name="tipoDoc">' + ['V', 'E', 'P'].map(function (t) { return '<option' + (p.tipoDoc === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label><label class="campo"><span>Cédula o documento</span><input name="cedula" required inputmode="numeric" value="' + esc(p.cedula || '') + '" placeholder="00.000.000"></label></div>' +
      '<label class="campo"><span>Fecha de nacimiento</span><input type="date" name="nacimiento" required value="' + esc(p.nacimiento || '') + '"></label>' +
      '<label class="campo"><span>Sexo</span><select name="sexo"><option value="F"' + (p.sexo === 'F' ? ' selected' : '') + '>Femenino</option><option value="M"' + (p.sexo === 'M' ? ' selected' : '') + '>Masculino</option></select></label>' +
      (p.id ? '<p class="texto-2 chico todo" style="margin:0">Si corriges la cédula, la ficha conserva su identificador interno, su historia y sus documentos. El cambio queda en la bitácora.</p>' : '') + '</div></div>' +
      '<div class="caja"><div class="caja-cab"><h2>Contacto</h2></div><div class="caja-cuerpo rejilla-form dos"><label class="campo"><span>Teléfono</span><input name="telefono" inputmode="tel" value="' + esc(p.telefono || '') + '" placeholder="0414-000-0000"></label><label class="campo"><span>Correo</span><input name="correo" type="email" value="' + esc(p.correo || '') + '"></label></div></div>' +
      (cl ? '<div class="caja"><div class="caja-cab"><h2>Antecedentes</h2><span class="vis">' + ico('candado') + 'Solo personal con permiso clínico</span></div><div class="caja-cuerpo rejilla-form">' +
        '<label class="campo"><span>Antecedentes personales y familiares</span><textarea name="antecedentes">' + esc(p.antecedentes || '') + '</textarea></label>' +
        '<label class="campo"><span>Alergias</span><input name="alergias" value="' + esc(p.alergias || '') + '" placeholder="Ninguna conocida"></label>' +
        '<label class="campo"><span>Medicamentos habituales</span><textarea name="medicamentos">' + esc(p.medicamentos || '') + '</textarea></label></div></div>'
        : X.nota('', 'Los antecedentes, alergias y medicamentos los completa el médico. Tu perfil registra identificación y contacto.')) +
      X.transparencia('La ficha en este consultorio, con un identificador interno.', 'El personal del consultorio. El paciente no ve su ficha.', 'Nunca. La ficha no se publica.') +
      '<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" type="submit">' + accion + '</button><a class="btn sec" href="#/' + (p.id ? 'm/paciente/' + p.id : 'm/pacientes') + '">Cancelar</a></div></form>';
  }
  ruta('m/pacientes/nuevo', function () { return conPersonal('pacientes', 'pacientes', function () { return { titulo: 'Nuevo paciente', html: X.cab('Nuevo paciente', null, null, ['m/pacientes', 'Pacientes']) + formPaciente(null, 'Registrar paciente') }; }); });
  ruta('m/paciente/:id/editar', function (id) {
    return conPersonal('pacientes', 'pacientes', function () { var p = pac(id); if (!p) return X.noEncontrado(); return { titulo: 'Corregir datos', html: X.cab('Corregir datos', esc(X.nombreP(p)), null, ['m/paciente/' + id, 'Ficha']) + formPaciente(p, 'Guardar cambios') }; });
  });
  FORMS['paciente'] = function (f, d) {
    var err = [];
    if (!d.nombre || !d.apellido) err.push('Nombre y apellido son obligatorios.');
    if (!/^[\d.]{5,12}$/.test(d.cedula)) err.push('La cédula debe tener solo números y puntos.');
    if (!d.nacimiento) err.push('Falta la fecha de nacimiento.');
    var c = X.consultorio(), dup = S().pacientes.filter(function (p) { return p.consultorio === c.id && p.tipoDoc === d.tipoDoc && p.cedula.replace(/\D/g, '') === d.cedula.replace(/\D/g, '') && p.id !== f.dataset.id; })[0];
    if (dup) err.push('Ya existe una ficha con esa cédula: ' + X.nombreP(dup) + '.');
    var old = X.q('.nota.anul', f); if (old) old.remove();
    if (err.length) { f.insertAdjacentHTML('afterbegin', X.nota('anul', err.join('<br>'))); f.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    var p;
    if (f.dataset.id) {
      p = pac(f.dataset.id); var antes = X.cedula(p);
      Object.keys(d).forEach(function (k) { p[k] = d[k]; });
      audit(antes !== X.cedula(p) ? 'Corrigió cédula' : 'Corrigió datos de la ficha', X.nombreP(p) + (antes !== X.cedula(p) ? ' · ' + antes + ' → ' + X.cedula(p) : ''));
      X.avisar('Datos corregidos');
    } else {
      p = { id: D.id('p'), consultorio: c.id, archivado: false, portal: 'sin acceso', clave: null, creado: D.ahoraISO(), antecedentes: '', alergias: '', medicamentos: '' };
      Object.keys(d).forEach(function (k) { p[k] = d[k]; });
      S().pacientes.push(p); audit('Alta de paciente', 'Ficha ' + X.nombreP(p));
      X.avisar('Paciente registrado');
    }
    D.guardar(); X.ir('m/paciente/' + p.id);
  };

  /* ---------- Ficha ---------- */
  ruta('m/paciente/:id', function (id, qs) {
    return conPersonal('pacientes', null, function () {
      var p = pac(id); if (!p) return X.noEncontrado();
      var clin = X.esMedico() || X.puede('leer-clinico'), filtro = qs.t || 'todo';
      var consultas = S().consultas.filter(function (co) { return co.paciente === p.id && co.consultorio === p.consultorio; });
      var docs = S().documentos.filter(function (d) { return d.paciente === p.id && d.consultorio === p.consultorio; });
      var ev = [];
      if (filtro === 'todo' || filtro === 'primera' || filtro === 'control') consultas.forEach(function (co) { if (filtro === 'todo' || co.tipo === filtro) ev.push({ f: co.fecha + 'T' + co.hora, co: co }); });
      if (filtro === 'todo' || filtro === 'docs') docs.forEach(function (d) { ev.push({ f: d.creado, d: d }); });
      if (qs.desde) ev = ev.filter(function (e) { return e.f.slice(0, 10) >= qs.desde; });
      ev.sort(function (a, b) { return b.f.localeCompare(a.f); });
      var tl = ev.length ? '<ol class="tiempo">' + ev.map(function (e) {
        if (e.co) {
          var co = e.co;
          return '<li><span class="marca-t"><i></i></span><a class="item apila" href="#/m/consulta/' + co.id + '"><span class="t">' + (co.tipo === 'primera' ? 'Primera consulta' : 'Control') + ' · ' + D.fechaCorta(co.fecha) + '</span><span class="s">' + (clin ? esc(co.motivo || 'Sin motivo') : 'Contenido clínico oculto para tu perfil') + (co.notas.length ? ' · ' + co.notas.length + ' nota posterior' + (co.notas.length > 1 ? 'es' : '') : '') + '</span><span class="d"><span class="piloto ' + (co.estado === 'cerrada' ? 'info' : 'pend') + '">' + (co.estado === 'cerrada' ? 'Cerrada' : 'Borrador') + '</span><span class="vis">' + ico('candado') + 'Solo personal</span></span></a></li>';
        }
        var d = e.d;
        return '<li><span class="marca-t"><i class="' + (d.estado === 'publicado' ? 'doc' : d.estado === 'revision' ? 'pend' : '') + '"></i></span><a class="item apila" href="#/m/documento/' + d.id + '"><span class="t">' + esc(d.titulo) + (d.folio ? ' · ' + esc(d.folio) : '') + '</span><span class="s">' + D.fechaHoraISO(d.creado) + (d.consulta ? ' · vinculado a la visita del ' + D.fechaCorta((por('consultas', d.consulta) || {}).fecha || d.creado.slice(0, 10)) : '') + '</span><span class="d">' + X.pilotoDoc(d) + X.visDoc(d) + '</span></a></li>';
      }).join('') + '</ol>' : X.vacio('reloj', 'Sin registros', 'No hay consultas ni documentos con este filtro.');
      var portal = { activo: 'Portal activo', invitado: 'Invitación enviada', 'sin acceso': 'Sin portal', revocado: 'Acceso revocado' }[p.portal];
      var acciones = (X.esMedico() && !p.archivado ? '<a class="btn" href="#/m/consulta/nueva?p=' + p.id + '">' + ico('nueva') + 'Nueva consulta</a>' : '') +
        (X.puede('cargar') ? '<a class="btn sec" href="#/m/cargar?p=' + p.id + '">' + ico('subir') + 'Cargar archivo</a>' : '') +
        (X.puede('preparar') ? '<button class="btn sec" type="button" data-a="nuevo-doc" data-p="' + p.id + '">' + ico('docs') + 'Documento</button>' : '');
      var html = '<a class="volver" href="#/m/pacientes">' + ico('atras') + 'Pacientes</a>' +
        '<div class="placa ficha-placa"><div class="monograma">' + esc((p.nombre[0] + p.apellido[0]).toUpperCase()) + '</div><div><h1 tabindex="-1" class="grabado" style="margin:0;font-size:20px;color:var(--tinta)">' + esc(X.nombreP(p)) + '</h1><div class="datos"><span>C.I. <b>' + esc(X.cedula(p)) + '</b></span><span><b>' + X.edad(p.nacimiento) + '</b> años</span><span>' + esc(p.telefono || 'Sin teléfono') + '</span><span>' + portal + '</span>' + (p.archivado ? '<span><b>Ficha archivada</b></span>' : '') + '</div></div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px">' + acciones + '</div>' +
        '<div class="cols"><div class="caja"><div class="caja-cab"><h2>Línea de tiempo</h2></div><div class="caja-cuerpo" style="padding-bottom:0"><div class="chips">' +
        [['todo', 'Todo'], ['primera', 'Primeras'], ['control', 'Controles'], ['docs', 'Documentos']].map(function (x) { return '<a class="chip' + (filtro === x[0] ? ' activo' : '') + '" href="#/m/paciente/' + p.id + '?t=' + x[0] + (qs.desde ? '&desde=' + qs.desde : '') + '">' + x[1] + '</a>'; }).join('') +
        '<label class="chip" style="cursor:default">Desde <input type="date" data-cambio="tl-desde" data-p="' + p.id + '" data-t="' + filtro + '" value="' + esc(qs.desde || '') + '" style="border:0;background:transparent;font:inherit;color:inherit;min-height:0;padding:0"></label></div></div>' + tl + '</div>' +
        '<div class="pila"><div class="caja"><div class="caja-cab"><h2>Datos clínicos</h2><span class="vis">' + ico('candado') + 'Solo personal</span></div><div class="caja-cuerpo">' +
        (clin ? '<div class="pila" style="gap:14px"><div>' + (p.alergias && !/ningun/i.test(p.alergias) ? '<span class="piloto anul" style="margin-bottom:6px">Alergia</span>' : '') + '<b style="display:block;font-size:13px;color:var(--tx3);text-transform:uppercase;letter-spacing:.06em">Alergias</b>' + esc(p.alergias || 'Sin registrar') + '</div><div><b style="display:block;font-size:13px;color:var(--tx3);text-transform:uppercase;letter-spacing:.06em">Antecedentes</b>' + esc(p.antecedentes || 'Sin registrar') + '</div><div><b style="display:block;font-size:13px;color:var(--tx3);text-transform:uppercase;letter-spacing:.06em">Medicamentos habituales</b>' + esc(p.medicamentos || 'Sin registrar') + '</div></div>'
          : '<p class="texto-2" style="margin:0">Tu perfil no tiene permiso clínico.</p>') + '</div></div>' +
        '<div class="caja"><div class="caja-cab"><h2>Ficha y acceso</h2></div><ul class="lista">' +
        (X.puede('pacientes') ? '<li><a class="item" href="#/m/paciente/' + p.id + '/editar"><span class="t">Corregir datos</span><span class="s">Conserva el identificador interno y la historia</span><span class="d">' + ico('lapiz') + '</span></a></li>' : '') +
        (X.esMedico() && p.portal !== 'activo' && !p.archivado ? '<li><button class="item" type="button" data-a="invitar-portal" data-p="' + p.id + '"><span class="t">Invitar al portal</span><span class="s">Invitación de un solo uso que vence en 72 horas</span><span class="d">' + ico('enviar') + '</span></button></li>' : '') +
        (X.esMedico() && p.portal === 'activo' ? '<li><button class="item" type="button" data-a="revocar-portal" data-p="' + p.id + '"><span class="t">Revocar acceso al portal</span><span class="s">El paciente deja de ver sus documentos. La ficha no cambia.</span><span class="d">' + ico('bloquear') + '</span></button></li>' : '') +
        (X.esMedico() ? '<li><button class="item" type="button" data-a="archivar" data-p="' + p.id + '"><span class="t">' + (p.archivado ? 'Reactivar ficha' : 'Archivar ficha') + '</span><span class="s">' + (p.archivado ? 'Vuelve a la lista de pacientes activos' : 'Sale de la lista activa. Se conserva todo el historial.') + '</span><span class="d">' + ico('archivo') + '</span></button></li>' : '') +
        '</ul></div></div></div>';
      return { titulo: X.nombreP(p), html: html };
    });
  });
  CAMBIOS['tl-desde'] = function (el) { X.ir('m/paciente/' + el.dataset.p + '?t=' + el.dataset.t + (el.value ? '&desde=' + el.value : '')); };
  ACC['invitar-portal'] = function (el) {
    var p = pac(el.dataset.p); if (!X.esMedico() || !p) return X.avisar('Solo el médico puede invitar al portal');
    var inv = { id: D.id('in'), tipo: 'paciente', token: 'INV-' + Math.random().toString(36).slice(2, 8).toUpperCase(), consultorio: p.consultorio, pacienteId: p.id, para: X.nombreP(p), vence: new Date(Date.now() + 72 * 3600e3).toISOString(), usada: false };
    S().invitaciones.forEach(function (i) { if (i.pacienteId === p.id && !i.usada) i.usada = true; });
    S().invitaciones.push(inv); p.portal = 'invitado'; audit('Invitó al portal', X.nombreP(p)); D.guardar();
    X.dialogo({ titulo: 'Invitación creada', texto: 'Sirve una sola vez y vence en 72 horas. Las invitaciones anteriores de este paciente quedaron anuladas.', cuerpo: X.simulado('Se enviaría a ' + esc(p.correo || p.telefono || 'su contacto') + ' un enlace sin datos clínicos.') + '<a class="btn sec" href="#/activar/' + inv.token + '">Abrir la invitación como paciente</a>', confirmar: 'Listo', alAceptar: function () { X.render(); } });
  };
  ACC['revocar-portal'] = function (el) {
    var p = pac(el.dataset.p);
    X.dialogo({ titulo: 'Revocar acceso al portal', texto: esc(X.nombreP(p)) + ' no podrá entrar ni descargar. Sus sesiones abiertas se cierran. La ficha y los documentos se conservan.', confirmar: 'Revocar acceso', peligro: true, alAceptar: function () { p.portal = 'revocado'; p.clave = null; audit('Revocó acceso al portal', X.nombreP(p)); D.guardar(); X.avisar('Acceso revocado'); X.render(); } });
  };
  ACC['archivar'] = function (el) {
    var p = pac(el.dataset.p);
    if (p.archivado) { p.archivado = false; audit('Reactivó ficha', X.nombreP(p)); D.guardar(); X.avisar('Ficha reactivada'); return X.render(); }
    X.dialogo({ titulo: 'Archivar ficha', texto: 'La ficha sale de la lista de pacientes activos. No se borra nada: consultas y documentos se conservan, y puedes reactivarla.', confirmar: 'Archivar', alAceptar: function () { p.archivado = true; audit('Archivó ficha', X.nombreP(p)); D.guardar(); X.avisar('Ficha archivada'); X.render(); } });
  };
  ACC['nuevo-doc'] = function (el) {
    var tipos = ['recipe', 'orden-lab', 'orden-imagen', 'informe', 'referencia', 'constancia', 'resumen'];
    X.dialogo({ titulo: 'Nuevo documento', texto: 'Los datos del paciente y del consultorio se completan solos.', cuerpo: '<div class="pila" style="gap:8px">' + tipos.map(function (t, i) { return '<label class="opcion"><input type="radio" name="tipo" value="' + t + '"' + (i === 0 ? ' checked' : '') + '><span class="t">' + X.TIPOS[t] + '</span></label>'; }).join('') + '</div>', confirmar: 'Crear borrador', alAceptar: function (d) { X.ir('m/documento/nuevo?tipo=' + d.tipo + '&p=' + el.dataset.p + (el.dataset.consulta ? '&consulta=' + el.dataset.consulta : '')); } });
  };

  /* ---------- Consulta ---------- */
  ruta('m/consulta/nueva', function (qs) {
    return conPersonal('pacientes', 'cerrar', function () {
      var p = qs.p && pac(qs.p);
      if (!p) return { titulo: 'Nueva consulta', html: X.cab('Nueva consulta', '¿Para qué paciente?', null, ['m', 'Escritorio']) + '<label class="buscar-grande" style="margin-bottom:14px">' + ico('buscar') + '<input type="search" placeholder="Cédula o nombre" data-buscar="consulta" autocomplete="off" aria-label="Buscar paciente"></label><div class="caja" id="res-consulta-wrap"><ul class="lista" id="lista-consulta">' + buscarPacientes('').map(function (x) { return '<li><a class="item" href="#/m/consulta/nueva?p=' + x.id + '"><span class="t">' + esc(X.nombreP(x)) + '</span><span class="s num">C.I. ' + esc(X.cedula(x)) + '</span><span class="d">' + ico('flecha') + '</span></a></li>'; }).join('') + '</ul></div>' };
      var u = X.usuario(), prev = S().consultas.filter(function (c) { return c.paciente === p.id; }).length;
      var co = { id: D.id('co'), consultorio: p.consultorio, paciente: p.id, fecha: D.hoy(), hora: D.aHora(D.ahoraMin()), profesional: u.id, tipo: prev ? 'control' : 'primera', estado: 'borrador', motivo: '', evolucion: '', signos: { ta: '', fc: '', fr: '', temp: '', peso: '', talla: '', spo2: '' }, evaluacion: '', diagnostico: '', plan: '', indicaciones: '', seguimiento: '', notas: [], cerrada: null, guardado: D.ahoraISO() };
      S().consultas.push(co); audit('Abrió consulta', X.nombreP(p)); D.guardar();
      return { html: '', after: function () { location.replace('#/m/consulta/' + co.id); } };
    });
  });
  document.addEventListener('input', function (ev) {
    var el = ev.target; if (el.dataset.buscar !== 'consulta') return;
    var r = buscarPacientes(el.value), ul = document.getElementById('lista-consulta');
    ul.innerHTML = r.map(function (x) { return '<li><a class="item" href="#/m/consulta/nueva?p=' + x.id + '"><span class="t">' + esc(X.nombreP(x)) + '</span><span class="s num">C.I. ' + esc(X.cedula(x)) + '</span><span class="d">' + ico('flecha') + '</span></a></li>'; }).join('') || '<li>' + X.vacio('buscar', 'Sin resultados', 'Registra al paciente primero.', '<a class="btn sec chico" href="#/m/pacientes/nuevo">Registrar paciente</a>') + '</li>';
  });
  var CAMPOS = [['motivo', 'Motivo de consulta', 'input'], ['evolucion', 'Enfermedad actual y evolución', 'area'], ['evaluacion', 'Examen físico y evaluación', 'area'], ['diagnostico', 'Diagnóstico (cuando corresponda)', 'input'], ['plan', 'Plan', 'area'], ['indicaciones', 'Indicaciones al paciente', 'area'], ['seguimiento', 'Seguimiento', 'input']];
  var SIGNOS = [['ta', 'Tensión arterial', 'mmHg'], ['fc', 'Frec. cardíaca', 'lpm'], ['fr', 'Frec. respiratoria', 'rpm'], ['temp', 'Temperatura', '°C'], ['spo2', 'Saturación O₂', '%'], ['peso', 'Peso', 'kg'], ['talla', 'Talla', 'm'], ['imc', 'IMC', 'kg/m²']];
  function imc(s) { var p = parseFloat(String(s.peso).replace(',', '.')), t = parseFloat(String(s.talla).replace(',', '.')); return p && t ? (p / (t * t)).toFixed(1).replace('.', ',') : ''; }
  ruta('m/consulta/:id', function (id) {
    return conPersonal('pacientes', null, function () {
      var co = por('consultas', id); if (!co || !X.propio(co)) return X.noEncontrado();
      if (!X.esMedico() && !X.puede('leer-clinico')) return X.sinPermiso('El contenido de la consulta es clínico. El médico puede darte permiso de lectura desde Equipo.');
      var p = por('pacientes', co.paciente), prof = por('usuarios', co.profesional), editable = co.estado === 'borrador' && X.esMedico() && co.profesional === X.usuario().id;
      var campo = function (k) {
        var c = CAMPOS.filter(function (x) { return x[0] === k; })[0];
        if (!editable) return '<div><b style="display:block;font-size:13px;color:var(--tx3);text-transform:uppercase;letter-spacing:.06em;margin-bottom:2px">' + c[1] + '</b><p style="margin:0;white-space:pre-wrap">' + (esc(co[k]) || '<span class="texto-2">Sin registrar</span>') + '</p></div>';
        return '<label class="campo"><span>' + c[1] + '</span>' + (c[2] === 'area' ? '<textarea data-auto="' + k + '">' + esc(co[k]) + '</textarea>' : '<input data-auto="' + k + '" value="' + esc(co[k]) + '">') + '</label>';
      };
      var signos = '<div class="signos">' + SIGNOS.map(function (s) {
        var v = s[0] === 'imc' ? imc(co.signos) : co.signos[s[0]];
        if (!editable || s[0] === 'imc') return '<div class="campo"><span>' + s[1] + '</span><div class="entrada num" style="display:flex;align-items:center;background:#f5f7f9" data-imc="' + (s[0] === 'imc' ? 1 : '') + '">' + (esc(v) || '–') + ' <small style="margin-left:4px">' + s[2] + '</small></div></div>';
        return '<label class="campo"><span>' + s[1] + '</span><input data-auto="signos.' + s[0] + '" value="' + esc(v) + '" inputmode="decimal" placeholder="' + s[2] + '"></label>';
      }).join('') + '</div>';
      var estado = co.estado === 'cerrada' ? '<span class="piloto info">Cerrada ' + D.fechaHoraISO(co.cerrada) + '</span>' : '<span class="piloto pend" id="estado-guardado">Borrador' + (co.guardado ? ' guardado · ' + horaCorta(co.guardado) : '') + '</span>';
      var docs = S().documentos.filter(function (d) { return d.consulta === co.id; });
      var html = '<a class="volver" href="#/m/paciente/' + p.id + '">' + ico('atras') + esc(X.nombreP(p)) + '</a>' +
        X.cab((co.tipo === 'primera' ? 'Primera consulta' : 'Control') + ' · ' + esc(X.nombreP(p)), '<span class="num">C.I. ' + esc(X.cedula(p)) + ' · ' + D.fechaCorta(co.fecha) + ' ' + D.hora12(co.hora) + ' · ' + esc(prof ? prof.nombre : '') + '</span>', estado) +
        (editable ? '<div class="caja caja-cuerpo" style="margin-bottom:16px"><div class="rejilla-form dos"><label class="campo"><span>Tipo de visita</span><select data-auto="tipo"><option value="primera"' + (co.tipo === 'primera' ? ' selected' : '') + '>Primera consulta</option><option value="control"' + (co.tipo === 'control' ? ' selected' : '') + '>Control</option></select></label>' + campo('motivo') + '</div></div>' : '') +
        '<div class="cols"><div class="pila">' +
        '<div class="caja"><div class="caja-cab"><h2>Signos vitales</h2></div><div class="caja-cuerpo">' + signos + '</div></div>' +
        '<div class="caja"><div class="caja-cab"><h2>Historia de la visita</h2><span class="vis">' + ico('candado') + 'Solo personal</span></div><div class="caja-cuerpo pila">' + (editable ? '' : campo('motivo')) + ['evolucion', 'evaluacion', 'diagnostico', 'plan', 'indicaciones', 'seguimiento'].map(campo).join('') + '</div></div>' +
        (co.estado === 'cerrada' ? '<div class="caja"><div class="caja-cab"><h2>Notas posteriores</h2></div>' + (co.notas.length ? '<ul class="lista">' + co.notas.map(function (n) { return '<li class="item"><span class="t" style="font-weight:500;white-space:pre-wrap">' + esc(n.texto) + '</span><span class="s">' + esc(n.autor) + ' · ' + D.fechaHoraISO(n.fecha) + '</span></li>'; }).join('') + '</ul>' : '<div class="caja-cuerpo texto-2" style="padding-top:0;padding-bottom:0"></div>') +
          (X.esMedico() ? '<form class="caja-cuerpo rejilla-form" data-form="nota" data-id="' + co.id + '"><label class="campo"><span>Agregar nota posterior</span><textarea name="texto" required placeholder="Queda con tu nombre y la fecha. La consulta original no cambia."></textarea></label><button class="btn sec" type="submit">Guardar nota</button></form>' : '') + '</div>' : '') +
        '</div><div class="pila">' +
        (editable ? '<div class="caja caja-cuerpo pila"><p class="sin-margen texto-2 chico">El borrador se guarda solo mientras escribes. Puedes recargar la página: no se pierde.</p><button class="btn" type="button" data-a="cerrar-consulta" data-id="' + co.id + '">' + ico('candado') + 'Cerrar consulta</button><p class="sin-margen texto-2 chico">Al cerrarla ya no se edita. Las correcciones se agregan como notas fechadas con autor.</p></div>' : '') +
        '<div class="caja"><div class="caja-cab"><h2>Documentos de esta visita</h2></div>' + (docs.length ? '<ul class="lista">' + docs.map(function (d) { return '<li><a class="item apila" href="#/m/documento/' + d.id + '"><span class="t">' + esc(d.titulo) + '</span><span class="s">' + esc(d.folio || 'Sin folio') + '</span><span class="d">' + X.pilotoDoc(d) + '</span></a></li>'; }).join('') + '</ul>' : '') +
        (X.puede('preparar') ? '<div class="caja-cuerpo" style="display:grid;gap:8px"><a class="btn sec" href="#/m/documento/nuevo?tipo=recipe&consulta=' + co.id + '">' + ico('pastilla') + 'Récipe</a><a class="btn sec" href="#/m/documento/nuevo?tipo=orden-lab&consulta=' + co.id + '">' + ico('matraz') + 'Orden de laboratorio</a><button class="btn sec" type="button" data-a="nuevo-doc" data-p="' + p.id + '" data-consulta="' + co.id + '">' + ico('docs') + 'Otro documento</button></div>' : '') + '</div>' +
        X.transparencia('Esta consulta, en el expediente del consultorio.', 'Tú y el personal con permiso clínico.', 'Nunca. La historia clínica no se publica; solo los documentos que decidas.').replace('class="transparencia"', 'class="transparencia" style="grid-template-columns:1fr"').replace(/border-left/g, 'border-top') +
        '</div></div>';
      return { titulo: 'Consulta', html: html };
    });
  });
  var tGuardar = null;
  document.addEventListener('input', function (ev) {
    var el = ev.target, k = el.dataset && el.dataset.auto; if (!k) return;
    var m = location.hash.match(/#\/m\/consulta\/([^/?]+)/); if (!m) return;
    var co = por('consultas', m[1]); if (!co || co.estado !== 'borrador' || !X.esMedico()) return;
    if (k.indexOf('signos.') === 0) { co.signos[k.slice(7)] = el.value; var im = X.q('[data-imc="1"]'); if (im) im.innerHTML = (imc(co.signos) || '–') + ' <small style="margin-left:4px">kg/m²</small>'; }
    else co[k] = el.value;
    var est = document.getElementById('estado-guardado'); if (est) est.textContent = 'Guardando…';
    clearTimeout(tGuardar);
    tGuardar = setTimeout(function () { co.guardado = D.ahoraISO(); D.guardar(); var e = document.getElementById('estado-guardado'); if (e) e.textContent = 'Borrador guardado · ' + horaCorta(co.guardado); }, 500);
  });
  document.addEventListener('change', function (ev) { if (ev.target.dataset && ev.target.dataset.auto === 'tipo') ev.target.dispatchEvent(new Event('input', { bubbles: true })); });
  ACC['cerrar-consulta'] = function (el) {
    var co = por('consultas', el.dataset.id);
    if (!X.esMedico()) return X.avisar('Solo el médico puede cerrar la consulta');
    if (!co.motivo) return X.avisar('Escribe al menos el motivo de consulta');
    X.dialogo({ titulo: 'Cerrar la consulta', texto: 'Después ya no se puede editar. Si necesitas corregir algo, agregarás una nota posterior con tu nombre y la fecha.', confirmar: 'Cerrar consulta', alAceptar: function () { co.estado = 'cerrada'; co.cerrada = D.ahoraISO(); audit('Cerró consulta', X.nombreP(por('pacientes', co.paciente)) + ' · ' + D.fechaCorta(co.fecha)); D.guardar(); X.avisar('Consulta cerrada'); X.render(); } });
  };
  FORMS['nota'] = function (f, d) {
    var co = por('consultas', f.dataset.id); if (!X.esMedico() || !d.texto) return;
    co.notas.push({ autor: X.usuario().nombre, fecha: D.ahoraISO(), texto: d.texto });
    audit('Agregó nota posterior', X.nombreP(por('pacientes', co.paciente)) + ' · consulta del ' + D.fechaCorta(co.fecha)); D.guardar(); X.avisar('Nota agregada. La consulta original no cambió.'); X.render();
  };

  /* ---------- Documentos: lista ---------- */
  ruta('m/documentos', function (qs) {
    return conPersonal('documentos', null, function () {
      var f = qs.f || 'pendientes', filtros = { pendientes: ['revision', 'borrador'], listos: ['listo'], publicados: ['publicado'], retirados: ['retirado', 'anulado', 'sustituido'], todos: null };
      var docs = docsCons().filter(function (d) { return !filtros[f] || filtros[f].indexOf(d.estado) >= 0; }).sort(function (a, b) { return b.creado.localeCompare(a.creado); });
      return { titulo: 'Documentos', html: X.cab('Documentos', 'Lo que espera aprobación, lo listo para imprimir y lo publicado.', X.puede('cargar') ? '<a class="btn sec" href="#/m/cargar">' + ico('subir') + 'Cargar archivo</a>' : '') +
        '<div class="chips" style="margin-bottom:14px">' + [['pendientes', 'Pendientes'], ['listos', 'Listos para imprimir'], ['publicados', 'Publicados'], ['retirados', 'Retirados y anulados'], ['todos', 'Todos']].map(function (x) { return '<a class="chip' + (f === x[0] ? ' activo' : '') + '" href="#/m/documentos?f=' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</div>' +
        '<div class="caja">' + (docs.length ? '<ul class="lista">' + docs.map(function (d) {
          var p = por('pacientes', d.paciente);
          return '<li><a class="item apila" href="#/m/documento/' + d.id + '"><span class="t">' + esc(d.titulo) + ' · ' + esc(X.nombreP(p)) + '</span><span class="s">' + esc(d.folio || 'Sin folio') + ' · ' + D.fechaHoraISO(d.creado) + (d.origen === 'asistente' ? ' · preparado por la asistente' : '') + '</span><span class="d">' + X.pilotoDoc(d) + X.visDoc(d) + '</span></a></li>'; }).join('') + '</ul>' : X.vacio('docs', 'Nada por aquí', f === 'pendientes' ? 'No hay documentos esperando aprobación.' : 'No hay documentos con este filtro.')) + '</div>' };
    });
  });

  /* ---------- Documento: vista y acciones ---------- */
  ruta('m/documento/nuevo', function (qs) {
    return conPersonal('documentos', 'preparar', function () {
      var co = qs.consulta && por('consultas', qs.consulta), p = pac(qs.p || (co && co.paciente));
      if (!p || (co && !X.propio(co))) return X.noEncontrado();
      var tipo = X.TIPOS[qs.tipo] && qs.tipo !== 'resultado' ? qs.tipo : 'recipe', k = {};
      if (tipo === 'recipe') k = { items: [], nota: co && co.seguimiento ? co.seguimiento : '' };
      if (tipo === 'orden-lab') k = { examenes: [], otros: '', indicacion: co ? co.diagnostico : '' };
      if (tipo === 'orden-imagen') k = { estudio: 'Radiografía', region: '', indicacion: co ? co.diagnostico : '' };
      if (tipo === 'informe' || tipo === 'resumen') k = { texto: co ? [co.motivo && 'Motivo: ' + co.motivo, co.evaluacion && 'Evaluación: ' + co.evaluacion, co.diagnostico && 'Diagnóstico: ' + co.diagnostico, co.plan && 'Plan: ' + co.plan].filter(Boolean).join('\n') : '' };
      if (tipo === 'constancia') k = { texto: 'Se hace constar que ' + X.nombreP(p) + ', C.I. ' + X.cedula(p) + ', asistió a consulta médica el día ' + D.fechaCorta(co ? co.fecha : D.hoy()) + '.' };
      if (tipo === 'referencia') k = { destino: '', texto: co ? 'Paciente con ' + (co.diagnostico || co.motivo || '') + '. Se refiere para evaluación.' : '' };
      var d = { id: D.id('do'), consultorio: p.consultorio, paciente: p.id, consulta: co ? co.id : null, tipo: tipo, titulo: X.TIPOS[tipo], estado: 'borrador', folio: null, autor: X.usuario().id, origen: X.esAsistente() ? 'asistente' : 'consultorio', creado: D.ahoraISO(), publicado: null, version: 1, contenido: k, historial: [] };
      hist(d, 'Borrador creado'); S().documentos.push(d); D.guardar();
      return { html: '', after: function () { location.replace('#/m/documento/' + d.id + '/editar'); } };
    });
  });
  function docPropio(id) { var d = por('documentos', id); return d && X.propio(d) ? d : null; }
  ruta('m/documento/:id', function (id) {
    return conPersonal('documentos', null, function () {
      var d = docPropio(id); if (!d) return X.noEncontrado();
      var p = por('pacientes', d.paciente), med = X.esMedico(), acc = [];
      if ((d.estado === 'borrador' || d.estado === 'revision') && d.tipo !== 'resultado' && X.puede('preparar')) acc.push('<a class="btn sec" href="#/m/documento/' + d.id + '/editar">' + ico('lapiz') + 'Editar borrador</a>');
      if (d.estado === 'borrador' && X.esAsistente()) acc.push('<button class="btn" data-a="doc-revision" data-id="' + d.id + '">' + ico('enviar') + 'Enviar a revisión del médico</button>');
      if ((d.estado === 'borrador' || d.estado === 'revision') && d.tipo !== 'resultado') acc.push(med ? '<button class="btn" data-a="doc-aprobar" data-id="' + d.id + '">' + ico('check') + 'Aprobar y dejar listo para imprimir</button>' : '<button class="btn" disabled title="Requiere aprobación del médico">' + ico('candado') + 'Aprobar (solo el médico)</button>');
      if ((d.estado === 'revision' || d.estado === 'borrador' || d.estado === 'listo' || d.estado === 'retirado') && (d.tipo === 'resultado' || d.estado === 'listo' || d.estado === 'retirado')) acc.push(med ? '<button class="btn libre" data-a="doc-publicar" data-id="' + d.id + '">' + ico('globo') + (d.estado === 'retirado' ? 'Publicar de nuevo' : 'Publicar al paciente') + '</button>' : '<button class="btn" disabled>' + ico('candado') + 'Publicar (solo el médico)</button>');
      if (d.estado !== 'anulado' && d.estado !== 'sustituido') { acc.push('<button class="btn sec" data-a="imprimir">' + ico('imprimir') + 'Imprimir</button>'); acc.push('<button class="btn sec" data-a="pdf" data-id="' + d.id + '">' + ico('descargar') + 'Descargar PDF</button>'); }
      if (d.estado === 'publicado' && med) acc.push('<button class="btn peligro" data-a="doc-retirar" data-id="' + d.id + '">' + ico('oculto') + 'Retirar del portal</button>');
      if ((d.estado === 'listo' || d.estado === 'publicado') && med && d.tipo !== 'resultado') acc.push('<button class="btn sec" data-a="doc-sustituir" data-id="' + d.id + '">' + ico('reiniciar') + 'Sustituir</button>', '<button class="btn peligro" data-a="doc-anular" data-id="' + d.id + '">' + ico('x') + 'Anular</button>');
      var ver = d.estado === 'publicado' ? X.nota('libre', '<b>Visible para ' + esc(X.nombreP(p)) + '</b> en su portal desde el ' + D.fechaHoraISO(d.publicado) + '.') :
        d.estado === 'retirado' ? X.nota('anul', '<b>Retirado del portal.</b> El paciente ya no puede abrirlo ni descargarlo, ni siquiera con el enlace anterior. ' + esc(d.motivo || '')) :
        d.estado === 'revision' ? X.nota('pend', '<b>Espera aprobación del médico.</b> El paciente no lo ve.') :
        d.estado === 'listo' ? X.nota('', '<b>Listo para imprimir y firmar a mano.</b> Todavía no es visible para el paciente.') : '';
      var sust = d.sustituye ? '<p class="texto-2 chico">Sustituye a ' + esc((por('documentos', d.sustituye) || {}).folio || '') + '.</p>' : '';
      var html = '<a class="volver no-imprimir" href="#/m/documentos">' + ico('atras') + 'Documentos</a>' + X.cab(esc(d.titulo) + ' · ' + esc(X.nombreP(p)), (d.folio ? 'Folio ' + esc(d.folio) + ' · ' : '') + 'creado ' + D.fechaHoraISO(d.creado), X.pilotoDoc(d)) +
        '<div class="cols"><div>' + V.hoja(d) + '</div><div class="pila no-imprimir">' + ver + sust +
        '<div class="caja caja-cuerpo" style="display:grid;gap:8px">' + acc.join('') + '</div>' +
        '<div class="caja"><div class="caja-cab"><h2>Récipe electrónico</h2></div>' + X.interruptor('electronico', 'Emisión electrónica', 'Desactivada hasta validar formato, firma y recepción en Venezuela para este tipo de documento.', false, true) + '</div>' +
        ((d.historial || []).length ? '<div class="caja"><div class="caja-cab"><h2>Historial</h2></div><ul class="lista">' + d.historial.slice().reverse().map(function (h) { return '<li class="item"><span class="t" style="font-weight:500;font-size:14.5px">' + esc(h.texto) + '</span><span class="s">' + esc(h.autor || '') + ' · ' + D.fechaHoraISO(h.fecha) + '</span></li>'; }).join('') + '</ul></div>' : '') +
        '</div></div>';
      return { titulo: d.titulo, html: html };
    });
  });
  ACC['imprimir'] = function () { window.print(); };
  ACC['doc-revision'] = function (el) { var d = docPropio(el.dataset.id); if (!X.puede('preparar')) return; d.estado = 'revision'; hist(d, 'Enviado a revisión del médico'); audit('Envió documento a revisión', d.titulo + ' · ' + X.nombreP(por('pacientes', d.paciente))); D.guardar(); X.avisar('Enviado al médico'); X.render(); };
  function emitir(d) {
    var c = X.consultorio(), p = por('pacientes', d.paciente);
    d.folio = d.folio || D.siguienteFolio(d.tipo); d.estado = 'listo'; d.emitido = D.ahoraISO(); d.aprobadoPor = X.usuario().id;
    d.contenido.membrete = membreteActual(c); d.contenido.paciente = pacSnap(p);
    if (d.tipo === 'recipe') d.contenido.items = d.contenido.items.map(function (it) { return JSON.parse(JSON.stringify(it)); });
    hist(d, 'Aprobado por ' + X.usuario().nombre + '. Versión final con folio ' + d.folio);
    audit('Aprobó documento', d.folio + ' · ' + X.nombreP(p));
    if (d.sustituye) { var o = por('documentos', d.sustituye); if (o) { o.estado = 'sustituido'; o.motivo = 'Sustituido por ' + d.folio + '. ' + (d.motivoSust || ''); hist(o, 'Sustituido por ' + d.folio); } }
  }
  ACC['doc-aprobar'] = function (el) {
    var d = docPropio(el.dataset.id); if (!X.esMedico()) return X.avisar('Requiere aprobación del médico');
    if (d.tipo === 'recipe') { if (!d.contenido.items.length) return X.avisar('Agrega al menos un medicamento'); if (d.contenido.items.some(function (i) { return !i.indicacion; })) return X.avisar('Completa las indicaciones de cada medicamento'); }
    X.dialogo({ titulo: 'Aprobar ' + X.TIPOS[d.tipo].toLowerCase(), texto: 'Se guarda una versión final con tu nombre, la fecha y un folio. Los datos del membrete, del paciente y del catálogo quedan fijos en esta versión.', cuerpo: '<label class="check"><input type="checkbox" name="ok" required>Revisé el contenido' + (d.tipo === 'recipe' ? ' y confirmo las indicaciones' : '') + '.</label>', confirmar: 'Aprobar', alAceptar: function () { emitir(d); D.guardar(); X.avisar('Listo para imprimir · ' + d.folio); X.render(); } });
  };
  ACC['doc-publicar'] = function (el) {
    var d = docPropio(el.dataset.id), p = por('pacientes', d.paciente), c = X.consultorio();
    if (!X.esMedico()) return X.avisar('Solo el médico publica al paciente');
    if (c.verificacion !== 'verificado') return X.avisar('Tu verificación profesional está pendiente');
    var sinPortal = p.portal !== 'activo';
    X.dialogo({ titulo: 'Publicar al paciente', texto: 'Confirma el destinatario. El documento aparecerá en su portal.', cuerpo: '<div class="placa" style="padding:14px 16px"><span class="grabado" style="display:block;font-size:15px">' + esc(X.nombreP(p)) + '</span><span class="num" style="color:#3f5265;font-size:14px">C.I. ' + esc(X.cedula(p)) + ' · ' + X.edad(p.nacimiento) + ' años</span></div>' +
      (sinPortal ? X.nota('pend', 'Este paciente todavía no activa su portal. Lo verá cuando active su cuenta.') : '') +
      '<label class="check"><input type="checkbox" name="ok" required>El destinatario es correcto.</label>' + X.simulado('Se enviaría a ' + esc(p.correo || p.telefono || 'su contacto') + ': «Tienes un documento nuevo en el portal de ' + esc(c.nombre) + '». Sin datos clínicos.'),
      confirmar: 'Publicar', alAceptar: function () {
        if (d.tipo !== 'resultado' && !d.folio) emitir(d);
        if (d.tipo === 'resultado' && !d.folio) d.folio = 'RST-' + String(S().documentos.filter(function (x) { return x.tipo === 'resultado' && x.folio; }).length + 1).padStart(6, '0');
        d.estado = 'publicado'; d.publicado = D.ahoraISO(); d.motivo = null; hist(d, 'Publicado para ' + X.nombreP(p) + ' por ' + X.usuario().nombre);
        audit('Publicó documento', (d.folio || d.titulo) + ' para ' + X.nombreP(p)); D.guardar(); X.avisar('Publicado en el portal del paciente'); X.render();
      } });
  };
  ACC['doc-retirar'] = function (el) {
    var d = docPropio(el.dataset.id);
    X.dialogo({ titulo: 'Retirar del portal', texto: 'El paciente deja de verlo de inmediato, también desde el enlace anterior. Se registra como incidente en la bitácora.', cuerpo: '<label class="campo"><span>Motivo</span><textarea name="motivo" required placeholder="Ejemplo: publicado al paciente equivocado"></textarea></label>', confirmar: 'Retirar', peligro: true, alAceptar: function (f) {
      d.estado = 'retirado'; d.motivo = f.motivo; hist(d, 'Retirado del portal. Motivo: ' + f.motivo); audit('Incidente · retiró documento del portal', (d.folio || d.titulo) + ' · ' + f.motivo); D.guardar(); X.avisar('Retirado del portal'); X.render(); } });
  };
  ACC['doc-anular'] = function (el) {
    var d = docPropio(el.dataset.id);
    X.dialogo({ titulo: 'Anular ' + esc(d.folio), texto: 'La versión queda marcada como anulada y sale del portal. No se borra.', cuerpo: '<label class="campo"><span>Motivo</span><textarea name="motivo" required></textarea></label>', confirmar: 'Anular', peligro: true, alAceptar: function (f) { d.estado = 'anulado'; d.motivo = f.motivo; hist(d, 'Anulado. Motivo: ' + f.motivo); audit('Anuló documento', d.folio + ' · ' + f.motivo); D.guardar(); X.avisar('Documento anulado'); X.render(); } });
  };
  ACC['doc-sustituir'] = function (el) {
    var d = docPropio(el.dataset.id);
    X.dialogo({ titulo: 'Sustituir ' + esc(d.folio), texto: 'Se crea un borrador nuevo con el mismo contenido. Al aprobarlo, esta versión quedará marcada como sustituida.', cuerpo: '<label class="campo"><span>Motivo</span><textarea name="motivo" required></textarea></label>', confirmar: 'Crear sustituto', alAceptar: function (f) {
      var n = JSON.parse(JSON.stringify(d)); n.id = D.id('do'); n.estado = 'borrador'; n.folio = null; n.publicado = null; n.emitido = null; n.version = (d.version || 1) + 1; n.sustituye = d.id; n.motivoSust = f.motivo; n.creado = D.ahoraISO(); n.historial = []; delete n.contenido.membrete; delete n.contenido.paciente;
      hist(n, 'Borrador sustituto de ' + d.folio + '. Motivo: ' + f.motivo); S().documentos.push(n); audit('Inició sustitución', d.folio + ' · ' + f.motivo); D.guardar(); X.ir('m/documento/' + n.id + '/editar'); } });
  };

  /* ---------- Documento: editor ---------- */
  var EXAMENES = ['Hematología completa', 'Glicemia en ayunas', 'Hemoglobina glicosilada (HbA1c)', 'Perfil lipídico', 'Urea y creatinina', 'Ácido úrico', 'Transaminasas (TGO, TGP)', 'TSH y T4 libre', 'Uroanálisis', 'Examen de heces', 'PSA total'];
  function fuenteCatalogo(m) { return m.fuente + ' · revisado ' + D.fechaCorta(m.revision) + ' · registro sanitario: ' + m.registro; }
  function buscarCat(t, lab) {
    t = (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return S().catalogo.filter(function (m) {
      if (m.estado !== 'activo') return false;
      if (lab && m.laboratorio !== lab) return false;
      if (!t) return false;
      var h = [m.dci, m.marca, m.laboratorio].concat(m.sinonimos).join(' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      return t.split(/\s+/).every(function (w) { return h.indexOf(w) >= 0; });
    });
  }
  function filaCat(m) { return '<li><button type="button" data-a="cat-agregar" data-m="' + m.id + '"><b>' + esc(m.dci) + '</b><small>' + esc(m.forma) + ' · ' + esc(m.presentacion) + ' · ' + esc(m.marca) + ' · ' + esc(m.laboratorio) + '</small><span class="conc">' + esc(m.concentracion) + '</span></button></li>'; }
  function editorRecipe(d) {
    var k = d.contenido, u = X.usuario(), fav = (S().favoritos[u.id] || []).map(function (id) { return por('catalogo', id); }).filter(Boolean);
    var labs = S().catalogo.map(function (m) { return m.laboratorio; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    return '<div class="caja"><div class="caja-cab"><h2>Buscar medicamento</h2><span class="piloto pend">Catálogo de muestra</span></div><div class="caja-cuerpo">' +
      '<div style="display:grid;gap:10px;grid-template-columns:minmax(0,1fr)"><label class="buscar-grande" style="min-height:54px">' + ico('buscar') + '<input type="search" data-cat="t" placeholder="Genérico, marca o sinónimo" aria-label="Buscar en el catálogo" autocomplete="off" style="height:50px"></label>' +
      '<label class="campo"><span>Laboratorio (opcional)</span><select data-cat="lab"><option value="">Todos</option>' + labs.map(function (l) { return '<option>' + esc(l) + '</option>'; }).join('') + '</select></label></div>' +
      (fav.length ? '<div style="margin-top:12px"><span class="texto-2 chico">Tus favoritos</span><div class="chips" style="margin-top:6px">' + fav.map(function (m) { return '<button type="button" class="chip" data-a="cat-agregar" data-m="' + m.id + '">' + ico('estrella') + esc(m.dci + ' ' + m.concentracion) + '</button>'; }).join('') + '</div></div>' : '') +
      '<ul class="cat-res" id="cat-res"></ul>' +
      '<button type="button" class="btn fantasma chico" style="margin-top:10px" data-a="cat-manual">' + ico('lapiz') + 'Agregar entrada manual</button>' +
      '<p class="texto-2 chico" style="margin:10px 0 0">Datos de muestra identificados. El registro sanitario se mostrará cuando se verifique con una fuente revisada (por ejemplo, el INHRR).</p></div></div>' +
      '<div class="pila" id="renglones">' + k.items.map(function (it, i) {
        return '<div class="renglon"><div class="renglon-cab"><div><b>' + esc(it.dci) + ' ' + esc(it.concentracion) + '</b><small>' + esc([it.forma, it.presentacion, it.marca].filter(Boolean).join(' · ')) + (it.manual ? ' · <b>Entrada manual</b>' : '') + '</small>' + (it.fuente ? '<small>' + esc(it.fuente) + '</small>' : '') + '</div><button type="button" class="btn chico fantasma" data-a="item-quitar" data-i="' + i + '" aria-label="Quitar">' + ico('x') + '</button></div>' +
          '<div class="rejilla-form dos"><label class="campo"><span>Cantidad</span><input data-item="' + i + '" data-k="cantidad" value="' + esc(it.cantidad) + '" placeholder="1 caja"></label>' +
          '<label class="campo"><span>Favorito</span><button type="button" class="btn sec chico" data-a="cat-fav" data-m="' + (it.mid || '') + '"' + (it.mid ? '' : ' disabled') + '>' + ico('estrella') + ((S().favoritos[u.id] || []).indexOf(it.mid) >= 0 ? 'En favoritos' : 'Guardar') + '</button></label>' +
          '<label class="campo todo"><span>Indicaciones</span><textarea data-item="' + i + '" data-k="indicacion" placeholder="Dosis, frecuencia y duración. Lo completa y confirma el médico.">' + esc(it.indicacion) + '</textarea></label></div></div>';
      }).join('') + '</div>' +
      '<div class="caja caja-cuerpo"><label class="campo"><span>Nota al pie</span><input data-doc="nota" value="' + esc(k.nota || '') + '"></label></div>';
  }
  function editorOtro(d) {
    var k = d.contenido;
    if (d.tipo === 'orden-lab') return '<div class="caja"><div class="caja-cab"><h2>Exámenes</h2></div><div class="caja-cuerpo pila" style="gap:10px">' + EXAMENES.map(function (e) { return '<label class="check"><input type="checkbox" data-examen="' + esc(e) + '"' + (k.examenes.indexOf(e) >= 0 ? ' checked' : '') + '>' + esc(e) + '</label>'; }).join('') +
      '<label class="campo"><span>Otros exámenes</span><textarea data-doc="otros">' + esc(k.otros || '') + '</textarea></label><label class="campo"><span>Indicación clínica</span><input data-doc="indicacion" value="' + esc(k.indicacion || '') + '"></label></div></div>';
    if (d.tipo === 'orden-imagen') return '<div class="caja caja-cuerpo rejilla-form"><label class="campo"><span>Estudio</span><select data-doc="estudio">' + ['Radiografía', 'Ecografía', 'Tomografía', 'Resonancia magnética', 'Mamografía', 'Ecocardiograma'].map(function (e) { return '<option' + (k.estudio === e ? ' selected' : '') + '>' + e + '</option>'; }).join('') + '</select></label><label class="campo"><span>Región o tipo</span><input data-doc="region" value="' + esc(k.region || '') + '" placeholder="Tórax PA y lateral"></label><label class="campo"><span>Indicación clínica</span><input data-doc="indicacion" value="' + esc(k.indicacion || '') + '"></label></div>';
    return '<div class="caja caja-cuerpo rejilla-form">' + (d.tipo === 'referencia' ? '<label class="campo"><span>Referido a</span><input data-doc="destino" value="' + esc(k.destino || '') + '" placeholder="Cardiología"></label>' : '') + '<label class="campo"><span>Texto</span><textarea data-doc="texto" style="min-height:200px">' + esc(k.texto || '') + '</textarea><small>Puedes escribir texto largo: el PDF pagina solo.</small></label></div>';
  }
  ruta('m/documento/:id/editar', function (id) {
    return conPersonal('documentos', 'preparar', function () {
      var d = docPropio(id); if (!d) return X.noEncontrado();
      if (d.estado !== 'borrador' && d.estado !== 'revision') return { html: '', after: function () { location.replace('#/m/documento/' + d.id); } };
      var p = por('pacientes', d.paciente), med = X.esMedico();
      var html = '<a class="volver" href="#/m/documento/' + d.id + '">' + ico('atras') + 'Ver documento</a>' + X.cab(esc(X.TIPOS[d.tipo]) + ' · ' + esc(X.nombreP(p)), 'C.I. ' + esc(X.cedula(p)) + ' ya está puesta. Los cambios se guardan solos.', X.pilotoDoc(d)) +
        '<div class="cols"><div class="pila">' + (d.tipo === 'recipe' ? editorRecipe(d) : editorOtro(d)) +
        '<div class="caja caja-cuerpo" style="display:grid;gap:8px">' + (med ? '<button class="btn" data-a="doc-aprobar" data-id="' + d.id + '">' + ico('check') + 'Aprobar y dejar listo para imprimir</button>' : '<button class="btn" data-a="doc-revision" data-id="' + d.id + '">' + ico('enviar') + 'Enviar a revisión del médico</button><p class="texto-2 chico sin-margen">El médico revisa, aprueba y decide si se publica.</p>') +
        '<a class="btn sec" href="#/m/documento/' + d.id + '">Ver vista previa completa</a></div>' +
        X.transparencia('El borrador. Al aprobar: versión final con autor, fecha y folio.', 'Personal del consultorio.', med ? 'Solo si lo publicas. El récipe se imprime para firmar a mano.' : 'Solo si el médico lo aprueba y lo publica.').replace('class="transparencia"', 'class="transparencia" style="grid-template-columns:1fr"').replace(/border-left/g, 'border-top') +
        '</div><div><div style="position:sticky;top:calc(64px + var(--trial))"><p class="texto-2 chico" style="margin:0 0 8px">Vista previa</p><div id="vista-previa">' + V.hoja(d) + '</div></div></div></div>';
      return { titulo: 'Editar ' + X.TIPOS[d.tipo], html: html };
    });
  });
  function docEditando() { var m = location.hash.match(/#\/m\/documento\/([^/?]+)\/editar/); return m ? docPropio(m[1]) : null; }
  function refrescarVista(d) { var v = document.getElementById('vista-previa'); if (v) v.innerHTML = V.hoja(d); }
  var tDoc = null;
  function guardarDoc(d) { clearTimeout(tDoc); tDoc = setTimeout(function () { D.guardar(); }, 400); refrescarVista(d); }
  document.addEventListener('input', function (ev) {
    var el = ev.target, d = docEditando(); if (!d) return;
    if (el.dataset.cat) { var r = buscarCat(X.q('[data-cat="t"]').value, X.q('[data-cat="lab"]').value); document.getElementById('cat-res').innerHTML = r.map(filaCat).join('') || (X.q('[data-cat="t"]').value.trim() ? '<li style="padding:12px" class="texto-2">Sin resultados. Puedes agregar una entrada manual.</li>' : ''); return; }
    if (el.dataset.item) { d.contenido.items[Number(el.dataset.item)][el.dataset.k] = el.value; return guardarDoc(d); }
    if (el.dataset.doc) { d.contenido[el.dataset.doc] = el.value; return guardarDoc(d); }
  });
  document.addEventListener('change', function (ev) {
    var el = ev.target, d = docEditando(); if (!d) return;
    if (el.dataset.cat === 'lab') el.dispatchEvent(new Event('input', { bubbles: true }));
    if (el.dataset.examen) { var ex = d.contenido.examenes, i = ex.indexOf(el.dataset.examen); if (el.checked && i < 0) ex.push(el.dataset.examen); if (!el.checked && i >= 0) ex.splice(i, 1); guardarDoc(d); }
    if (el.dataset.doc && el.tagName === 'SELECT') { d.contenido[el.dataset.doc] = el.value; guardarDoc(d); }
  });
  ACC['cat-agregar'] = function (el) {
    var d = docEditando(), m = por('catalogo', el.dataset.m); if (!d || !m) return;
    d.contenido.items.push({ mid: m.id, dci: m.dci, concentracion: m.concentracion, forma: m.forma, presentacion: m.presentacion, marca: m.marca, laboratorio: m.laboratorio, fuente: fuenteCatalogo(m), cantidad: '1 caja', indicacion: '', manual: false });
    D.guardar(); X.render(); var ta = X.qa('[data-k="indicacion"]').pop(); if (ta) { ta.focus(); ta.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  };
  ACC['item-quitar'] = function (el) { var d = docEditando(); d.contenido.items.splice(Number(el.dataset.i), 1); D.guardar(); X.render(); };
  ACC['cat-fav'] = function (el) { var u = X.usuario(), f = S().favoritos[u.id] = S().favoritos[u.id] || [], i = f.indexOf(el.dataset.m); if (i >= 0) f.splice(i, 1); else f.push(el.dataset.m); D.guardar(); X.render(); };
  ACC['cat-manual'] = function () {
    var d = docEditando();
    X.dialogo({ titulo: 'Entrada manual', texto: 'Para un medicamento que no está en el catálogo. Queda identificado como entrada manual en el récipe.', cuerpo: '<label class="campo"><span>Principio activo (DCI)</span><input name="dci" required></label><div class="rejilla-form dos"><label class="campo"><span>Concentración</span><input name="concentracion" required placeholder="500 mg"></label><label class="campo"><span>Forma farmacéutica</span><input name="forma" placeholder="Tableta"></label></div><label class="campo"><span>Presentación</span><input name="presentacion" placeholder="Caja x 20"></label>', confirmar: 'Agregar', alAceptar: function (f) {
      d.contenido.items.push({ mid: null, dci: f.dci, concentracion: f.concentracion, forma: f.forma, presentacion: f.presentacion, marca: '', cantidad: '1', indicacion: '', manual: true, fuente: 'Entrada manual de ' + X.usuario().nombre }); D.guardar(); X.render(); } });
  };

  /* ---------- Cargar archivo ---------- */
  var LIMITE_MB = 10;
  ruta('m/cargar', function (qs) {
    return conPersonal('documentos', 'cargar', function () {
      var ps = pacientesCons().filter(function (p) { return !p.archivado; }), sel = qs.p && pac(qs.p) ? qs.p : (ps[0] || {}).id;
      var consultas = S().consultas.filter(function (c) { return c.paciente === sel; }).sort(function (a, b) { return b.fecha.localeCompare(a.fecha); });
      return { titulo: 'Cargar archivo', html: X.cab('Cargar archivo', 'Queda en almacenamiento privado y espera la revisión del médico.', null, ['m/documentos', 'Documentos']) +
        '<form data-form="cargar" class="pila" novalidate><div class="caja caja-cuerpo rejilla-form dos">' +
        '<label class="campo todo"><span>Archivo</span><input type="file" name="archivo" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" required><small>PDF, JPG o PNG. Máximo ' + LIMITE_MB + ' MB (límite configurable).</small></label>' +
        '<label class="campo"><span>Paciente</span><select name="paciente" data-cambio="cargar-paciente">' + ps.map(function (p) { return '<option value="' + p.id + '"' + (p.id === sel ? ' selected' : '') + '>' + esc(X.nombreP(p)) + ' · ' + esc(X.cedula(p)) + '</option>'; }).join('') + '</select></label>' +
        '<label class="campo"><span>Vincular a la visita</span><select name="consulta"><option value="">Sin visita</option>' + consultas.map(function (c, i) { return '<option value="' + c.id + '"' + (i === 0 ? ' selected' : '') + '>' + (c.tipo === 'primera' ? 'Primera consulta' : 'Control') + ' · ' + D.fechaCorta(c.fecha) + '</option>'; }).join('') + '</select><small>Un resultado tardío se vincula a la visita que lo pidió.</small></label>' +
        '<label class="campo"><span>Tipo</span><select name="clase"><option>Laboratorio</option><option>Informe radiológico</option><option>Imagen de referencia</option><option>Informe de otro especialista</option><option>Otro</option></select></label>' +
        '<label class="campo"><span>Fecha del examen</span><input type="date" name="fechaExamen" value="' + D.sumarDias(D.hoy(), -1) + '" required></label>' +
        '<label class="campo"><span>Origen</span><select name="procedencia"><option>Laboratorio externo</option><option>Traído por el paciente</option><option>Centro de imagen</option><option>Consultorio</option></select></label>' +
        '<label class="campo"><span>Título</span><input name="titulo" required value="Hematología completa"></label>' +
        '<div class="todo msg-cargar"></div></div>' +
        X.nota('', 'Las imágenes médicas DICOM se verán en una etapa posterior. Por ahora sube el <b>informe radiológico</b> en PDF y, si quieres, una <b>imagen de referencia</b> en JPG o PNG.') +
        X.transparencia('El archivo en almacenamiento privado y sus datos.', 'Personal del consultorio.', 'Solo cuando el médico confirme el destinatario y lo publique.') +
        '<div><button class="btn" type="submit">' + ico('subir') + 'Cargar para revisión</button></div></form>' };
    });
  });
  CAMBIOS['cargar-paciente'] = function (el) { X.ir('m/cargar?p=' + el.value); };
  FORMS['cargar'] = function (f, d) {
    var msg = X.q('.msg-cargar', f), file = f.archivo.files[0];
    function err(t) { msg.innerHTML = X.nota('anul', t); }
    if (!file) return err('Elige un archivo.');
    var ext = (file.name.split('.').pop() || '').toLowerCase(), okExt = ['pdf', 'jpg', 'jpeg', 'png'].indexOf(ext) >= 0, okTipo = ['application/pdf', 'image/jpeg', 'image/png'].indexOf(file.type) >= 0;
    if (!okExt || !okTipo) return err('Formato no permitido. Solo PDF, JPG o PNG.');
    if (file.size > LIMITE_MB * 1048576) return err('El archivo pesa ' + (file.size / 1048576).toFixed(1) + ' MB. El máximo es ' + LIMITE_MB + ' MB.');
    var p = pac(d.paciente); if (!p) return err('Paciente no válido.');
    var reader = new FileReader();
    reader.onload = function () {
      var b = new Uint8Array(reader.result), firma = ext === 'pdf' ? b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 : ext === 'png' ? b[0] === 0x89 && b[1] === 0x50 : b[0] === 0xff && b[1] === 0xd8;
      if (!firma) return err('El contenido del archivo no coincide con su extensión. Revísalo antes de subirlo.');
      var doc = { id: D.id('do'), consultorio: p.consultorio, paciente: p.id, consulta: d.consulta || null, tipo: 'resultado', titulo: d.titulo || d.clase, estado: 'revision', folio: null, autor: X.usuario().id, origen: X.esAsistente() ? 'asistente' : 'consultorio', creado: D.ahoraISO(), publicado: null, version: 1,
        archivo: { nombre: file.name, tipo: ext.toUpperCase(), tam: Math.max(1, Math.round(file.size / 1024)) + ' KB', clase: d.clase, fechaExamen: d.fechaExamen, procedencia: d.procedencia }, contenido: { texto: 'Cargado por ' + X.usuario().nombre + ' para revisión del médico.' }, historial: [] };
      hist(doc, 'Archivo cargado para revisión'); S().documentos.push(doc); audit('Cargó archivo para revisión', doc.titulo + ' · ' + X.nombreP(p)); D.guardar();
      X.avisar('Cargado. Espera la revisión del médico.'); X.ir('m/documento/' + doc.id);
    };
    reader.readAsArrayBuffer(file.slice(0, 8));
  };

  /* ---------- Agenda ---------- */
  ruta('m/agenda', function (qs) {
    return conPersonal('agenda', 'agenda', function () {
      var c = X.consultorio(), f = qs.f || D.hoy(), dias = [], d0 = D.hoy();
      for (var i = 0; i < 14; i++) dias.push(D.sumarDias(d0, i));
      var celdas = D.celdasDia(c.id, f), fer = D.feriado(f);
      var sinFicha = S().citas.filter(function (ci) { return ci.consultorio === c.id && ci.estado === 'confirmada' && !ci.pacienteId && ci.fecha >= d0 && ci.nombre.indexOf('Paciente de muestra') !== 0; });
      var lista = fer ? X.vacio('agenda', 'Feriado: ' + esc(fer.nombre), 'No hay atención. La página pública no ofrece turnos este día.') :
        !celdas.length ? X.vacio('agenda', 'Sin atención este día', 'Según tu horario, este día no hay consulta.') :
        '<ol class="franjas">' + celdas.map(function (x) {
          var cont;
          if (x.tipo === 'libre') cont = '<button type="button" class="libre-b" data-a="ag-reservar" data-f="' + f + '" data-h="' + x.hora + '"><span>Libre</span>' + ico('nueva') + '</button>';
          else if (x.tipo === 'bloqueo') cont = x.inicio ? '<div class="bloq-b">' + ico('bloquear') + esc(x.ref.motivo) + '<button class="btn chico fantasma" data-a="ag-desbloquear" data-id="' + x.ref.id + '">Quitar</button></div>' : '<div class="cont"></div>';
          else if (!x.inicio) cont = '<div class="cont"></div>';
          else { var ci = x.ref, p = ci.pacienteId && por('pacientes', ci.pacienteId); cont = '<button type="button" class="cita-b ' + ci.origen + ' ' + (ci.estado !== 'confirmada' ? ci.estado : '') + '" data-a="ag-cita" data-id="' + ci.id + '"><b>' + esc(p ? X.nombreP(p) : ci.nombre) + '</b><small>' + esc(D.servicio(c.id, ci.servicio).nombre) + ' · ' + ci.min + ' min · ' + (ci.origen === 'web' ? 'web' : 'manual') + '</small>' + (ci.estado === 'atendida' ? '<span class="piloto libre">Atendida</span>' : ci.estado === 'inasistencia' ? '<span class="piloto anul">Inasistencia</span>' : p ? '' : '<span class="piloto pend">Sin ficha</span>') + '</button>'; }
          return '<li class="franja' + (x.pausaAntes ? ' pausa' : '') + '"><time>' + D.hora12(x.hora).replace(' a. m.', ' am').replace(' p. m.', ' pm') + '</time><div class="contenido">' + cont + '</div></li>';
        }).join('') + '</ol>';
      var A = S().agenda;
      return { titulo: 'Agenda', html: X.cab('Agenda', 'Un cupo por franja · hora de Caracas. Las reservas web y manuales comparten el mismo calendario.', '<button class="btn sec" data-a="ag-bloquear" data-f="' + f + '">' + ico('bloquear') + 'Bloquear franja</button><button class="btn sec" data-a="ag-config">' + ico('lapiz') + 'Horario</button>') +
        X.nota('', 'Las reservas que hacen los visitantes en la página pública se guardan en la agenda en línea (Supabase). Esta agenda del personal usa datos de demostración hasta que existan las cuentas del equipo (Etapa 1).') + '<div style="height:14px"></div>' + (sinFicha.length ? '<div style="margin-bottom:14px">' + X.nota('pend', '<b>' + sinFicha.length + ' cita' + (sinFicha.length > 1 ? 's' : '') + ' de la página pública sin ficha.</b> Vincúlalas a una ficha existente o registra al paciente cuando llegue.') + '</div>' : '') +
        '<div class="dias" role="group" aria-label="Días">' + dias.map(function (x) {
          var n = D.disponibles(c.id, x, 'control', { personal: true }).length, fe = D.feriado(x);
          return '<a class="dia-btn" href="#/m/agenda?f=' + x + '" aria-pressed="' + (x === f) + '"><small>' + D.DIAS_C[D.diaSemana(x)] + '</small><b>' + Number(x.slice(8)) + '</b><span class="' + (n ? '' : 'no') + '">' + (fe ? 'Feriado' : n ? n + ' libres' : 'Lleno') + '</span></a>'; }).join('') + '</div>' +
        '<div class="caja" style="margin-top:8px"><div class="caja-cab"><h2 class="cap">' + D.fechaLarga(f) + '</h2><a class="btn chico sec" href="#/p/' + c.slug + '" target="_blank" rel="noopener">Ver como visitante</a></div>' + lista + '</div>' +
        '<p class="texto-2 chico" style="margin-top:14px">Servicios: ' + A.servicios.map(function (s) { return esc(s.nombre) + ' ' + s.min + ' min'; }).join(' · ') + '. Reserva con al menos ' + (A.anticipacionMin / 60) + ' h de anticipación. Cancelación hasta ' + A.plazoCancelacionH + ' h antes.</p>' };
    });
  });
  ACC['ag-reservar'] = function (el) {
    var c = X.consultorio(), ps = pacientesCons().filter(function (p) { return !p.archivado; });
    X.dialogo({ titulo: 'Reserva manual', texto: D.fechaLarga(el.dataset.f) + ' · ' + D.hora12(el.dataset.h), cuerpo: '<label class="campo"><span>Servicio</span><select name="servicio">' + S().agenda.servicios.map(function (s) { return '<option value="' + s.id + '">' + esc(s.nombre) + ' · ' + s.min + ' min</option>'; }).join('') + '</select></label>' +
      '<label class="campo"><span>Paciente con ficha</span><select name="paciente"><option value="">Paciente nuevo, sin ficha</option>' + ps.map(function (p) { return '<option value="' + p.id + '">' + esc(X.nombreP(p)) + '</option>'; }).join('') + '</select></label>' +
      '<label class="campo"><span>Nombre (si no tiene ficha)</span><input name="nombre"></label><label class="campo"><span>Teléfono o correo</span><input name="contacto"></label>',
      confirmar: 'Reservar', alAceptar: function (f) {
        var p = f.paciente && pac(f.paciente); if (!p && !f.nombre) { X.avisar('Elige un paciente o escribe un nombre'); return false; }
        var r = D.reservar({ consultorio: c.id, fecha: el.dataset.f, hora: el.dataset.h, servicio: f.servicio, nombre: p ? X.nombreP(p) : f.nombre, contacto: p ? (p.telefono || p.correo) : f.contacto, pacienteId: p ? p.id : null, origen: 'manual', actor: X.actor() });
        if (!r.ok) { X.avisar('Esa franja ya no alcanza para este servicio. ' + (r.alternativas[0] ? 'Próxima libre: ' + D.fechaCorta(r.alternativas[0].fecha) + ' ' + D.hora12(r.alternativas[0].hora) : '')); X.render(); return; }
        X.avisar('Cita reservada'); X.render(); } });
  };
  ACC['ag-cita'] = function (el) {
    var ci = S().citas.filter(function (x) { return x.id === el.dataset.id; })[0], c = X.consultorio(), p = ci.pacienteId && por('pacientes', ci.pacienteId);
    var ps = pacientesCons().filter(function (x) { return !x.archivado; });
    var cuerpo = '<div class="placa" style="padding:14px 16px"><span class="grabado" style="display:block;font-size:15px">' + esc(p ? X.nombreP(p) : ci.nombre) + '</span><span style="color:#3f5265;font-size:14px">' + esc(D.servicio(c.id, ci.servicio).nombre) + ' · ' + D.hora12(ci.hora) + ' · ' + (ci.origen === 'web' ? 'reservada en la web' : 'reserva manual') + '</span><br><span style="color:#3f5265;font-size:14px">Contacto: ' + esc(ci.contacto) + '</span></div>' +
      (ci.estado === 'confirmada' && !p ? '<label class="campo"><span>Vincular a una ficha</span><select name="vincular"><option value="">Sin vincular</option>' + ps.map(function (x) { return '<option value="' + x.id + '">' + esc(X.nombreP(x)) + ' · ' + esc(X.cedula(x)) + '</option>'; }).join('') + '</select><small>¿No tiene ficha? <a href="#/m/pacientes/nuevo">Regístralo</a> y vuelve.</small></label>' : '') +
      (ci.estado === 'confirmada' ? '<label class="campo"><span>Marcar</span><select name="marcar"><option value="">Sin cambios</option><option value="atendida">Atendida</option><option value="inasistencia">Inasistencia</option><option value="cancelar">Cancelar cita</option></select></label>' : '<p>Estado: <b>' + esc(ci.estado) + '</b></p>') +
      (ci.token && ci.estado === 'confirmada' ? '<a class="btn sec" href="#/gestion/' + ci.token + '">Reprogramar</a>' : '') +
      '<details><summary style="cursor:pointer;font-weight:600">Historial</summary><ul style="padding-left:18px;font-size:14px">' + ci.historial.map(function (h) { return '<li>' + esc(h.texto) + ' · ' + D.fechaHoraISO(h.fecha) + '</li>'; }).join('') + '</ul></details>';
    X.dialogo({ titulo: 'Cita', cuerpo: cuerpo, confirmar: 'Guardar', alAceptar: function (f) {
      if (f.vincular) { var px = pac(f.vincular); ci.pacienteId = px.id; ci.historial.push({ fecha: D.ahoraISO(), texto: 'Vinculada a la ficha de ' + X.nombreP(px) + ' por ' + X.actor() }); audit('Vinculó cita a ficha', X.nombreP(px)); }
      if (f.marcar === 'cancelar') D.cancelar(ci.id, X.actor(), true);
      else if (f.marcar) { ci.estado = f.marcar; ci.historial.push({ fecha: D.ahoraISO(), texto: 'Marcada como ' + f.marcar + ' por ' + X.actor() }); audit('Marcó cita como ' + f.marcar, D.fechaCorta(ci.fecha) + ' ' + D.hora12(ci.hora)); }
      D.guardar(); X.render(); } });
  };
  ACC['ag-bloquear'] = function (el) {
    var c = X.consultorio();
    X.dialogo({ titulo: 'Bloquear franja', texto: 'Ausencias, reuniones o pausas. Desaparece de la disponibilidad pública.', cuerpo: '<label class="campo"><span>Fecha</span><input type="date" name="fecha" required value="' + el.dataset.f + '"></label><div class="rejilla-form dos"><label class="campo"><span>Desde</span><input type="time" name="desde" required value="10:00" step="1200"></label><label class="campo"><span>Hasta</span><input type="time" name="hasta" required value="11:00" step="1200"></label></div><label class="campo"><span>Motivo (solo personal)</span><input name="motivo" required value="Ausencia"></label>',
      confirmar: 'Bloquear', alAceptar: function (f) {
        if (f.hasta <= f.desde) { X.avisar('La hora final debe ser posterior'); return false; }
        var choca = S().citas.filter(function (ci) { return ci.consultorio === c.id && ci.fecha === f.fecha && ci.estado === 'confirmada' && D.aMin(ci.hora) < D.aMin(f.hasta) && D.aMin(ci.hora) + ci.min > D.aMin(f.desde); });
        if (choca.length) { X.avisar('Hay ' + choca.length + ' cita(s) en esa franja. Reprográmalas o cancélalas primero.'); return false; }
        S().bloqueos.push({ id: D.id('bl'), consultorio: c.id, fecha: f.fecha, desde: f.desde, hasta: f.hasta, motivo: f.motivo }); audit('Bloqueó franja', D.fechaCorta(f.fecha) + ' ' + f.desde + '–' + f.hasta); D.guardar(); X.avisar('Franja bloqueada'); X.ir('m/agenda?f=' + f.fecha); } });
  };
  ACC['ag-desbloquear'] = function (el) { S().bloqueos = S().bloqueos.filter(function (b) { return b.id !== el.dataset.id; }); audit('Quitó bloqueo', 'Agenda'); D.guardar(); X.avisar('Bloqueo quitado. El horario vuelve a estar disponible.'); X.render(); };
  ACC['ag-config'] = function () {
    var A = S().agenda;
    X.dialogo({ titulo: 'Horario y reglas', texto: 'Días de atención: lunes a jueves 8:00–12:00 y 14:00–17:00; viernes 8:00–12:00. Pausa de mediodía. Feriados: 24, 25 y 31 de diciembre y 1 de enero.', cuerpo: A.servicios.map(function (s) { return '<label class="campo"><span>Duración · ' + esc(s.nombre) + ' (min)</span><select name="s-' + s.id + '">' + [20, 40, 60].map(function (m) { return '<option' + (m === s.min ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></label>'; }).join('') +
      '<label class="campo"><span>Plazo para cancelar (horas antes)</span><input type="number" min="0" max="72" name="plazo" value="' + A.plazoCancelacionH + '"></label><label class="campo"><span>Anticipación mínima para reservar (horas)</span><input type="number" min="0" max="48" name="antic" value="' + A.anticipacionMin / 60 + '"></label>',
      confirmar: 'Guardar', alAceptar: function (f) { A.servicios.forEach(function (s) { s.min = Number(f['s-' + s.id]); }); A.plazoCancelacionH = Number(f.plazo); A.anticipacionMin = Number(f.antic) * 60; audit('Cambió reglas de agenda', 'Duraciones y plazos'); D.guardar(); X.avisar('Horario actualizado'); X.render(); } });
  };

  /* ---------- Página pública (edición) ---------- */
  var CAMPOS_PUB = [['nombre', 'Nombre profesional'], ['especialidad', 'Especialidad'], ['logo', 'Logo o iniciales'], ['credenciales', 'Números de M.P.P.S. y colegio'], ['descripcion', 'Descripción'], ['servicios', 'Servicios y duración'], ['ubicacion', 'Ubicación'], ['telefono', 'Teléfono del consultorio'], ['correo', 'Correo del consultorio']];
  ruta('m/pagina', function () {
    return conPersonal('pagina', 'pagina', function () {
      var c = X.consultorio(), pg = S().pagina[c.id], ver = c.verificacion === 'verificado';
      var vista = '<div style="border:10px solid var(--tinta);border-radius:28px;max-width:360px;margin:0 auto;background:var(--muro);overflow:hidden;box-shadow:var(--sombra-2)"><div style="padding:14px;max-height:560px;overflow:auto">' + X.placaPublica(c, pg.campos).replace('<h1 tabindex="-1"', '<p role="heading" aria-level="2"').replace('</h1>', '</p>') + '<div class="caja caja-cuerpo" style="margin-top:12px">' + X.bloquePublico(c, pg.campos) + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px"><span class="btn sec chico">Entrar al portal</span><span class="btn chico">Agendar cita</span></div></div></div>';
      return { titulo: 'Página pública', html: X.cab('Página pública', 'Elige qué se muestra. La vista previa es lo que verá un visitante.', (pg.publicada ? '<span class="piloto libre">Publicada</span>' : '<span class="piloto">Oculta</span>')) +
        '<div class="cols"><div class="pila"><form class="caja" data-form="pagina">' + CAMPOS_PUB.map(function (x) { return X.interruptor(x[0], x[1], null, pg.campos[x[0]]); }).join('') +
        '<div class="caja-cuerpo" style="border-top:1px solid var(--linea-2)"><label class="campo"><span>Descripción</span><textarea name="descripcion_txt" maxlength="400">' + esc(c.descripcion) + '</textarea><small>Sin datos de pacientes.</small></label></div>' +
        '<div class="caja-cuerpo" style="border-top:1px solid var(--linea-2);display:flex;gap:8px;flex-wrap:wrap"><button class="btn sec" type="submit">Guardar campos</button>' +
        (pg.publicada ? '<button class="btn peligro" type="button" data-a="pagina-ocultar">' + ico('oculto') + 'Ocultar página</button>' : '<button class="btn libre" type="button" data-a="pagina-publicar"' + (ver ? '' : ' disabled') + '>' + ico('globo') + 'Publicar</button>') + '</div></form>' +
        (ver ? '' : X.nota('pend', 'Podrás publicar cuando soporte verifique tus credenciales. En la demo puedes aprobarte entrando como <b>Soporte Altair</b>.')) +
        '<div class="caja caja-cuerpo"><b style="display:block;margin-bottom:6px">Dirección de tu página</b><a class="num" href="#/p/' + c.slug + '">altairhealth.dgp-link.com/demo/#/p/' + esc(c.slug) + '</a><p class="texto-2 chico" style="margin:6px 0 0">En producción: una URL propia, por ejemplo tumarca.com/medicos/' + esc(c.slug) + '.</p></div>' +
        X.nota('', '<b>Nunca se publica:</b> expedientes, cédulas, citas de otras personas, credenciales de acceso ni la firma o el sello cargados.') +
        '</div><div><p class="texto-2 chico" style="margin:0 0 8px;text-align:center">Vista previa en teléfono</p>' + vista + '</div></div>' };
    });
  });
  FORMS['pagina'] = function (f, d) {
    var c = X.consultorio(), pg = S().pagina[c.id];
    CAMPOS_PUB.forEach(function (x) { pg.campos[x[0]] = !!f[x[0]].checked; });
    c.descripcion = d.descripcion_txt || ''; audit('Cambió campos de la página pública', CAMPOS_PUB.filter(function (x) { return pg.campos[x[0]]; }).map(function (x) { return x[1]; }).join(', ')); D.guardar(); X.avisar('Campos guardados'); X.render();
  };
  document.addEventListener('change', function (ev) { var f = ev.target.form; if (f && f.dataset.form === 'pagina' && ev.target.type === 'checkbox') FORMS['pagina'](f, X.datosForm(f)); });
  ACC['pagina-publicar'] = function () { var c = X.consultorio(); if (c.verificacion !== 'verificado') return X.avisar('Verificación pendiente'); S().pagina[c.id].publicada = true; audit('Publicó la página pública', c.slug); D.guardar(); X.avisar('Página publicada'); X.render(); };
  ACC['pagina-ocultar'] = function () { var c = X.consultorio(); S().pagina[c.id].publicada = false; audit('Ocultó la página pública', c.slug); D.guardar(); X.avisar('Página oculta'); X.render(); };

  /* ---------- Equipo ---------- */
  var PERMISOS = [['agenda', 'Agenda', 'Ver y editar el calendario y las reservas', 'admin'], ['pacientes', 'Pacientes', 'Alta y corrección de datos de identificación y contacto', 'admin'], ['cargar', 'Cargar archivos', 'Subir resultados para revisión', 'admin'], ['preparar', 'Preparar borradores', 'Récipes, órdenes e informes para que el médico apruebe', 'admin'], ['clinico', 'Leer historia clínica', 'Antecedentes y contenido de las consultas', 'clin']];
  ruta('m/equipo', function () {
    return conPersonal('equipo', 'equipo', function () {
      var c = X.consultorio(), miembros = S().usuarios.filter(function (u) { return u.consultorio === c.id; }), invs = S().invitaciones.filter(function (i) { return i.consultorio === c.id && i.tipo === 'asistente'; });
      var sus = S().suscripciones.filter(function (s) { return s.consultorio === c.id; })[0], asis = miembros.filter(function (u) { return u.rol === 'asistente' && u.activo; }).length;
      return { titulo: 'Equipo', html: X.cab('Equipo', 'Cada persona entra con su propia cuenta. Los cambios de permisos aplican de inmediato, también en sesiones abiertas.', '<button class="btn" data-a="invitar-asistente"' + (sus && asis >= sus.asistentes ? ' disabled' : '') + '>' + ico('enviar') + 'Invitar asistente</button>') +
        (sus ? '<p class="texto-2 chico" style="margin:-10px 0 16px">Tu plan incluye ' + sus.asistentes + ' asistentes · en uso: ' + asis + '.</p>' : '') +
        '<div class="pila">' + miembros.map(function (u) {
          var cab = '<div class="caja-cab"><div><h2>' + esc(u.nombre) + '</h2><span class="texto-2 chico">' + esc(u.correo) + ' · ' + (u.rol === 'medico' ? 'Médico' : 'Asistente') + ' · dos pasos ' + (u.dosPasos ? 'activos' : 'pendientes') + '</span></div>' + (u.activo ? '<span class="piloto libre">Activo</span>' : '<span class="piloto anul">Sin acceso</span>') + '</div>';
          if (u.rol === 'medico') return '<div class="caja">' + cab + '<div class="caja-cuerpo texto-2 chico">Todos los permisos. Solo el médico aprueba, publica, anula, edita la página y gestiona el equipo y el plan.</div></div>';
          return '<form class="caja" data-form="permisos" data-id="' + u.id + '">' + cab + '<div class="caja-cuerpo" style="padding-bottom:0"><b class="chico" style="text-transform:uppercase;letter-spacing:.06em;color:var(--tx3)">Permisos administrativos</b></div>' +
            PERMISOS.filter(function (x) { return x[3] === 'admin'; }).map(function (x) { return X.interruptor(x[0], x[1], x[2], u.permisos[x[0]], !u.activo); }).join('') +
            '<div class="caja-cuerpo" style="padding-bottom:0;border-top:1px solid var(--linea-2)"><b class="chico" style="text-transform:uppercase;letter-spacing:.06em;color:var(--tx3)">Permisos clínicos</b></div>' +
            PERMISOS.filter(function (x) { return x[3] === 'clin'; }).map(function (x) { return X.interruptor(x[0], x[1], x[2], u.permisos[x[0]], !u.activo); }).join('') +
            '<div class="caja-cuerpo" style="border-top:1px solid var(--linea-2);display:flex;gap:8px;flex-wrap:wrap">' + (u.activo ? '<button class="btn sec chico" type="button" data-a="cerrar-sesiones" data-id="' + u.id + '">Cerrar sesiones abiertas</button><button class="btn peligro chico" type="button" data-a="revocar-miembro" data-id="' + u.id + '">Revocar acceso</button>' : '<button class="btn sec chico" type="button" data-a="reactivar-miembro" data-id="' + u.id + '">Restaurar acceso</button>') + '</div></form>';
        }).join('') +
        '<div class="caja"><div class="caja-cab"><h2>Invitaciones</h2></div>' + (invs.length ? '<ul class="lista">' + invs.map(function (i) {
          var est = i.usada ? ['Usada', 'info'] : new Date(i.vence) < new Date() ? ['Vencida', 'anul'] : ['Pendiente', 'pend'];
          return '<li class="item apila"><span class="t">' + esc(i.para) + '</span><span class="s">Vence ' + D.fechaHoraISO(i.vence) + ' · un solo uso</span><span class="d"><span class="piloto ' + est[1] + '">' + est[0] + '</span><a class="btn chico sec" href="#/invitacion/' + i.token + '">Abrir enlace</a></span></li>'; }).join('') + '</ul>' : X.vacio('enviar', 'Sin invitaciones', 'Invita a tu asistente con su correo.')) + '</div>' +
        X.nota('', '<b>Prueba de la Etapa 1:</b> quita «Cargar archivos» a Carla, cambia a su perfil en la barra superior e intenta cargar un resultado. La sesión abierta ya no puede hacerlo.') + '</div>' };
    });
  });
  FORMS['permisos'] = function () {};
  document.addEventListener('change', function (ev) {
    var f = ev.target.form; if (!f || f.dataset.form !== 'permisos' || !X.esMedico()) return;
    var u = por('usuarios', f.dataset.id); if (!X.propio(u)) return;
    var antes = JSON.stringify(u.permisos);
    PERMISOS.forEach(function (x) { u.permisos[x[0]] = !!f[x[0]].checked; });
    var nombre = PERMISOS.filter(function (x) { return x[0] === ev.target.name; })[0][1];
    audit((ev.target.checked ? 'Otorgó permiso' : 'Retiró permiso') + ' · ' + nombre, u.nombre);
    if (antes !== JSON.stringify(u.permisos)) { D.guardar(); X.avisar((ev.target.checked ? 'Permiso otorgado: ' : 'Permiso retirado: ') + nombre); }
  });
  ACC['invitar-asistente'] = function () {
    var c = X.consultorio();
    X.dialogo({ titulo: 'Invitar asistente', texto: 'Le llega un enlace de un solo uso que vence en 48 horas. Al entrar configura su contraseña y el segundo paso.', cuerpo: '<label class="campo"><span>Correo de la asistente</span><input type="email" name="correo" required value="nueva.asistente@ejemplo.test"></label><label class="campo"><span>Nombre</span><input name="nombre" value="Rosa Villalobos"></label>' + X.simulado('No se envía ningún correo.'), confirmar: 'Crear invitación', alAceptar: function (f) {
      var inv = { id: D.id('in'), tipo: 'asistente', token: 'INV-' + Math.random().toString(36).slice(2, 8).toUpperCase(), consultorio: c.id, para: f.correo, nombre: f.nombre, vence: new Date(Date.now() + 48 * 3600e3).toISOString(), usada: false, permisos: { agenda: true, pacientes: true, cargar: true, preparar: true, clinico: false } };
      S().invitaciones.push(inv); audit('Invitó asistente', f.correo); D.guardar(); X.avisar('Invitación creada'); X.render(); } });
  };
  ACC['cerrar-sesiones'] = function (el) { var u = por('usuarios', el.dataset.id); audit('Cerró sesiones abiertas', u.nombre); D.guardar(); X.avisar('Sesiones de ' + u.nombre + ' cerradas. Deberá entrar de nuevo.'); };
  ACC['revocar-miembro'] = function (el) {
    var u = por('usuarios', el.dataset.id);
    X.dialogo({ titulo: 'Revocar acceso de ' + esc(u.nombre), texto: 'No podrá entrar y sus sesiones abiertas dejan de funcionar. Lo que hizo queda en la bitácora.', confirmar: 'Revocar', peligro: true, alAceptar: function () { u.activo = false; audit('Revocó acceso', u.nombre); D.guardar(); X.avisar('Acceso revocado'); X.render(); } });
  };
  ACC['reactivar-miembro'] = function (el) { var u = por('usuarios', el.dataset.id); u.activo = true; audit('Restauró acceso', u.nombre); D.guardar(); X.render(); };

  /* ---------- Plan y pagos (entorno de prueba) ---------- */
  function procesarEvento(sus, ev) {
    if (S().eventosPago.some(function (e) { return e.id === ev.id; })) { sus.historial.push({ fecha: D.ahoraISO(), evento: 'repetido', detalle: 'Evento ' + ev.id + ' recibido otra vez. Ignorado: no se duplicó.' }); return false; }
    S().eventosPago.push({ id: ev.id, tipo: ev.tipo, fecha: D.ahoraISO(), consultorio: sus.consultorio });
    if (ev.tipo === 'renovacion') { sus.estado = 'activa'; sus.renueva = D.sumarDias(sus.renueva > D.hoy() ? sus.renueva : D.hoy(), 30); sus.historial.push({ fecha: D.ahoraISO(), evento: 'renovacion', detalle: 'Renovación registrada (' + ev.id + '). Próxima: ' + D.fechaCorta(sus.renueva) }); }
    if (ev.tipo === 'cobro_fallido') { sus.estado = 'gracia'; sus.graciaHasta = D.sumarDias(D.hoy(), 7); sus.historial.push({ fecha: D.ahoraISO(), evento: 'cobro_fallido', detalle: 'Cobro fallido (' + ev.id + '). Período de gracia hasta ' + D.fechaCorta(sus.graciaHasta) }); }
    return true;
  }
  ruta('m/facturacion', function () {
    return conPersonal('facturacion', 'facturacion', function () {
      var c = X.consultorio(), sus = S().suscripciones.filter(function (s) { return s.consultorio === c.id; })[0];
      var est = { activa: ['Activa', 'libre'], gracia: ['Período de gracia', 'pend'], cancelada: ['Cancelada', 'anul'] }[sus.estado];
      var docs = docsCons().length;
      return { titulo: 'Plan y pagos', html: X.cab('Plan y pagos', null, '<span class="piloto ' + est[1] + '">' + est[0] + '</span>') +
        X.nota('libre', '<b>Entorno de prueba.</b> Ningún botón de esta pantalla cobra dinero. El proveedor de pagos y los comprobantes se confirman antes del piloto.') +
        '<div class="cols" style="margin-top:16px"><div class="pila"><div class="placa" style="padding:18px"><span class="grabado" style="font-size:18px;display:block">' + esc(sus.plan) + '</span><span style="color:#3f5265">' + (sus.precio ? esc(sus.moneda + ' ' + sus.precio) + ' al mes' : 'Precio por definir') + (sus.instalacion ? ' · instalación ' + esc(sus.moneda + ' ' + sus.instalacion) + ' (pago único)' : '') + ' · ' + sus.asistentes + ' asistentes · ' + sus.almacenamientoGB + ' GB</span><br><span class="num" style="color:#3f5265">' + (sus.estado === 'cancelada' ? 'Acceso hasta ' + D.fechaCorta(sus.renueva) : sus.estado === 'gracia' ? 'Gracia hasta ' + D.fechaCorta(sus.graciaHasta || sus.renueva) : 'Renueva el ' + D.fechaCorta(sus.renueva)) + '</span></div>' +
        '<div class="caja"><div class="caja-cab"><h2>Uso</h2></div><ul class="lista"><li class="item"><span class="t">Documentos y archivos</span><span class="s num">' + docs + ' registros · ' + (docs * 0.18).toFixed(1).replace('.', ',') + ' MB de ' + sus.almacenamientoGB + ' GB</span></li></ul></div>' +
        '<div class="caja"><div class="caja-cab"><h2>Simular eventos del proveedor</h2></div><div class="caja-cuerpo" style="display:grid;gap:8px">' +
        '<button class="btn sec" data-a="pago" data-t="renovacion">Recibir renovación</button><button class="btn sec" data-a="pago" data-t="cobro_fallido">Recibir cobro fallido</button><button class="btn sec" data-a="pago" data-t="repetir">Recibir otra vez el último evento</button>' +
        (sus.estado === 'cancelada' ? '<button class="btn libre" data-a="pago" data-t="reactivar">Reactivar</button>' : '<button class="btn peligro" data-a="pago" data-t="cancelar">Cancelar suscripción</button>') + '</div></div></div>' +
        '<div class="pila"><div class="caja"><div class="caja-cab"><h2>Historial</h2></div><ul class="lista">' + sus.historial.slice().reverse().map(function (h) { return '<li class="item"><span class="t" style="font-weight:500;font-size:14.5px">' + esc(h.detalle) + '</span><span class="s">' + D.fechaHoraISO(h.fecha) + '</span></li>'; }).join('') + '</ul></div>' +
        '<div class="caja caja-cuerpo"><b style="display:block">Exportación y continuidad</b><p class="texto-2 chico" style="margin:6px 0 12px">Si cancelas, conservas el acceso hasta el fin del período y puedes descargar tus fichas, consultas y documentos. La política final de conservación se acuerda con asesoría local.</p><button class="btn sec" data-a="exportar">' + ico('descargar') + 'Solicitar exportación</button></div></div></div>' };
    });
  });
  ACC['pago'] = function (el) {
    var c = X.consultorio(), sus = S().suscripciones.filter(function (s) { return s.consultorio === c.id; })[0], t = el.dataset.t;
    if (t === 'repetir') { var ult = S().eventosPago.filter(function (e) { return e.consultorio === c.id; }).slice(-1)[0]; if (!ult) return X.avisar('Primero simula un evento'); procesarEvento(sus, { id: ult.id, tipo: ult.tipo }); X.avisar('Evento repetido ignorado. El estado no cambió.'); }
    else if (t === 'cancelar') { return X.dialogo({ titulo: 'Cancelar suscripción', texto: 'Conservas el acceso hasta el ' + D.fechaCorta(sus.renueva) + '. Después la cuenta queda en solo lectura para exportar.', confirmar: 'Cancelar suscripción', peligro: true, alAceptar: function () { sus.estado = 'cancelada'; sus.historial.push({ fecha: D.ahoraISO(), evento: 'cancelacion', detalle: 'Cancelación solicitada por ' + X.actor() }); audit('Canceló la suscripción', sus.plan); D.guardar(); X.render(); } }); }
    else if (t === 'reactivar') { sus.estado = 'activa'; sus.historial.push({ fecha: D.ahoraISO(), evento: 'reactivacion', detalle: 'Reactivada por ' + X.actor() }); audit('Reactivó la suscripción', sus.plan); }
    else { procesarEvento(sus, { id: 'evt_' + Math.random().toString(36).slice(2, 9), tipo: t }); X.avisar(t === 'renovacion' ? 'Renovación registrada' : 'Cobro fallido: período de gracia de 7 días'); }
    D.guardar(); X.render();
  };
  ACC['exportar'] = function () { X.dialogo({ titulo: 'Solicitar exportación', texto: 'Prepararíamos un archivo con tus fichas, consultas y documentos en PDF, y te avisaríamos cuando esté listo para descargar con tu cuenta.', cuerpo: X.simulado('En la demo no se genera el archivo.'), confirmar: 'Solicitar', alAceptar: function () { audit('Solicitó exportación de datos', 'Consultorio completo'); D.guardar(); X.avisar('Solicitud registrada'); } }); };

  /* ---------- Bitácora ---------- */
  ruta('m/auditoria', function () {
    return conPersonal('auditoria', 'auditoria', function () {
      var c = X.consultorio(), ev = S().auditoria.filter(function (a) { return a.consultorio === c.id; });
      return { titulo: 'Bitácora', html: X.cab('Bitácora', 'Quién hizo qué, sobre qué registro y cuándo. No se puede editar.') + '<div class="caja" style="overflow:auto"><table class="tabla apilable"><thead><tr><th>Cuándo</th><th>Quién</th><th>Acción</th><th>Registro</th></tr></thead><tbody>' +
        ev.map(function (a) { return '<tr><td class="num" data-l="Cuándo">' + D.fechaHoraISO(a.fecha) + '</td><td data-l="Quién">' + esc(a.actor) + '</td><td data-l="Acción">' + esc(a.accion) + '</td><td data-l="Registro">' + esc(a.recurso) + '</td></tr>'; }).join('') + '</tbody></table></div>' };
    });
  });

  /* ---------- Administración de plataforma ---------- */
  function conAdmin(seccion, fn) {
    var u = X.usuario();
    if (!u || u.rol !== 'admin') return { titulo: 'Sin permiso', html: '<main class="publica" id="contenido">' + X.sinPermiso('El panel de administración es solo para el equipo de Altair.') + '</main>' };
    var links = [['admin', 'escudo', 'Verificación'], ['admin/planes', 'tarjeta', 'Planes'], ['admin/soporte', 'equipo', 'Soporte']];
    var lat = '<aside class="lateral"><a class="marca" href="#/admin">' + X.logo(true) + '</a><div class="placa cons-placa"><span class="grabado">Administración</span><small>Equipo de plataforma</small></div><nav>' + links.map(function (l) { return '<a href="#/' + l[0] + '"' + (seccion === l[0] ? ' aria-current="page"' : '') + '>' + ico(l[1]) + l[2] + '</a>'; }).join('') + '</nav><div class="usuario"><b>' + esc(u.nombre) + '</b><span>Administrador</span><div style="margin-top:10px"><button class="btn chico fantasma" style="color:var(--tinta-tx2);padding:0" data-a="salir">' + ico('salir') + 'Cerrar sesión</button></div></div></aside>';
    var inf = '<nav class="nav-inf n3">' + links.map(function (l) { return '<a href="#/' + l[0] + '"' + (seccion === l[0] ? ' aria-current="page"' : '') + '>' + ico(l[1]) + l[2] + '</a>'; }).join('') + '</nav>';
    var out = fn();
    return { titulo: out.titulo, html: '<div class="shell">' + lat + '<main class="principal" id="contenido"><div class="principal-in">' + out.html + '</div></main>' + inf + '</div>' };
  }
  ruta('admin', function () {
    return conAdmin('admin', function () {
      var cs = S().consultorios;
      return { titulo: 'Verificación', html: X.cab('Verificación de médicos', 'Revisión manual de credenciales antes de publicar.') + '<div class="caja"><ul class="lista">' + cs.map(function (c) {
        var e = { verificado: ['Verificado', 'libre'], pendiente: ['Pendiente', 'pend'], rechazado: ['Rechazado', 'anul'] }[c.verificacion];
        return '<li class="item apila"><span class="t">' + esc(c.profesional) + ' · ' + esc(c.especialidad) + '</span><span class="s">' + esc(c.credenciales) + ' · ' + esc(c.nombre) + (c.notaVerif ? ' · Nota: ' + esc(c.notaVerif) : '') + '</span><span class="d"><span class="piloto ' + e[1] + '">' + e[0] + '</span>' + (c.verificacion === 'pendiente' ? '<button class="btn chico libre" data-a="verif" data-id="' + c.id + '" data-v="verificado">Aprobar</button><button class="btn chico peligro" data-a="verif" data-id="' + c.id + '" data-v="rechazado">Rechazar</button>' : '') + '</span></li>'; }).join('') + '</ul></div>' +
        '<p class="texto-2 chico" style="margin-top:14px">Pendiente de definir: qué documentos se piden y quién los revisa.</p>' };
    });
  });
  ACC['verif'] = function (el) {
    var c = por('consultorios', el.dataset.id);
    X.dialogo({ titulo: (el.dataset.v === 'verificado' ? 'Aprobar' : 'Rechazar') + ' a ' + esc(c.profesional), cuerpo: '<label class="campo"><span>Nota interna</span><textarea name="nota"' + (el.dataset.v === 'rechazado' ? ' required' : '') + '></textarea></label>', confirmar: el.dataset.v === 'verificado' ? 'Aprobar' : 'Rechazar', peligro: el.dataset.v !== 'verificado', alAceptar: function (f) { c.verificacion = el.dataset.v; c.notaVerif = f.nota; D.auditar('Soporte Altair', el.dataset.v === 'verificado' ? 'Verificó credenciales' : 'Rechazó verificación', c.profesional, c.id); D.guardar(); X.avisar('Verificación actualizada'); X.render(); } });
  };
  ruta('admin/planes', function () {
    return conAdmin('admin/planes', function () {
      var s0 = S().suscripciones[0];
      return { titulo: 'Planes', html: X.cab('Plan del piloto', 'Precio, moneda, cupos y almacenamiento configurables.') +
        '<form class="caja caja-cuerpo rejilla-form dos" data-form="plan"><label class="campo"><span>Precio mensual</span><input name="precio" inputmode="decimal" value="' + esc(s0.precio || '') + '" placeholder="Por definir"></label><label class="campo"><span>Instalación y creación de instancia (pago único)</span><input name="instalacion" inputmode="decimal" value="' + esc(s0.instalacion || '') + '"></label><label class="campo"><span>Moneda</span><select name="moneda">' + ['Por definir', 'USD', 'VES'].map(function (m) { return '<option' + (s0.moneda === m ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></label><label class="campo"><span>Cupos de asistentes</span><input type="number" name="asistentes" min="0" value="' + s0.asistentes + '"></label><label class="campo"><span>Almacenamiento (GB)</span><input type="number" name="gb" min="1" value="' + s0.almacenamientoGB + '"></label><div class="todo"><button class="btn" type="submit">Guardar plan</button></div></form>' +
        '<div class="caja" style="margin-top:16px"><div class="caja-cab"><h2>Suscripciones</h2></div><ul class="lista">' + S().suscripciones.map(function (s) { var c = por('consultorios', s.consultorio); return '<li class="item"><span class="t">' + esc(c ? c.nombre : s.consultorio) + '</span><span class="s">' + esc(s.plan) + ' · ' + esc(s.estado) + ' · renueva ' + D.fechaCorta(s.renueva) + '</span></li>'; }).join('') + '</ul></div>' };
    });
  });
  FORMS['plan'] = function (f, d) { S().suscripciones.forEach(function (s) { s.precio = d.precio || null; s.instalacion = d.instalacion || null; s.moneda = d.moneda; s.asistentes = Number(d.asistentes); s.almacenamientoGB = Number(d.gb); }); D.auditar('Soporte Altair', 'Cambió el plan piloto', (d.precio || 'sin precio') + ' ' + d.moneda, 'plataforma'); D.guardar(); X.avisar('Plan guardado'); X.render(); };
  ruta('admin/soporte', function () {
    return conAdmin('admin/soporte', function () {
      var acc = S().accesoSoporte && new Date(S().accesoSoporte.vence) > new Date() ? S().accesoSoporte : null;
      var h = X.cab('Soporte', 'Solicitudes de los consultorios.') + '<div class="caja"><ul class="lista">' + S().soporte.map(function (t) { var c = por('consultorios', t.consultorio); return '<li class="item apila"><span class="t">' + esc(t.asunto) + '</span><span class="s">' + esc(c.nombre) + ' · ' + D.fechaHoraISO(t.fecha) + '</span><span class="d"><span class="piloto pend">' + esc(t.estado) + '</span><button class="btn chico sec" data-a="acceso-exc" data-c="' + c.id + '">Acceso clínico excepcional</button></span></li>'; }).join('') + '</ul></div>';
      if (acc) {
        var c = por('consultorios', acc.consultorio), ps = S().pacientes.filter(function (p) { return p.consultorio === c.id; });
        h += '<div style="margin-top:16px">' + X.nota('pend', '<b>Acceso excepcional activo</b> a ' + esc(c.nombre) + ' hasta ' + horaCorta(acc.vence) + '. Motivo: ' + esc(acc.motivo) + '. Cada vista queda en la bitácora del consultorio.') + '</div>' +
          '<div class="caja" style="margin-top:12px"><div class="caja-cab"><h2>Fichas (solo lectura)</h2><button class="btn chico peligro" data-a="acceso-fin">Terminar acceso</button></div><ul class="lista">' + ps.map(function (p) { return '<li class="item"><span class="t">' + esc(X.nombreP(p)) + '</span><span class="s">' + esc(X.cedula(p)) + '</span></li>'; }).join('') + '</ul></div>';
      }
      return { titulo: 'Soporte', html: h };
    });
  });
  ACC['acceso-exc'] = function (el) {
    var c = por('consultorios', el.dataset.c);
    X.dialogo({ titulo: 'Acceso clínico excepcional', texto: 'Solo para resolver una solicitud de soporte. Dura 30 minutos, es de solo lectura y el médico lo verá en su bitácora.', cuerpo: '<label class="campo"><span>Motivo</span><textarea name="motivo" required placeholder="Número de solicitud y qué necesitas revisar"></textarea></label>', confirmar: 'Abrir acceso', alAceptar: function (f) { S().accesoSoporte = { consultorio: c.id, motivo: f.motivo, vence: new Date(Date.now() + 30 * 60e3).toISOString() }; D.auditar('Soporte Altair', 'Abrió acceso clínico excepcional (30 min)', f.motivo, c.id); D.guardar(); X.render(); } });
  };
  ACC['acceso-fin'] = function () { var a = S().accesoSoporte; D.auditar('Soporte Altair', 'Terminó acceso clínico excepcional', a.motivo, a.consultorio); S().accesoSoporte = null; D.guardar(); X.render(); };

  /* ---------- Alcance de la Etapa 0 ---------- */
  ruta('alcance', function () {
    var pl = [
      ['Consulta de medicina general', 'Fecha y hora · profesional · tipo de visita (primera o control) · motivo · enfermedad actual y evolución · signos vitales (TA, FC, FR, temperatura, SpO₂, peso, talla, IMC calculado) · examen físico y evaluación · diagnóstico cuando corresponda (texto; codificación CIE-10 opcional) · plan · indicaciones · seguimiento · notas posteriores con autor y fecha.'],
      ['Récipe', 'Membrete del médico (nombre, especialidad, M.P.P.S., C.M., dirección, teléfono) · folio · fecha · paciente (nombre, cédula, edad) · por medicamento: DCI, concentración, forma, presentación, cantidad, marca si se elige · indicaciones separadas (dosis, frecuencia, duración) · nota · espacio para firma y sello.'],
      ['Orden de laboratorio', 'Membrete · folio · fecha · paciente · exámenes marcados · otros exámenes · indicación clínica.'],
      ['Orden de imagen', 'Membrete · folio · fecha · paciente · estudio · región o proyección · indicación clínica.'],
      ['Referencia', 'Membrete · folio · fecha · paciente · especialidad o médico de destino · resumen y motivo.'],
      ['Informe médico y resumen clínico', 'Membrete · folio · fecha · paciente · texto con datos de la visita (motivo, evaluación, diagnóstico, plan) · firma.'],
      ['Constancia', 'Membrete · folio · fecha · paciente · texto de asistencia o reposo · firma.']
    ];
    var ap = ['Cerrar una consulta', 'Aprobar un récipe, orden, informe, referencia o constancia (versión final con folio)', 'Publicar cualquier documento o resultado en el portal del paciente', 'Retirar del portal, anular o sustituir un documento emitido', 'Invitar a un paciente al portal o revocar su acceso', 'Publicar u ocultar la página pública y elegir sus campos', 'Invitar asistentes, cambiar sus permisos o revocar su acceso', 'Cancelar o reactivar la suscripción'];
    var asis = ['Registrar y corregir datos de identificación y contacto', 'Manejar la agenda: reservas manuales, bloqueos, vincular citas a fichas', 'Cargar resultados para revisión', 'Preparar borradores de documentos y enviarlos a revisión'];
    var sim = ['Envío de códigos, avisos y recordatorios (SMS, WhatsApp o correo)', 'Segundo paso de acceso', 'Pagos, renovaciones y cobros fallidos', 'Almacenamiento de archivos (solo se guardan sus datos)', 'Generación de PDF (en el navegador; en producción, en el servidor)', 'Catálogo de medicamentos (datos de muestra)', 'Récipe electrónico (desactivado)'];
    var html = '<main class="publica" id="contenido" style="max-width:860px"><a class="volver" href="#/">' + ico('atras') + 'Inicio del prototipo</a>' + X.cab('Alcance de la Etapa 0', 'Qué campos necesitan las plantillas de medicina general y qué acciones requieren aprobación del médico.') +
      '<div class="pila"><div class="caja"><div class="caja-cab"><h2>Plantillas de medicina general</h2></div><ul class="lista">' + pl.map(function (x) { return '<li class="item"><span class="t">' + x[0] + '</span><span class="s">' + x[1] + '</span></li>'; }).join('') + '</ul></div>' +
      '<div class="cols mitad"><div class="caja"><div class="caja-cab"><h2>Requieren aprobación del médico</h2></div><ul class="lista">' + ap.map(function (x) { return '<li class="item"><span class="t" style="font-weight:500">' + x + '</span></li>'; }).join('') + '</ul></div>' +
      '<div class="caja"><div class="caja-cab"><h2>Puede hacer la asistente</h2></div><ul class="lista">' + asis.map(function (x) { return '<li class="item"><span class="t" style="font-weight:500">' + x + '</span></li>'; }).join('') + '</ul></div></div>' +
      '<div class="caja"><div class="caja-cab"><h2>Integraciones simuladas</h2><span class="piloto pend">Simulado</span></div><ul class="lista">' + sim.map(function (x) { return '<li class="item"><span class="t" style="font-weight:500">' + x + '</span></li>'; }).join('') + '</ul></div>' +
      X.nota('', 'El detalle completo, con decisiones pendientes y criterios de aceptación, está en <b>docs/etapa-0.md</b> del repositorio.') + '</div></main>' + X.htmlGuia(true);
    return { titulo: 'Alcance', html: html };
  });
})();
