# Super Tickets

Aplicación personal para cargar las compras del supermercado con una foto del ticket y analizar los
gastos. **La documentación manda; el código es secundario.**

## Por dónde empezar

1. [docs/project/constitution.md](docs/project/constitution.md): lo que no se negocia y cómo se
   trabaja. **Leela antes de tocar nada.**
2. [docs/project/roadmap.md](docs/project/roadmap.md): en qué etapa está el proyecto y qué sigue.
3. [docs/project/glossary.md](docs/project/glossary.md): cómo se dice cada palabra del negocio en
   el código. Una palabra que no está, se agrega antes de usarla.
4. [docs/chapters/](docs/chapters/README.md): el `summary.md` del capítulo que vas a tocar.
5. [docs/technical/](docs/technical/README.md): la arquitectura, los ADR y el diseño de cada módulo.

## Reglas que no se olvidan

- **Idiomas:** el código en inglés, también los nombres de archivos y carpetas de la documentación.
  El contenido de la documentación, los comentarios, los commits y los textos que ve la persona, en
  castellano.
- **En cascada, por etapas:** análisis de todo, maqueta de todo, diseño técnico de todo y recién
  entonces el código, por entregas. No se programa sin reglas, maqueta aprobada y diseño técnico.
- **El agente avanza solo** y se detiene únicamente cuando necesita una decisión de Carlos.
  Carlos aprueba la maqueta y prueba cada entrega.
- **Toda regla que define Carlos se cuestiona:** se le ofrecen alternativas mejores y las
  desventajas; decide él.
- **El analista funcional pregunta todo,** en tandas, hasta que no quede nada sin respuesta.
- **La documentación describe el presente:** sin fechas ni historia; la historia está en los commits.
- **Primero el celular.** La computadora solo tiene que funcionar.
- **El lector de tickets es intercambiable** (IA hoy, OCR después) detrás de una sola interfaz.
- **Ferrebress (`carlos-illobre/ferrebress`) es solo de lectura:** se toman ideas y código, que se
  copia a `packages/` sin nada del negocio, para que Ferrebress lo use más adelante.
- **Todo directo a `main`**, sin ramas ni pull requests (`git push origin HEAD:main`).
- **Antes de subir, `pnpm check`** (cuando exista). Si solo cambian `.md`, `pnpm links && pnpm
  secrets`.

## Qué no decide el agente

El alcance, las prioridades y las reglas. Un requerimiento nuevo, o uno que cambia, se le pregunta a
Carlos. Si Carlos no contestó una pregunta, o la respuesta no quedó clara, se le vuelve a preguntar.
