/* Altair Health · prototipo (Etapa 0)
   Estado de demostración con datos FICTICIOS guardado solo en este navegador (localStorage).
   Nada sale del navegador: no hay servidor, no se envían mensajes, no se cobra dinero.
   Aquí vive la lógica que en producción hará el servidor: disponibilidad, reserva atómica,
   permisos por consultorio y auditoría. */
(function () {
  'use strict';
  var CLAVE = 'altair-demo-v1';
  var ZONA = 'America/Caracas';

  /* ---------- Fechas en hora de Venezuela ---------- */
  function partes(fecha) {
    var p = {};
    new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(fecha || new Date()).forEach(function (x) { p[x.type] = x.value; });
    return p;
  }
  function hoy() { var p = partes(); return p.year + '-' + p.month + '-' + p.day; }
  function ahoraMin() { var p = partes(); return (+p.hour) * 60 + (+p.minute); }
  function ahoraISO() { return new Date().toISOString(); }
  function sumarDias(f, n) {
    var a = f.split('-').map(Number); var d = new Date(Date.UTC(a[0], a[1] - 1, a[2] + n));
    return d.toISOString().slice(0, 10);
  }
  function diaSemana(f) { var a = f.split('-').map(Number); return new Date(Date.UTC(a[0], a[1] - 1, a[2])).getUTCDay(); }
  function aMin(h) { var a = h.split(':'); return (+a[0]) * 60 + (+a[1]); }
  function aHora(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  function hora12(h) {
    var m = aMin(h), hh = Math.floor(m / 60), mm = m % 60, suf = hh < 12 ? 'a. m.' : 'p. m.';
    var h12 = hh % 12 === 0 ? 12 : hh % 12;
    return h12 + ':' + String(mm).padStart(2, '0') + ' ' + suf;
  }
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var DIAS_C = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function fechaLarga(f) { var a = f.split('-').map(Number); return DIAS[diaSemana(f)] + ' ' + a[2] + ' de ' + MESES[a[1] - 1]; }
  function fechaCorta(f) { var a = f.split('-').map(Number); return a[2] + ' ' + MESES[a[1] - 1].slice(0, 3) + ' ' + a[0]; }
  function fechaHoraISO(iso) {
    return new Intl.DateTimeFormat('es-VE', { timeZone: ZONA, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso));
  }
  function id(pre) { return pre + '-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ---------- Semilla ficticia ---------- */
  function semilla() {
    var H = hoy();
    var diasAtras = function (n) { return sumarDias(H, -n); };
    var iso = function (f, h) { return f + 'T' + h + ':00-04:00'; };

    var agenda = {
      paso: 20,
      horario: { 1: [['08:00', '12:00'], ['14:00', '17:00']], 2: [['08:00', '12:00'], ['14:00', '17:00']], 3: [['08:00', '12:00'], ['14:00', '17:00']], 4: [['08:00', '12:00'], ['14:00', '17:00']], 5: [['08:00', '12:00']], 6: [], 0: [] },
      servicios: [
        { id: 'primera', nombre: 'Primera consulta', min: 40, publico: true },
        { id: 'control', nombre: 'Control', min: 20, publico: true },
        { id: 'resultados', nombre: 'Revisión de resultados', min: 20, publico: true }
      ],
      feriados: [{ fecha: '2026-12-24', nombre: 'Nochebuena' }, { fecha: '2026-12-25', nombre: 'Navidad' }, { fecha: '2026-12-31', nombre: 'Fin de año' }, { fecha: '2027-01-01', nombre: 'Año Nuevo' }],
      anticipacionMin: 120,
      ventanaDias: 30,
      plazoCancelacionH: 12
    };

    var citas = [];
    /* Citas de otros pacientes en los próximos días (no se muestran en la web pública). */
    for (var i = 0; i < 14; i++) {
      var f = sumarDias(H, i), dw = diaSemana(f);
      (agenda.horario[dw] || []).forEach(function (b) {
        for (var m = aMin(b[0]); m + 20 <= aMin(b[1]); m += 20) {
          if (hash(f + m) % 100 < 42) {
            citas.push({ id: 'ci-s' + citas.length, consultorio: 'c1', fecha: f, hora: aHora(m), min: 20, servicio: 'control', estado: 'confirmada', origen: hash(f + m) % 3 ? 'web' : 'manual', nombre: 'Paciente de muestra ' + (citas.length + 1), contacto: 'oculto', pacienteId: null, clave: null, token: null, creada: ahoraISO(), historial: [{ fecha: ahoraISO(), texto: 'Cita de muestra' }] });
          }
        }
      });
    }
    /* Citas propias visibles en la agenda del personal */
    var proxHabil = H; for (var k = 0; k < 7 && !(agenda.horario[diaSemana(proxHabil)] || []).length; k++) proxHabil = sumarDias(proxHabil, 1);
    citas = citas.filter(function (c) { return !(c.fecha === proxHabil && (c.hora === '09:00' || c.hora === '09:20' || c.hora === '09:40')); });
    citas.push({ id: 'ci-1', consultorio: 'c1', fecha: proxHabil, hora: '09:00', min: 40, servicio: 'primera', estado: 'confirmada', origen: 'manual', nombre: 'Luisa Herrera', contacto: '0414-000-0003', pacienteId: 'p3', token: 'GES-LUISA', creada: ahoraISO(), historial: [{ fecha: ahoraISO(), texto: 'Reservada por Carla Méndez (manual)' }] });
    citas.push({ id: 'ci-2', consultorio: 'c1', fecha: proxHabil, hora: '09:40', min: 20, servicio: 'resultados', estado: 'confirmada', origen: 'web', nombre: 'Andrés Torres', contacto: 'andres@ejemplo.test', pacienteId: null, token: 'GES-ANDRES', creada: ahoraISO(), historial: [{ fecha: ahoraISO(), texto: 'Reservada desde la página pública. Contacto verificado.' }] });

    var bloqueos = [{ id: 'bl-1', consultorio: 'c1', fecha: sumarDias(proxHabil, 1), desde: '10:00', hasta: '11:00', motivo: 'Reunión clínica' }];

    return {
      version: 2,
      creado: ahoraISO(),
      consultorios: [
        { id: 'c1', nombre: 'Consultorio Dra. Ana García', slug: 'dra-garcia', profesional: 'Dra. Ana García', especialidad: 'Medicina interna', credenciales: 'M.P.P.S. 000.001 · C.M. 0001 (ficticio)', direccion: 'Torre Médica de Muestra, piso 4, consultorio 4-B. Caracas.', piso: '4', numero: '4-B', telefono: '0212-000-0000', correo: 'consultorio@ejemplo.test', descripcion: 'Atención de adultos: control de hipertensión, diabetes y chequeos preventivos. Consulta presencial con cita previa.', serviciosTexto: 'Primera consulta · Control · Revisión de resultados', verificacion: 'verificado', plan: 's1' },
        { id: 'c2', nombre: 'Consultorio Dr. Luis Pérez', slug: 'dr-perez', profesional: 'Dr. Luis Pérez', especialidad: 'Medicina general', credenciales: 'M.P.P.S. 000.002 (ficticio)', direccion: 'Torre Médica de Muestra, piso 2, consultorio 2-A.', piso: '2', numero: '2-A', telefono: '0212-000-0001', correo: 'perez@ejemplo.test', descripcion: 'Medicina general.', serviciosTexto: 'Consulta general', verificacion: 'verificado', plan: 's2' },
        { id: 'c3', nombre: 'Consultorio Dra. María Rondón', slug: 'dra-rondon', profesional: 'Dra. María Rondón', especialidad: 'Medicina general', credenciales: 'Pendiente de verificación', direccion: 'Torre Médica de Muestra, piso 6, consultorio 6-C.', piso: '6', numero: '6-C', telefono: '', correo: 'rondon@ejemplo.test', descripcion: '', serviciosTexto: '', verificacion: 'pendiente', plan: null }
      ],
      usuarios: [
        { id: 'u1', nombre: 'Dra. Ana García', rol: 'medico', consultorio: 'c1', correo: 'ana.garcia@ejemplo.test', dosPasos: true, permisos: { clinico: true, admin: true }, activo: true },
        { id: 'u2', nombre: 'Carla Méndez', rol: 'asistente', consultorio: 'c1', correo: 'carla@ejemplo.test', dosPasos: true, permisos: { agenda: true, pacientes: true, cargar: true, preparar: true }, activo: true },
        { id: 'u3', nombre: 'Dr. Luis Pérez', rol: 'medico', consultorio: 'c2', correo: 'perez@ejemplo.test', dosPasos: true, permisos: { clinico: true, admin: true }, activo: true },
        { id: 'u9', nombre: 'Soporte Altair', rol: 'admin', consultorio: null, correo: 'soporte@ejemplo.test', dosPasos: true, permisos: {}, activo: true }
      ],
      sesiones: [],
      invitaciones: [
        { id: 'in-1', tipo: 'paciente', token: 'INV-JOSE', consultorio: 'c1', pacienteId: 'p1', para: 'José Rodríguez', vence: new Date(Date.now() + 72 * 3600e3).toISOString(), usada: false },
        { id: 'in-2', tipo: 'paciente', token: 'INV-VENCIDA', consultorio: 'c1', pacienteId: 'p2', para: 'María Fernández', vence: new Date(Date.now() - 24 * 3600e3).toISOString(), usada: false },
        { id: 'in-3', tipo: 'asistente', token: 'INV-USADA', consultorio: 'c1', pacienteId: null, para: 'carla@ejemplo.test', vence: new Date(Date.now() + 24 * 3600e3).toISOString(), usada: true }
      ],
      pacientes: [
        { id: 'p1', consultorio: 'c1', tipoDoc: 'V', cedula: '00.123.456', nombre: 'José', apellido: 'Rodríguez', nacimiento: '1968-03-12', sexo: 'M', telefono: '0414-000-0001', correo: 'jose@ejemplo.test', antecedentes: 'Hipertensión arterial desde 2019. Padre con diabetes tipo 2.', alergias: 'Penicilina (erupción).', medicamentos: 'Losartán potásico 50 mg, 1 tableta diaria.', archivado: false, portal: 'invitado', clave: null, creado: iso(diasAtras(46), '08:30') },
        { id: 'p2', consultorio: 'c1', tipoDoc: 'V', cedula: '00.234.567', nombre: 'María', apellido: 'Fernández', nacimiento: '1985-07-22', sexo: 'F', telefono: '0412-000-0002', correo: 'maria@ejemplo.test', antecedentes: 'Sin antecedentes de importancia.', alergias: 'Ninguna conocida.', medicamentos: 'Ninguno.', archivado: false, portal: 'sin acceso', clave: null, creado: iso(diasAtras(20), '10:00') },
        { id: 'p3', consultorio: 'c1', tipoDoc: 'V', cedula: '00.345.678', nombre: 'Luisa', apellido: 'Herrera', nacimiento: '1959-11-02', sexo: 'F', telefono: '0414-000-0003', correo: '', antecedentes: 'Diabetes tipo 2. Dislipidemia.', alergias: 'Ninguna conocida.', medicamentos: 'Metformina 850 mg, 2 veces al día.', archivado: false, portal: 'activo', clave: 'demo1234', creado: iso(diasAtras(90), '09:00') },
        { id: 'p4', consultorio: 'c1', tipoDoc: 'E', cedula: '00.456.789', nombre: 'Pedro', apellido: 'Salazar', nacimiento: '1990-01-15', sexo: 'M', telefono: '0424-000-0004', correo: 'pedro@ejemplo.test', antecedentes: '', alergias: 'Ninguna conocida.', medicamentos: '', archivado: true, portal: 'sin acceso', clave: null, creado: iso(diasAtras(200), '11:00') },
        { id: 'p9', consultorio: 'c2', tipoDoc: 'V', cedula: '00.999.001', nombre: 'Paciente', apellido: 'del Dr. Pérez', nacimiento: '1970-05-05', sexo: 'F', telefono: '', correo: '', antecedentes: 'Registro de otro consultorio.', alergias: '', medicamentos: '', archivado: false, portal: 'sin acceso', clave: null, creado: iso(diasAtras(10), '11:00') }
      ],
      consultas: [
        { id: 'co-1', consultorio: 'c1', paciente: 'p1', fecha: diasAtras(46), hora: '08:40', profesional: 'u1', tipo: 'primera', estado: 'cerrada', motivo: 'Control de tensión arterial y cefalea ocasional.', evolucion: 'Paciente refiere cefalea occipital matutina dos veces por semana. Sin dolor torácico.', signos: { ta: '148/92', fc: '78', fr: '16', temp: '36,6', peso: '84', talla: '1,74', spo2: '98' }, evaluacion: 'Hipertensión arterial no controlada.', diagnostico: 'Hipertensión arterial esencial (I10)', plan: 'Ajustar tratamiento. Laboratorio de control.', indicaciones: 'Dieta baja en sal. Caminar 30 minutos al día.', seguimiento: 'Control en 4 semanas con resultados.', notas: [{ autor: 'Dra. Ana García', fecha: iso(diasAtras(44), '17:10'), texto: 'Paciente llamó: tolera bien el tratamiento.' }], cerrada: iso(diasAtras(46), '09:20') },
        { id: 'co-2', consultorio: 'c1', paciente: 'p1', fecha: diasAtras(11), hora: '10:00', profesional: 'u1', tipo: 'control', estado: 'cerrada', motivo: 'Control con resultados de laboratorio.', evolucion: 'Sin cefalea en las últimas tres semanas.', signos: { ta: '132/84', fc: '72', fr: '16', temp: '36,5', peso: '83', talla: '1,74', spo2: '98' }, evaluacion: 'Mejor control tensional.', diagnostico: 'Hipertensión arterial esencial (I10)', plan: 'Mantener tratamiento.', indicaciones: 'Continuar dieta y actividad física.', seguimiento: 'Control en 3 meses.', notas: [], cerrada: iso(diasAtras(11), '10:30') },
        { id: 'co-3', consultorio: 'c1', paciente: 'p3', fecha: H, hora: '08:20', profesional: 'u1', tipo: 'control', estado: 'borrador', motivo: 'Control de diabetes.', evolucion: '', signos: { ta: '126/80', fc: '', fr: '', temp: '', peso: '', talla: '', spo2: '' }, evaluacion: '', diagnostico: '', plan: '', indicaciones: '', seguimiento: '', notas: [], cerrada: null, guardado: ahoraISO() },
        { id: 'co-9', consultorio: 'c2', paciente: 'p9', fecha: diasAtras(10), hora: '11:00', profesional: 'u3', tipo: 'primera', estado: 'cerrada', motivo: 'Consulta de otro consultorio.', evolucion: '', signos: {}, evaluacion: '', diagnostico: '', plan: '', indicaciones: '', seguimiento: '', notas: [], cerrada: iso(diasAtras(10), '11:30') }
      ],
      documentos: [
        { id: 'do-1', consultorio: 'c1', paciente: 'p1', consulta: 'co-2', tipo: 'informe', titulo: 'Informe médico', estado: 'publicado', folio: 'INF-000031', autor: 'u1', origen: 'consultorio', creado: iso(diasAtras(11), '10:35'), publicado: iso(diasAtras(11), '10:40'), version: 1, contenido: { texto: 'Paciente masculino de 58 años con hipertensión arterial esencial en tratamiento. En el control de hoy presenta tensión arterial de 132/84 mmHg, sin síntomas. Los resultados de laboratorio están dentro de parámetros. Se indica mantener el tratamiento actual y control en tres meses.' } },
        { id: 'do-2', consultorio: 'c1', paciente: 'p1', consulta: 'co-1', tipo: 'resultado', titulo: 'Hematología completa y perfil lipídico', estado: 'revision', folio: null, autor: 'u2', origen: 'asistente', creado: iso(diasAtras(1), '15:10'), publicado: null, version: 1, archivo: { nombre: 'laboratorio-muestra.pdf', tipo: 'PDF', tam: '184 KB', clase: 'Laboratorio', fechaExamen: diasAtras(2), procedencia: 'Laboratorio de muestra' }, contenido: { texto: 'Resultado cargado por la asistente para revisión del médico.' } },
        { id: 'do-3', consultorio: 'c1', paciente: 'p1', consulta: 'co-2', tipo: 'recipe', titulo: 'Récipe', estado: 'listo', folio: 'REC-000118', autor: 'u1', origen: 'consultorio', creado: iso(diasAtras(11), '10:32'), publicado: null, version: 1, contenido: { items: [{ mid: 'm1', dci: 'Losartán potásico', concentracion: '50 mg', forma: 'Tableta recubierta', presentacion: 'Caja x 30 tabletas', marca: 'Marca de muestra A', fuente: 'Datos de muestra · registro sanitario: Sin verificar', cantidad: '1 caja', indicacion: 'Tomar 1 tableta cada 24 horas, en la mañana, por 30 días.' }], nota: 'Control en 3 meses.' } },
        { id: 'do-4', consultorio: 'c1', paciente: 'p2', consulta: null, tipo: 'orden-lab', titulo: 'Orden de laboratorio', estado: 'borrador', folio: null, autor: 'u2', origen: 'asistente', creado: iso(diasAtras(0), '07:55'), publicado: null, version: 1, contenido: { examenes: ['Hematología completa', 'Glicemia en ayunas', 'Perfil lipídico'], nota: 'Preparado por la asistente. Falta revisión del médico.' } },
        { id: 'do-5', consultorio: 'c1', paciente: 'p3', consulta: null, tipo: 'constancia', titulo: 'Constancia médica', estado: 'anulado', folio: 'CON-000012', autor: 'u1', origen: 'consultorio', creado: iso(diasAtras(30), '11:00'), publicado: null, version: 1, motivo: 'Fecha de reposo equivocada. Sustituida por CON-000013.', contenido: { texto: 'Constancia de asistencia a consulta.' } },
        { id: 'do-9', consultorio: 'c2', paciente: 'p9', consulta: 'co-9', tipo: 'informe', titulo: 'Informe de otro consultorio', estado: 'publicado', folio: 'INF-900001', autor: 'u3', origen: 'consultorio', creado: iso(diasAtras(10), '11:30'), publicado: iso(diasAtras(10), '11:40'), version: 1, contenido: { texto: 'No debe ser visible desde el consultorio de la Dra. García.' } }
      ],
      folios: { recipe: 118, informe: 31, 'orden-lab': 40, 'orden-imagen': 9, referencia: 4, constancia: 13, resumen: 2 },
      catalogo: [
        { id: 'm1', dci: 'Losartán potásico', sinonimos: ['losartan', 'antihipertensivo'], marca: 'Marca de muestra A', laboratorio: 'Laboratorio Muestra 1', forma: 'Tableta recubierta', concentracion: '50 mg', presentacion: 'Caja x 30 tabletas', registro: 'Sin verificar', fuente: 'Datos de muestra', revision: '2026-11-01', estado: 'activo' },
        { id: 'm2', dci: 'Losartán potásico', sinonimos: ['losartan'], marca: 'Marca de muestra A', laboratorio: 'Laboratorio Muestra 1', forma: 'Tableta recubierta', concentracion: '100 mg', presentacion: 'Caja x 30 tabletas', registro: 'Sin verificar', fuente: 'Datos de muestra', revision: '2026-11-01', estado: 'activo' },
        { id: 'm3', dci: 'Losartán potásico', sinonimos: ['losartan'], marca: 'Marca de muestra B', laboratorio: 'Laboratorio Muestra 2', forma: 'Tableta', concentracion: '50 mg', presentacion: 'Caja x 14 tabletas', registro: 'Sin verificar', fuente: 'Datos de muestra', revision: '2026-11-01', estado: 'activo' },
        { id: 'm4', dci: 'Metformina clorhidrato', sinonimos: ['metformina', 'antidiabético'], marca: 'Marca de muestra C', laboratorio: 'Laboratorio Muestra 2', forma: 'Tableta', concentracion: '850 mg', presentacion: 'Caja x 30 tabletas', registro: 'Sin verificar', fuente: 'Datos de muestra', revision: '2026-11-01', estado: 'activo' },
        { id: 'm5', dci: 'Metformina clorhidrato', sinonimos: ['metformina'], marca: 'Marca de muestra C', laboratorio: 'Laboratorio Muestra 2', forma: 'Tableta', concentracion: '500 mg', presentacion: 'Caja x 60 tabletas', registro: 'Sin verificar', fuente: 'Datos de muestra', revision: '2026-11-01', estado: 'activo' },
        { id: 'm6', dci: 'Amlodipino', sinonimos: ['amlodipina', 'besilato de amlodipino'], marca: 'Marca de muestra D', laboratorio: 'Laboratorio Muestra 3', forma: 'Tableta', concentracion: '5 mg', presentacion: 'Caja x 30 tabletas', registro: 'Sin verificar', fuente: 'Datos de muestra', revision: '2026-11-01', estado: 'activo' },
        { id: 'm7', dci: 'Acetaminofén', sinonimos: ['paracetamol', 'analgésico'], marca: 'Marca de muestra E', laboratorio: 'Laboratorio Muestra 1', forma: 'Tableta', concentracion: '500 mg', presentacion: 'Caja x 20 tabletas', registro: 'Sin verificar', fuente: 'Datos de muestra', revision: '2026-11-01', estado: 'activo' },
        { id: 'm8', dci: 'Acetaminofén', sinonimos: ['paracetamol'], marca: 'Marca de muestra E', laboratorio: 'Laboratorio Muestra 1', forma: 'Jarabe', concentracion: '120 mg / 5 ml', presentacion: 'Frasco x 120 ml', registro: 'Sin verificar', fuente: 'Datos de muestra', revision: '2026-11-01', estado: 'activo' },
        { id: 'm9', dci: 'Ibuprofeno', sinonimos: ['antiinflamatorio', 'aine'], marca: 'Marca de muestra F', laboratorio: 'Laboratorio Muestra 3', forma: 'Tableta', concentracion: '400 mg', presentacion: 'Caja x 10 tabletas', registro: 'Sin verificar', fuente: 'Datos de muestra', revision: '2026-11-01', estado: 'activo' },
        { id: 'm10', dci: 'Omeprazol', sinonimos: ['protector gástrico', 'ibp'], marca: 'Marca de muestra G', laboratorio: 'Laboratorio Muestra 2', forma: 'Cápsula', concentracion: '20 mg', presentacion: 'Caja x 14 cápsulas', registro: 'Sin verificar', fuente: 'Datos de muestra', revision: '2026-11-01', estado: 'activo' },
        { id: 'm11', dci: 'Atorvastatina', sinonimos: ['estatina', 'colesterol'], marca: 'Marca de muestra H', laboratorio: 'Laboratorio Muestra 1', forma: 'Tableta', concentracion: '20 mg', presentacion: 'Caja x 30 tabletas', registro: 'Sin verificar', fuente: 'Datos de muestra', revision: '2026-11-01', estado: 'activo' },
        { id: 'm12', dci: 'Amoxicilina', sinonimos: ['antibiótico', 'penicilina'], marca: 'Marca de muestra I', laboratorio: 'Laboratorio Muestra 3', forma: 'Cápsula', concentracion: '500 mg', presentacion: 'Caja x 21 cápsulas', registro: 'Sin verificar', fuente: 'Datos de muestra', revision: '2026-11-01', estado: 'activo' }
      ],
      favoritos: { u1: ['m1', 'm4'] },
      agenda: agenda,
      citas: citas,
      bloqueos: bloqueos,
      pagina: {
        c1: { publicada: true, campos: { nombre: true, especialidad: true, logo: true, descripcion: true, servicios: true, ubicacion: true, telefono: true, correo: false, credenciales: true } },
        c2: { publicada: true, campos: { nombre: true, especialidad: true, logo: true, descripcion: true, servicios: true, ubicacion: true, telefono: false, correo: false, credenciales: false } },
        c3: { publicada: false, campos: { nombre: true, especialidad: true, logo: false, descripcion: false, servicios: false, ubicacion: true, telefono: false, correo: false, credenciales: false } }
      },
      suscripciones: [
        { id: 's1', consultorio: 'c1', plan: 'Piloto mensual', estado: 'activa', precio: 30, moneda: 'USD', instalacion: 70, asistentes: 2, almacenamientoGB: 5, inicio: diasAtras(40), renueva: sumarDias(H, 20), historial: [{ fecha: iso(diasAtras(40), '09:00'), evento: 'alta', detalle: 'Alta del plan piloto (simulada)' }, { fecha: iso(diasAtras(10), '09:00'), evento: 'renovacion', detalle: 'Renovación (simulada)' }] },
        { id: 's2', consultorio: 'c2', plan: 'Piloto mensual', estado: 'gracia', precio: 30, moneda: 'USD', instalacion: 70, asistentes: 2, almacenamientoGB: 5, inicio: diasAtras(70), renueva: sumarDias(H, 3), historial: [{ fecha: iso(diasAtras(2), '09:00'), evento: 'cobro_fallido', detalle: 'Cobro fallido (simulado). Período de gracia de 7 días.' }] }
      ],
      eventosPago: [],
      soporte: [{ id: 'so-1', consultorio: 'c1', asunto: 'No me llega el código de verificación', estado: 'abierto', fecha: iso(diasAtras(1), '16:00') }],
      auditoria: [
        { fecha: iso(diasAtras(46), '08:30'), actor: 'Carla Méndez', accion: 'Alta de paciente', recurso: 'Ficha José Rodríguez', consultorio: 'c1' },
        { fecha: iso(diasAtras(11), '10:40'), actor: 'Dra. Ana García', accion: 'Publicó documento', recurso: 'INF-000031 para José Rodríguez', consultorio: 'c1' },
        { fecha: iso(diasAtras(30), '11:20'), actor: 'Dra. Ana García', accion: 'Anuló documento', recurso: 'CON-000012 · motivo: fecha de reposo equivocada', consultorio: 'c1' },
        { fecha: iso(diasAtras(1), '15:10'), actor: 'Carla Méndez', accion: 'Cargó archivo para revisión', recurso: 'Hematología completa · José Rodríguez', consultorio: 'c1' }
      ],
      sesion: { usuario: null, paciente: null }
    };
  }

  /* ---------- Persistencia ---------- */
  var estado = null;
  function cargar() {
    try { estado = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { estado = null; }
    if (!estado || estado.version !== 2) { estado = semilla(); guardar(); }
    return estado;
  }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) { /* modo privado */ } }
  function reiniciar() { estado = semilla(); guardar(); return estado; }
  function S() { return estado || cargar(); }

  function auditar(actor, accion, recurso, consultorio) {
    S().auditoria.unshift({ fecha: ahoraISO(), actor: actor, accion: accion, recurso: recurso, consultorio: consultorio || 'c1' });
  }

  /* ---------- Agenda ---------- */
  function servicio(cid, sid) { return S().agenda.servicios.filter(function (s) { return s.id === sid; })[0] || S().agenda.servicios[1]; }
  function feriado(f) { return S().agenda.feriados.filter(function (x) { return x.fecha === f; })[0] || null; }
  function ocupaciones(cid, f, excluirCita) {
    var occ = [];
    S().citas.forEach(function (c) { if (c.consultorio === cid && c.fecha === f && c.estado === 'confirmada' && c.id !== excluirCita) occ.push([aMin(c.hora), aMin(c.hora) + c.min, 'cita', c]); });
    S().bloqueos.forEach(function (b) { if (b.consultorio === cid && b.fecha === f) occ.push([aMin(b.desde), aMin(b.hasta), 'bloqueo', b]); });
    return occ;
  }
  /* Turnos que el "servidor" calcula como disponibles. Solo horas: nunca quién ocupa. */
  function disponibles(cid, f, sid, opts) {
    opts = opts || {};
    var A = S().agenda, svc = servicio(cid, sid), out = [];
    if (feriado(f)) return out;
    var limite = sumarDias(hoy(), A.ventanaDias);
    if (f < hoy() || f > limite) return out;
    var minimo = f === hoy() ? ahoraMin() + (opts.personal ? 0 : A.anticipacionMin) : -1;
    var occ = ocupaciones(cid, f, opts.excluir);
    (A.horario[diaSemana(f)] || []).forEach(function (b) {
      for (var m = aMin(b[0]); m + svc.min <= aMin(b[1]); m += A.paso) {
        if (m < minimo) continue;
        var choca = occ.some(function (o) { return m < o[1] && m + svc.min > o[0]; });
        if (!choca) out.push(aHora(m));
      }
    });
    return out;
  }
  function proximosDisponibles(cid, desde, sid, n, opts) {
    var out = [], f = desde;
    for (var i = 0; i < 40 && out.length < n; i++, f = sumarDias(f, 1)) {
      disponibles(cid, f, sid, opts).forEach(function (h) { if (out.length < n) out.push({ fecha: f, hora: h }); });
    }
    return out;
  }
  /* Celdas del día para la vista de agenda del personal */
  function celdasDia(cid, f) {
    var A = S().agenda, out = [], occ = ocupaciones(cid, f);
    (A.horario[diaSemana(f)] || []).forEach(function (b, bi) {
      for (var m = aMin(b[0]); m + A.paso <= aMin(b[1]); m += A.paso) {
        var o = occ.filter(function (x) { return m >= x[0] && m < x[1]; })[0];
        out.push({ hora: aHora(m), tipo: o ? o[2] : 'libre', ref: o ? o[3] : null, inicio: o ? aMin(o[2] === 'cita' ? o[3].hora : o[3].desde) === m : false, pausaAntes: bi > 0 && m === aMin(b[0]) });
      }
    });
    return out;
  }

  /* Reserva atómica e idempotente (en producción: transacción en el servidor). */
  function reservar(d) {
    var st = S();
    if (d.clave) {
      var previa = st.citas.filter(function (c) { return c.clave === d.clave && c.estado === 'confirmada'; })[0];
      if (previa) return { ok: true, cita: previa, repetida: true };
    }
    var libres = disponibles(d.consultorio, d.fecha, d.servicio, { personal: d.origen === 'manual', excluir: d.excluir });
    if (libres.indexOf(d.hora) === -1) {
      return { ok: false, alternativas: proximosDisponibles(d.consultorio, d.fecha, d.servicio, 4, { personal: d.origen === 'manual' }) };
    }
    var svc = servicio(d.consultorio, d.servicio);
    var cita = { id: id('ci'), consultorio: d.consultorio, fecha: d.fecha, hora: d.hora, min: svc.min, servicio: svc.id, estado: 'confirmada', origen: d.origen || 'web', nombre: d.nombre, contacto: d.contacto, pacienteId: d.pacienteId || null, clave: d.clave || null, token: 'GES-' + Math.random().toString(36).slice(2, 8).toUpperCase(), creada: ahoraISO(), historial: [{ fecha: ahoraISO(), texto: d.origen === 'manual' ? 'Reserva manual del personal' : 'Reservada desde la página pública. Contacto verificado.' }] };
    st.citas.push(cita);
    auditar(d.actor || d.nombre, 'Reservó cita', fechaCorta(d.fecha) + ' ' + hora12(d.hora) + ' · ' + svc.nombre, d.consultorio);
    guardar();
    return { ok: true, cita: cita };
  }
  /* Reprogramar: el turno original se conserva hasta que el nuevo queda confirmado. */
  function reprogramar(citaId, fecha, hora, actor) {
    var st = S(), c = st.citas.filter(function (x) { return x.id === citaId; })[0];
    if (!c || c.estado !== 'confirmada') return { ok: false, error: 'La cita ya no está activa.' };
    var libres = disponibles(c.consultorio, fecha, c.servicio, { excluir: c.id });
    if (libres.indexOf(hora) === -1) return { ok: false, alternativas: proximosDisponibles(c.consultorio, fecha, c.servicio, 4, { excluir: c.id }) };
    var antes = fechaCorta(c.fecha) + ' ' + hora12(c.hora);
    c.fecha = fecha; c.hora = hora;
    c.historial.push({ fecha: ahoraISO(), texto: 'Reprogramada de ' + antes + ' a ' + fechaCorta(fecha) + ' ' + hora12(hora) + ' por ' + actor });
    auditar(actor, 'Reprogramó cita', antes + ' → ' + fechaCorta(fecha) + ' ' + hora12(hora), c.consultorio);
    guardar();
    return { ok: true, cita: c };
  }
  function puedeCancelar(c) {
    var inicio = new Date(c.fecha + 'T' + c.hora + ':00-04:00').getTime();
    return inicio - Date.now() >= S().agenda.plazoCancelacionH * 3600e3;
  }
  function cancelar(citaId, actor, forzar) {
    var c = S().citas.filter(function (x) { return x.id === citaId; })[0];
    if (!c || c.estado !== 'confirmada') return { ok: false, error: 'La cita ya no está activa.' };
    if (!forzar && !puedeCancelar(c)) return { ok: false, error: 'El consultorio permite cancelar hasta ' + S().agenda.plazoCancelacionH + ' horas antes. Escribe al consultorio.' };
    c.estado = 'cancelada';
    c.historial.push({ fecha: ahoraISO(), texto: 'Cancelada por ' + actor });
    auditar(actor, 'Canceló cita', fechaCorta(c.fecha) + ' ' + hora12(c.hora), c.consultorio);
    guardar();
    return { ok: true, cita: c };
  }

  /* ---------- Folios ---------- */
  var PREFIJO = { recipe: 'REC', informe: 'INF', 'orden-lab': 'LAB', 'orden-imagen': 'IMG', referencia: 'REF', constancia: 'CON', resumen: 'RES' };
  function siguienteFolio(tipo) {
    var st = S(); st.folios[tipo] = (st.folios[tipo] || 0) + 1;
    return (PREFIJO[tipo] || 'DOC') + '-' + String(st.folios[tipo]).padStart(6, '0');
  }

  /* ---------- Interfaz pública ---------- */
  window.AltairDatos = {
    ZONA: ZONA, cargar: cargar, guardar: guardar, reiniciar: reiniciar, S: S, auditar: auditar, id: id,
    hoy: hoy, ahoraMin: ahoraMin, ahoraISO: ahoraISO, sumarDias: sumarDias, diaSemana: diaSemana, aMin: aMin, aHora: aHora, hora12: hora12,
    fechaLarga: fechaLarga, fechaCorta: fechaCorta, fechaHoraISO: fechaHoraISO, DIAS: DIAS, DIAS_C: DIAS_C, MESES: MESES,
    servicio: servicio, feriado: feriado, disponibles: disponibles, proximosDisponibles: proximosDisponibles, celdasDia: celdasDia,
    reservar: reservar, reprogramar: reprogramar, cancelar: cancelar, puedeCancelar: puedeCancelar, siguienteFolio: siguienteFolio
  };
})();
