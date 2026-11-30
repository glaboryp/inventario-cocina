# Inventario de congeladores — diseño

Fecha: 2026-11-30

## Intención

Una residencia lleva el inventario de sus congeladores (cocina y office) en Frizor (quoidonc.com/frizor). Se les queda corto:

- Límite de cajones por congelador: han tenido que partir un congelador real en dos ("Congelador Cocina" y "COCINA").
- Anuncios entre edición y edición: hay que esperar.
- Meter cantidades es engorroso: tres campos separados (unidades, peso, porciones) con botones ±1/±10/±100.

Queremos una web propia (no app nativa), mobile-first pero usable en tablet y PC, con diseño moderno, que mantenga el modelo mental que ya tienen: **congeladores → cajones → productos**, y **categorías con su color**. Consultar es abierto; editar requiere iniciar sesión. Los datos actuales de Frizor se migran.

## Objetivos

- Ver de un vistazo qué hay en cada cajón de cada congelador, con el color de la categoría.
- Editar rápido desde el móvil en la cocina, sin esperas.
- Cantidad = un número + una unidad (unidades, g, porciones, litros).
- Sin límite de congeladores ni de cajones: cada congelador (o nevera) tiene tantos cajones como haga falta (unos 5, otros 20). Los cajones se crean, se nombran y se eliminan libremente; la app **no los numera**, lo que importa es su nombre.
- Buscador global: "¿dónde está la bechamel?" → congelador y cajón.
- Vista "Caduca pronto": caducado y < 2 meses, de todos los congeladores juntos.
- Migrar todos los datos de Frizor (congeladores, cajones, categorías con colores y subcategorías, productos con sus fechas).

## No-objetivos

- Historial de cambios / auditoría.
- Lista de la compra.
- Avisos por email o notificaciones push.
- Varios usuarios o roles.
- App nativa o PWA instalable (puede venir después; no se diseña para ello ahora).
- Multi-idioma: solo español.

## Anti-objetivos (sería un fracaso aunque funcione)

- Que editar una cantidad cueste más toques que en Frizor.
- Que el texto de un producto no se lea sobre el color de su categoría (Frizor tiene "Postres" en blanco sobre rosa claro, ilegible).
- Que la migración pierda productos o fechas.
- Que alguien sin sesión pueda modificar datos.

## Restricciones

- Stack decidido: **Nuxt (Vue) + TypeScript**, gestor **pnpm**.
- Alojamiento decidido: **Vercel** (app, plan Hobby: uso interno de gestión, no comercial) + **Neon** (Postgres). Planes gratuitos.
- Login: **un único usuario compartido** por todo el equipo.
- Usuarios no técnicos, en cocina, con prisa y a veces con las manos ocupadas: objetivos táctiles grandes, poco texto.

## Enfoques considerados

| Enfoque | Qué es | Por qué no / por qué sí |
|---|---|---|
| **A. Nuxt full-stack + Postgres (elegido)** | Un proyecto: páginas SSR + API en `server/` + Drizzle sobre Neon. Sesión con cookie (nuxt-auth-utils). | Un solo código, escrituras validadas en servidor, primera carga rápida en móvil. Poco código de servidor que mantener. |
| B. Vue SPA + Supabase | Solo frontend; Supabase pone BBDD, auth y reglas RLS. | Menos código, pero dependencia de Supabase, pausa del plan gratuito tras una semana sin uso, y la seguridad depende de escribir bien las RLS. |
| C. Astro | Web de contenido con islas interactivas. | Casi todo aquí es interactivo; acabaría siendo islas Vue por todas partes reimplementando lo que Nuxt ya da. Descartado. |

## Modelo de datos

- **Congelador**: nombre libre (puede ser un congelador o una nevera; no se distingue el tipo), orden.
- **Cajón**: congelador, nombre libre (p. ej. "Verdura", "Europastry"), orden manual. Sin número automático.
- **Categoría**: nombre, color de fondo, categoría padre opcional (subcategorías, p. ej. Carnes → Cerdo, Vaca, Aves de corral, Otras carnes), orden. Cada subcategoría tiene su propio color.
- **Producto**: cajón, nombre (obligatorio), cantidad (número, opcional), unidad (`unidades` | `g` | `porciones` | `litros`, obligatoria si hay cantidad), fecha de congelación (opcional), fecha de caducidad (opcional), descripción (opcional), **una o varias categorías** (relación N:M, puede incluir subcategorías), **categoría de color** (`colorCategoryId`, opcional, una de sus categorías; se pone a null si se borra esa categoría).
  - **Color con el que se pinta el producto** (*decisión propia, igual que Frizor*): el de su categoría de color si está definida y el producto la tiene; si no, el de su subcategoría si tiene; si no, el de su última categoría en el orden de categorías (p. ej. "Bolsa berenjenas fritas" = Fritos + Verdura → verde). En el editor, por defecto es la primera categoría marcada (refinada a una subcategoría suya si se marca después) y se puede cambiar. Las demás categorías se muestran como puntitos, salvo las que son padre de otra categoría del producto (Carnes > Cerdo → solo el color de Cerdo, sin punto de Carnes).

## Comportamiento

### Público (sin sesión)
- **Inicio**: selector de congelador; dentro, la lista de cajones con sus productos como "chips" coloreados por la categoría principal. Las categorías adicionales se ven como puntitos de color junto al nombre (ver regla de color en el modelo de datos). Cada chip muestra nombre y cantidad+unidad ("Pimiento rojo abierta · 2 unidades"). El peso se guarda en gramos y se muestra en kg a partir de 1000 g ("2,2 kg"; por debajo, "500 g").
- Indicadores de caducidad en el chip: **caducado** (fecha de caducidad < hoy) y **< 2 meses**.
- Filtro por categoría (como la barra de categorías de Frizor).
- Tocar un producto muestra su detalle (fechas, descripción, categorías, ubicación).
- **Buscador** global por nombre → resultado con congelador y cajón.
- **Caduca pronto**: lista de caducados y < 2 meses, ordenada por fecha de caducidad, de todos los congeladores.

### Con sesión
- Todo lo anterior, más:
- **Añadir producto** en un cajón.
- **Editar producto** (hoja inferior que se abre al tocar el producto, cantidad lo primero): nombre; cantidad con botones −/+ grandes a los lados y selector de unidad (unidades / g / porciones / litros); fechas; descripción; categorías (multi-selección). Acciones: **crear una copia**, **mover** a otro cajón/congelador, **eliminar**.
  - *Decisión propia:* el número se puede teclear directamente (teclado numérico). A los lados del número hay dos pares de botones: **−10 −1 / +1 +10** para unidades y porciones, y **−100 −10 / +10 +100** para gramos (decisión de la usuaria). *Decisión propia:* litros admite decimales ("2,5 L") y sus botones son **−1 −0,5 / +0,5 +1**; el resto de unidades son enteros. Caso típico "he sacado uno": tocar producto → −1 → Guardar (3 toques).
  - *Decisión propia:* al crear un producto, la fecha de congelación se rellena con hoy y la de caducidad con congelación + 12 meses (igual que hace Frizor en sus datos), ambas editables. Sin fecha de caducidad no hay aviso.
- **Gestionar congeladores y cajones**: crear, renombrar, reordenar, eliminar (eliminar un cajón con productos pide confirmación).
- **Gestionar categorías**: crear, renombrar, cambiar color, subcategorías, reordenar, eliminar.
- Cerrar sesión.

### Login
- Una contraseña compartida guardada como variable de entorno en Vercel. Al acertar, cookie de sesión de larga duración (una tablet de cocina no debería pedirla cada día).
- Todas las rutas de escritura de la API comprueban la sesión en servidor. Las de lectura son públicas.

## Diseño visual

- Se hará con las skills de diseño pedidas: `impeccable`, `design-taste-frontend` y `ui-ux-pro-max`. Antes de construir pantallas se produce la dirección visual (tokens, tipografía, componentes clave: chip de producto, tarjeta de cajón, editor de cantidad) y se valida con la usuaria con mockups.
- Se conservan los **colores de categoría** de los datos (vienen de Frizor y son editables). El color del texto de cada chip se calcula para tener contraste suficiente sobre el color de fondo.
- Se mantiene la metáfora de congelador/cajón, con un aire más actual que Frizor.
- Mobile-first; en tablet/PC los cajones pueden ir en varias columnas.

## Migración desde Frizor

Export real: `exportFrizor-20261130.json` (32 KB, generado desde Ajustes de Frizor). Se copia al repo fuera de git (p. ej. `data/` en `.gitignore`) para el script.

**Formato** (claves en francés):

- `cat`: mapa `id → {idcategorie, idcatparent, libelle, couleur_b, couleur_t}`. 12 categorías; las subcategorías tienen `idcatparent` (Carnes → Cerdo, Vaca, Aves de corral, Otras carnes). `couleur_b` = fondo, `couleur_t` = texto.
- `frizors`: mapa `id → {id, nom, nbtiroirs, etat, theme, tiroirs}`. 3 congeladores (Congelador Cocina 12 cajones, OFFICE 7, COCINA 11).
- `tiroirs`: mapa `id → {id, nom, contenu}`. **Ojo:** `contenu` es un mapa de productos, o un **array vacío `[]`** si el cajón está vacío.
- Producto: `{idcontenu, idproduit, libelle, nb?, poids?, nbportions?, datec?, dlc?, description?, cat1?, cat2?}`.
  - `cat1`: ids de categorías principales (1 a 3). `cat2`: ids de subcategorías (su padre siempre está en `cat1`).
  - 186 productos. Ninguno tiene más de un campo de cantidad; 46 no tienen cantidad. 1 producto sin fechas ni categoría.
- Los nombres de cajones traen **entidades HTML** (`Reposter&iacute;a`, `CAF&Eacute;`) que hay que decodificar. Recortar espacios sobrantes en nombres.
- Se ignoran `etat`, `theme`, `nbtiroirs`, `premium`, `pub`, `ldc`, `idproduit`.

**Reglas de conversión:**

- `nb` → `cantidad, unidades`; `poids` → `cantidad, g`; `nbportions` → `cantidad, porciones`; ninguno → sin cantidad.
- `datec` → fecha de congelación; `dlc` → fecha de caducidad. Si hay `datec` sin `dlc`, caducidad = congelación + 12 meses.
- Categorías del producto = `cat1 ∪ cat2`.
- Colores: se importa `couleur_b` como color de la categoría. `couleur_t` no se importa: el color del texto se calcula por contraste.
- **"Congelador Cocina" y "COCINA" son el mismo aparato** (se creó el segundo por el límite de cajones de Frizor): se **fusionan en un único congelador "Cocina"**, con los cajones de "Congelador Cocina" primero y luego los de "COCINA".
- **No se importan los cajones vacíos sin nombre** (en Frizor no se pueden borrar): son los de COCINA llamados solo "#8" … "#12". Regla: cajón sin productos cuyo nombre es solo `#<número>` → se omite.
- *Decisión propia:* los nombres se normalizan al importar. Cajones: se quita el `#<número>` inicial y los espacios que le siguen ("#1 Verdura" → "Verdura"). Congeladores y cajones: minúsculas con solo la primera letra en mayúscula ("OFFICE" → "Office", "#1 A GRANEL" → "A granel"). Si en un mismo congelador (ya fusionado) varios cajones quedan con el mismo nombre, se unifican en uno solo, en la posición del primero, con los productos de todos ("#1 Verdura" … "#4 Verdura" → "Verdura"; "#9 Bases y salsas" + "Bases y salsas" → "Bases y salsas"). Resultado: Cocina 14 cajones, Office 7. Productos y categorías no se renombran.
- Tras importar, comprobar recuentos (186 productos; por congelador y por cajón) contra el export. El script se puede volver a ejecutar sobre una base vacía.
- Los 5 productos con peso tienen valores dudosos (Pescadilla 10, Gambones Navidad 40, Navajas Navidad 2, Bonito 2200, Morcilla 500): se importan como gramos y la usuaria los revisa a mano tras la importación.

## Lo que queda a criterio del constructor

- Estructura de componentes, rutas y API.
- Librería de componentes (o ninguna) sobre Tailwind.
- Cómo se refrescan los datos en pantalla (al volver a la pestaña, tras guardar, etc.). Concurrencia: último en guardar gana.
- Qué pasa al llegar la cantidad a 0 (propuesta: ofrecer eliminar el producto).
- Protección básica del login contra fuerza bruta.
- Tests: como mínimo, el mapeo de importación y el cálculo de estado de caducidad.
