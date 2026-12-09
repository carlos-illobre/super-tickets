# ADR-002: TypeScript sobre Node, con pnpm

**Estado:** aceptado. Igual que el ADR-008 de Ferrebress.

## Contexto

La constitución pide todo en TypeScript, en un espacio de trabajo de pnpm, como Ferrebress, para que
las librerías sirvan a los dos. El servidor y la aplicación comparten reglas: los controles del
cierre, lo pagado, la inflación personal, la forma de la API.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **TypeScript en todo, Node LTS, pnpm** | Un lenguaje; `src/shared/` lo usan el servidor y la aplicación; Node trae `node:sqlite`, `fetch` y corre TypeScript sin compilar; pnpm con un solo lockfile para `packages/` y `src/` | — |
| Bun o Deno | Más rápidos o seguros por defecto | Ferrebress corre en Node: un paquete probado en otro motor no garantiza que le sirva |
| Otro lenguaje en el servidor | — | Lo prohíbe la constitución; las reglas se escribirían dos veces |

## Decisión

- TypeScript estricto (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), Node 24
  LTS, que corre los `.ts` directamente (sin paso de compilación en el servidor).
- pnpm con un espacio de trabajo: `packages/*`, `src/shared`, `src/server`, `src/app`. Versiones
  exactas (`save-exact`), `engine-strict`.
- Las dependencias se instalan siempre desde el lockfile (`--frozen-lockfile`, en CI y en las
  imágenes) y sin correr sus guiones de instalación, salvo las que se nombran una por una en
  `onlyBuiltDependencies` (con un comentario de por qué); `pnpm audit --prod` corre en cada `pnpm
  check` (ADR-007). Cada dependencia nueva del servidor que toca algo de afuera (fotos, PDF, mails)
  se decide en su ADR.
- Las dependencias que vienen de GitHub van fijadas a un commit y por HTTPS: `selector-nocturno` como
  `git+https://github.com/carlos-illobre/selector-nocturno.git#b0a390dfb9ec7af831e0708a54888fbcd5b472da`.
  Con `github:`, pnpm anota en el lockfile la dirección por SSH, que pide una llave; por HTTPS la
  baja cualquiera. La imagen que arma la aplicación necesita `git` para bajarla.

## Consecuencias

- Los paquetes de `packages/` se usan con `workspace:*`; pasarlos a un repositorio propio es mover la
  carpeta y publicarla.
