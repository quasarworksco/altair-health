# Altair Health
## Consultorio digital para Venezuela
## Guía de producto y prompts por etapas

**Producto.** Altair Health es una plataforma web por suscripción mensual para médicos y consultorios venezolanos. Cada consultorio tiene una página pública informativa con su marca, una agenda para reservar citas cuando haya cupos y un espacio privado para el personal y sus pacientes. El personal registra pacientes y visitas, organiza resultados, genera PDFs y publica documentos en el portal de pacientes.

**Usuario inicial.** Médico independiente de medicina general o interna con una asistente. El médico paga y el paciente activa su cuenta con cédula y contraseña propia. El producto habla español de Venezuela, usa «récipe» y presenta fechas y horas en America/Caracas.

**Cómo usar esta guía.** Pega el prompt maestro en tu herramienta de desarrollo o compártelo con tu programador. Luego copia una etapa a la vez. Los criterios de aceptación sirven para revisar cada entrega antes de avanzar.

## Prompt maestro

> Actúa como equipo de producto, diseño y desarrollo. Construye Altair Health, un consultorio digital para Venezuela siguiendo la etapa que te indique. Si existe un proyecto, revisa su estructura y reutiliza sus componentes. Si se inicia desde cero, documenta una arquitectura web con base de datos relacional, autenticación, almacenamiento privado de archivos y generación de PDFs en el servidor.
>
> El sistema tiene cuatro perfiles: médico, asistente, paciente y administrador de plataforma. Cada usuario tiene su cuenta. Cada ficha, consulta, documento y archivo pertenece a un consultorio y el servidor comprueba el rol, el vínculo con el consultorio y el permiso sobre el recurso en cada operación. La cédula identifica al paciente y admite los tipos de documento que se habiliten. Usa un identificador interno para cada persona y ficha. Un médico puede asignar o revocar accesos. El paciente ve solo los documentos publicados para él. La página pública tiene su propia ruta y solo muestra campos aprobados por el médico y horarios disponibles. Los visitantes pueden reservar con un contacto verificado. El acceso a documentos y a la historia clínica conserva su autenticación y permisos.
>
> Diseña una interfaz en español con navegación móvil. En el escritorio del médico, prioriza Buscar paciente, Nueva consulta y Documentos pendientes. En el portal del paciente, prioriza Mis documentos y Descargar PDF. Usa datos ficticios en desarrollo, pruebas y demos.
>
> Implementa solo la etapa solicitada y conserva lo aprobado anteriormente. Devuelve las pantallas y flujos, los cambios de datos y permisos, las instrucciones para ejecutar la entrega, las pruebas realizadas y los pendientes reales. Marca las integraciones simuladas. Protege los secretos, conserva el historial clínico y registra las acciones sensibles. Para recetas, deja la modalidad electrónica desactivada hasta que se valide su uso en Venezuela para el tipo de documento y medicamento.
>
> Antes de declarar completa una etapa, ejecuta sus criterios de aceptación y describe cualquier punto sin verificar. Si una decisión externa está pendiente, configúrala como opción y continúa con las partes independientes.

## Etapa 0 · Alcance y prototipo

**Prompt.** Diseña un prototipo navegable con datos ficticios y tres recorridos. El médico se registra, configura su consultorio y elige un plan. La asistente da de alta a un paciente y prepara un resultado para revisión. El médico documenta la visita, genera un récipe de demostración y publica un informe. El paciente abre la página pública del médico, reserva un turno disponible, activa su cuenta clínica y descarga el informe. Incluye pantallas de acceso, pacientes, línea de tiempo, consulta, documentos, equipo, facturación, administración, edición de la página pública, calendario del consultorio y reserva de citas. Define qué campos necesitan las plantillas de medicina general y qué acciones requieren aprobación del médico.

**Aceptación.** Una persona puede seguir los recorridos desde el teléfono y reconocer en cada paso qué se guarda, quién puede ver el contenido y cuándo se publica. Los botones de prueba no registran pacientes reales ni cobran dinero.

## Etapa 1 · Consultorios, cuentas y permisos

**Prompt.** Implementa registro de médicos, verificación profesional manual, configuración del consultorio y cuenta de asistente por invitación. Incluye nombre, especialidad, datos profesionales configurables, logo y contacto. Implementa alta, edición y archivo de pacientes. Permite acceso por cédula y contraseña dentro del portal del consultorio. Usa invitaciones de un solo uso con vencimiento. Incluye recuperación verificada, límites de intentos, verificación en dos pasos para el personal y revocación de sesiones. Separa permisos administrativos de permisos clínicos. Registra cambios de rol, altas y revocaciones.

**Aceptación.** Con dos consultorios ficticios, verifica que cada uno solo abre sus recursos, incluso si conoce la dirección de un recurso ajeno. Prueba que una invitación vencida o usada no activa una cuenta y que retirar un permiso impide reutilizar una sesión previa para esa acción.

## Etapa 2 · Pacientes e historia clínica

**Prompt.** Implementa la ficha del paciente con identificación, contacto, antecedentes, alergias, medicamentos habituales y línea de tiempo. Cada consulta tiene fecha, profesional, motivo, evolución, signos vitales, evaluación, diagnóstico cuando corresponda, plan, indicaciones y seguimiento. Incluye guardado automático de borradores, cierre y notas posteriores fechadas con autor. Permite vincular resultados tardíos a la visita original. Distingue archivar una ficha, corregir datos y revocar acceso. Incluye búsqueda por cédula o nombre y filtros por fecha o tipo de visita.

**Aceptación.** El médico registra una primera visita y un control, recupera un borrador después de recargar la página y añade una nota a una consulta cerrada. La nota conserva el contenido original. El paciente puede consultar únicamente el contenido publicado.

## Etapa 3 · Archivos y publicación

**Prompt.** Implementa carga privada de PDF, JPG y PNG con límites configurables, validación de formato y revisión de archivos. Clasifica los adjuntos por tipo, fecha, origen, paciente y visita. Permite que la asistente cargue archivos para revisión. El médico confirma el destinatario y publica. Permite retirar del portal un archivo publicado por error, conservar la auditoría y registrar el incidente. Usa avisos sin información clínica y comprueba permisos al descargar. Diferencia el informe radiológico y la imagen de referencia. Deja el visor DICOM para expansión.

**Aceptación.** Una asistente sube un examen, el médico lo publica y el paciente lo descarga. Un archivo pendiente o retirado deja de estar disponible para el paciente, incluido el acceso mediante el enlace anterior según el mecanismo de descarga aplicado.

## Etapa 4 · PDFs y catálogo venezolano

**Prompt.** Crea plantillas para récipe, orden de laboratorio, orden de imagen, referencia, informe, constancia y resumen clínico. Permite agregar plantillas configurables con campos del paciente y del consultorio. Reutiliza los datos de la visita, ofrece vista previa y genera PDFs imprimibles con paginación, fecha, folio y campos profesionales adecuados. Guarda una versión final con autor y fecha. Permite anular o sustituir una versión emitida registrando el motivo. Distingue borrador, listo para imprimir, publicado, anulado y sustituido cuando esos estados correspondan.
>
> Implementa un catálogo editable con principio activo o DCI, sinónimos de búsqueda, marca, laboratorio, forma farmacéutica, concentración, presentación, registro sanitario cuando se haya verificado, fuente, fecha de revisión y estado. Busca por genérico o marca y ofrece filtro opcional por laboratorio. Añade favoritos por médico y entrada manual identificada. El médico completa y confirma las indicaciones. Conserva en cada versión del récipe los datos que se usaron al emitirla. Usa datos de muestra identificados hasta contar con una fuente revisada para producción.

**Aceptación.** Desde una misma visita, el médico puede buscar un medicamento, distinguir dos presentaciones, completar sus indicaciones y preparar el récipe y una orden sin reescribir la cédula. Los PDFs se leen bien al imprimir, incluso con texto largo. Editar el catálogo o el membrete no cambia un PDF ya guardado.

## Etapa 5 · Firma, sello y emisión

**Prompt.** Permite al médico configurar datos profesionales e imagen de sello o firma para los formatos que se autoricen. Protege esos recursos y exige aprobación explícita del médico para cada emisión. Implementa el flujo de PDF imprimible con el formato validado para firma física. Diseña un flujo independiente para la emisión electrónica con un proveedor o mecanismo validado para Venezuela. Incluye verificación del documento, cuando corresponda, con exposición mínima de datos. Deja los casos con exigencias especiales deshabilitados hasta contar con reglas confirmadas.

**Aceptación.** La asistente puede preparar un borrador autorizado y el médico es quien puede aprobarlo. El sistema distingue preparación para impresión de emisión electrónica. Una versión anulada se identifica como tal. La emisión electrónica real solo se habilita después de validar formatos, firma y recepción para los casos incluidos.

## Etapa 6 · Suscripción y panel de administración

**Prompt.** Crea un plan mensual para el piloto y deja configurables precio, moneda, cupos de asistentes y almacenamiento. Implementa alta, renovación, cobro fallido, período de gracia, cancelación y reactivación. Usa un entorno de pruebas para la integración de pagos y confirma la liquidación, moneda, cobro recurrente y comprobantes con el proveedor disponible para el proyecto. Registra eventos de pago sin duplicar cobros o cambios de estado al recibirlos de nuevo. Crea un panel para verificar médicos, gestionar planes y atender soporte con acceso clínico excepcional y auditado. Define el flujo de exportación y continuidad al cancelar.

**Aceptación.** Prueba un alta, una renovación, un pago fallido, un evento repetido y una cancelación. El estado de la cuenta coincide con el pago registrado y el flujo de exportación sigue la política acordada.

## Etapa 7 · Página pública y agenda de citas

**Prompt.** Genera una página pública por médico o consultorio a partir de los datos completados en su perfil. Ofrece una URL propia, por ejemplo `tumarca.com/medicos/dra-garcia`. Muestra solo los campos que el médico seleccione para publicar, como nombre profesional, especialidad, foto o logo, descripción, servicios, ubicación y contacto. Incluye vista previa, publicación y opción de ocultar la página. En móvil, deja visibles las acciones **Agendar cita** y **Entrar al portal**. Excluye expedientes, cédulas, citas ajenas, credenciales y firmas cargadas desde la configuración privada.

> Crea un calendario editable por el médico y las asistentes autorizadas. Permite configurar días de atención, horas, duración por tipo de consulta, pausas, feriados, ausencias, reservas manuales y períodos bloqueados. Para el piloto usa un cupo por profesional y franja, con hora de Venezuela. Muestra solo los turnos que el servidor calcule como disponibles. Si no hay cupos, muestra «No hay horarios disponibles» y permite buscar otra fecha.
>
> Permite que un paciente nuevo elija servicio, fecha y hora, ingrese nombre y un teléfono o correo y verifique ese contacto para confirmar la reserva. Un paciente con sesión iniciada puede reservar desde su cuenta. La cita de un visitante queda disponible en la agenda para que el personal la vincule a una ficha existente o registre al paciente al llegar. La reserva por sí sola no concede acceso al portal clínico.
>
> Al confirmar, comprueba el horario y guarda la cita de forma atómica en el servidor. Evita solapamientos entre reservas web y manuales. Si otro paciente toma ese turno mientras se completa el formulario, muestra alternativas disponibles. Procesa intentos repetidos de confirmación sin crear duplicados. Envía confirmaciones y recordatorios con datos mínimos. Permite cancelar o reprogramar mediante sesión o enlace de gestión verificado y aplica los plazos configurados por el consultorio. Guarda el historial y permite marcar la cita como atendida o como inasistencia. Al reprogramar, conserva el turno original hasta que el nuevo quede confirmado.

**Aceptación.** El médico publica su perfil con los campos que eligió. Un visitante puede reservar desde el teléfono sin crear una cuenta clínica. Dos visitantes intentan confirmar el mismo turno y solo uno lo obtiene. Un bloqueo del consultorio desaparece de la disponibilidad. Al cancelar, el horario vuelve a estar disponible si sigue habilitado. La web pública no revela quién ocupa otros turnos ni muestra datos privados del perfil.

## Etapa 8 · Piloto, operación y lanzamiento

**Prompt.** Prepara un entorno de pruebas y un procedimiento de lanzamiento para un grupo pequeño de consultorios. Verifica aislamiento, permisos, descargas privadas, auditoría, cifrado, recuperación de credenciales y restauración de copias de seguridad. Define quién atiende incidentes y solicitudes de acceso, copia y corrección. Revisa conservación de expedientes, accesos del personal y tratamiento de datos con asesoría local antes de trabajar con pacientes reales. Configura alertas operativas y métricas sin enviar contenido clínico a herramientas de análisis.

**Aceptación.** El equipo restaura una copia de prueba y completa el recorrido desde la activación del consultorio hasta la descarga de un documento, incluyendo la reserva desde la página pública. Mide reservas confirmadas, inasistencias, tiempo de registro por visita, tiempo de generación de PDF, activación de pacientes, descargas logradas, solicitudes de soporte y renovaciones. Registra los problemas del piloto antes de ampliar el acceso.

## Datos principales y reglas de negocio

| Entidad | Relación o regla |
|---|---|
| Consultorio | Tiene profesionales, asistentes, pacientes, configuración de marca y suscripción. |
| Usuario y rol | El permiso se asigna al usuario en el consultorio. Cada persona accede con su propia cuenta. |
| Paciente y ficha clínica | La ficha está vinculada al consultorio. El identificador interno se conserva si se corrige la cédula. |
| Consulta | Pertenece a una ficha y registra su profesional, fecha, estado y notas posteriores. |
| Archivo | Pertenece a una ficha, puede asociarse a una consulta y se guarda en almacenamiento privado. |
| Documento PDF y versión | Se relaciona con el paciente, el emisor y, si aplica, la visita. Cada versión final conserva los datos aprobados. |
| Medicamento y producto comercial | El principio activo puede tener varias presentaciones y varios laboratorios. |
| Perfil público | Guarda los campos autorizados para publicación y una URL propia. |
| Horario, bloqueo y cita | El horario define la oferta. Los bloqueos y las citas ocupan franjas por profesional. Una cita confirmada puede vincularse a la ficha autorizada. |
| Suscripción y pago | Mantienen estado de servicio e historial de renovaciones. |
| Evento de auditoría | Registra quién actuó, qué acción realizó, sobre qué registro y cuándo. |

## Decisiones para el lanzamiento en Venezuela

- **Credenciales profesionales.** Definir qué documentos de verificación se piden, quién los revisa y qué campos profesionales aparecen en cada plantilla.
- **Catálogo comercial.** Confirmar una fuente utilizable y un proceso de actualización. El Instituto Nacional de Higiene «Rafael Rangel» es una referencia para registro sanitario. Revisar [documentación institucional sobre registro de especialidades farmacéuticas](https://docs.bvsalud.org/biblioref/2022/04/1366969/propuesta-de-actualizacion-de-los-requisitos-legales-exigidos-_gQ7T48l.pdf).
- **Récipes y firma.** Validar formato vigente, DCI, firma, modalidades de entrega, medicamentos con requisitos especiales y aceptación en farmacias. Revisar como punto de partida la [Gaceta Oficial 40.396](https://virtual.urbe.edu/gacetas/40396.pdf) y el [Decreto Ley sobre Mensajes de Datos y Firmas Electrónicas](https://venezuela.justia.com/federales/decretos/decreto-n-1-204/gdoc/).
- **Políticas clínicas.** Definir reglas de acceso, conservación, entrega de copias y notificación de incidentes con los consultorios del piloto.
- **Facturación.** Elegir moneda, medio de cobro y comprobantes después de validar el proveedor y la operación local.

## Después del piloto

Lista de espera, agenda con cupos grupales, tutores y representantes, clínicas con varios médicos y sedes, integraciones con laboratorios, visor DICOM e intercambio de datos con otros sistemas. Prioriza cada módulo según qué tareas consumen más tiempo en los consultorios del piloto y qué políticas de acceso necesita.

**Resultado esperado de la primera entrega funcional.** Un médico publica su página, un paciente reserva un turno disponible y el médico registra la visita. Durante la consulta encuentra un medicamento del catálogo, genera el récipe para impresión y publica un resultado. El paciente entra con su cédula y descarga el resultado desde su teléfono.
