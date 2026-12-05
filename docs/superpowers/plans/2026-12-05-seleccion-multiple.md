# Selección múltiple Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Seleccionar varios productos en la pantalla de un congelador y eliminarlos, moverlos o duplicarlos con una sola operación atómica.

**Architecture:** Una ruta `POST /api/products/bulk` valida `{ action, ids, drawerId? }` con zod y llama a una de tres funciones del repo, cada una en una transacción (todo o nada, 404 si falta algún id). En el cliente, `index.vue` guarda la selección (`Set<string> | null`), `ProductChip` añade la pulsación larga y el estado `aria-pressed`, y un componente nuevo `SelectionBar` muestra el contador y las acciones.

**Tech Stack:** Nuxt 4, Vue 3, drizzle-orm (Postgres/Neon; PGlite en tests), zod 4, vitest, lucide-vue-next, Tailwind.

**Spec:** `docs/superpowers/specs/2026-12-05-seleccion-multiple-design.md`

## Global Constraints

- Solo con sesión iniciada (`loggedIn` de `useUserSession`); sin sesión no hay pulsación larga ni botón "Seleccionar".
- Acciones: Eliminar, Mover, Duplicar. Nada de categoría ni cantidad.
- `ids`: uuids, sin repetir, de 1 a 200 elementos.
- Pulsación larga ≈ 500 ms.
- Textos (exactos): botón `Seleccionar`; contador `1 seleccionado` / `N seleccionados`; botones `Mover`, `Duplicar`, `Eliminar`, `Cancelar`; confirmación `¿Eliminar 1 producto?` / `¿Eliminar N productos?`; avisos al terminar `1 producto eliminado` / `N productos eliminados`, `1 producto movido` / `N productos movidos`, `1 copia creada` / `N copias creadas`; 404 → `Algún producto ya no existe. Revisa la selección.`; título de la hoja de mover `Mover 1 producto` / `Mover N productos`.
- Sin comentarios en el código salvo imprescindibles. Commits Conventional Commits en inglés, sin trailer Co-authored-by.
- Comprobaciones antes de cerrar: `pnpm typecheck`, `pnpm test`, `pnpm build`.

## Review Focus

1. **Un producto seleccionado lo borra otro dispositivo mientras tanto** → el servidor da 404 y no cambia nada; `useApi.send` recarga el inventario y la selección deja de contar ese id (se filtra contra el inventario). Se muestra el aviso de 404 y la barra sigue abierta. Lo cubre el test del repo "unknown id → false, nothing changed" (Task 1) y la comprobación manual 3 (Task 3).
2. **Gesto de scroll en el móvil empezando sobre un chip** → no debe activar la pulsación larga: se cancela si el puntero se mueve más de 10 px, o con `pointercancel`. Comprobación manual 2 (Task 3).
3. **Soltar tras la pulsación larga dispara `click`** → ese click se ignora (ni abre la hoja ni desmarca). Comprobación manual 1 (Task 3).
4. **Sesión caducada con la selección abierta** → 401: aviso `Tu sesión ha caducado. Vuelve a entrar.`, `fetchSession()`, y al quedar `loggedIn` en false se sale del modo. Comprobación manual 4 (Task 3).
5. **La barra fija tapa los últimos productos** → en modo selección, el contenedor de cajones lleva padding inferior suficiente (`pb-32`). Comprobación manual 5 (Task 3).

---

### Task 1: Ruta de servidor para lotes

**Files:**
- Modify: `shared/schemas.ts` (añadir `bulkInput`)
- Modify: `server/repo/products.ts` (añadir `deleteProducts`, `moveProducts`, `copyProducts`)
- Create: `server/api/products/bulk.post.ts`
- Test: `tests/unit/schemas.test.ts`, `tests/unit/repo-write.test.ts`, `tests/e2e/auth.test.ts`

**Interfaces:**
- Produces:
  - `bulkInput`: `z.discriminatedUnion('action', [{ action: 'delete', ids }, { action: 'move', ids, drawerId: uuid }, { action: 'copy', ids }])`; `ids = z.array(uuid).min(1).max(200)` con refine de sin repetidos.
  - `deleteProducts(db: Db, ids: string[]): Promise<boolean>`
  - `moveProducts(db: Db, ids: string[], drawerId: string): Promise<boolean>`
  - `copyProducts(db: Db, ids: string[]): Promise<boolean>`
  - `false` = algún id no existe y no se ha cambiado nada. Un `drawerId` inexistente propaga el error de FK (`isForeignKeyViolation` → true).
  - `POST /api/products/bulk` → 204; 400 si el cuerpo no es válido; 404 si falta algún id o el cajón.

- [ ] **Step 1: Tests del esquema** en `tests/unit/schemas.test.ts`, `describe('bulkInput')`, usando `X`, `Y` y `base.drawerId`:
  - `bulkInput.safeParse({ action: 'delete', ids: [X, Y] }).success` → true
  - `{ action: 'move', ids: [X], drawerId: base.drawerId }` → true; `{ action: 'move', ids: [X] }` → false
  - `{ action: 'copy', ids: [] }` → false; `{ action: 'copy', ids: [X, X] }` → false
  - 201 uuids distintos → false (generarlos con `crypto.randomUUID()`)
  - `{ action: 'rename', ids: [X] }` → false

- [ ] **Step 2: Tests del repo** en `tests/unit/repo-write.test.ts` (mismo estilo: `createFreezer`, `createDrawer`, `createProduct` con `empty`):
  - `deleteProducts deletes all given ids; unknown id → false and nothing deleted`: crea 3 productos, `deleteProducts(db, [a.id, b.id])` → true y queda solo `c`; luego `deleteProducts(db, [c.id, crypto.randomUUID()])` → false y `c` sigue.
  - `moveProducts moves all; unknown id or drawer leaves everything in place`: 2 productos en `d1` → `moveProducts(db, [a.id, b.id], d2.id)` → true y ambos tienen `drawerId === d2.id`; `moveProducts(db, [a.id, crypto.randomUUID()], d1.id)` → false y `a` sigue en `d2`; `moveProducts(db, [a.id], crypto.randomUUID())` rechaza con un error para el que `isForeignKeyViolation` es true.
  - `copyProducts duplicates fields and categories; unknown id → false and no copies`: un producto con cantidad, unidad, fechas, descripción, 2 categorías y `colorCategoryId` → `copyProducts(db, [p.id])` → true; `getInventory(db).products` tiene 2 productos, la copia con id distinto y el resto de campos iguales (`toMatchObject` sin `id`, `categoryIds` comparados ordenados). `copyProducts(db, [p.id, crypto.randomUUID()])` → false y sigue habiendo 2.

- [ ] **Step 3: Ejecutar y ver que fallan**
  Run: `pnpm vitest run tests/unit/schemas.test.ts tests/unit/repo-write.test.ts`
  Expected: FAIL (`bulkInput` / `deleteProducts` no exportados)

- [ ] **Step 4: Implementar `bulkInput` y las tres funciones del repo.** Cada función en `db.transaction`, con `inArray(products.id, ids)` de drizzle-orm. Si el número de filas afectadas o seleccionadas es distinto de `ids.length`, lanzar un error centinela dentro de la transacción para que haga rollback, capturarlo fuera y devolver `false` (cualquier otro error se relanza). `moveProducts` pone también `updatedAt: new Date()`. `copyProducts` inserta las filas sin `id`, `createdAt` ni `updatedAt`, y después los enlaces de `productCategories` de cada original hacia su copia (con `link`).

- [ ] **Step 5: Ejecutar y ver que pasan**
  Run: `pnpm vitest run tests/unit/schemas.test.ts tests/unit/repo-write.test.ts`
  Expected: PASS

- [ ] **Step 6: Ruta y test de auth.** Añadir `['POST', '/api/products/bulk']` a la lista `it.each` de `tests/e2e/auth.test.ts`. Crear `server/api/products/bulk.post.ts`: `readValidatedBody(event, bulkInput.parse)`, despachar por `action` a la función del repo, envolver en `orFound(await mapDbErrors(...))`, `setResponseStatus(event, 204)` y `return null`. Mismo patrón que `[id].delete.ts` y `[id].patch.ts`.

- [ ] **Step 7: Suite completa y tipos**
  Run: `pnpm test && pnpm typecheck`
  Expected: todo PASS, sin errores de tipos

- [ ] **Step 8: Commit**
  ```bash
  git add shared/schemas.ts server/repo/products.ts server/api/products/bulk.post.ts tests/unit/schemas.test.ts tests/unit/repo-write.test.ts tests/e2e/auth.test.ts
  git commit -m "feat: add bulk delete, move and copy endpoint for products"
  ```

---

### Task 2: Modo selección en la pantalla del congelador

**Files:**
- Modify: `app/components/ProductChip.vue`
- Modify: `app/components/DrawerCard.vue`
- Modify: `app/pages/index.vue`
- Modify: `app/assets/css/main.css` (estado seleccionado del `.chip`)
- Create: `app/components/SelectionBar.vue`

**Interfaces:**
- Consumes: `POST /api/products/bulk` (Task 1), a través de `useApi().send('POST', '/api/products/bulk', body, 'Algún producto ya no existe. Revisa la selección.')`.
- Produces:
  - `ProductChip` props añadidas: `selected?: boolean` (undefined = fuera del modo), `holdable?: boolean`; emit añadido `hold: []`.
  - `DrawerCard` props añadidas: `selection: Set<string> | null`, `holdable: boolean`; emit añadido `hold: [product: Product]`.
  - `SelectionBar` props `ids: string[]`; emits `done: []` (acción terminada) y `cancel: []`.

- [ ] **Step 1: `ProductChip` — pulsación larga y estado.** Con `holdable`: `pointerdown` arranca un temporizador de 500 ms; `pointerup`, `pointercancel`, `pointerleave` o un movimiento de más de 10 px lo cancelan. Al cumplirse, emite `hold` y marca que el siguiente `click` se ignore. Con `holdable`: `@contextmenu.prevent`, y en CSS `-webkit-touch-callout: none; user-select: none`. Si `selected !== undefined`: `aria-pressed` = `selected` y, cuando es true, un icono `Check` (lucide, `size-4`, `aria-hidden`) al principio del chip. En `main.css`, regla `.chip[aria-pressed="true"]` con un contorno visible (outline de 2px en `--color-ink`, offset 2px) que funcione sobre cualquier color de chip.

- [ ] **Step 2: `DrawerCard`** pasa a cada chip `:selected="selection ? selection.has(p.id) : undefined"` y `:holdable="holdable"`, y reemite `@hold` como `hold(p)`.

- [ ] **Step 3: `SelectionBar.vue`.** Barra fija abajo (`fixed inset-x-0 bottom-0 z-20`, fondo `bg-surface`, borde superior, sombra `shadow-pop`, centrada en `max-w-screen-xl`) con el contador y los botones `act` Mover (`ArrowLeftRight`), Duplicar (`Copy`), Eliminar (`Trash2`, `text-danger`) y Cancelar (`X`), los mismos iconos que en `ProductEditor`. Estados `mode: 'idle' | 'delete'`, `moving: boolean`, `busy`, `error: string`:
  - Eliminar → la barra muestra `¿Eliminar N productos?` con Eliminar (`text-danger`) y Cancelar (vuelve a `idle`).
  - Mover → `BottomSheet` con título visible `Mover N productos` y `DrawerPicker` (`:inventory`, `current=""`). `@pick` envía y cierra; `@back` cierra.
  - Duplicar → envía directamente.
  - Envío: `busy` desactiva todos los botones. Si va bien: `useState('flash')` con el aviso correspondiente de Global Constraints y `emit('done')`. Si falla: `error = err.message` (`role="alert"` en la barra) y la barra se queda; con 401 llama a `fetchSession()` de `useUserSession`.
  - Con `ids.length === 0`, Mover, Duplicar y Eliminar se desactivan.

- [ ] **Step 4: `index.vue`.**
  - `const selection = ref<Set<string> | null>(null)`.
  - `selectedIds = computed(() => selection.value ? inventory.value.products.filter(p => selection.value.has(p.id)).map(p => p.id) : [])`, para que los ids que ya no existen no cuenten.
  - `@select`: si hay selección, alterna el id; si no, `openProduct`. `@hold`: si no hay selección, `selection = new Set([p.id])`; si la hay, alterna.
  - Pasar `:selection` y `:holdable="loggedIn"` a `DrawerCard`.
  - Encima de los cajones, `v-if="loggedIn && !selection"`, una fila alineada a la derecha con el botón `act` `Seleccionar` (icono `SquareCheck`), que pone `selection = new Set()`.
  - `<SelectionBar v-if="selection" :ids="selectedIds" @done="selection = null" @cancel="selection = null" />`.
  - El contenedor de cajones pasa de `pb-10` a `pb-32` mientras hay selección.
  - `watch(loggedIn, v => { if (!v) selection.value = null })`.
  - La selección se conserva al cambiar de congelador o de filtro (decisión del spec).

- [ ] **Step 5: Tipos, tests y build**
  Run: `pnpm typecheck && pnpm test && pnpm build`
  Expected: todo PASS

- [ ] **Step 6: Commit**
  ```bash
  git add app/components/ProductChip.vue app/components/DrawerCard.vue app/components/SelectionBar.vue app/pages/index.vue app/assets/css/main.css
  git commit -m "feat: select multiple products to delete, move or duplicate"
  ```

---

### Task 3: Comprobación en el navegador

**Files:** ninguno, salvo los arreglos que salgan (commit `fix:` aparte).

- [ ] **Step 1:** `pnpm dev`, iniciar sesión y abrir `/` a 390×844 (móvil) y a 1280×800 (escritorio), en claro y oscuro.
- [ ] **Step 2: comprobaciones manuales** (las de Review Focus):
  1. Mantener pulsado un chip ~600 ms → entra en el modo con ese producto marcado. Al soltar no se abre la hoja. Tocar otro de otro cajón → `2 seleccionados`.
  2. Arrastrar para hacer scroll empezando sobre un chip → no entra en el modo.
  3. Seleccionar 2 productos, borrar uno desde otra pestaña y pulsar Duplicar en la primera → aviso de 404, la lista se recarga, el contador baja a `1 seleccionado` y no se ha creado ninguna copia.
  4. Borrar la cookie de sesión con la selección abierta y pulsar Eliminar → aviso de sesión caducada y se sale del modo.
  5. Con selección en el último cajón → la barra no tapa ningún chip al hacer scroll hasta abajo.
  6. Eliminar, Mover a otro congelador y Duplicar con 2–3 productos → cada una da su aviso y el inventario refleja el cambio.
  7. Sin sesión → ni botón "Seleccionar" ni pulsación larga; tocar abre el detalle.
- [ ] **Step 3:** Si algo falla, arreglarlo, repetir `pnpm typecheck && pnpm test`, y hacer commit `fix: ...`.
