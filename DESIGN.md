# Altair Health · sistema visual

Un solo sistema para el sitio (`index.html`) y el prototipo (`demo/`). Lo compartido vive en `assets/estilos.css` (tokens y componentes) y `assets/animaciones.js` (entradas al hacer scroll, avisos y hora de Caracas). Las páginas nuevas (`/admin`, `/entrega`) deben cargar esos dos archivos y reutilizar estas piezas.

## Idea
Directorio de un centro médico: un panel azul tinta con placas de aluminio grabadas (piso, consultorio, médico) y pilotos que se encienden cuando un turno está libre. La estructura siempre está a la vista: cada registro dice quién lo ve.

## Colors (variables en `:root`)
Salen del logo en `assets/logo/` (azul noche #10263E, verde petróleo #087B76, menta #74E0CC, blanco frío #F7FBFA).

| Rol | Variable | Valor |
|---|---|---|
| Panel (suelo oscuro, cabeceras de tabla, botón principal) | `--tinta` / `--tinta-2` / `--tinta-3` | #10263e / #16314f / #1f4466 |
| Texto sobre panel | `--tinta-tx` / `--tinta-tx2` | #f7fbfa / #a7bfc6 |
| Placa de aluminio | `--placa` / `--placa-2` / `--placa-borde` / `--grabado` | #e8f0ef / #d6e2e1 / #bfd0ce / #173a4a |
| Muro claro (fondo) y papel | `--muro` / `--papel` | #f3f8f7 / #ffffff |
| Texto | `--tx` / `--tx2` / `--tx3` | #10263e / #445a69 / #566b78 |
| Libre, listo, publicado (verde petróleo y menta del logo) | `--libre` / `--libre-luz` / `--libre-fondo` | #087b76 / #74e0cc / #e1f4f1 |
| Pendiente de aprobación | `--pend` / `--pend-luz` / `--pend-fondo` | #845404 / #f0b43c / #fbf0db |
| Anulado, retirado, error | `--anul` / `--anul-fondo` | #a8403a / #f8e4e2 |
| Información, enlaces | `--info` / `--info-fondo` | #1f5f9e / #e2edf8 |

Significado fijo, igual que en el panel de DGP: verde = listo o publicado, ámbar = espera aprobación, rojo = anulado o retirado, azul = lo demás.

## Typography
- **Plus Jakarta Sans** (la letra del logotipo): titulares `.titular` en 800 con tracking -.025em, texto y controles. Cuerpo 16 px, mínimo 13 px en notas. En titulares, `Altair.puntuacion()` acerca el punto y la coma (`.pt`).
- **Archivo** (eje de ancho 62–125): solo placas grabadas en mayúsculas `.grabado` (80%, tracking .06em), folios, pisos y montos.
- Números de hora, folio, cédula y piso: `font-variant-numeric: tabular-nums` (`.num`).

## Components
- Logo: `assets/logo/altair-health.svg` en fondos claros, `-inverso.svg` en oscuros, `-icono.svg` para favicon y espacios cuadrados.
- `.placa`: aluminio con brillo superior y sombra de 1 px. Encabezados de ficha, consultorio, médico en el directorio, resumen de cita.
- `.piloto` (+ `.libre`, `.pend`, `.anul`, `.info`): estado con luz.
- `.vis` (+ `.paciente`, `.publico`): placa de visibilidad «Solo personal» / «Visible para el paciente».
- `.btn` (+ `.sec`, `.claro`, `.libre`, `.peligro`, `.fantasma`, `.chico`, `.ancho`): 48 px de alto mínimo.
- `.campo` con `input/select/textarea`: 48 px, foco azul con halo.
- `.aviso` (toasts) vía `Altair.avisar(texto)`.
- Prototipo (`demo/app.css`): `.caja`, `.lista/.item`, `.transparencia` (qué se guarda · quién lo ve · cuándo se publica), `.nota`, `.interruptor`, `.franja` (agenda), `.doc-hoja` (documento imprimible con récipe e indicaciones separados), `.guia` (recorrido), `dialog.modal`.
- Radios: placa 5 px, controles 10 px, cajas 14 px.

## Motion
- Láminas: cada sección es una hoja (`.lamina` + `.clara` / `.oscura` / `.muro`) con esquinas superiores de 32 px que se monta sobre la anterior y se asienta al entrar (`.revela.asienta`).
- Titulares suben desde una máscara (`.revela.mascara`); el contenido entra escalonado con `style="--i:n"` (70 ms por paso).
- Un día de consulta: riel que se llena con el scroll y luces que se encienden por fila.
- Precio: montos que suben (`data-contar`). Barra de avance de lectura `.progreso`. Marcador del menú que se desliza a la sección activa. Estrella del logo de fondo que gira lento con el scroll.
- Curva `--ease: cubic-bezier(.16,1,.3,1)`; 160 ms (hover, presión) y 280 ms (paneles).
- Entradas `.revela` al hacer scroll (18 px, 600 ms), una vez.
- Momento propio: las placas del directorio se abren en su riel (`grid-template-rows`) y los turnos libres se encienden con un fundido corto escalonado.
- `prefers-reduced-motion`: todo se reduce a 1 ms.

## Barra de prueba de DGP
`--trial: var(--dgp-trial-h, 0px)` se suma al `top` del encabezado fijo, a `scroll-padding-top`, al `padding-top` del hero, a la barra del prototipo y al enlace «Saltar al contenido».

## Reglas
Sin emojis (iconos SVG de trazo 1.9). Sin texto en degradado. Mobile first: 390 px sin desbordes. Datos ficticios siempre marcados.
