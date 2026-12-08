# Plan del proyecto

Lo previsto, por etapa y por módulo. Las etapas de trabajo están en la constitución («Las etapas del
proyecto»). Este archivo es la fuente de verdad de las tareas: los issues de GitHub no se usan.

## Etapas de trabajo

| Etapa | Qué abarca | Estado |
|---|---|---|
| 1. Análisis | Las reglas y las pantallas de todos los capítulos | En curso: primera tanda de preguntas a Carlos ([questions-round-1.md](../chapters/questions-round-1.md)) |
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
| 00 | `app` | El marco: menú, instalarla en el celular, estados vacíos, cargando y sin conexión, errores, formato de importes y fechas | — | 1 | Preguntas en curso |
| 01 | `sign-in` | Entrar y salir siendo el único usuario; la sesión | 00 | 1 | Preguntas en curso |
| 02 | `receipt-reader` | Qué recibe y qué devuelve cualquier lector; el control de que los números cierren; lecturas fallidas; tiempo y costo de cada lectura; el lector con IA (v1) y con OCR (v2) | 00 | 1 y 2 | Preguntas en curso |
| 03 | `receipt-upload` | Sacar o elegir la foto, mandarla a leer, el avance, varios tickets seguidos, sin señal, la foto después | 02 | 1 | Preguntas en curso |
| 04 | `receipt-review` | Revisar lo leído junto a la foto, corregir, tickets que no cierran, duplicados, unir ítems con productos, confirmar | 03, 06, 07, 08 | 1 | Preguntas en curso |
| 05 | `purchases` | Historial y detalle de compras, corregir o borrar, carga a mano sin ticket, descuentos y medio de pago | 04 | 1 | Preguntas en curso |
| 06 | `stores` | Comercios (cadena y sucursal), reconocerlos, renombrarlos, unirlos | 00 | 1 | Preguntas en curso |
| 07 | `products` | El mismo producto entre tickets y comercios, su nombre, su contenido y el precio por kilo o litro, unir y separar, historia de precios | 06 | 1 | Preguntas en curso |
| 08 | `categories` | Las categorías de los productos, quién las pone y cómo se cambian | 07 | 1 | Preguntas en curso |
| 09 | `analysis` | Gasto por mes, categoría, comercio y producto; evolución de precios; ahorro; cada número abre hasta sus tickets | 05, 06, 07, 08 | 1 | Preguntas en curso |
| 10 | `budget` | Tope de gasto y avisos de gasto o de precio, si se quieren | 09 | 1 | Preguntas en curso: falta decidir si va |
| 11 | `settings` | El lector elegido, su clave, el gasto en leer tickets y su tope | 02 | 1 | Preguntas en curso |
| 12 | `backup-export` | Copias, llevarse todo en un archivo, recuperar, traer compras anteriores | 05 | 1 | Preguntas en curso |
| 13 | `reader-comparison` | El juego de tickets de prueba y la comparación de lectores: aciertos, tiempo y costo | 02, 11 | 2 | Preguntas en curso |

## Librerías compartidas

Lo que se toma de Ferrebress y nace como paquete en `packages/` (constitución, principio IX). Lo
decide el arquitecto en la etapa 3.
