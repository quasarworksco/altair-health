# Altair Health · Procedimiento del piloto (Etapa 8)

Lo técnico está listo y probado. Este documento dice cómo arrancar con un grupo pequeño de consultorios reales, quién atiende qué y qué falta decidir antes de guardar datos de pacientes reales.

## 1. Antes de abrir (dueño)
| Tarea | Dónde | Estado |
|---|---|---|
| Crear la cuenta de soporte en `/app` y agregarla a `altair_admins` | Supabase (una línea de SQL) | Pendiente |
| Redirecciones de Auth: `https://altairhealth.dgp-link.com/app/` | Supabase → Authentication → URL Configuration | Pendiente |
| SMTP propio para correos de recuperación de contraseña | Supabase → Authentication → SMTP | Pendiente |
| Protección de contraseñas filtradas | Supabase → Authentication → Policies | Pendiente |
| Proveedor de SMS o correo para confirmar reservas y enviar recordatorios | A elegir | Pendiente |
| Copias de seguridad diarias / PITR | Supabase → Database → Backups (plan de pago) | Revisar |
| Revisión legal local: datos de pacientes, conservación, entrega de copias | Asesoría en Venezuela | Pendiente |
| Formato legal del récipe y documentos de verificación profesional | Asesoría + gremio | Pendiente |
| Fuente oficial del catálogo (INHRR) y proceso de actualización | A definir | Pendiente |

## 2. Alta de un consultorio del piloto
1. El médico se registra en `altairhealth.dgp-link.com/app/#/registro` y activa su segundo paso.
2. Soporte revisa sus credenciales (M.P.P.S., C.M.) en **Soporte → Consultorios** y aprueba.
3. El médico paga instalación y primer mes (USD 85: USD 70 de instalación + USD 15 del primer mes, en bolívares a tasa BCV o en Binance). Soporte registra el pago en **Plan y pagos** con la referencia del comprobante.
4. El médico configura **Horarios y servicios**, carga su firma y sello (opcional) y publica su **Página pública** (`/medicos/<su-nombre>`).
5. Invita a su asistente desde **Equipo** (enlace de un solo uso, 48 h).
6. Comparte el enlace de su página en WhatsApp, Instagram y Google Business.

## 3. Quién atiende qué
| Situación | Responsable | Cómo |
|---|---|---|
| Solicitudes de ayuda | Soporte DGP | **Soporte → Solicitudes**; responder y cerrar. Meta: respuesta el mismo día hábil. |
| Pagos y renovaciones | Soporte DGP | **Plan y pagos** del consultorio. Un comprobante repetido no duplica el cobro. |
| Paciente olvidó su contraseña | El consultorio | Ficha → **Reiniciar acceso** (confirma la identidad en persona). |
| Personal olvidó su contraseña | El propio usuario | **Olvidé mi contraseña** (requiere SMTP propio). |
| Acceso o retiro de un miembro del equipo | El médico | **Equipo** → retirar permiso, cerrar sesiones o revocar acceso. Aplica al instante. |
| Documento publicado al paciente equivocado | El médico | Documento → **Retirar del portal** (queda como incidente en la bitácora) y avisar a soporte. |
| Solicitud de copia de la historia por un paciente | El médico | **Plan y pagos → Exportar mis datos** y entregar lo que corresponda según la política acordada. |
| Corrección de datos | El consultorio | Ficha → **Corregir datos** (queda en la bitácora). La consulta cerrada solo admite notas posteriores. |
| Acceso clínico de soporte | Soporte, solo si el consultorio lo pide | **Soporte → Acceso de soporte**, con motivo. El médico lo ve en su bitácora. |
| Incidente de seguridad | Dueño de DGP | Cerrar sesiones del afectado, revisar la bitácora, avisar al consultorio en 24 h. |

## 4. Copias y restauración
- **Copia física:** Supabase guarda copias diarias en planes de pago; con PITR se restaura a un minuto exacto. Probar una restauración en un proyecto de prueba antes de abrir el piloto.
- **Copia lógica por consultorio:** **Exportar mis datos** descarga JSON (todo) y CSV (pacientes). Los archivos privados se bajan desde Documentos.
- **Prueba obligatoria antes de ampliar:** restaurar la copia en un proyecto de prueba y repetir el recorrido completo (abajo).

## 5. Recorrido de aceptación (automatizado)
Probado de punta a punta en 57 s, en un teléfono de 390 px, contra la base real:
registro del médico con segundo paso → verificación y primer pago → página publicada → un visitante reserva sin cuenta → el médico registra y cierra la visita → encuentra el medicamento y emite el récipe en PDF → publica un resultado → el paciente activa su portal con su cédula y descarga ambos → el médico pide ayuda → las métricas lo reflejan.

## 6. Métricas del piloto
En **Soporte → Métricas del piloto**, por período: reservas desde la página, reservas confirmadas, atendidas, inasistencias, consultas cerradas, minutos por visita, documentos emitidos y publicados, pacientes invitados y activados, descargas, solicitudes de soporte, renovaciones y cobros fallidos. Son solo conteos y tiempos: ningún dato clínico sale de la base ni va a herramientas de análisis.

## 7. Alertas operativas
- Revisar a diario **Solicitudes abiertas** y **Cobros fallidos**.
- Revisar cada semana los avisos de seguridad y rendimiento de Supabase (Advisors) y los registros de Auth.
- Registrar los problemas del piloto en este repositorio (`docs/piloto-problemas.md`) antes de abrir a más consultorios.

## 8. Después del piloto
Lista de espera, cupos grupales, tutores y representantes, clínicas con varios médicos y sedes, integración con laboratorios, visor DICOM. Priorizar según lo que más tiempo consuma en los consultorios del piloto.
