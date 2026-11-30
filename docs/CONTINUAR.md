# Cómo seguir con Altair Health (traspaso entre sesiones)

Léelo junto con `AGENTS.md`, `CONTEXTO-DGP.md`, `PRODUCT.md`, `DESIGN.md`, `supabase/README.md` y `docs/etapa-0.md`.

## Estado al 30 nov 2026
- **Sitio:** https://altairhealth.dgp-link.com (GitHub Pages desde `main`). Rediseño editorial según el Estándar de diseño DGP: fotografía real (`assets/fotos/`), GSAP + ScrollTrigger + Lenis en `assets/vendor/`, estilos en `assets/sitio.css` y movimiento en `assets/sitio.js`. Sistema en `DESIGN.md`.
- **Páginas:** inicio (`/`), etapas (`/etapas/`), aplicación real (`/app/`), prototipo (`/demo/`).
- **Etapa 0 y Etapa 1: listas.** `/app` tiene cuentas reales en Supabase: registro de médico, verificación por soporte, segundo paso (TOTP) obligatorio para el personal, invitaciones de asistente y de paciente (un solo uso, 48 h), permisos administrativos y clínico separados, cerrar sesiones, revocar acceso, fichas de pacientes (alta, corrección, archivo), portal del paciente con cédula y contraseña, y bitácora.
- **Supabase:** proyecto `dgp-linkshop` (ref `oubyfnzvtbfhduiynqia`), compartido con LinkShop. Todo lo de Altair lleva el prefijo `altair_`. Migraciones de la Etapa 1: `altair_etapa1_cuentas`, `altair_mi_cuenta_sesion`, `altair_comprobar_activacion` (copia en `supabase/migraciones/`).
- **Cuentas:** se crean con `app: 'altair'` (LinkShop no les crea perfil). Pacientes: correo interno `p.<tipo><cedula>.<slug>@portal.altairhealth.dgp-link.com` (ver `altair_correo_portal`).
- **Pruebas:** 45 del servidor y 38 en el navegador (390 px). Datos de prueba borrados: solo quedan los 3 consultorios de muestra.

## Etapa 2: lista (30 nov 2026)
Consultas en `altair_consultas` desde `/app`: borrador que se guarda solo (cada 0,7 s, en el servidor), cierre (`altair_cerrar_consulta`), notas posteriores (`altair_nota_consulta`), línea de tiempo con filtros (`altair_linea_tiempo`). Un disparador impide editar una consulta cerrada y que se cambie el autor o el paciente. Migración `altair_etapa2_historia`. 24 pruebas.

## Etapa 3: lista (30 nov 2026)
Bucket privado `altair-archivos` (10 MB, PDF/JPG/PNG) con ruta `<consultorio>/<paciente>/<archivo>`. Políticas en `storage.objects`: sube quien tiene `cargar`; leen el personal con `cargar` o `clinico` y el paciente solo si el documento está publicado para él (`altair__paciente_puede_archivo`). Funciones: `altair_registrar_archivo`, `altair_publicar_documento` (exige verificación profesional y confirmar el destinatario), `altair_retirar_documento` (incidente en bitácora), `altair_descartar_documento`, `altair_documentos_consultorio`. La app revisa los primeros bytes del archivo. Descarga del paciente con enlace firmado de 60 s. Migraciones `altair_etapa3_archivos` y `altair_etapa3_descarga_paciente`. 24 pruebas.

## Etapa 4: lista (30 nov 2026)
Documentos emitidos en `altair_documentos` (récipe, orden de laboratorio, orden de imagen, referencia, informe, constancia, resumen). Flujo: `altair_crear_documento` (permiso `preparar`) → `altair_guardar_documento` (borrador que se guarda solo) → `altair_enviar_revision` (asistente) → `altair_aprobar_documento` (médico: folio por consultorio en `altair_folios` y copia congelada de membrete y paciente en `contenido.emision`) → `altair_publicar_documento` → `altair_anular_documento` / `altair_sustituir_documento` (nueva versión con `sustituye`). Catálogo `altair_medicamentos` (12 de muestra marcados «sin verificar» + los del consultorio) y `altair_favoritos`. PDF en el navegador con `assets/pdf.js` (compartido con el prototipo) desde el contenido congelado. 25 pruebas.

## Etapa 5: lista (30 nov 2026)
Firma y sello cargados en `altair_firmas` (solo el médico: RLS con `altair_es_medico`), guardados como JPEG reducido en el navegador. `altair_aprobar_documento(p_id, p_con_firma)` copia la firma y el sello a `contenido.emision.estampado` al emitir; cambiarlos después no altera lo emitido. `assets/pdf.js` ahora incrusta imágenes JPEG y acepta `marca` y `pie` (los documentos reales no dicen «prototipo»). Firma electrónica: apagada. 13 pruebas.
Ojo: en `app/app.js` la constante `URL` es la dirección de Supabase; para el `URL` del navegador usa `window.URL`.

## Etapa 7: lista (30 nov 2026)
Agenda del personal en `/app/#/m/agenda` (permiso `agenda`): `altair_agenda_dia`, `altair_cita_manual` (atómica, choca con la restricción de solapes), `altair_estado_cita` (atendida, inasistencia, cancelada, con historial), `altair_vincular_cita`, `altair_bloquear` / `altair_desbloquear`, `altair_guardar_agenda` y `altair_config_agenda` (horarios, servicios, reglas, feriados). Página pública: `altair_guardar_pagina` (solo el médico; publicar exige verificación). La página pública real vive en `/medicos/` (reutiliza `demo/app.js` con `window.ALTAIR_PUBLICO = true`: sin barra del prototipo, sin código simulado, sin datos ficticios de respaldo). Dirección corta `/medicos/<slug>` gracias a `404.html`. 22 pruebas.
Pendiente del dueño: proveedor de SMS o correo para confirmar el contacto del visitante y enviar recordatorios (hoy la reserva pública se confirma sin código; el servidor limita las reservas por contacto).

## Etapa 6: lista (30 nov 2026)
Suscripción sin pasarela: soporte registra cada pago en `/app/#/admin/consultorio/<id>` con `altair_registrar_evento_pago` (la clave `tipo:método:referencia` evita duplicados). Estados: `pendiente` (consultorio nuevo) → `activa` → `gracia` (cobro fallido o 7 días tras vencer) → `suspendida` (efectiva, calculada en `altair__estado_plan`) / `cancelada` (oculta la página, conserva los datos) → reactivación. Publicar exige plan activo o en gracia. El médico ve `Plan y pagos` y exporta todo (`altair_exportar`, JSON y CSV). Soporte: planes configurables (`altair_admin_guardar_plan`) y acceso clínico excepcional con motivo (`altair_soporte_ficha`), que queda en la bitácora del médico. 25 pruebas.

## Etapa 8: preparada (30 nov 2026)
Métricas sin contenido clínico (`altair_metricas`), registro de descargas (`altair_descargas`, `altair_registrar_descarga`), solicitudes de ayuda (`altair_solicitudes`, `altair_pedir_ayuda`, `altair_responder_solicitud`). Recorrido completo de aceptación probado en 57 s. Procedimiento en `docs/piloto.md`. Falta lo del dueño (sección 1 de ese documento) y arrancar con consultorios reales.

## Lista para trabajar (30 nov 2026)
- **Paleta y fuente:** azul marino, celeste y blanco; una sola fuente (Plus Jakarta Sans). Ver `DESIGN.md`.
- **Inicio:** sin menciones de prototipo ni de etapas. Botones: «Registrar mi consultorio» y «Hablar con un asesor» (WhatsApp de DGP). El directorio del inicio es un ejemplo ilustrativo que no toca la base. Se quitó la barra de prueba de DGP (`assets/dgp-trial.js`). `/etapas` y `/demo` siguen existiendo, pero sin enlaces y con `noindex`.
- **Base limpia:** sin consultorios, pacientes, archivos ni cuentas de prueba. Solo queda la cuenta principal de soporte (info@dgpglobalgroup.com), el plan («Plan Consultorio», USD 15) y la tasa BCV.
- **Centro de control** (`/app/#/admin`): indicadores, ingresos de 6 meses, tasa BCV de 30 días, pagos por verificar con comprobante, médicos por verificar, planes por vencer, solicitudes, últimos pagos y uso.
- **Pago del médico:** en Plan y pagos reporta monto, moneda, método, referencia, fecha y comprobante (bucket privado `altair-comprobantes`). Soporte aprueba o rechaza; al aprobar se actualiza el plan.
- **Equipo de soporte** (`/app/#/admin/equipo`): invitar por enlace de un solo uso (48 h, `/app/#/equipo/<token>`), permisos por persona (pagos, verificación, solicitudes, planes, acceso clínico, equipo), desactivar o quitar (cierra sus sesiones). La cuenta principal no se puede modificar. Bitácora de soporte (`altair_admin_bitacora`) con cada acción.
- **Seguridad:** cada función de soporte exige su permiso en el servidor (`altair_admin_puede`). Cierre por inactividad: 15 min en soporte, 30 min en el consultorio.
- **Perfil:** `altair_perfiles` (nombre, saludo, foto JPEG de 256 px) y `altair_guardar_perfil`. Menú de cuenta arriba a la derecha; saludo según la hora en el escritorio y el centro de control.
- **Guía interna:** `/guia` (noindex), con funciones, situaciones por resolver, récipe y lista para el abogado.
- **Pruebas:** se hacen contra la base real con cuentas `prueba.*@pruebas.altairhealth.dgp-link.com` y se borran al terminar. Nunca dejar datos de prueba.
- Migración: `supabase/migraciones/20261130_altair_equipo_admin.sql`. Prueba de punta a punta: 31 de 31.

## Pruebas (scratchpad de la sesión, no en el repositorio)
Etapa 1: 34 + 45 de servidor · Etapa 2: 24 · Etapa 3: 24 · Etapa 4: 25 · Etapa 5: 13 · Etapa 6: 25 · Etapa 7: 22 · Etapa 8 (recorrido completo): 15. Borrar los datos de prueba al terminar (`prueba.*@pruebas.altairhealth.dgp-link.com`); los archivos de Storage se borran con la API de Storage, no con SQL.

## Pendientes de configuración (dueño)
- Crear su cuenta en `/app` y pedir que se agregue a `altair_admins` (para aprobar médicos en `/app/#/admin`).
- En Supabase → Authentication → URL Configuration: agregar `https://altairhealth.dgp-link.com/app/` a las direcciones de redirección (recuperar contraseña). Para correos reales hace falta un SMTP propio.
- Activar en Supabase la protección de contraseñas filtradas (HaveIBeenPwned).

## Pendientes del dueño
Correo, WhatsApp y redes de Altair Health · forma de cobro · documentos de verificación profesional · fuente del catálogo de medicamentos · formato legal del récipe.

## Mensaje para empezar en la otra cuenta
> Lee `docs/CONTINUAR.md` y los archivos que menciona. Las 9 etapas están construidas. Seguimos con el piloto de Altair Health (docs/piloto.md) en Supabase, proyecto dgp-linkshop, tablas `altair_*`. No toques nada de LinkShop. Al terminar, prueba, une a `main` y publica.

## Qué necesita la otra cuenta de Claude
1. Acceso de GitHub al repositorio `quasarworksco/altair-health`.
2. El conector de Supabase con acceso al proyecto `dgp-linkshop`.
3. (Opcional) Un entorno de nube con Chromium para las pruebas de Playwright: viene incluido en Claude Code en la web.
