# ADR-007: Qué controla `pnpm check`

**Estado:** aceptado. Toma el ADR-016 de Ferrebress.

## Decisión

| Qué | Con qué | Límite | De Ferrebress |
|---|---|---|---|
| Tipos | `tsc --build`, estricto | Sin errores | Igual |
| Tipos de las tablas | `kysely-codegen` sobre PGlite (`packages/storage`) | Iguales a lo que dejan las migraciones | Igual |
| Formato y reglas | Biome | Sin avisos; nada de `dangerouslySetInnerHTML`; sin `export default` | Igual (`biome.json`) |
| Tamaño y complejidad | Biome; líneas por archivo con `packages/checks` | 40 líneas por función, 250 por archivo, complejidad 10 | Igual |
| Qué puede importar a qué | dependency-cruiser | Entre módulos solo la fachada; `rules.ts` sin tecnología; `platform/` sin negocio; `shared/` sin nada de afuera salvo zod; `app` y `server` solo comparten `shared`; nadie importa un adaptador salvo `main.ts`; `packages/` no importa `src/`; la lógica de la aplicación no importa vistas; una vista solo usa `model.ts` y `platform/view/`; sin ciclos | Igual, sin las reglas del teclado |
| Código repetido | jscpd | Ningún bloque de 8 líneas o más | Igual |
| Pruebas y cobertura | Vitest | 100 % de líneas y ramas | Igual |
| Peso del arranque | `packages/checks` sobre lo que arma Vite | 60 KB comprimidos hasta la pantalla de entrar | Igual, con otro número |
| Enlaces de `docs/` | `packages/checks` | Ninguno roto | Igual |
| Archivos por carpeta | `packages/checks` | 20, sin contar pruebas | Igual |
| Comentario de cabecera | `packages/checks` | Todos los archivos de código | Igual |
| Lógica en las vistas | `packages/checks` | En `views/`: sin `fetch`, temporizadores, `localStorage`, `history`; cada `useState` con su `// vista:` | Igual |
| Selectores en las pruebas | `packages/checks` | Sin buscar por clase ni selectores de CSS | Igual |
| Secretos | secretlint | Ninguno | Igual |
| Excepciones a la cobertura | `packages/checks` | Cada archivo fuera de la cobertura existe y tiene su porqué al lado (ADR-006) | Nuevo |
| Fotos del juego de prueba | `packages/checks` | Ninguna imagen de `tests/receipts/` con EXIF, ubicación o modelo del celular (constitución, VI) | Nuevo |
| Dependencias con fallas | `pnpm audit --prod` | Ninguna moderada o peor | Igual |

- `pnpm links && pnpm secrets` alcanza si solo cambian `.md` (constitución, «Antes de subir»).
- GitHub corre lo mismo en cada subida (`.github/workflows/check.yml`), en la imagen de Playwright.
- Las de punta a punta no van en `pnpm check` (ADR-006).
- Una excepción a un límite se escribe en la configuración con un comentario que dice por qué.

## Opciones descartadas

Las del ADR-016 de Ferrebress (ESLint con Prettier, gitleaks, un servicio externo), por las mismas
razones. No se traen los controles del manual ni del teclado: acá no existen.

## Consecuencias

- Los controles propios dejan de estar en `tools/` y pasan a `packages/checks`, con sus pruebas; acá
  `tools/cli.ts` solo los llama con las carpetas de Super Tickets. Ferrebress puede hacer lo mismo y
  borrar los suyos.
