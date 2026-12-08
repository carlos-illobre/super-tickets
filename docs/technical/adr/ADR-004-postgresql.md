# ADR-004: PostgreSQL, con importes en centavos

**Estado:** aceptado. Toma el ADR-009 de Ferrebress.

## Contexto

Una persona, unas 120 compras y unos 1.000 ítems por año, unos 20 KB de copia por foto. Se busca
por palabras en los productos (06 · R4.1), se agrupa por mes y por producto para los gastos y la
inflación (07), y se necesitan copias simples (constitución, VI). Los paquetes que se prueban acá
(sesiones, almacenamiento) tienen que servirle a Ferrebress, que usa PostgreSQL.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **PostgreSQL 17** | El mismo motor y las mismas piezas que Ferrebress (`packages/storage`, sesiones); pruebas con PGlite sin Docker; `unaccent` y `pg_trgm` para buscar; `pg_dump` para las copias | Un contenedor más (unos 60 MB de memoria con el tope bajo) |
| SQLite | Un archivo; copias triviales; sin contenedor; de sobra para una persona | Los paquetes con tablas (las sesiones, la huella) tendrían que escribirse para dos motores para que Ferrebress los adopte; sin PGlite, las pruebas de los datos serían de otro motor que el de Ferrebress |
| D1 o una base administrada gratuita | Sin mantener | Atan al proveedor (ADR-001) |

## Decisión

- **PostgreSQL 17** con un esquema por módulo, la misma versión mayor que PGlite en las pruebas.
- **Los importes en centavos** (`bigint`), nunca en coma flotante: «$ 27.921,41» es `2792141`. Las
  cantidades en milésimas (`integer`): 1,095 kg es `1095`, 3 un. es `3000`. Los costos de las
  lecturas en millonésimas de dólar (`bigint`).
- **Las fechas de las compras** como `date` y `time` sin zona: son las del ticket, en la hora de
  Argentina. Los momentos del sistema (cuándo se cargó, cuándo se leyó) como `timestamptz`.
- **Solo el estado actual,** sin columnas de historia. Lo que necesita «Deshacer» se resuelve sin
  historia (ver el diseño de `purchases`).
- **Las extensiones** `unaccent` y `pg_trgm`, que están en PGlite.
- Cada módulo declara sus índices en su diseño, con la consulta que los justifica.

## Consecuencias

- Las cuentas (sumar, repartir los descuentos, el precio del mes) se hacen con enteros en
  `src/shared/money/` y `src/shared/quantity/`; el redondeo está en un solo lugar.
- Si algún día se quiere bajar un contenedor, el paso a SQLite cambia `packages/storage` y las
  consultas que usen algo propio de PostgreSQL; las reglas no cambian.
