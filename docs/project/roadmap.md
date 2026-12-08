# Plan del proyecto

Lo previsto, por etapa y por módulo. Las etapas de trabajo están en la constitución («Las etapas del
proyecto»). Este archivo es la fuente de verdad de las tareas: los issues de GitHub no se usan.

## Etapas de trabajo

| Etapa | Qué abarca | Estado |
|---|---|---|
| 1. Análisis | Las reglas y las pantallas de todos los capítulos | Reglas y pantallas escritas y revisadas; sigue la maqueta. Lo propuesto, a confirmar por Carlos, está en cada resumen |
| 2. Maqueta | La maqueta navegable de todas las pantallas, en el celular | Aprobada: la maqueta 2 (paleta de Cocinadas) |
| 3. Diseño técnico | El diseño de toda la aplicación, con su revisión, y las entregas | En curso |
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
| 00 | `app` | El marco: qué se ve al abrirla, el menú, instalarla en el celular, los estados vacíos, cargando y sin conexión, los errores, el formato de importes y fechas | — | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 01 | `sign-in` | Entrar con la huella o con Google siendo el único usuario, cada vez que se abre; los celulares con la huella | 00 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 02 | `receipt-reader` | Qué recibe (las fotos de un ticket) y qué devuelve cualquier lector; qué se lee; el control de que cierre; el QR; las lecturas fallidas; tiempo y costo de cada lectura. La IA (v1) y el OCR (v2) | 00 | 1 y 2 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 03 | `receipt-upload` | Sacar las fotos con la cámara o recibir el ticket por mail, leerlo, guardar solo lo que cierra, revisar lo que no, los repetidos, la copia chica de respaldo | 02, 05, 06 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 04 | `purchases` | La lista y el detalle de las compras con su copia del ticket, los descuentos, juntar renglones del mismo producto, corregir y borrar | 03 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 05 | `stores` | Los comercios, reconocidos por su CUIT, y sus sucursales; renombrarlos y unir sucursales | 00 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 06 | `products` | El mismo producto entre compras, su nombre y su unidad, unir productos dentro de un comercio, la evolución del precio | 05 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 07 | `analysis` | El gasto del mes contra los meses anteriores y la inflación personal; cada número abre hasta sus compras | 04, 06 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 08 | `settings` | El lector elegido, la tolerancia, lo que cuesta leer tickets, los celulares con la huella, la dirección para los tickets por mail | 02 | 1 y 2 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 09 | `export` | Llevarse los datos en una planilla | 04 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 10 | `reader-comparison` | El juego de tickets de prueba y la comparación de los dos lectores: aciertos, tiempo y costo | 02, 08 | 2 | Reglas y pantallas escritas; Carlos confirma lo propuesto |

## Librerías compartidas

Lo que se toma de Ferrebress y nace como paquete en `packages/` (constitución, principio IX). Lo
decide el arquitecto en la etapa 3.
