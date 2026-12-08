# analysis (07 · Análisis)

El gasto por mes, «a esta altura del mes pasado» y la inflación personal. Sin tablas: todo sale de
las compras como están hoy (R2.9), así corregir, borrar o unir no deja nada que recalcular.

## Tablas

Ninguna. Lee por las fachadas de `purchases` (totales e ítems por mes) y `products` (nombres).

## API (`/api/analysis/…`)

| Ruta | Sale |
|---|---|
| `GET /spending` | `{ today, months: [{ month, spentCents, isCurrent }]` (hasta 12, desde la primera compra), `soFar: { spentCents, lastMonthSoFarCents, changePercent }`, `inflation: [{ month, percent \| null, coveragePercent, isCurrent }]`, `accumulated: { percent, monthsWithNumber, monthsTotal } }` |
| `GET /inflation/:month` | los productos que entraron: `[{ productId, name, previousPriceCents, priceCents, changePercent, contribution }]`, por aporte (R2.8) |
| `GET /inflation` | la acumulada abierta en sus meses, con inflación y cobertura (R2.8) |

Con unas 120 compras por año, las cuentas se hacen en memoria con los ítems de 13 meses (unos
1.300), en una consulta.

## Eventos

Ninguno.

## Pantallas

- **1 · Gastos (`useSpending`):** el gráfico de barras de 12 meses (el en curso marcado), «Llevás …
  a esta altura del mes pasado llevabas … (+8,5 %)», la inflación del mes con su cobertura o el texto
  de R2.5, y la acumulada «+38,4 % en 12 meses (con 10 de 12 meses)». Acciones: `openMonth(month)`
  (a Compras, R1.4), `openInflation(month)`, `openAccumulated()`.
- **2 · De dónde sale la inflación (`useInflationSource`):** la lista por aporte; `openProduct(id)`;
  en la acumulada, `openMonth(month)`.

## Cuentas (en `src/shared/analysis/`, puras)

- **`monthlySpending`** (R1.1): Σ totales impresos de las compras del mes calendario.
- **`soFar`** (R1.3): lo gastado el mes anterior del día 1 al mismo día de hoy (o su último día) y
  el cambio en porcentaje; con `src/shared/time/`.
- **`monthlyPrice`** (R2.2): la misma que usa `products` (06 · R5.2).
- **`personalInflation(previous, current)`** (R2.1, R2.3, R2.4): los productos comprados en los dos
  meses (la identidad de producto ya junta el código de barras entre comercios); para cada uno
  `p₁/p₀ − 1`; promedio ponderado por lo gastado el mes anterior (Σ importes antes de descuentos);
  cobertura = importes del mes de los productos comparados ÷ todos los importes del mes. Los ítems en
  negativo no cuentan. Sin productos comparables, `null` (R2.5). Con el ejemplo de R2.3 da +9,1 %.
- **`accumulated`** (R2.6): `Π(1 + i) − 1` de los meses con número, y cuántos son.
- Los porcentajes se redondean a un decimal solo al mostrarlos.

## Seguridad

- **Datos:** totales y precios de Carlos; solo lectura.
- **Quién:** solo con sesión.
- **Entrada de afuera:** el mes, validado como `YYYY-MM` y no posterior al en curso.
- **Secretos:** ninguno.
