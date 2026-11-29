# Altair Health · sistema visual

Un solo sistema para el sitio (`index.html`) y el prototipo (`demo/`). Lo compartido vive en `assets/estilos.css` (tokens y componentes) y `assets/animaciones.js` (entradas al hacer scroll, avisos y hora de Caracas). Las páginas nuevas (`/admin`, `/entrega`) deben cargar esos dos archivos y reutilizar estas piezas.

## Idea
Directorio de un centro médico: un panel azul tinta con placas de aluminio grabadas (piso, consultorio, médico) y pilotos que se encienden cuando un turno está libre. La estructura siempre está a la vista: cada registro dice quién lo ve.

## Color (variables en `:root`)
| Rol | Variable | Valor |
|---|---|---|
| Panel (suelo oscuro, cabeceras de tabla, botón principal) | `--tinta` / `--tinta-2` / `--tinta-3` | #0f2236 / #15304b / #1d3e5f |
| Texto sobre panel | `--tinta-tx` / `--tinta-tx2` | #eef3f8 / #a9bccf |
| Placa de aluminio | `--placa` / `--placa-2` / `--placa-borde` / `--grabado` | #e8edf1 / #d7dee5 / #c2ccd6 / #22384e |
| Muro claro (fondo) y papel | `--muro` / `--papel` | #f4f6f8 / #ffffff |
| Texto | `--tx` / `--tx2` / `--tx3` | #102033 / #4a5b6d / #66778a |
| Libre, listo, publicado | `--libre` / `--libre-luz` / `--libre-fondo` | #17865a / #43d293 / #e3f4ec |
| Pendiente de aprobación | `--pend` / `--pend-luz` / `--pend-fondo` | #9a6508 / #f0b43c / #fbf0db |
| Anulado, retirado, error | `--anul` / `--anul-fondo` | #a8403a / #f8e4e2 |
| Información, enlaces | `--info` / `--info-fondo` | #1f5f9e / #e2edf8 |

Significado fijo, igual que en el panel de DGP: verde = listo o publicado, ámbar = espera aprobación, rojo = anulado o retirado, azul = lo demás.

## Tipografía
- **Archivo** (Google Fonts, eje de ancho 62–125): titulares con `font-stretch: 88%`, y placas grabadas en mayúsculas con `.grabado` (80%, tracking .06em).
- **Public Sans**: texto y controles. Cuerpo 16 px, mínimo 13 px en notas.
- Números de hora, folio, cédula y piso: `font-variant-numeric: tabular-nums` (`.num`).

## Componentes
- `.placa`: aluminio con brillo superior y sombra de 1 px. Encabezados de ficha, consultorio, médico en el directorio, resumen de cita.
- `.piloto` (+ `.libre`, `.pend`, `.anul`, `.info`): estado con luz.
- `.vis` (+ `.paciente`, `.publico`): placa de visibilidad «Solo personal» / «Visible para el paciente».
- `.btn` (+ `.sec`, `.claro`, `.libre`, `.peligro`, `.fantasma`, `.chico`, `.ancho`): 48 px de alto mínimo.
- `.campo` con `input/select/textarea`: 48 px, foco azul con halo.
- `.aviso` (toasts) vía `Altair.avisar(texto)`.
- Prototipo (`demo/app.css`): `.caja`, `.lista/.item`, `.transparencia` (qué se guarda · quién lo ve · cuándo se publica), `.nota`, `.interruptor`, `.franja` (agenda), `.doc-hoja` (documento imprimible con récipe e indicaciones separados), `.guia` (recorrido), `dialog.modal`.
- Radios: placa 5 px, controles 10 px, cajas 14 px.

## Movimiento
- Curva `--ease: cubic-bezier(.16,1,.3,1)`; 160 ms (hover, presión) y 280 ms (paneles).
- Entradas `.revela` al hacer scroll (18 px, 600 ms), una vez.
- Momento propio: las placas del directorio se abren en su riel (`grid-template-rows`) y los turnos libres se encienden con un fundido corto escalonado.
- `prefers-reduced-motion`: todo se reduce a 1 ms.

## Barra de prueba de DGP
`--trial: var(--dgp-trial-h, 0px)` se suma al `top` del encabezado fijo, a `scroll-padding-top`, al `padding-top` del hero, a la barra del prototipo y al enlace «Saltar al contenido».

## Reglas
Sin emojis (iconos SVG de trazo 1.9). Sin texto en degradado. Mobile first: 390 px sin desbordes. Datos ficticios siempre marcados.
