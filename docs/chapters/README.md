# Capítulos

Un capítulo por módulo, con el mismo nombre que el módulo en el código. El número es fijo; un
capítulo nuevo va al final. Cada uno tiene `summary.md` (se lee primero), `rules.md` (las reglas
vigentes, con sus escenarios) y `screens.md` (qué se tiene que poder hacer en cada pantalla y qué
maqueta de [docs/design](../design/README.md) vale). Describen el estado actual; la historia está
en los commits.

La lista de capítulos y su estado también está en el [plan](../project/roadmap.md). Las preguntas
abiertas a Carlos están en [questions-round-1.md](questions-round-1.md), un archivo de trabajo que
se borra cuando se contestan y sus respuestas pasan a cada capítulo.

| Capítulo | Qué cubre | Depende de | Versión | Estado |
|---|---|---|---|---|
| 00 · La aplicación (`00-app`) | El marco: el menú, instalarla en el celular, los estados vacíos, cargando y sin conexión, los errores, el formato de los importes, las fechas y los pesos | — | 1 | Preguntas en curso |
| 01 · Entrar (`01-sign-in`) | Entrar y salir siendo el único usuario, cuánto dura la sesión, qué ve quien tiene el enlace y no es Carlos | 00 | 1 | Preguntas en curso |
| 02 · Lector de tickets (`02-receipt-reader`) | Lo que vale para cualquier lector: qué recibe (una o varias fotos) y qué devuelve (la compra leída, con lo no leído marcado); el control de que los números cierren; las lecturas que fallan; el tiempo y el costo de cada lectura. El lector con IA (versión 1) y con OCR (versión 2) | 00 | 1 y 2 | Preguntas en curso |
| 03 · Cargar un ticket (`03-receipt-upload`) | Sacar la foto o elegirla de la galería, mandarla a leer, ver el avance sin quedar bloqueado, varios tickets seguidos, sin señal, qué pasa con la foto después | 02 | 1 | Preguntas en curso |
| 04 · Revisar y confirmar (`04-receipt-review`) | Mirar lo leído al lado de la foto, corregir lo marcado, los tickets que no cierran, los duplicados, unir cada ítem con su producto, y confirmar | 03, 06, 07, 08 | 1 | Preguntas en curso |
| 05 · Compras (`05-purchases`) | El historial de compras y su detalle, corregir o borrar una compra ya confirmada, la carga a mano sin ticket, los descuentos y el medio de pago | 04 | 1 | Preguntas en curso |
| 06 · Comercios (`06-stores`) | Los comercios (la cadena y su sucursal), cómo se reconocen en un ticket nuevo, cambiarles el nombre, unir dos que son el mismo | 00 | 1 | Preguntas en curso |
| 07 · Productos (`07-products`) | Qué es «el mismo producto» entre tickets y entre comercios (código de barras, código interno, a mano), su nombre, su contenido (800 g, 2,25 L) y el precio por kilo o por litro, unir y separar productos, su historia de precios | 06 | 1 | Preguntas en curso |
| 08 · Categorías (`08-categories`) | Las categorías de los productos, quién las pone y cómo se cambian | 07 | 1 | Preguntas en curso |
| 09 · Análisis (`09-analysis`) | Cuánto se gasta por mes, en qué categoría, en qué comercio y en qué producto; la evolución de los precios; el ahorro por descuentos; cada número abre hasta sus tickets | 05, 06, 07, 08 | 1 | Preguntas en curso |
| 10 · Presupuesto y alertas (`10-budget`) | Un tope de gasto y los avisos (de gasto o de precio), si Carlos los quiere | 09 | 1 | Preguntas en curso: falta decidir si va |
| 11 · Configuración (`11-settings`) | El lector elegido, su clave, cuánto se gastó en leer tickets y un tope para ese gasto | 02 | 1 | Preguntas en curso |
| 12 · Copias y exportación (`12-backup-export`) | Las copias de los datos, llevarse todo en un archivo, recuperar desde una copia, traer compras anteriores | 05 | 1 | Preguntas en curso |
| 13 · Comparar lectores (`13-reader-comparison`) | El juego de tickets de prueba con lo que debería leerse, leer los mismos tickets con los dos lectores y comparar cuánto aciertan, cuánto tardan y cuánto cuestan | 02, 11 | 2 | Preguntas en curso |

Los requerimientos no funcionales generales (un solo usuario, el celular primero, el costo cero,
los datos de Carlos) están en la [constitución](../project/constitution.md).
