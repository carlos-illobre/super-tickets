# ADR-003: Un solo servidor partido en módulos, con Hono, Kysely y Zod

**Estado:** aceptado. Toma los ADR-001 y ADR-012 de Ferrebress.

## Contexto

Once capítulos, una persona, unos diez tickets por mes. Hacen falta fronteras firmes entre módulos
(constitución, XII: organizado por funcionalidad; la regla nunca en el mismo archivo que la
tecnología) sin el costo de servicios separados.

## Decisión

- **Un servidor Node, un módulo por capítulo,** con un esquema de PostgreSQL por módulo (ADR-004).
  Un módulo usa a otro solo por su fachada (`index.ts`); dependencias en una sola dirección, sin
  ciclos; una transacción puede abarcar varios módulos (quien la abre se la pasa a la fachada del
  otro). Eventos dentro del proceso, en la misma transacción. Lo controla dependency-cruiser.
- **Tres capas por módulo,** en archivos aparte: `routes.ts` (HTTP), `rules.ts` (la regla, sin
  tecnología), `data.ts` (las consultas, siempre en lote).
- **Hono** para HTTP y SSE; **Kysely** con `pg` (y el dialecto de PGlite en las pruebas) para la base,
  sin ORM: cada consulta se ve como se ejecuta; **Zod 4 (`zod/mini`)** para los contratos de
  `src/shared/contracts/`, que valida el servidor al entrar y la aplicación al recibir.
- **Lo que habla con un proveedor intercambiable** (el lector de tickets con IA, el buzón de mail) es
  un adaptador en `src/server/adapters/` que cumple una interfaz que define el módulo que lo usa;
  solo `main.ts` los conecta (constitución, IV).
- **Las tareas largas** (leer un ticket, recibir un mail, armar la copia) corren dentro del mismo
  proceso, en una cola con un tope de tres a la vez (de las cuales, como mucho dos son lecturas) y
  su tiempo límite, sin bloquear los pedidos.
- **Al apagarse** (un despliegue, `SIGTERM`), el servidor deja de tomar tareas nuevas y espera a que
  terminen las lecturas en curso, hasta 2 minutos y medio (el compose le da ese tiempo con
  `stop_grace_period`): un despliegue no corta una lectura ni la hace pagar dos veces.

## Opciones descartadas

- **Servicios separados:** más despliegue, más red y más fallas, para una persona.
- **Un servidor sin fronteras:** rápido al principio, todo acoplado después.
- **Fastify, Express, Prisma, Drizzle:** las razones del ADR-012 de Ferrebress valen igual; usar las
  mismas piezas es lo que permite compartir paquetes.
- **Un proceso aparte o un broker para la cola de lecturas:** con diez tickets por mes, una cola en
  memoria alcanza. Si el servidor se reinicia, al arrancar retoma los tickets que estaban «Leyendo…»
  (están en la base), hasta tres envíos por ticket (ver el diseño de `receipt-upload`).

## Consecuencias

- Un despliegue, una imagen del servidor y otra para `images` (con sharp y poppler, sin el código
  del servidor ni nada del negocio: lo que no está no se puede atacar), como en `.env.example`.
- Un error que tumba el proceso corta las lecturas en curso; al volver, se leen de nuevo (y se
  vuelven a pagar: es raro y cuesta centavos), hasta tres veces.
