# Selección múltiple de productos

## Por qué

Los usuarios descubren productos que ya no están en el congelador pero que olvidaron quitar en su momento. Suelen ser varios, repartidos por cajones distintos, y hoy hay que borrarlos de uno en uno. Quieren seleccionar varios y actuar sobre todos a la vez.

## Objetivos

- En la pantalla de un congelador, seleccionar varios productos de cualquier cajón.
- Con la selección: **Eliminar**, **Mover** a otro cajón/congelador y **Duplicar**.
- Cada acción se aplica a todos o a ninguno.

## Fuera de alcance

- Cambiar categoría y quitar cantidad en lote (se dejan para más adelante).
- Selección en Buscar y en Caduca.
- Borrar caducados con un solo botón.

## Enfoques considerados

- **A. Solo cliente:** la app llama a las rutas que ya existen, una por producto. Es lo más pequeño, pero si falla a mitad queda un resultado parcial.
- **B. Ruta de servidor para lotes (elegido por Gloria):** una petición por acción, dentro de una transacción. Si falla, no cambia nada.

## Diseño

**Entrar en el modo selección** (solo con sesión iniciada, igual que editar):
- Mantener pulsado un producto (unos 500 ms) entra en el modo y lo selecciona. Se bloquean el menú contextual y la selección de texto del navegador en los chips.
- Un botón visible "Seleccionar" en la pantalla del congelador hace lo mismo sin seleccionar nada.

**En el modo selección:**
- Tocar un producto lo marca o lo desmarca, en lugar de abrir la hoja. Se ve una marca de check en el chip y `aria-pressed` refleja el estado.
- Una barra fija abajo muestra "N seleccionados", con Mover, Duplicar, Eliminar y Cancelar. Las acciones se desactivan con 0 seleccionados.
- Eliminar pide confirmación: "¿Eliminar N productos?".
- Mover reutiliza `DrawerPicker`.
- Al terminar una acción: se recarga el inventario, se sale del modo y se muestra un aviso breve. Si hay error, se muestra el aviso y la selección se mantiene.
- Cambiar de congelador o el filtro de categoría no vacía la selección. *Decisión propia:* Cancelar sale del modo y vacía la selección.

**Servidor:**
- `POST /api/products/bulk`, con un cuerpo validado con zod (unión discriminada por `action`):
  - `{ action: 'delete', ids }`
  - `{ action: 'move', ids, drawerId }`
  - `{ action: 'copy', ids }`
  - `ids`: lista de uuids, sin repetir, de 1 a 200 elementos.
- Repo: `deleteProducts`, `moveProducts` y `copyProducts` en `server/repo/products.ts`, cada uno dentro de una transacción. Si algún id no existe se lanza un 404 y no cambia nada. Un cajón inexistente devuelve el mismo error que hoy, vía `mapDbErrors`.
- Duplicar copia todos los campos y las categorías, con el mismo nombre y en el mismo cajón, como el "Crear una copia" individual.
- La autenticación ya la cubre `server/middleware/auth.ts`, que protege todo lo que no es GET.
- Tests: casos del repo en `tests/unit/repo-write.test.ts` (todo o nada, id inexistente, copia con categorías) y del esquema en `schemas.test.ts`.

## Queda en manos de quien implemente

- El aspecto exacto del check y de la barra, siguiendo los estilos existentes (`act`, `chip`).
- Dónde colocar el botón "Seleccionar".
