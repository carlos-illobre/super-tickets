# ADR-016: La planilla de Excel

**Estado:** aceptado.

## Contexto

«Bajar planilla» baja un Excel con dos hojas, «Compras» e «Ítems», que se abre en Excel y en Google
Sheets, con los importes y cantidades como números y las fechas como fechas (09 · R1). Unas 120
compras y 1.000 ítems por año. Ferrebress ya tiene SheetJS en su repositorio (su ADR-021), con su
suma en el lockfile, para leer listas de precios.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **SheetJS (la de Ferrebress), en el servidor** | La misma biblioteca en los dos proyectos; escribe números, fechas y formatos de celda; sin dependencias | No está en npm: va el `.tgz` en el repositorio |
| ExcelJS | En npm, estilos completos | Más pesada; otra biblioteca más que mantener |
| CSV | Trivial | No tiene dos hojas; Excel en castellano lo abre mal (coma decimal) |
| Armar la planilla en el celular | Ningún pedido grande | Bajar SheetJS (unos 400 KB) con datos móviles cada vez |

## Decisión

- **SheetJS 0.20.3, en el servidor,** desde `packages/spreadsheet/vendor/`, con la misma suma que en
  Ferrebress. `packages/spreadsheet` recibe hojas de filas tipadas (`number`, `date`, `text`, con su
  formato de número) y devuelve los bytes del `.xlsx`.
- **Las fechas** van como fechas de Excel con formato `dd/mm/yyyy` y la hora como hora (`hh:mm`); los
  importes, como números con formato `#,##0.00`; las cantidades, `0.###`. Excel y Sheets los muestran
  con la coma decimal según el idioma de quien abre.
- **La respuesta** lleva `Content-Disposition: attachment; filename="super-tickets-<fecha>.xlsx"` con
  la fecha de hoy en Argentina (09 · R1.1).

## Consecuencias

- La planilla se arma en memoria: con miles de compras pesa unos cientos de KB, de sobra.
