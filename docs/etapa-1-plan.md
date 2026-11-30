# Etapa 1 · Plan de trabajo (consultorios, cuentas y permisos)

> **Estado: lista (30 nov 2026).** Ver `docs/CONTINUAR.md`. MFA obligatorio y cierre de sesiones se hicieron en la base de datos (sin Edge Function): las políticas exigen `aal2` y que la sesión exista en `auth.sessions`.

Fuente: «Etapa 1» en `docs/guia-producto.md`. Base: Supabase `dgp-linkshop`, tablas `altair_*` (ver `supabase/README.md`).

## Reglas que no se rompen
- No tocar nada de LinkShop (tablas sin prefijo `altair_`, sus funciones y vistas).
- Toda cuenta de Altair se crea con `app: 'altair'` (en `options.data` al registrarse; en `app_metadata` si la crea el servidor).
- Sin datos reales de pacientes. Datos ficticios marcados.
- Cada operación revisa en el servidor (RLS o función) rol, consultorio y permiso.

## Orden sugerido
1. **Cliente Supabase con sesión:** cargar `@supabase/supabase-js` desde CDN en `/demo` (o en una nueva app `/app`) usando la URL y la clave de `assets/supabase.js`.
2. **Registro de médico:** `signUp` con `app: 'altair'` → función `altair_crear_consultorio(...)` (security definer) que crea el consultorio con `verificacion = 'pendiente'`, su página oculta, reglas, servicios por defecto, suscripción al plan `piloto` y la fila en `altair_miembros` (rol `medico`). Registrar en `altair_auditoria`.
3. **Verificación profesional manual:** tabla o rol de administrador de plataforma (`altair_admins`) y función para aprobar/rechazar. Sin aprobación no se publica página ni documentos.
4. **Invitación de asistente:** tabla `altair_invitaciones` (token aleatorio, un solo uso, vence en 48 h). Función para aceptarla que crea la fila en `altair_miembros` con los permisos elegidos.
5. **Pacientes:** alta, edición y archivo en `altair_pacientes` con RLS. Acceso del paciente al portal por cédula + contraseña: la cuenta usa un correo interno derivado del consultorio y la cédula, con `app: 'altair'`, enlazada en `altair_pacientes.user_id`. Invitación de un solo uso.
6. **Seguridad del personal:** límite de intentos (Supabase Auth), recuperación verificada, segundo paso (MFA TOTP de Supabase) obligatorio para médico y asistente, cerrar sesiones (`auth.admin.signOut` desde una Edge Function).
7. **Permisos:** administrativos (agenda, pacientes, cargar, preparar) separados del clínico (`clinico`). Al quitar un permiso, la siguiente petición ya falla (RLS lee `altair_miembros` en cada consulta).
8. **Auditoría:** altas, cambios de rol, invitaciones, revocaciones y accesos de soporte en `altair_auditoria`.
9. **Pantallas:** reutilizar las del prototipo (`demo/app.js`, `demo/personal.js`), cambiando el estado local por consultas a Supabase. Mantener `DESIGN.md`.

## Criterios de aceptación (de la guía)
- Con dos consultorios ficticios, cada uno abre solo sus recursos, aunque conozca el id de un recurso ajeno.
- Una invitación vencida o usada no activa una cuenta.
- Retirar un permiso impide reutilizar una sesión previa para esa acción.
- Además: una cuenta de Altair no crea perfil en `public.profiles` de LinkShop.

## Al terminar
Correr las pruebas de Playwright, revisar `get_advisors` de Supabase, borrar datos de prueba, actualizar `docs/CONTINUAR.md`, unir a `main` y publicar.
