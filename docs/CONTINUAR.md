# Cómo seguir con Altair Health (traspaso entre sesiones)

Léelo junto con `AGENTS.md`, `CONTEXTO-DGP.md`, `PRODUCT.md`, `DESIGN.md`, `supabase/README.md` y `docs/etapa-0.md`.

## Estado al 29 nov 2026
- **Sitio:** https://altairhealth.dgp-link.com (GitHub Pages desde `main`). Prototipo en `/demo`.
- **Hecho:** Etapa 0 completa (página principal + prototipo navegable con cuatro recorridos). Logo de `assets/logo/`, paleta y animaciones en `DESIGN.md`. Precio del plan piloto: USD 30 al mes por médico + USD 70 de instalación (pago único).
- **Supabase:** proyecto `dgp-linkshop` (ref `oubyfnzvtbfhduiynqia`), compartido con LinkShop. Todo lo de Altair lleva el prefijo `altair_`. En línea: directorio, página pública, turnos libres, reservas atómicas y enlace de gestión (`assets/supabase.js`).
- **Cuentas:** el disparador de LinkShop ignora las cuentas con metadato `app: 'altair'`. Toda cuenta de Altair debe crearse con esa marca.
- **Pruebas:** 36 comprobaciones de Playwright (reservas contra Supabase, permisos, publicación, descargas). Después de probar, borrar las citas de prueba (`nombre`/`contacto` con «prueba»).

## Siguiente paso: Etapa 1
Cuentas reales en Supabase Auth (médico, asistente, paciente) con `app: 'altair'`, tabla `altair_miembros`, y pasar fichas, consultas, documentos y la agenda del personal del navegador a las tablas `altair_*` (las políticas RLS por pertenencia ya existen). Plan paso a paso en `docs/etapa-1-plan.md`. La guía completa del producto, con todas las etapas, está en `docs/guia-producto.md`.

## Pendientes del dueño
Correo, WhatsApp y redes de Altair Health · forma de cobro · documentos de verificación profesional · fuente del catálogo de medicamentos · formato legal del récipe.

## Mensaje para empezar en la otra cuenta
> Lee `docs/CONTINUAR.md`, `docs/etapa-1-plan.md` y los archivos que mencionan. Seguimos con la Etapa 1 de Altair Health: cuentas reales en Supabase (proyecto dgp-linkshop, tablas `altair_*`, cuentas con `app: 'altair'`). No toques nada de LinkShop. Al terminar, prueba, une a `main` y publica.

## Qué necesita la otra cuenta de Claude
1. Acceso de GitHub al repositorio `quasarworksco/altair-health`.
2. El conector de Supabase con acceso al proyecto `dgp-linkshop`.
3. (Opcional) Un entorno de nube con Chromium para las pruebas de Playwright: viene incluido en Claude Code en la web.
