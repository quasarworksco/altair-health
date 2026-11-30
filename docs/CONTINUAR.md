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

## Siguiente paso: Etapa 3
Archivos y publicación: bucket privado de Supabase Storage con prefijo `altair-`, carga de PDF/JPG/PNG por la asistente (permiso `cargar`), revisión y publicación por el médico, retiro con incidente, descarga del paciente con enlace firmado que vence. Reutilizar `demo/personal.js` (cargar, documentos).

## Pendientes de configuración (dueño)
- Crear su cuenta en `/app` y pedir que se agregue a `altair_admins` (para aprobar médicos en `/app/#/admin`).
- En Supabase → Authentication → URL Configuration: agregar `https://altairhealth.dgp-link.com/app/` a las direcciones de redirección (recuperar contraseña). Para correos reales hace falta un SMTP propio.
- Activar en Supabase la protección de contraseñas filtradas (HaveIBeenPwned).

## Pendientes del dueño
Correo, WhatsApp y redes de Altair Health · forma de cobro · documentos de verificación profesional · fuente del catálogo de medicamentos · formato legal del récipe.

## Mensaje para empezar en la otra cuenta
> Lee `docs/CONTINUAR.md` y los archivos que menciona. Seguimos con la Etapa 3 de Altair Health (archivos y publicación) en Supabase, proyecto dgp-linkshop, tablas `altair_*`. No toques nada de LinkShop. Al terminar, prueba, une a `main` y publica.

## Qué necesita la otra cuenta de Claude
1. Acceso de GitHub al repositorio `quasarworksco/altair-health`.
2. El conector de Supabase con acceso al proyecto `dgp-linkshop`.
3. (Opcional) Un entorno de nube con Chromium para las pruebas de Playwright: viene incluido en Claude Code en la web.
