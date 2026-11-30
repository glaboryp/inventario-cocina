# DESIGN.md — Inventario de congeladores

Estado: **aprobado tal como se dibujó** (mockups en `design/mockups/`, capturas en `design/mockups/screens/`).

## Dirección

Herramienta de trabajo, no escaparate. La interfaz es un "libro de cuentas" frío y neutro: todo el cromo (barra, pestañas, tarjetas, botones) va en tinta y grises azulados, y **el único color de la pantalla es el de las categorías**, que pone la usuaria. Así los chips de producto se leen de un vistazo, como en Frizor, pero sin que la interfaz compita con ellos.

- Escena: cocina industrial muy iluminada, de pie frente al congelador, móvil en una mano o tablet en la pared → tema **claro**, sin modo oscuro.
- Metáfora: congelador (pestaña) → cajón (tarjeta) → producto (chip de color).
- Un solo tipo de letra (Geist), escala corta, sin sombras en reposo, sin degradados, sin iconos en cuadraditos de color.
- Decisiones de la usuaria: navegación móvil con iconos en la barra superior; cajones de tablet/PC en columnas tipo masonry; caducidad solo con la píldora (sin atenuar el chip); etiqueta de unidad en el editor "Gramos"; fuente Geist desde Google Fonts (`app.head.link`).
- Objetivos táctiles ≥ 44 px siempre; los controles de cantidad, 56 px.

## Tokens (`@theme`, listos para `app/assets/css/main.css`)

Cargar la fuente en `nuxt.config.ts` (`app.head.link`) o con `@import` al principio de `main.css`:

```
https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=swap
```

```css
@import "tailwindcss";

@theme {
  --font-sans: "Geist", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;

  --color-ground: #f1f4f7;
  --color-surface: #ffffff;
  --color-sunken: #e9edf2;
  --color-line: #dde3ea;
  --color-line-strong: #b9c3ce;
  --color-control: #8a96a3;
  --color-ink: #0f1720;
  --color-ink-muted: #4f5b69;
  --color-primary: #0f1720;
  --color-primary-hover: #263241;
  --color-focus: #1d5fbf;
  --color-danger: #b42318;
  --color-scrim: rgb(15 23 32 / 0.48);

  --color-expired: #8f1d1a;
  --color-expired-bg: #fdecea;
  --color-expired-line: #f0a9a2;
  --color-soon: #8a4b00;
  --color-soon-bg: #fff6dc;
  --color-soon-line: #ecc56a;

  --text-chip: 0.9375rem;
  --text-chip--line-height: 1.25rem;

  --radius-chip: 0.375rem;
  --radius-control: 0.375rem;
  --radius-card: 0.5rem;
  --radius-sheet: 1rem;

  --shadow-sheet: 0 -4px 32px rgb(15 23 32 / 0.18);
  --shadow-pop: 0 8px 24px rgb(15 23 32 / 0.14);

  --spacing-tap: 2.75rem;
  --spacing-tap-lg: 3.25rem;
}

@layer base {
  body { @apply bg-ground text-ink font-sans antialiased; }
  ::selection { background: var(--color-focus); color: #fff; }
  :focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
}
```

### Roles y contraste (medidos)

| Token | Uso | Contraste |
|---|---|---|
| `ground` | fondo de página | — |
| `surface` | tarjetas de cajón, hoja, barra superior, listas | — |
| `sunken` | pista del segmentado, hover de botones fantasma, chip "sin categoría" | — |
| `line` | borde de tarjetas, separadores de filas | decorativo |
| `line-strong` | asa de la hoja, borde discontinuo de estados vacíos | decorativo |
| `control` | borde de inputs, botones de paso y secundarios | 3,0:1 sobre blanco (WCAG 1.4.11) |
| `ink` | texto principal, pestaña activa, filtro activo | 16,4:1 sobre `ground` |
| `ink-muted` | etiquetas, contadores, subtítulos, placeholders | 6,3:1 sobre `ground`, 5,9:1 sobre `sunken` |
| `primary` | único botón lleno por pantalla (Guardar, Entrar) | texto blanco 18:1 |
| `focus` | anillo de foco 2 px + offset 2 px, selección de texto | 5,5:1 sobre `ground` |
| `danger` | texto/icono de Eliminar y confirmaciones destructivas | 6,6:1 sobre blanco |
| `expired*` | aviso "Caducado" | 7,8:1 / 8,9:1 |
| `soon*` | aviso "< 2 meses" | 6,3:1 / 6,8:1 |

Colores de categoría: se usan tal cual (`couleur_b`). El texto encima es `textColorFor(bg)` de `shared/utils/colors.ts` (negro o blanco, el de mayor contraste). Con los colores importados: Fritos, Masas, Verdura, Aves de corral, Otras carnes, Bases y salsas, Postres y Otro llevan texto **negro**; Carnes, Cerdo, Vaca y Peces, **blanco**. "Postres" (rosa) pasa de ilegible en Frizor a 13,3:1.

### Tipografía

Geist en todo, cifras con `tabular-nums` en cantidades, fechas y contadores. Base 16 px (no bajar de 14 px en texto; 12 px solo en avisos dentro de chips).

| Rol | Clase | Tamaño / peso |
|---|---|---|
| Título de pantalla (h1) | `text-2xl font-semibold tracking-tight` | 24 / 600 |
| Nombre de cajón, título de sección | `text-lg font-semibold` | 18 / 600 |
| Título de la hoja | `text-xl font-semibold` | 20 / 600 |
| Cuerpo, campos | `text-base` | 16 / 400 |
| Chip de producto | `text-chip` | 15 / 500 nombre, 400 cantidad |
| Etiquetas, metadatos | `text-sm` | 14 / 500 |
| Avisos de caducidad | `text-xs font-semibold` | 12 / 600 |
| Número de cantidad | `text-[32px] font-semibold tabular-nums` | 32 / 600 |

### Forma, profundidad, espacio

- Radios: 6 px chips y controles, 8 px tarjetas, 16 px la hoja/diálogo. Filtros y contadores en píldora (`rounded-full`).
- Sombras solo en lo que flota: `shadow-sheet` (hoja/diálogo), `shadow-pop` (menús). Tarjetas y chips, sin sombra: borde de 1 px.
- Espaciado en la escala de 4 px de Tailwind. Margen lateral de página 16 px; separación entre tarjetas 12 px; entre chips 8 px; entre bloques de un formulario 24 px.
- Movimiento: 150 ms en cambios de color; la hoja entra en 200 ms con `ease-out` desde abajo (desde el centro con opacidad en ≥ 640 px). Con `prefers-reduced-motion`, sin desplazamiento.
- Iconos: Lucide en contorno, trazo 1,75, 20 px (16 px dentro de botones secundarios, 14 px en avisos). Siempre con texto o `aria-label`.

## Pantallas

- **Congelador** (`/`, `design/mockups/congelador.html`): barra superior → `FreezerTabs` → `CategoryFilter` → cajones. Cajones en 1 columna (< 768 px), 2 (≥ 768 px), 3 (≥ 1280 px), en columnas de altura libre (`columns-*` + `break-inside-avoid`), en el orden manual de cajones, de arriba abajo y luego a la derecha. Ancho máximo 1280 px.
- **Editor** (`design/mockups/editor.html`): `BottomSheet` sobre la vista del congelador.
- **Caduca pronto** (`/caduca`, `design/mockups/caduca.html`): h1 + frase con la fecha de hoy; dos secciones, "Caducado" y "Caduca en menos de 2 meses", cada una con su contador y una lista ordenada por fecha de caducidad (luego por nombre). Columna de 768 px máx. Sección vacía: conserva título y muestra una frase en caja discontinua ("Nada caducado.").
- **Barra superior** (todas): marca + "Congeladores" a la izquierda; a la derecha "Inventario" (≥ 768 px), "Caduca pronto" con contador (caducados + < 2 meses) y "Buscar". En móvil, los dos últimos son botones de icono de 44 px con `aria-label`. Sin sesión, los botones de añadir y la hoja de edición no aparecen; tocar un chip abre el detalle en solo lectura con la misma hoja.

## Componentes

### ProductChip

- `<button>` (abre la hoja). `inline-flex items-center gap-2 min-h-tap max-w-full px-3 py-2 rounded-chip text-chip text-left`.
- Fondo = color de `displayCategory()`; texto = `textColorFor(fondo)`; borde `1px solid rgb(15 23 32 / .16)` en todos los chips (los blancos, amarillos y rosas necesitan un borde para separarse de la tarjeta; en los oscuros apenas se nota). Sin categoría: fondo `sunken`, texto `ink`.
- Contenido: [puntitos] **Nombre** · cantidad formateada (`formatQuantity`), [aviso]. Sin cantidad, solo el nombre. Los nombres largos parten en dos líneas; el chip nunca se trunca ni desborda.
- Puntitos: las demás categorías del producto (salvo la del color principal y las que son padre de otra categoría del producto), en orden de categorías, 10 px, con un aro de 1,5 px del color del texto del chip (así un punto blanco se ve sobre blanco y un rojo sobre rojo).
- Aviso de caducidad (dentro del chip, al final, nunca encima del nombre): píldora blanca de 24 px de alto con icono + texto y aro de 1 px. `Caducado` → icono alerta, `text-expired`, aro `expired-line`. `< 2 meses` → icono reloj, `text-soon`, aro `soon-line`. Blanco sobre cualquier color de categoría mantiene la legibilidad.
- Estados: hover `brightness(.95)`, pulsado `brightness(.9)`, foco anillo `focus`. Filtrado: los productos que no cumplen el filtro no se pintan.
- a11y: el nombre accesible incluye las categorías ("…. Categorías: Postres, Masas") y el aviso como texto; el color nunca es la única señal.

### DrawerCard

- `<section aria-labelledby>`; `bg-surface border border-line rounded-card`, separación 12 px.
- Cabecera (≥ 44 px): nombre del cajón (h2, 18/600) + "N productos" (`ink-muted`, sin partir) + botón "+" de 44 × 44 a la derecha (`aria-label="Añadir producto a {cajón}"`, solo con sesión).
- Cuerpo: chips en `flex flex-wrap gap-2`, padding 12 px, ordenados alfabéticamente (`localeCompare(…, 'es')`).
- Vacío: caja discontinua `line-strong` "Cajón vacío" (con sesión, también el "+" de la cabecera).
- Con un filtro activo, los cajones sin coincidencias se ocultan; si no queda ninguno: "Ningún producto de {categoría} en {congelador}." con enlace "Quitar filtro".

### FreezerTabs

- `role="tablist"` sobre fondo `surface` con borde inferior; pestañas de 48 px de alto, 16/600, `ink-muted`; la activa en `ink` con subrayado de 3 px en `ink` (sin color de marca).
- Si el congelador tiene productos caducados, píldora `expired-bg`/`expired` con icono y el número ("19", lectores: "19 caducados"). Nada si es 0.
- Muchos congeladores: la fila se desplaza en horizontal dentro de sí misma, nunca la página. Se recuerda la última pestaña (query `?c=` o `localStorage`).

### CategoryFilter

- Fila de filtros de selección única (`role="group"`, botones con `aria-pressed`), desplazable en horizontal, 44 px de alto, píldora con borde `line`, muestra de color de 14 px + nombre. Primero "Todas".
- Activo: fondo `ink`, texto blanco; la muestra conserva su color con aro blanco.
- Orden = orden de categorías (cada padre seguido de sus subcategorías). Filtrar por un padre incluye a sus subcategorías.
- En tablet/PC la fila sigue en una línea con desplazamiento; no se parte en varias líneas para no empujar los cajones.

### QuantityField

- Lo primero de la hoja. `<fieldset>` con leyenda "Cantidad".
- Fila: `[−10][−1][ número ][+1][+10]` (pasos según `stepsFor(unidad)`: unidades/porciones ±1 ±10, gramos ±10 ±100, litros ±0,5 ±1). Botones 48 × 56 (56 × 56 en ≥ 640 px), borde `control`, 18/600 tabular, `aria-label` "Restar 1", "Sumar 10"…
- Número: input centrado de 56 px de alto, 32/600, borde de 2 px `ink`, `inputmode="numeric"` (`decimal` con litros), se puede teclear. Nunca baja de 0 (`applyStep`). Con gramos ≥ 1000 se edita en g pero el chip lo muestra en kg.
- Unidad: control segmentado de 4 (`role="radiogroup"`): Unidades / Gramos / Porciones / Litros. Pista `sunken`, opciones de 44 px, la elegida en `surface` con sombra mínima y 600. Cambiar de unidad no convierte el número.
- Sin cantidad: el número vacío con placeholder "—"; los botones empiezan desde 0.

### BottomSheet (editor y detalle de producto)

- Móvil (< 640 px): hoja desde abajo, ancho completo, `rounded-t-sheet`, `shadow-sheet`, asa de 40 × 4, altura máx. `92dvh` con contenido desplazable y **pie fijo** con las acciones (respeta `env(safe-area-inset-bottom)`). Fondo `scrim`.
- Tablet/PC (≥ 640 px): diálogo centrado de 560 px, `rounded-sheet`, mismo contenido y pie.
- Orden: cabecera (muestra de color del producto, nombre 20/600, "Congelador / Cajón", cerrar 44 px) → Cantidad → Nombre → Fechas (Congelado el / Caduca el, 2 columnas, `<input type="date">` nativo; si está caducado o < 2 meses, el aviso junto a la etiqueta) → Categorías → Descripción.
- Categorías: multiselección con `aria-pressed`. Seleccionada = chip de su color + check + 600; no seleccionada = blanco con muestra. Las subcategorías van en un grupo sangrado "Dentro de {padre}" bajo su padre. Debajo, con una sola categoría, una línea dice qué color tendrá el producto ("El color del producto es el de Aves de corral"); con 2 o más, "Color del producto:" y las categorías marcadas como chips de 44 px en un `radiogroup` (la elegida = chip de su color + check + 600; las demás, blancas con muestra). Por defecto, la primera marcada.
- Pie: "Guardar" (botón lleno `primary`, 52 px, ancho completo) y una fila de tres secundarios de 44 px con borde `control`: "Crear una copia", "Mover", "Eliminar" (texto/icono `danger`; pide confirmación). Con 0 de cantidad, Guardar pregunta si eliminar.
- Comportamiento: `<dialog>` modal con foco atrapado, foco inicial en el número de cantidad, Esc y tocar el fondo cierran (si hay cambios, pide confirmar), al cerrar el foco vuelve al chip. Errores de guardado dentro de la hoja, encima del pie, sin cerrarla (401: "Tu sesión ha caducado. Vuelve a entrar." con enlace a `/login`; 404: "Este producto ya no existe").
- "Mover" abre en la misma hoja un selector Congelador → Cajón (lista de botones de 44 px), con "Volver".

## Accesibilidad (resumen)

- Todo objetivo táctil ≥ 44 × 44 px y 8 px de separación entre chips/botones.
- Contraste de texto ≥ 4,5:1 (medido arriba); bordes de controles ≥ 3:1.
- Foco visible en todo (`focus-visible`, 2 px `focus`, offset 2 px), también sobre chips de color.
- El color nunca va solo: categorías también por nombre accesible, caducidad también por texto e icono.
- `lang="es"`, botones de icono con `aria-label`, pestañas con `role="tab"`/`aria-selected`, filtros y categorías con `aria-pressed`, unidad con `role="radio"`/`aria-checked`.

### Desviaciones aprobadas

- Editor: el foco inicial va al número de cantidad solo con puntero fino (`pointer: fine`); en móvil no se abre el teclado automáticamente, para no tapar el pie ni añadir toques.
