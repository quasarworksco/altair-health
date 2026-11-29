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

## Qué está en línea y qué no
- **En línea (Supabase):** directorio de la página principal, página pública del médico, turnos libres, reservas, enlace de gestión (cancelar y reprogramar), precio del plan.
- **Todavía local (demo en el navegador):** cuentas del personal y del paciente, fichas, consultas, documentos, agenda del personal, equipo y bitácora. Se conectan en la Etapa 1, con cuentas.

## Pendiente antes de crear cuentas
El proyecto tiene un disparador de LinkShop (`trg_on_auth_user_created` → `handle_new_user`) que crea un perfil de LinkShop por cada cuenta nueva. Antes de abrir cuentas de Altair hay que elegir:
1. Un proyecto de Supabase propio para Altair (recomendado: datos clínicos aparte), o
2. Ajustar ese disparador para que ignore las cuentas marcadas como de Altair.

Las citas de muestra no tienen datos reales. No guardar pacientes reales hasta la revisión legal (Etapa 8).
