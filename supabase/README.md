# Base de datos de Altair Health (Supabase)

- **Proyecto:** `dgp-linkshop` (ref `oubyfnzvtbfhduiynqia`, región São Paulo). Se comparte con LinkShop.
- **Aislamiento:** todo lo de Altair lleva el prefijo `altair_` (tablas y funciones). No se tocó nada de LinkShop.
- **Conexión en la web:** `assets/supabase.js`, con la URL y la clave publicable. La clave es pública por diseño: con RLS solo deja llamar a las funciones públicas.

## Migraciones aplicadas (historial en Supabase)
| Versión | Nombre | Qué hace |
|---|---|---|
| 20261129044811 | `altair_esquema_base` | Tablas `altair_*` (consultorios, páginas, reglas de agenda, servicios, horarios, feriados, bloqueos, pacientes, citas, miembros, consultas, documentos, auditoría, planes, suscripciones, eventos de pago). RLS en todas. Restricción que impide citas solapadas por consultorio. Políticas para el personal por pertenencia al consultorio (`altair_es_miembro`, `altair_es_medico`). |
| 20261129044934 | `altair_funciones_publicas` | Funciones públicas: `altair_directorio`, `altair_pagina_publica`, `altair_disponibilidad`, `altair_reservar` (atómica e idempotente, con límite por contacto), `altair_cita`, `altair_cancelar` (respeta el plazo), `altair_reprogramar` (conserva el turno hasta confirmar el nuevo). Turnos calculados en hora de Caracas. |
| 20261129045010 | `altair_datos_demo` | Plan piloto (USD 30/mes + USD 70 de instalación), tres consultorios ficticios, servicios, horarios, feriados, citas de muestra y un bloqueo. |
| 20261129050148 | `linkshop_ignorar_cuentas_altair` | Ajusta `handle_new_user` de LinkShop: si la cuenta trae `app = 'altair'` (en `app_metadata` o `user_metadata`), no crea perfil de LinkShop. El resto de LinkShop queda igual. |

| (Etapa 1) | `altair_etapa1_cuentas` | Administradores, invitaciones con token cifrado (un solo uso, 48 h), permisos por consultorio (`altair_puede`), sesión viva y segundo paso exigidos en el servidor, cerrar sesiones, verificación profesional, portal del paciente y bitácora. Copia en `supabase/migraciones/`. |
| (Etapa 1) | `altair_mi_cuenta_sesion`, `altair_comprobar_activacion` | La app sabe si su sesión fue cerrada; la cédula se comprueba antes de crear la cuenta del paciente. |
| (Etapa 2) | `altair_etapa2_historia` | Consultas: el médico abre y edita su borrador; un disparador bloquea editar lo cerrado y cambiar autor o paciente. Cierre, notas posteriores (con autor y fecha) y línea de tiempo por funciones que revisan el permiso. |
| (Etapa 3) | `altair_etapa3_archivos`, `altair_etapa3_descarga_paciente` | Bucket privado `altair-archivos`, políticas de Storage por consultorio y paciente, registrar, publicar, retirar y descartar archivos. |
| (Etapa 4) | `altair_etapa4_documentos`, `altair_etapa4_lista_documentos` | Catálogo de medicamentos y favoritos, folios, crear, guardar, enviar a revisión, aprobar (congela membrete y paciente), anular y sustituir documentos. |
| (Etapa 5) | `altair_etapa5_firma_sello` | Firma y sello del médico (`altair_firmas`, solo el médico) y aprobar con la opción de estamparlos. |
| (Etapa 7) | `altair_etapa7_agenda_personal`, `altair_etapa7_contacto_opcional` | Agenda del personal, configuración de horarios, servicios, reglas y feriados, y publicar u ocultar la página. |
| (Etapa 6) | `altair_etapa6_suscripcion` | Estados del plan, eventos de pago idempotentes registrados por soporte, exportación, planes configurables y acceso clínico excepcional auditado. |
| (Etapa 8) | `altair_etapa8_piloto` | Métricas del piloto sin datos clínicos, registro de descargas y solicitudes de ayuda. |

## Qué está en línea y qué no
- **En línea (Supabase):** directorio de la página principal, página pública del médico, turnos libres, reservas, enlace de gestión (cancelar y reprogramar), precio del plan.
- **En línea desde la Etapa 1 (`/app`):** cuentas del personal y del paciente, fichas de pacientes, equipo, invitaciones, verificación y bitácora.
- **En línea desde la Etapa 2:** consultas, notas posteriores y línea de tiempo.
- **En línea desde la Etapa 3:** carga privada de resultados, publicación al portal, retiro con incidente y descarga del paciente.
- **En línea desde la Etapa 4:** récipes, órdenes, referencias, informes y constancias en PDF con folio; catálogo de medicamentos.
- **En línea desde la Etapa 5:** firma y sello cargados del médico.
- **En línea desde la Etapa 7:** agenda del personal y página pública real en `/medicos/<slug>`.
- **En línea desde la Etapa 6:** plan y pagos, exportación de datos y panel de soporte.
- **El prototipo (`/demo`)** queda solo como recorrido de demostración con datos ficticios.

## Cuentas de Altair en este proyecto
El proyecto comparte el sistema de cuentas con LinkShop. Para que un médico, asistente o paciente de Altair **no** reciba perfil de LinkShop, toda cuenta de Altair se crea con el metadato `app: 'altair'`:

```js
supabase.auth.signUp({ email, password, options: { data: { app: 'altair', full_name } } })
```

Para invitaciones creadas desde el servidor, usar `app_metadata: { app: 'altair' }`, que el usuario no puede cambiar. Probado: una cuenta con `app: 'altair'` no crea perfil en LinkShop; una cuenta normal de LinkShop lo sigue creando.

Las citas de muestra no tienen datos reales. No guardar pacientes reales hasta la revisión legal (Etapa 8).
