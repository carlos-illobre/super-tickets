# @carlos-illobre/storage

La base de datos de un servidor modular, con PostgreSQL en producción y PGlite en las pruebas, y
sus archivos:

- `openDatabase(url)`: abre PostgreSQL (`pg`) o, con `memory://`, PGlite en memoria, con la extensión
  `pg_trgm` disponible (los índices de trigramas para buscar texto); puede contar cada consulta.
- `migrate(db, schemas)`: corre las migraciones de cada módulo en su propio esquema, en orden.
- `ping`: para la salud.
- `./testing`: la plantilla de PGlite ya migrada que comparten las pruebas (`globalSetup` de Vitest)
  y `useTemplate()`, que abre una copia para cada prueba en milisegundos.
- `diskFiles(root)` y `memoryFiles()`: los archivos guardados una vez por contenido (su SHA-256),
  en una carpeta o en la memoria, con `save`, `read`, `remove` y `list(minAgeMs)` (los que tienen
  más de esa edad, para borrar los que no son de nadie).
- `./table-types`: los tipos de TypeScript de las tablas, generados con `kysely-codegen` desde lo
  que dejan las migraciones; `findStaleTableTypes` es el control de `pnpm check`.

## De dónde sale

De `src/server/platform/storage/db.ts`, `src/server/testing/pglite-template.ts` y
`src/server/table-types.ts` de
Ferrebress (su ADR-018). Qué cambió:

- El nombre de la base, los esquemas y dónde va cada archivo de tipos se pasan por parámetro.
- PGlite arranca con `pg_trgm`, para que una migración que crea un índice de trigramas corra igual
  en las pruebas que en PostgreSQL.
- El almacén de archivos por contenido sale de `files.ts` de Ferrebress, más simple: guarda lo que
  ya está en memoria (una parte de un ticket pesa hasta 2 MB) y no recibe flujos ni temporales
  aparte, porque el servidor no abre los archivos: los abre el contenedor `images`.
