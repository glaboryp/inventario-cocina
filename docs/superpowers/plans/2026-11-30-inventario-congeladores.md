# Inventario de congeladores — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web mobile-first que sustituye a Frizor: congeladores con cajones ilimitados, productos con cantidad+unidad y categorías de color, lectura pública y edición con contraseña compartida, con los datos de Frizor importados.

**Architecture:** Un único proyecto Nuxt. Las páginas (SSR) leen todo el inventario de una vez (`GET /api/inventory`, ~200 productos) y la búsqueda / "caduca pronto" se calculan en cliente. Las escrituras van a rutas `server/api/*` protegidas por un middleware de sesión (nuxt-auth-utils) y acceden a Postgres (Neon) vía Drizzle a través de funciones de repositorio en `server/repo/` que reciben el `db` como parámetro, para poder testearlas con PGlite en memoria.

**Tech Stack:** Nuxt (última estable, estructura `app/` + `server/` + `shared/`), TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), nuxt-auth-utils, Drizzle ORM + drizzle-kit, `postgres` (postgres-js) contra la URL *pooled* de Neon, Zod, Vitest, `@electric-sql/pglite` (tests), `@nuxt/test-utils` (test e2e de auth), `tsx` (script de importación), `entities` (decodificar HTML), `lucide-vue-next` (iconos). Despliegue en Vercel.

**Spec:** `docs/superpowers/specs/2026-11-30-inventario-congeladores-design.md`

## Global Constraints

- Gestor de paquetes: **pnpm**.
- UI solo en **español**. Sin código de i18n.
- **Sin comentarios en el código** salvo un "por qué" imprescindible de una línea.
- **Un commit por tarea** en la rama `feat/inventario-congeladores`, sin pedir confirmación (autorizado por la usuaria). Conventional Commits en inglés, modo imperativo, primera línea ≤ 72 caracteres, **sin `Co-authored-by`** y sin mencionar el plan, la spec ni números de tarea. Cada "Checkpoint" = `pnpm test` en verde + commit + `git push` de la rama (autorizado). Nunca push a `main` sin que lo pida la usuaria. Nunca commitear `.env` ni `data/`.
- Unidades: `unidades` | `g` | `porciones` | `litros`. Peso guardado en gramos.
- Botones de cantidad: unidades y porciones `−10 −1 +1 +10`; gramos `−100 −10 +10 +100`; litros `−1 −0,5 +0,5 +1`. Solo litros admite decimales.
- Peso mostrado en kg a partir de 1000 g ("2,2 kg"); por debajo "500 g".
- Estado de caducidad: **caducado** si `expiresAt < hoy`; **< 2 meses** si `hoy ≤ expiresAt < hoy + 2 meses`; sin `expiresAt` → sin aviso.
- Producto nuevo: `frozenAt` = hoy, `expiresAt` = `frozenAt` + 12 meses (editables).
- Color de un producto: el de su subcategoría si tiene; si no, el de su última categoría en el orden de categorías. El resto, como puntitos.
- Texto sobre color de categoría: negro o blanco según contraste WCAG (nunca el `couleur_t` de Frizor).
- Lectura pública (`GET`); toda escritura exige sesión. Una sola contraseña compartida (`NUXT_ADMIN_PASSWORD`), sesión de 1 año.
- Hosting: Vercel (Hobby) + Neon Postgres.
- Productos dentro de un cajón: orden alfabético (`localeCompare` con `'es'`). Congeladores, cajones y categorías: orden manual (`position`).

## Review Focus

1. **Sesión caducada a mitad de edición** → al guardar, la API responde 401; la hoja de edición no se cierra, no se pierde lo escrito y aparece "Tu sesión ha caducado. Vuelve a entrar." con enlace a `/login`. (Task 11)
2. **Otra persona borró el producto/cajón que estoy editando** → `PATCH`/`DELETE` devuelven 404; se muestra "Este producto ya no existe", se refresca el inventario y se cierra la hoja. (Tasks 5 y 11)
3. **Cantidad que baja de 0 o suma de decimales con litros** (0,5 + 0,5 + … ) → nunca negativa, sin errores de coma flotante (`2.9999`), y al guardar con 0 se pregunta si eliminar. (Tasks 1 y 11)
4. **Borrar una categoría usada o con subcategorías** → se borran sus subcategorías y sus vínculos con productos; los productos siguen existiendo y cambian de color. La confirmación dice cuántos productos la usan. (Tasks 5 y 12)
5. **Fecha "hoy" en zona local, no UTC** → entre las 00:00 y las 01:00/02:00 en España un `toISOString()` daría el día anterior y marcaría mal "caducado". `todayLocal()` usa componentes locales. (Task 1)

---

### Task 1: Scaffold + utilidades puras (cantidad, caducidad, color)

**Files:**
- Create: proyecto Nuxt en la raíz (`nuxt.config.ts`, `app/app.vue`, `package.json`, `tsconfig.json`), `vitest.config.ts`, `.gitignore` (incluye `.env`, `data/`, `.data/`)
- Create: `shared/utils/quantity.ts`, `shared/utils/expiry.ts`, `shared/utils/colors.ts`, `shared/types.ts`
- Test: `tests/unit/quantity.test.ts`, `tests/unit/expiry.test.ts`, `tests/unit/colors.test.ts`

**Interfaces:**
- Produces (`shared/types.ts`):
  ```ts
  export type Unit = 'unidades' | 'g' | 'porciones' | 'litros'
  export interface Freezer { id: string; name: string; position: number }
  export interface Drawer { id: string; freezerId: string; name: string; position: number }
  export interface Category { id: string; name: string; color: string; parentId: string | null; position: number }
  export interface Product { id: string; drawerId: string; name: string; quantity: number | null; unit: Unit | null; frozenAt: string | null; expiresAt: string | null; description: string | null; categoryIds: string[] }
  export interface Inventory { freezers: Freezer[]; drawers: Drawer[]; categories: Category[]; products: Product[] }
  ```
- Produces: `formatQuantity(quantity: number | null, unit: Unit | null): string`, `stepsFor(unit: Unit): number[]`, `applyStep(quantity: number | null, step: number): number`, `expiryStatus(expiresAt: string | null, today: string): 'expired' | 'soon' | 'ok' | null`, `addMonths(date: string, months: number): string`, `defaultExpiry(frozenAt: string): string`, `todayLocal(): string`, `flattenCategories(categories: Category[]): Category[]`, `displayCategory(categoryIds: string[], categories: Category[]): Category | null`, `textColorFor(bg: string): '#000000' | '#ffffff'`. Fechas siempre `'YYYY-MM-DD'`.

- [ ] **Step 1: Scaffold.** `pnpm create nuxt@latest . ` (plantilla mínima), añadir Tailwind v4 con `@tailwindcss/vite` y `app/assets/css/main.css` con `@import "tailwindcss";`, `pnpm add -D vitest`, script `"test": "vitest run"`. `vitest.config.ts` con `environment: 'node'` e `include: ['tests/**/*.test.ts']`.

- [ ] **Step 2: Tests que fallan**

```ts
// quantity.test.ts
expect(formatQuantity(2, 'unidades')).toBe('2 unidades')
expect(formatQuantity(1, 'unidades')).toBe('1 unidad')
expect(formatQuantity(1, 'porciones')).toBe('1 porción')
expect(formatQuantity(20, 'porciones')).toBe('20 porciones')
expect(formatQuantity(500, 'g')).toBe('500 g')
expect(formatQuantity(999, 'g')).toBe('999 g')
expect(formatQuantity(1000, 'g')).toBe('1 kg')
expect(formatQuantity(2200, 'g')).toBe('2,2 kg')
expect(formatQuantity(2.5, 'litros')).toBe('2,5 L')
expect(formatQuantity(null, null)).toBe('')
expect(stepsFor('unidades')).toEqual([-10, -1, 1, 10])
expect(stepsFor('porciones')).toEqual([-10, -1, 1, 10])
expect(stepsFor('g')).toEqual([-100, -10, 10, 100])
expect(stepsFor('litros')).toEqual([-1, -0.5, 0.5, 1])
expect(applyStep(1, -10)).toBe(0)
expect(applyStep(null, 1)).toBe(1)
expect(applyStep(0.1, 0.2)).toBe(0.3)
// expiry.test.ts  (today = '2026-11-30')
expect(expiryStatus('2026-11-29', T)).toBe('expired')
expect(expiryStatus('2026-11-30', T)).toBe('soon')
expect(expiryStatus('2027-01-29', T)).toBe('soon')
expect(expiryStatus('2027-01-30', T)).toBe('ok')
expect(expiryStatus(null, T)).toBe(null)
expect(addMonths('2026-12-31', 2)).toBe('2027-02-28')
expect(defaultExpiry('2026-03-12')).toBe('2027-03-12')
expect(defaultExpiry('2028-02-29')).toBe('2029-02-28')
expect(todayLocal()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
// colors.test.ts — categorías: Fritos(p0), Verdura(p1), Carnes(p2) > [Cerdo(p0), Aves(p1)], Masas(p3), Otro(p4)
expect(displayCategory([fritos, verdura], cats)?.name).toBe('Verdura')
expect(displayCategory([fritos, carnes, aves], cats)?.name).toBe('Aves')
expect(displayCategory([fritos, masas], cats)?.name).toBe('Masas')
expect(displayCategory([], cats)).toBe(null)
expect(flattenCategories(cats).map(c => c.name)).toEqual(['Fritos', 'Verdura', 'Carnes', 'Cerdo', 'Aves', 'Masas', 'Otro'])
expect(textColorFor('#ffb5ff')).toBe('#000000')
expect(textColorFor('#ffffff')).toBe('#000000')
expect(textColorFor('#0000ff')).toBe('#ffffff')
expect(textColorFor('#a12a2a')).toBe('#ffffff')
```

- [ ] **Step 3: Ejecutar** `pnpm test` → FAIL (módulos no existen).

- [ ] **Step 4: Implementar** las funciones en los ficheros indicados. `applyStep` = `Math.max(0, Math.round(((quantity ?? 0) + step) * 100) / 100)`. `formatQuantity` usa coma decimal (`toLocaleString('es-ES', { maximumFractionDigits: 2 })`). `flattenCategories`: raíces por `position`, cada una seguida de sus hijas por `position`. `displayCategory`: entre las categorías del producto en orden aplanado, la última con `parentId`; si no hay, la última. `textColorFor`: luminancia relativa WCAG; devuelve el de mayor ratio de contraste. `todayLocal` con `getFullYear/getMonth/getDate`.

- [ ] **Step 5: Ejecutar** `pnpm test` → PASS. `pnpm dev` arranca sin errores.

- [ ] **Step 6: Checkpoint.**

---

### Task 2: Dirección visual (gate con la usuaria)

**Files:**
- Create: `DESIGN.md`, `app/assets/css/main.css` (tokens en `@theme`), `design/mockups/*.html` (desechables, fuera del build)

**Interfaces:**
- Produces: tokens Tailwind (colores de superficie, tipografía, radios, sombras, espaciado) y especificación de los componentes `ProductChip`, `DrawerCard`, `FreezerTabs`, `CategoryFilter`, `QuantityField`, `BottomSheet`, que las Tasks 9–12 implementan siguiendo `DESIGN.md`.

- [ ] **Step 1:** Invocar las skills `impeccable:impeccable`, `design-taste-frontend` (modo "app screens") y `ui-ux-pro-max:ui-ux-pro-max`. Brief: herramienta interna de cocina de una residencia; mobile-first, usada con prisa y a veces con las manos ocupadas (objetivos táctiles ≥ 44 px); metáfora congelador → cajones → productos; los colores de categoría los pone la usuaria (vienen de Frizor: `#ffffff #57a957 #c43c35 #cf3636 #a12a2a #e05034 #ff8000 #0000ff #d9bf2e #ffb5ff #848484`), así que la interfaz que los rodea debe ser neutra y no competir con ellos; chips con texto negro/blanco por contraste; aire "frío" moderno sin caer en plantilla. Pantallas: vista de congelador (móvil y tablet), hoja de edición de producto, "Caduca pronto".
- [ ] **Step 2:** Producir `DESIGN.md` (tokens + reglas de componentes) y 3 mockups HTML estáticos con datos reales del export (p. ej. cajones "#8 Fritos" y "Helados").
- [ ] **Step 3: GATE.** Enseñar los mockups a la usuaria (capturas móvil 390 px y tablet 820 px) y **esperar aprobación**. Incorporar cambios hasta que apruebe. No empezar las Tasks 9–12 sin aprobación.
- [ ] **Step 4:** Volcar los tokens aprobados en `app/assets/css/main.css`. Checkpoint.

---

### Task 3: Esquema de base de datos + repositorio de lectura

**Files:**
- Create: `server/db/schema.ts`, `server/db/migrations/` (generado), `drizzle.config.ts`, `server/utils/db.ts`, `server/repo/inventory.ts`, `tests/helpers/db.ts`, `.env.example`
- Test: `tests/unit/inventory-repo.test.ts`

**Interfaces:**
- Produces: tablas `freezers`, `drawers`, `categories`, `products`, `product_categories` (abajo); `type Db` (base común `PgDatabase` de `drizzle-orm/pg-core` con el schema); `useDb(): Db` (lazy, `postgres(process.env.DATABASE_URL, { prepare: false })` + `drizzle-orm/postgres-js`); `getInventory(db: Db): Promise<Inventory>`; helper de test `createTestDb(): Promise<Db>` (PGlite en memoria + migrator de `drizzle-orm/pglite/migrator` sobre `server/db/migrations`).

Esquema (todos los `id` = `uuid().primaryKey().defaultRandom()`):
- `freezers`: `name text not null`, `position integer not null default 0`
- `drawers`: `freezer_id uuid not null → freezers on delete cascade`, `name text not null`, `position integer not null default 0`
- `categories`: `name text not null`, `color text not null` (`#rrggbb`), `parent_id uuid null → categories on delete cascade`, `position integer not null default 0`
- `products`: `drawer_id uuid not null → drawers on delete cascade`, `name text not null`, `quantity double precision null`, `unit` (pgEnum `unit`: los 4 valores) null, `frozen_at date null` y `expires_at date null` (`mode: 'string'`), `description text null`, `created_at`/`updated_at timestamptz default now()`
- `product_categories`: `product_id → products cascade`, `category_id → categories cascade`, PK compuesta.

- [ ] **Step 1: Test que falla** — `getInventory` sobre BD vacía devuelve `{ freezers: [], drawers: [], categories: [], products: [] }`; tras insertar 2 congeladores (positions 1, 0), un cajón, una categoría y dos productos "Zanahoria" y "acelga" (el segundo con 2 categorías), devuelve congeladores ordenados por `position`, productos ordenados `['acelga', 'Zanahoria']` y `categoryIds` con 2 ids para "acelga".
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** Instalar `drizzle-orm postgres` y `-D drizzle-kit @electric-sql/pglite`. Escribir schema, `drizzle.config.ts` (`out: 'server/db/migrations'`), scripts `"db:generate": "drizzle-kit generate"`, `"db:migrate": "drizzle-kit migrate"`; `pnpm db:generate`. Implementar `getInventory` (4 selects + join de `product_categories`; orden alfabético de productos en JS con `localeCompare(…, 'es')`).
- [ ] **Step 4:** `pnpm test` → PASS.
- [ ] **Step 5: Checkpoint.**

---

### Task 4: Login, sesión y protección de escrituras

**Files:**
- Create: `server/api/login.post.ts`, `server/middleware/auth.ts`, `server/api/inventory.get.ts`
- Modify: `nuxt.config.ts` (módulo `nuxt-auth-utils`, `runtimeConfig.adminPassword`, `runtimeConfig.session.maxAge = 60 * 60 * 24 * 365`)
- Test: `tests/e2e/auth.test.ts`

**Interfaces:**
- Consumes: `useDb`, `getInventory` (Task 3).
- Produces: `POST /api/login` body `{ password: string }` → 204 + cookie de sesión con `user: { role: 'editor' }`; contraseña incorrecta → espera 1 s y 401. Comparación en tiempo constante (`crypto.timingSafeEqual` sobre hashes SHA-256). Middleware: cualquier petición a `/api/**` con método ≠ `GET`, excepto `/api/login` y `/api/_auth/**`, ejecuta `requireUserSession(event)`. `GET /api/inventory` → `Inventory` (público). Logout = `clear()` de `useUserSession()` (ruta de nuxt-auth-utils).

- [ ] **Step 1: Test e2e que falla** (`@nuxt/test-utils/e2e`; fijar `process.env.NUXT_ADMIN_PASSWORD = 'test-pass'` y `process.env.NUXT_SESSION_PASSWORD` (≥ 32 caracteres) antes de `await setup({ server: true })`):
  - `POST /api/products`, `PATCH /api/products/x`, `DELETE /api/products/x`, `POST /api/freezers`, `POST /api/drawers`, `POST /api/categories`, `PUT /api/drawers/order` sin cookie → 401.
  - `POST /api/login {password:'mal'}` → 401.
  - `POST /api/login {password:'test-pass'}` → 204 con `set-cookie`; con esa cookie, `POST /api/products {}` → status **distinto de 401** (pasó el guard). En Task 5 este assert se endurece a **400** (falla validación sin tocar la BD).
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** `pnpm add nuxt-auth-utils` y `-D @nuxt/test-utils`; implementar. `useDb()` debe ser lazy para que el servidor arranque sin `DATABASE_URL`.
- [ ] **Step 4:** `pnpm test` → PASS.
- [ ] **Step 5: Checkpoint.**

---

### Task 5: Validación y API de escritura (productos, congeladores, cajones, categorías)

**Files:**
- Create: `shared/schemas.ts`, `server/repo/products.ts`, `server/repo/freezers.ts`, `server/repo/drawers.ts`, `server/repo/categories.ts`
- Create: `server/api/products/index.post.ts`, `server/api/products/[id].patch.ts`, `server/api/products/[id].delete.ts`, y equivalentes `freezers/`, `drawers/`, `categories/` + `server/api/{freezers,drawers,categories}/order.put.ts`
- Test: `tests/unit/schemas.test.ts`, `tests/unit/repo-write.test.ts`

**Interfaces:**
- Produces (`shared/schemas.ts`, Zod): `productInput` `{ drawerId: uuid, name: string trim 1–120, quantity: number ≥ 0 | null, unit: Unit | null, frozenAt: 'YYYY-MM-DD' | null, expiresAt: 'YYYY-MM-DD' | null, description: string ≤ 2000 | null, categoryIds: uuid[] ≤ 10 }` con refinamientos: `quantity !== null ⇒ unit !== null`; `unit !== 'litros' ⇒ quantity entero`. `productPatch = productInput.partial()` (mismos refinamientos cuando ambos campos vienen). `freezerInput { name }`, `drawerInput { freezerId, name }`, `drawerPatch { name?, freezerId? }`, `categoryInput { name, color: /^#[0-9a-f]{6}$/i, parentId: uuid | null }`, `orderInput { ids: uuid[] }` (+ `freezerId` en cajones).
- Produces (repo, todas reciben `db: Db`; las que no encuentran el id devuelven `null` y la ruta responde 404): `createProduct(db, input): Promise<Product>`, `updateProduct(db, id, patch): Promise<Product | null>`, `deleteProduct(db, id): Promise<boolean>`; `createFreezer/updateFreezer/deleteFreezer`, `createDrawer/updateDrawer/deleteDrawer`, `createCategory/updateCategory/deleteCategory` con la misma forma; `reorder(db, table, ids)` asigna `position = índice`. Crear asigna `position = max + 1`. Escrituras de producto + `product_categories` en `db.transaction`.
- Rutas: `readValidatedBody(event, schema.parse)`; respuestas 201 (crear, con el objeto), 200 (patch), 204 (delete/order), 404, 400.

- [ ] **Step 1: Tests que fallan**
  - schemas: `{quantity: 2, unit: null}` inválido; `{quantity: 2.5, unit: 'unidades'}` inválido; `{quantity: 2.5, unit: 'litros'}` válido; `name: '   '` inválido; `color: 'red'` inválido.
  - repo (PGlite): crear producto con 2 categorías y leerlo con `getInventory`; `updateProduct` cambia `drawerId` (mover) y reemplaza `categoryIds`; `updateProduct(db, uuidInexistente, …)` → `null`; `deleteDrawer` borra sus productos; `deleteCategory(carnes)` borra "Cerdo" y sus vínculos, el producto sigue existiendo con `categoryIds` sin ellos; `reorder` deja `position` 0..n-1 en el orden dado.
- [ ] **Step 2:** `pnpm test` → FAIL.
- [ ] **Step 3:** `pnpm add zod`; implementar schemas, repo y rutas.
- [ ] **Step 4:** Cambiar el assert del e2e de Task 4 a `400` y `pnpm test` → PASS.
- [ ] **Step 5: Checkpoint.**

---

### Task 6: Mapeo del export de Frizor (puro)

**Files:**
- Create: `server/import/frizor.ts`, `tests/fixtures/frizor-mini.json`
- Test: `tests/unit/frizor-import.test.ts`

**Interfaces:**
- Produces: `mapFrizorExport(json: unknown, options: { merge: { name: string; from: string[] }[] }): ImportPlan` con `ImportPlan = { freezers: Freezer[]; drawers: Drawer[]; categories: Category[]; products: Product[] }` (ids nuevos con `crypto.randomUUID()`, FKs ya resueltas). Formato del export: ver sección "Migración desde Frizor" de la spec.

Reglas (de la spec): decodificar entidades HTML (`decodeHTML` de `entities`) y `trim` en nombres de congelador, cajón, producto y descripción (descripción vacía → `null`); `contenu` puede ser `{}` o `[]`; omitir cajón si no tiene productos **y** su nombre cumple `/^#\d+$/` tras trim; fusionar congeladores según `options.merge` (cajones del primero y luego del segundo, positions consecutivas); categorías ordenadas por `idcategorie` ascendente, `position` = índice entre hermanas, `color` = `couleur_b` en minúsculas; `nb`→unidades, `poids`→g, `nbportions`→porciones; `frozenAt = datec ?? null`; `expiresAt = dlc ?? (datec ? defaultExpiry(datec) : null)`; `categoryIds = cat1 ∪ cat2`.

- [ ] **Step 1: Fixture** `frizor-mini.json` con: congeladores "Congelador Cocina" (cajones "#1 Verdura", "Reposter&iacute;a") y "COCINA" (cajones "#1 A GRANEL" y "#8" con `contenu: []`) y "OFFICE" (cajón "CAF&Eacute; " con `contenu: []`); categorías Fritos, Verdura, Carnes, Aves (hija de Carnes, `couleur_b: "#E05034"`); productos con `nb`, con `poids: 2200`, con `nbportions`, sin cantidad, con `datec` sin `dlc`, sin fechas ni categoría, y uno con `cat1: [Fritos, Carnes]`, `cat2: [Aves]`.
- [ ] **Step 2: Test que falla:** con `merge: [{ name: 'Cocina', from: ['Congelador Cocina', 'COCINA'] }]` → congeladores `['Cocina', 'OFFICE']`; cajones de Cocina `['#1 Verdura', 'Repostería', '#1 A GRANEL']` (sin "#8"); OFFICE conserva "CAFÉ" vacío; Aves con `parentId` de Carnes y color `'#e05034'`; cantidades `{2,'unidades'}`, `{2200,'g'}`, `{20,'porciones'}`, `{null,null}`; `datec '2026-03-12'` sin dlc → `expiresAt '2027-03-12'`; producto sin fechas → ambas `null`, `categoryIds []`; producto multi-categoría con 3 `categoryIds`.
- [ ] **Step 3:** `pnpm test` → FAIL.
- [ ] **Step 4:** `pnpm add entities`; implementar.
- [ ] **Step 5:** `pnpm test` → PASS.
- [ ] **Step 6: Checkpoint.**

---

### Task 7: Escritura de la importación + script

**Files:**
- Create: `server/import/write.ts`, `scripts/import-frizor.ts`
- Modify: `package.json` (`"import:frizor": "tsx scripts/import-frizor.ts"`, `-D tsx`)
- Test: `tests/unit/frizor-write.test.ts`

**Interfaces:**
- Consumes: `mapFrizorExport` (Task 6), `Db`, `createTestDb`.
- Produces: `writeImport(db: Db, plan: ImportPlan): Promise<void>` — en una transacción; lanza `Error('La base de datos no está vacía')` si `freezers` tiene filas. El script: `pnpm import:frizor <ruta.json>`, conecta con `DATABASE_URL`, usa `merge: [{ name: 'Cocina', from: ['Congelador Cocina', 'COCINA'] }]`, y al terminar imprime recuento por congelador (cajones, productos) y totales.

- [ ] **Step 1: Test que falla:** `writeImport` del fixture sobre PGlite y `getInventory` devuelve los mismos recuentos que el plan; segunda llamada → rechaza con "La base de datos no está vacía".
- [ ] **Step 2:** `pnpm test` → FAIL. **Step 3:** implementar. **Step 4:** `pnpm test` → PASS.
- [ ] **Step 5: Verificación con el export real** (copiar `/home/gloria/Descargas/exportFrizor-20261130.json` a `data/`, ignorado por git) contra la rama `dev` de Neon (`DATABASE_URL` en `.env`; la usuaria crea el proyecto Neon y facilita la URL *pooled*; `pnpm db:migrate` primero). Salida esperada: **Cocina 18 cajones / 130 productos; OFFICE 7 cajones / 56 productos; total 25 cajones, 12 categorías, 186 productos.**
- [ ] **Step 6: Checkpoint.**

---

### Task 8: Shell de la app + datos en cliente + búsqueda/caducidad

**Files:**
- Create: `app/layouts/default.vue`, `app/composables/useInventory.ts`, `shared/utils/inventory.ts`
- Test: `tests/unit/inventory-utils.test.ts`

**Interfaces:**
- Consumes: `GET /api/inventory`, tokens de `DESIGN.md` (Task 2), `useUserSession()`.
- Produces: `useInventory()` → `{ inventory: Ref<Inventory | undefined>, refresh(): Promise<void> }` (`useFetch('/api/inventory', { key: 'inventory' })` y `refresh` al volver a la pestaña con `visibilitychange`); `searchProducts(inv: Inventory, query: string): Product[]`; `expiringProducts(inv: Inventory, today: string): Product[]`; `locationOf(inv: Inventory, product: Product): { freezer: Freezer; drawer: Drawer }`. Layout con cabecera y navegación: "Congeladores" (`/`), "Buscar" (`/buscar`), "Caduca pronto" (`/caduca`), "Ajustes" (`/ajustes`, solo con sesión), "Entrar" / "Salir".

- [ ] **Step 1: Tests que fallan:** `searchProducts` ignora mayúsculas y acentos (`'calabacin'` encuentra "Calabacín a dados", `'BECHAMEL'` encuentra "Bechamel" y "Bechamel de carbonara"), query vacía → `[]`; `expiringProducts` con hoy `'2026-11-30'` devuelve caducados y < 2 meses ordenados por `expiresAt` ascendente y excluye `ok` y sin fecha.
- [ ] **Step 2–4:** FAIL → implementar (normalizar con `normalize('NFD').replace(/\p{Diacritic}/gu, '')`) → PASS.
- [ ] **Step 5:** Verificar en navegador (skill `dev-browser`, 390 px y 1024 px) que el layout y la navegación se ven según `DESIGN.md`. Checkpoint.

---

### Task 9: Vista de congelador (pública)

**Files:**
- Create: `app/pages/index.vue`, `app/components/FreezerTabs.vue`, `app/components/CategoryFilter.vue`, `app/components/DrawerCard.vue`, `app/components/ProductChip.vue`, `app/components/BottomSheet.vue`, `app/components/ProductDetail.vue`

**Interfaces:**
- Consumes: `useInventory`, `displayCategory`, `flattenCategories`, `textColorFor`, `formatQuantity`, `expiryStatus`, `todayLocal`.
- Produces: `BottomSheet` (`<dialog>` nativo con `showModal()`, props `open: boolean`, emit `close`), reutilizado en Tasks 11–12. `ProductChip` props `{ product: Product; categories: Category[]; today: string }`, emit `select`.

Comportamiento: congelador seleccionado en `?c=<freezerId>` (por defecto el primero). Filtro de categoría de selección única (tocar otra vez lo quita); una categoría padre incluye a sus hijas; con filtro activo se ocultan los cajones sin coincidencias. Chip: fondo = color de `displayCategory` (sin categoría → neutro de `DESIGN.md`), texto `textColorFor`, puntitos de las otras categorías, `nombre · cantidad`, insignia "Caducado" o "< 2 meses". Cajón vacío → "Vacío". Tocar chip sin sesión → `ProductDetail` en `BottomSheet` (fechas `dd/mm/aaaa`, descripción, categorías, "Congelador / Cajón"); con sesión → editor (Task 11).

- [ ] **Step 1:** Implementar.
- [ ] **Step 2: Verificar** con `dev-browser` contra la BD `dev` importada: a 390 px, "OFFICE" → cajón "Helados" muestra "Cubeta fresa 5L" con "Caducado"; "Pasta filo" (Masas + Postres) en rosa con texto negro; filtro "Carnes" muestra solo cajones con carne; a 1024 px los cajones van en varias columnas. Navegación con teclado: el chip es un `<button>` y el `<dialog>` cierra con Esc.
- [ ] **Step 3: Checkpoint.**

---

### Task 10: Buscar y Caduca pronto

**Files:**
- Create: `app/pages/buscar.vue`, `app/pages/caduca.vue`

**Interfaces:**
- Consumes: `searchProducts`, `expiringProducts`, `locationOf`, `ProductChip`, `BottomSheet`/`ProductDetail`.

Buscar: input con foco automático, resultados al teclear, cada uno con chip + "Congelador / Cajón". Sin resultados: "No hay nada con ese nombre". Caduca pronto: dos secciones "Caducado" y "Caduca en menos de 2 meses", cada producto con su fecha y ubicación; vacío: "Nada caducado ni a punto de caducar".

- [ ] **Step 1:** Implementar.
- [ ] **Step 2: Verificar** con `dev-browser`: buscar "bechamel" lista sus productos con ubicación "Cocina / #9 Bases y salsas"; "Caduca pronto" lista "Frutos rojos" en "Caducado". Checkpoint.

---

### Task 11: Login y editor de producto

**Files:**
- Create: `app/pages/login.vue`, `app/components/ProductEditor.vue`, `app/components/QuantityField.vue`, `app/components/CategoryPicker.vue`, `app/components/DrawerPicker.vue`, `app/composables/useApi.ts`
- Modify: `app/components/DrawerCard.vue` (botón "Añadir" con sesión), `app/pages/index.vue` (abrir editor con sesión)

**Interfaces:**
- Consumes: rutas de Task 5, `productInput`, `stepsFor`, `applyStep`, `defaultExpiry`, `todayLocal`, `BottomSheet`.
- Produces: `useApi()` → `{ send<T>(method, url, body?): Promise<T> }` que, tras éxito, llama a `refresh()` de `useInventory`, y traduce errores a mensajes: 401 → "Tu sesión ha caducado. Vuelve a entrar."; 404 → "Este producto ya no existe" (y refresca); otro → "No se ha podido guardar. Revisa la conexión." `QuantityField` props `{ quantity: number | null; unit: Unit | null }`, emits `update:quantity`, `update:unit`; input `inputmode="decimal"` (litros) / `"numeric"`; selector de unidad segmentado de 4; botones de `stepsFor(unit)`.

Comportamiento:
- `/login`: un campo contraseña + "Entrar"; error "Contraseña incorrecta"; al entrar, vuelve a la página anterior.
- Editor (crear y editar): cantidad primero, luego nombre, unidad, fechas (`<input type="date">`), categorías (chips; elegir una subcategoría añade su padre), descripción. Al crear: `frozenAt = todayLocal()`, `expiresAt = defaultExpiry(frozenAt)`; si cambian `frozenAt` y `expiresAt` no se había tocado, se recalcula.
- Acciones: "Guardar"; "Crear una copia" (POST con los mismos datos, aviso "Copia creada"); "Mover" (`DrawerPicker`: congelador → cajón, PATCH `drawerId`); "Eliminar" (confirmación).
- Guardar con cantidad 0 → confirmación "La cantidad es 0. ¿Eliminar el producto?" con "Eliminar" / "Guardar con 0".
- En error la hoja **no se cierra** y conserva lo escrito (Review Focus 1–2).

- [ ] **Step 1:** Implementar.
- [ ] **Step 2: Verificar** con `dev-browser` (390 px): entrar; en "#1 Verdura" tocar "Pimiento rojo abierta" → −1 → Guardar → muestra "1 unidad" (3 toques tras abrir); cambiar unidad a litros y pulsar +0,5 dos veces desde 0 → "1"; crear producto nuevo y comprobar fechas por defecto; mover a otro cajón; copiar; eliminar. Borrar la cookie de sesión con la hoja abierta y guardar → mensaje de sesión caducada sin perder datos. Checkpoint.

---

### Task 12: Ajustes (congeladores, cajones, categorías)

**Files:**
- Create: `app/pages/ajustes.vue`, `app/components/FreezerSettings.vue`, `app/components/CategorySettings.vue`
- Modify: `app/middleware/` (ruta `/ajustes` redirige a `/login` sin sesión)

**Interfaces:**
- Consumes: rutas de Task 5 (incluidas `order.put`), `useApi`, `useInventory`.

Comportamiento: lista de congeladores con añadir, renombrar en línea, subir/bajar (botones, no arrastrar) y eliminar; dentro de cada uno, sus cajones con las mismas acciones. Categorías en árbol: nombre, color (`<input type="color">`), padre, subir/bajar, eliminar. Confirmaciones con recuento: "Se eliminarán N cajones y M productos", "N productos la usan; se quitará de ellos (y sus subcategorías)".

- [ ] **Step 1:** Implementar.
- [ ] **Step 2: Verificar** con `dev-browser`: crear congelador "Nevera office" con cajón "Lácteos", reordenar, renombrar, borrarlo; crear subcategoría y ver su color en un producto; borrar una categoría usada y comprobar que los productos siguen y cambian de color. Checkpoint.

---

### Task 13: Despliegue en Vercel + Neon

**Files:**
- Modify: `README.md` (variables de entorno, comandos `db:migrate` e `import:frizor`)

- [ ] **Step 1 (con la usuaria):** proyecto Neon (rama `main` de producción), proyecto Vercel enlazado al repo con variables `DATABASE_URL` (pooled), `NUXT_SESSION_PASSWORD` (≥ 32 caracteres aleatorios), `NUXT_ADMIN_PASSWORD`.
- [ ] **Step 2:** `DATABASE_URL=<prod> pnpm db:migrate` y `DATABASE_URL=<prod> pnpm import:frizor data/exportFrizor-20261130.json` → mismos recuentos que en Task 7.
- [ ] **Step 3: Verificar** en la URL de Vercel desde un móvil: consulta sin sesión; `POST /api/products` sin cookie → 401 (`curl`); entrar y editar un producto; "Caduca pronto" correcto.
- [ ] **Step 4:** Revisión final de la rama con la usuaria.
