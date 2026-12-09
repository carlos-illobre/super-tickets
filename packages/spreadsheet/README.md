# @carlos-illobre/spreadsheet

Escribir una planilla de Excel (`.xlsx`) que se abre en Excel y en Google Sheets (ADR-016):

- `writeWorkbook(sheets)` (`index.ts`): cada hoja con su nombre, sus títulos (el primer renglón) y
  sus renglones de celdas tipadas, y devuelve los bytes del `.xlsx`:
  - `number`, con su formato de Excel (`#,##0.00` para importes, `0.###` para cantidades);
  - `date` (`YYYY-MM-DD`), como fecha de Excel con formato `dd/mm/yyyy`, sin pasar por la zona
    horaria de la máquina;
  - `time` (`HH:mm`), como hora de Excel con formato `hh:mm`;
  - `text`, siempre como texto: uno que empieza con `=`, `+`, `-` o `@` no se vuelve fórmula
    (contra la inyección de fórmulas);
  - `null`, una celda vacía.

  El ancho de cada columna es el de su título o el de su texto más largo (hasta 60).

La planilla se arma en memoria, en el servidor.

## De dónde sale

SheetJS 0.20.3 (`vendor/xlsx-0.20.3.tgz`) es el mismo archivo que Ferrebress tiene en
`src/server/vendor/` (su ADR-021), con la misma suma
(`sha512-oLDq3jw7AcLqKWH2AhCpVTZl8mf6X2YReP+Neh0SJUzV/BdZYjth94tG5toiMB1PPrYtxOCfaoUCkvtuH+3AJA==`):
SheetJS no publica sus versiones nuevas en npm, sino en su propio sitio. Ferrebress lo usa para
leer listas de precios; esta capa, para escribir, es nueva y Ferrebress la puede usar para exportar.
