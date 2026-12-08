# Plan del proyecto

Lo previsto, por etapa y por módulo. Las etapas de trabajo están en la constitución («Las etapas del
proyecto»). Este archivo es la fuente de verdad de las tareas: los issues de GitHub no se usan.

## Etapas de trabajo

| Etapa | Qué abarca | Estado |
|---|---|---|
| 1. Análisis | Las reglas y las pantallas de todos los capítulos | En curso: segunda tanda de preguntas a Carlos ([questions-round-2.md](../chapters/questions-round-2.md)) |
| 2. Maqueta | La maqueta navegable de todas las pantallas, en el celular | Pendiente |
| 3. Diseño técnico | El diseño de toda la aplicación, con su revisión, y las entregas | Pendiente |
| 4. Construcción | Las entregas, en orden | Pendiente |

## Versiones del producto

| Versión | Qué trae |
|---|---|
| 1 | Cargar tickets con el lector de IA, guardarlos y analizarlos |
| 2 | El lector con OCR, y comparar los dos lectores con los mismos tickets |

## Módulos

Los arma el analista funcional en la etapa 1. El mismo nombre se usa en el capítulo
(`docs/chapters/NN-<module>/`), en el diseño técnico (`docs/technical/modules/<module>.md`) y en el
código. El número es fijo; un módulo nuevo va al final. El orden de construcción lo fija el
arquitecto en la etapa 3.

| # | Módulo | Qué cubre | Depende de | Versión | Estado |
|---|---|---|---|---|---|
| 00 | `app` | El marco: qué se ve al abrirla, el menú, instalarla en el celular, los estados vacíos, cargando y sin conexión, los errores, el formato de importes y fechas | — | 1 | Preguntas en curso |
| 01 | `sign-in` | Entrar con la huella siendo el único usuario, cada vez que se abre; recuperar el acceso si se pierde el celular | 00 | 1 | Preguntas en curso |
| 02 | `receipt-reader` | Qué recibe (las fotos de un ticket) y qué devuelve cualquier lector; qué se lee; el control de que cierre; el QR; las lecturas fallidas; tiempo y costo de cada lectura. La IA (v1) y el OCR (v2) | 00 | 1 y 2 | Preguntas en curso |
| 03 | `receipt-upload` | Sacar las fotos con la cámara, mandarlas a leer, varios tickets seguidos, guardar solo lo que cierra, revisar lo que no, los repetidos, la copia chica de respaldo | 02, 05, 06 | 1 | Preguntas en curso |
| 04 | `purchases` | La lista y el detalle de las compras con su copia del ticket, los descuentos, juntar renglones del mismo producto, corregir y borrar | 03 | 1 | Preguntas en curso |
| 05 | `stores` | Los comercios (cadena) y sus sucursales, reconocerlos, renombrarlos, unirlos | 00 | 1 | Preguntas en curso |
| 06 | `products` | El mismo producto entre tickets y comercios, su nombre, unir y separar a mano, su historia de precios | 05 | 1 | Preguntas en curso |
| 07 | `analysis` | El gasto del mes contra los meses anteriores y la inflación personal; cada número abre hasta sus compras | 04, 06 | 1 | Preguntas en curso |
| 08 | `settings` | El lector elegido y cuánto se gastó en leer tickets | 02 | 1 y 2 | Preguntas en curso |
| 09 | `export` | Llevarse los datos en una planilla | 04 | 1 | Preguntas en curso |
| 10 | `reader-comparison` | El juego de tickets de prueba y la comparación de los dos lectores: aciertos, tiempo y costo | 02, 08 | 2 | Preguntas en curso |

## Librerías compartidas

Lo que se toma de Ferrebress y nace como paquete en `packages/` (constitución, principio IX). Lo
decide el arquitecto en la etapa 3.
