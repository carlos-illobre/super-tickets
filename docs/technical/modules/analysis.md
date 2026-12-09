# analysis (07 · Análisis)

El gasto por mes, «a esta altura del mes pasado» y la inflación personal. Sin tablas: todo sale de
las compras como están hoy (R2.9), así corregir, borrar o unir no deja nada que recalcular.

## Tablas

Ninguna. Lee por las fachadas de `purchases` (totales e ítems por mes) y `products` (nombres).

## API (`/api/analysis/…`)

| Ruta | Sale |
|---|---|
| `GET /spending` | `{ today, firstMonth, months: [{ month, spentCents, purchaseCount, isCurrent }]` (hasta 12, desde la primera compra), `soFar: { spentCents, lastMonthSoFarCents, changePercent }`, `inflation: [{ month, isCurrent, hasPrevious, percent \| null, coveragePercent \| null }]` (el mes anterior y el en curso), `accumulated: { percent \| null, monthsWithNumber } }` (siempre «de 12»); sin compras, `firstMonth` nulo y lo demás vacío |
| `GET /inflation/:month` | la inflación del mes como en `/spending`, con `today`, `firstMonth` y los productos que entraron: `products: [{ productId, name, previousPriceCents, priceCents, changePercent, contribution }]`, por aporte (R2.8); un mes mal escrito o posterior al en curso, `422 bad-month` |
| `GET /inflation` | la acumulada abierta en los 12 meses: `{ percent, monthsWithNumber, months: [{ month, isCurrent, hasPrevious, percent, coveragePercent }] }`, el en curso al final (R2.6, R2.8) |

Con unas 120 compras por año, las cuentas se hacen en memoria con los ítems de 13 meses (unos
1.300), en una consulta.

La fachada da `monthlySpending(today)` para Inicio (00 · R2.2): lo de `soFar` y si el mes en curso es
el de la primera compra (`isFirstMonth`: «Es tu primer mes: todavía no hay con qué comparar.»); sin
compras, `null`.

## Eventos

Ninguno.

## Pantallas

- **1 · Gastos (`useSpending`):** el gráfico de barras de 12 meses (el en curso marcado), «Llevás …
  a esta altura del mes pasado llevabas … (+8,5 %)», la inflación del mes con su cobertura o el texto
  de R2.5, y la acumulada «+38,4 % en 12 meses (con 10 de 12 meses)». Acciones: `openMonth(month)`
  (a Compras, R1.4), `openInflation(month)`, `openAccumulated()`.
- **2 · De dónde sale la inflación (`useInflationSource`, `/spending/inflation/:month`):** el mes con
  «anterior» y «siguiente» (desde el siguiente a la primera compra hasta el en curso), la inflación con
  su cobertura y la lista por aporte; `openProduct(id)` abre la evolución del producto (06 · pantalla
  2), con Gastos marcado en el menú. **La acumulada (`useAccumulated`, `/spending/inflation`):** los 12
  meses, el más nuevo arriba; `open(month)` en los que tienen número.

## Cuentas (en `src/shared/analysis/`, puras)

- **`monthlySpending(purchases, month)`** (R1.1): Σ totales impresos de las compras del mes
  calendario.
- **`lastMonths(today, firstMonth)`** (R1.2): hasta 12 meses, el en curso incluido, sin los
  anteriores a la primera compra.
- **`soFar(purchases, today)`** (R1.3): lo gastado el mes anterior del día 1 al mismo día de hoy (o
  su último día, `sameDayLastMonth` de `src/shared/time/`) y el cambio en porcentaje (sin nada el mes
  pasado, sin cambio).
- **`monthlyPrice`** (R2.2): Σ importes antes de descuentos ÷ Σ cantidades; la misma que usará
  `products` (06 · R5.2). Un ítem sin cantidad suma importe pero no precio.
- **`personalInflation(items, month)`** (R2.1, R2.3, R2.4): los productos comprados en los dos
  meses (la identidad de producto ya junta el código de barras entre comercios); para cada uno
  `p₁/p₀ − 1`; promedio ponderado por lo gastado el mes anterior (Σ importes antes de descuentos);
  cobertura = importes del mes de los productos comparados ÷ todos los importes del mes. Los ítems en
  negativo no cuentan. Sin productos comparables, `percent: null` (R2.5). Cada producto lleva su
  aporte (lo que pesa por cuánto cambió), y van ordenados por aporte (R2.8). Con el ejemplo de R2.3
  da +9,1 %.
- **`accumulated(percents)`** (R2.6): `Π(1 + i) − 1` de los meses con número, y cuántos son.
- Los porcentajes se redondean a un decimal solo al mostrarlos (`formatPercent`).

## Seguridad

- **Datos:** totales y precios de Carlos; solo lectura.
- **Quién:** solo con sesión.
- **Entrada de afuera:** el mes, validado como `YYYY-MM` y no posterior al en curso.
- **Secretos:** ninguno.
