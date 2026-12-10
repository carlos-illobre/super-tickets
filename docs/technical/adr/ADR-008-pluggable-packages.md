# ADR-008: Lo técnico, en paquetes reutilizables

**Estado:** aceptado. Toma el ADR-020 de Ferrebress.

## Contexto

La constitución (IX) pide que todo lo tecnológico que no depende del negocio se construya como una
capa enchufable en `packages/<capa>/`, sin nombrar nada del supermercado, pensada para que Ferrebress
la use más adelante. Lo que se toma de Ferrebress se copia y se adapta; Ferrebress no se toca.

## Decisión

- **Un paquete por capa,** en `packages/<layer>/`, con el nombre `@carlos-illobre/<layer>`: el dueño
  de los dos proyectos, no ninguno de los dos negocios. La lista, con qué hace cada uno, de dónde sale
  y qué lo ata todavía a un proyecto, está en la [arquitectura](../architecture.md#los-paquetes-que-nacen).
- **Cada paquete recibe todo al armarse** (la configuración, los textos que muestra, dónde guarda,
  qué cuenta puede entrar): no conoce la aplicación. `pnpm check` falla si un paquete importa algo
  de `src/`.
- **Su README dice de dónde sale** (el archivo de Ferrebress y su commit, o «nuevo») y **qué cambió**,
  para que llevarlo de vuelta sea fácil.
- **Sus pruebas viven con él** y tienen la misma cobertura del 100 %. Un paquete no depende de otro
  paquete salvo que lo diga su README (`sign-in` usa `server-kit` y `storage`).
- **Lo de Super Tickets queda en `src/`:** `src/server/platform/` y `src/app/platform/` arman cada
  paquete con lo propio (los textos en castellano, los dominios, los topes).
- **Los servicios de plataforma no son capas que se enchufan solas:** la sesión, los límites de
  pedidos y la validación de los contratos son un paso obligatorio de cada ruta, como en Ferrebress.

## Opciones descartadas

- **Dejar la tecnología en `src/server/platform/` y pasarla a paquetes después:** es lo que le pasó a
  Ferrebress; sacarla después costó más que hacerlo de entrada.
- **Un solo paquete grande «plataforma»:** Ferrebress querría adoptar solo una parte (por ejemplo,
  `mail-in`) sin traer el resto.
- **Publicarlos ya en npm o en repositorios propios:** se pasan cuando Carlos lo decida; mientras
  tanto, cambiar un paquete y su uso es un solo commit.

## Consecuencias

- Trece paquetes al terminar la versión 1; cada uno nace en la entrega que lo usa por primera vez.
- Si un paquete no le sirve a Ferrebress tal como está, la diferencia se anota en su README («qué lo
  ata todavía»), y se resuelve cuando Ferrebress lo adopte.
