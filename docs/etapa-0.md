# Etapa 0 · Alcance y prototipo

Entrega: prototipo navegable en `/demo` con datos ficticios, y la página principal del producto en `/`.
Todo funciona en el navegador; no hay servidor. Los datos se guardan en `localStorage` del navegador de quien prueba y se pueden reiniciar con el botón **Reiniciar**.

## Cómo ejecutarlo
- En línea: https://altairhealth.dgp-link.com/demo/
- En local: `python3 -m http.server` en la raíz del repositorio y abrir `http://localhost:8000/demo/`.

## Recorridos guiados
Cada paso muestra **qué se guarda**, **quién lo ve** y **cuándo se publica**.

1. **El médico abre su consultorio** (6 pasos): registro, datos profesionales, consultorio, plan (sin cobro), página pública, invitar asistente.
2. **La asistente prepara el día** (5 pasos): acceso con segundo paso, escritorio, alta de paciente, carga de resultado, queda esperando aprobación.
3. **El médico atiende y publica** (5 pasos): escritorio (Buscar paciente, Nueva consulta, Documentos pendientes), consulta con borrador automático, récipe desde el catálogo, revisar y publicar el resultado, línea de tiempo.
4. **El paciente reserva y descarga** (4 pasos): página pública, reserva con contacto verificado, activación con invitación de un solo uso, Mis documentos y Descargar PDF.

## Pantallas incluidas
Acceso (personal y paciente) · registro de médico · activación de paciente · invitación de asistente · escritorio · pacientes (búsqueda por cédula o nombre, activos y archivados) · alta y corrección de ficha · ficha con línea de tiempo y filtros · consulta (borrador automático, cierre, notas posteriores) · documentos (pendientes, listos, publicados, retirados) · vista de documento (aprobar, publicar, retirar, anular, sustituir, imprimir, PDF) · editor de récipe y órdenes · carga de archivos · agenda (franjas, reservas manuales, bloqueos, vincular citas a fichas, atendida, inasistencia) · edición de la página pública con vista previa · equipo (permisos administrativos y clínicos separados, invitaciones, revocación) · plan y pagos (entorno de prueba) · bitácora · administración de plataforma (verificación, planes, soporte con acceso clínico excepcional) · página pública · reserva · gestión de cita · portal del paciente.

## Campos de las plantillas de medicina general
| Plantilla | Campos |
|---|---|
| Consulta | Fecha y hora · profesional · tipo (primera o control) · motivo · enfermedad actual y evolución · signos vitales (TA, FC, FR, temperatura, SpO₂, peso, talla, IMC calculado) · examen físico y evaluación · diagnóstico cuando corresponda · plan · indicaciones · seguimiento · notas posteriores con autor y fecha |
| Ficha | Identificador interno · tipo de documento (V, E, P) y número · nombre · apellido · nacimiento · sexo · teléfono · correo · antecedentes · alergias · medicamentos habituales · estado del portal · archivada |
| Récipe | Membrete (nombre, especialidad, M.P.P.S., C.M., dirección, teléfono) · folio · fecha · paciente (nombre, cédula, edad) · por medicamento: DCI, concentración, forma, presentación, cantidad, marca, fuente del catálogo o «entrada manual» · indicaciones separadas · nota · firma y sello físicos |
| Orden de laboratorio | Membrete · folio · fecha · paciente · exámenes · otros · indicación clínica |
| Orden de imagen | Membrete · folio · fecha · paciente · estudio · región · indicación clínica |
| Referencia | Membrete · folio · fecha · paciente · destino · resumen |
| Informe, resumen clínico, constancia | Membrete · folio · fecha · paciente · texto prellenado desde la visita · firma |
| Resultado cargado | Archivo (PDF, JPG o PNG) · tipo (laboratorio, informe radiológico, imagen de referencia, otro) · fecha del examen · origen · paciente · visita vinculada |

## Acciones que requieren al médico
Cerrar una consulta · aprobar un documento (versión final con folio, autor, fecha y datos congelados) · publicar al paciente (confirmando destinatario) · retirar del portal (con motivo, queda como incidente), anular o sustituir · invitar al portal o revocar el acceso · publicar u ocultar la página pública y elegir sus campos · gestionar el equipo y sus permisos · cancelar o reactivar el plan.

La asistente puede: registrar y corregir identificación y contacto, manejar la agenda, cargar resultados y preparar borradores para revisión. Leer la historia clínica es un permiso clínico aparte que el médico otorga.

## Integraciones simuladas (marcadas en pantalla)
Códigos de verificación, avisos y recordatorios · segundo paso de acceso · pagos y eventos del proveedor · almacenamiento de archivos (solo se guardan sus datos) · PDF generado en el navegador · catálogo de medicamentos de muestra · récipe electrónico desactivado.

## Pruebas realizadas (Playwright, 390 px)
36 comprobaciones automáticas pasaron, sin errores de JavaScript, entre ellas: reserva de visitante sin cuenta clínica; código incorrecto rechazado; confirmación repetida sin duplicado; dos visitantes por el mismo turno, solo uno lo obtiene y el otro ve alternativas; bloqueo y cancelación cambian la disponibilidad; la página pública no revela pacientes ni campos ocultos; asistente con segundo paso, alta y carga; archivo con contenido falso rechazado; asistente no publica ni abre la consulta sin permiso clínico; médico publica y paciente descarga un PDF válido; documento retirado no se abre ni con el enlace anterior; invitación usada o vencida no activa; borrador recuperado tras recargar; nota posterior conserva el original; búsqueda por genérico y sinónimo con presentaciones distintas; editar catálogo o membrete no cambia lo emitido; otro consultorio no se abre aunque se conozca la dirección; retirar un permiso bloquea la acción en la sesión abierta. PDF largo pagina correctamente.

## Pendientes reales
- La parte pública ya está en Supabase (ver `supabase/README.md`): directorio, página pública, turnos libres, reserva atómica sin solapes y enlace de gestión. El resto (cuentas, fichas, documentos, agenda del personal) sigue en el navegador hasta la Etapa 1.
- Cuentas: listo el ajuste para que las cuentas de Altair (metadato `app: 'altair'`) no creen perfil en LinkShop. Falta construir el acceso real (Etapa 1).
- Base de datos: Supabase (Postgres con RLS). Por decidir: proyecto propio o compartido, almacenamiento privado de archivos y PDF en servidor.
- Decisiones externas: documentos de verificación profesional, fuente del catálogo (INHRR), formato legal del récipe y firma electrónica, políticas de conservación y copias, proveedor de pagos, moneda y precio.
- Revisión con asesoría local antes de usar datos de pacientes reales.
