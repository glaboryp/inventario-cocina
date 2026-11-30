# Inventario de congeladores

Aplicación web (Nuxt) para llevar el inventario de los congeladores de una residencia. Sustituye a la app Frizor. La consulta es pública; para editar hace falta una contraseña compartida.

## Requisitos

- Node.js
- pnpm 12.14.0 (campo `packageManager` de `package.json`)

## Variables de entorno

| Variable | Descripción |
| --- | --- |
| `DATABASE_URL` | URL de la base de datos Neon (la URL con pooling). |
| `NUXT_APP_SECRET` | Secreto de al menos 32 caracteres aleatorios. nuxt-auth-utils lo usa para sellar la cookie de sesión. El nombre antiguo `NUXT_SESSION_PASSWORD` no se usa. |
| `NUXT_ADMIN_PASSWORD` | Contraseña compartida para editar. |

En local van en un `.env` (copia `.env.example`). En producción viven en Vercel. No subas nunca `.env` al repositorio.

## Desarrollo

```sh
pnpm install
pnpm dev
pnpm test
```

`pnpm test` ejecuta los tests unitarios (sobre PGlite en memoria) y los tests e2e de autenticación.

## Base de datos

- `pnpm db:generate`: genera la migración tras cambiar `server/db/schema.ts`.
- `pnpm db:migrate`: aplica las migraciones a la base de datos de `DATABASE_URL`.

`drizzle.config.ts` no carga `.env`, así que la variable debe estar exportada en la shell:

```sh
set -a; source .env; set +a
pnpm db:migrate
```

## Importar desde Frizor

```sh
pnpm import:frizor <ruta-al-export.json>
```

- Solo funciona con la base de datos vacía; si no lo está, se niega a importar.
- Para vaciarla antes de reimportar (borra TODO: congeladores, cajones, categorías y productos):

  ```sql
  TRUNCATE freezers, categories CASCADE;
  ```

- Fusiona "Congelador Cocina" y "COCINA" en un único congelador "Cocina".
- Al terminar muestra el número de cajones y productos por congelador y el total.
- Deja los ficheros de export en `data/` (ignorado por git).

## Despliegue

- Proyecto de Vercel enlazado al repositorio de GitHub; producción se despliega desde `main`, región `fra1`.
- Base de datos Neon conectada mediante la integración de Vercel, que aporta `DATABASE_URL`.
- Antes de desplegar cambios de esquema, ejecuta las migraciones contra producción (`pnpm db:migrate` con la `DATABASE_URL` de producción).
