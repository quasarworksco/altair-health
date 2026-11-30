# Altair Health · sistema visual

Un solo sistema para todo el sitio: la página principal (`index.html`), las etapas (`etapas/`), la aplicación real (`app/`) y el prototipo (`demo/`).
- **Tokens y componentes compartidos:** `assets/estilos.css` (colores, botones, campos, pilotos, avisos).
- **Páginas editoriales** (inicio, etapas y las que vengan): `assets/sitio.css` y `assets/sitio.js` (GSAP + ScrollTrigger + Lenis, alojados en `assets/vendor/`).
- **Aplicación y prototipo:** `demo/app.css` sobre los mismos tokens.

## Idea
**La consulta, a la vista; la historia clínica, bajo llave.** Un consultorio venezolano contado como una revista médica: fotografía real a sangre, tipografía grande y tranquila, líneas finas de expediente y números de sección como folios. El azul noche del logo es la noche del consultorio cerrado; el verde petróleo y la menta son la luz de «turno libre» y «publicado». Nada brilla sin motivo: el color aparece cuando algo está listo.

## Paleta (tres colores y sus tonos)
| Rol | Variable | Valor |
|---|---|---|
| Noche (secciones oscuras, texto principal, botón) | `--tinta` | #10263e |
| Papel (fondo editorial) | `--papel-ed` | #f6f8f7 |
| Acento: libre, publicado, énfasis | `--libre` / `--libre-luz` | #087b76 / #74e0cc |
| Texto secundario | `--tx2` / `--tx3` | #445a69 / #566b78 |
| Líneas finas | `--linea` / `--linea-osc` | #d3e1df / rgba(247,251,250,.16) |

Estados (iguales en todo DGP): verde = listo o publicado, ámbar = espera aprobación, rojo = anulado o retirado, azul = lo demás. Se usan solo en datos, nunca como decoración.

## Tipografía
- **Plus Jakarta Sans** (la letra del logotipo). Titulares de display en peso 500 con tracking −0.045em, de 44 px (celular) a 136 px (escritorio). Texto 16–19 px, peso 400.
- **Instrument Serif** itálica, solo para una o dos palabras de énfasis por titular («bajo llave», «sin llamar»). Nunca en párrafos.
- **Archivo** estrecha en mayúsculas para etiquetas de sección `(01) Agenda`, folios, pisos y montos (`.grabado`, `.etiqueta`).
- Números con `tabular-nums`.

## Fotografía
Fotos reales de consultas ambulatorias (Unsplash, licencia libre), en `assets/fotos/` como WebP de 800 y 1600 px con `srcset`. Médicos con pacientes, manos, el teléfono en la mano del médico. Nada de quirófanos ni ilustraciones. Tratamiento: ligera desaturación y un velo azul noche cuando llevan texto encima.

## Composición
- Retícula de 12 columnas con márgenes amplios; columnas asimétricas (etiqueta a la izquierda, contenido desde la columna 5).
- Secciones numeradas `(01)…(09)` como folios de expediente.
- Listas con **líneas finas** en vez de tarjetas: servicios en filas grandes con número, descripción y flecha en círculo.
- Bandas oscuras (`.banda-osc`) para el «día de consulta», las reglas y el cierre.
- Marquesina de palabras del producto entre secciones.

## Componentes
- Logo: `assets/logo/altair-health.svg` (claro), `-inverso.svg` (oscuro), `-icono.svg` (favicon).
- `.btn` en píldora (radio 999 px), 48 px de alto; `.btn-flecha` lleva un círculo con flecha que se desplaza al pasar el cursor.
- `.fila-serv`: fila de servicio con número, título grande, descripción y flecha.
- `.placa`, `.piloto`, `.vis`, `.campo`, `.aviso`: como antes, compartidos con la app.
- Directorio en vivo (`#placas`): conectado a Supabase, muestra solo horas libres.

## Movimiento (GSAP + ScrollTrigger + Lenis)
- **Lenis**: desplazamiento suave (duración 1.1). Se apaga con `prefers-reduced-motion`.
- **Titulares**: cada línea sube desde una máscara (`.lineas`), 0.9 s, `expo.out`, 0.08 s entre líneas.
- **Fotos**: se descubren con `clip-path` de abajo hacia arriba y tienen parallax suave (−8 % a 8 %).
- **Promesa**: las palabras pasan de gris a tinta con el scroll (scrub).
- **Día de consulta**: riel que se llena con el scroll y filas que se encienden.
- **Números**: suben al entrar (`data-contar`).
- **Marquesina**: avanza sola y acelera con la velocidad del scroll.
- **Encabezado**: transparente sobre la foto, se vuelve papel al bajar y se esconde al bajar rápido.
- Hover: flechas que se desplazan 4 px, filas que corren 8 px; 160–280 ms con `cubic-bezier(.16,1,.3,1)`.
- `prefers-reduced-motion`: todo aparece completo y quieto.

## Barra de prueba de DGP
`--trial: var(--dgp-trial-h, 0px)` se suma al `top` del encabezado fijo, a `scroll-padding-top`, al `padding-top` del hero, a la barra de progreso y al enlace «Saltar al contenido».

## Reglas
Sin emojis (iconos SVG de trazo 1.9). Sin texto en degradado. Mobile first: 390 px sin desbordes. Datos ficticios siempre marcados.
