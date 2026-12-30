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

Cada sitio tiene las suyas. En local van en un archivo por sitio, `.env.<sitio>` (copia `.env.example`); en producción viven en el proyecto de Vercel de ese sitio. Git ignora estos archivos: no los subas nunca al repositorio.

Si un valor lleva símbolos como `$`, `&` o `#`, ponlo entre comillas simples.

## Desarrollo

```sh
pnpm install
pnpm dev --dotenv .env.<sitio>
pnpm test
```

Si `.env.<sitio>` apunta a la base de producción, lo que edites en local cambia los datos reales.

`pnpm test` ejecuta los tests unitarios (sobre PGlite en memoria) y los tests e2e de autenticación.

## Base de datos

- `pnpm db:generate`: genera la migración tras cambiar `server/db/schema.ts`.
- `pnpm db:migrate`: aplica las migraciones a la base de datos de `DATABASE_URL`. Hay que ejecutarlo una vez por sitio.

`drizzle.config.ts` no carga los `.env.<sitio>`, así que la variable debe estar exportada en la shell. Los paréntesis evitan que se quede cargada después:

```sh
(set -a; source .env.<sitio>; set +a; pnpm db:migrate)
```

## Importar desde Frizor

```sh
(set -a; source .env.<sitio>; set +a; pnpm import:frizor <ruta-al-export.json>)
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

Todos los sitios comparten el código de `main`. Cada uno es un proyecto de Vercel enlazado a este repositorio, con su URL, su base de datos Neon y su contraseña. No hay ramas por sitio.

- Cada merge a `main` despliega todos los sitios a la vez, en la región `fra1`.
- La integración de Neon en Vercel aporta `DATABASE_URL`.
- Antes de desplegar cambios de esquema, ejecuta las migraciones contra la base de producción de **cada** sitio.
- Las vistas previas de los PR usan la base de producción de su sitio.

### Añadir un sitio

1. Crea un proyecto en Vercel con este repositorio, llamado `inventario-cocina-<sitio>`.
2. Crea su `.env.<sitio>` a partir de `.env.example`, con una `NUXT_ADMIN_PASSWORD` y un `NUXT_APP_SECRET` propios (`openssl rand -hex 32`). No los repitas entre sitios.
3. Añade esas dos variables al proyecto de Vercel, en Production y Preview.
4. En *Storage*, crea una base Neon nueva en Fráncfort (`fra1`), conéctala al proyecto y copia su `DATABASE_URL` en `.env.<sitio>`.
5. Aplica las migraciones con `.env.<sitio>` (ver [Base de datos](#base-de-datos)).
6. Vuelve a desplegar para que la web coja las variables. Debe mostrar «Aún no hay congeladores».
7. Entra con la contraseña y crea los congeladores, cajones y categorías en *Ajustes*, o [importa desde Frizor](#importar-desde-frizor) antes de crear nada.
