# @carlos-illobre/storage

La base de datos de un servidor modular, con PostgreSQL en producción y PGlite en las pruebas:

- `openDatabase(url)`: abre PostgreSQL (`pg`) o, con `memory://`, PGlite en memoria; puede contar
  cada consulta.
- `migrate(db, schemas)`: corre las migraciones de cada módulo en su propio esquema, en orden.
- `ping`: para la salud.
- `./testing`: la plantilla de PGlite ya migrada que comparten las pruebas (`globalSetup` de Vitest)
  y `useTemplate()`, que abre una copia para cada prueba en milisegundos.
- `./table-types`: los tipos de TypeScript de las tablas, generados con `kysely-codegen` desde lo
  que dejan las migraciones; `findStaleTableTypes` es el control de `pnpm check`.

## De dónde sale

De `src/server/platform/storage/db.ts`, `src/server/testing/pglite-template.ts` y
`src/server/table-types.ts` de
Ferrebress (su ADR-018). Qué cambió:

- El nombre de la base, los esquemas y dónde va cada archivo de tipos se pasan por parámetro.
- El almacén de archivos por contenido (`files.ts`, `receive.ts` de Ferrebress) todavía no viene:
  llega con las fotos de los tickets.
