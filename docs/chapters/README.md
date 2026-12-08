# Capítulos

Un capítulo por módulo, con el mismo nombre que el módulo en el código. El número es fijo; un
capítulo nuevo va al final. Cada uno tiene `summary.md` (se lee primero), `rules.md` (las reglas
vigentes, con sus escenarios) y `screens.md` (qué se tiene que poder hacer en cada pantalla y qué
maqueta de [docs/design](../design/README.md) vale). Describen el estado actual; la historia está
en los commits.

La lista de capítulos y su estado también está en el [plan](../project/roadmap.md). Lo que el analista
propuso y Carlos todavía tiene que confirmar está en la sección «Propuesto, a confirmar» de cada
resumen.

| Capítulo | Qué cubre | Depende de | Versión | Estado |
|---|---|---|---|---|
| 00 · La aplicación ([`00-app`](00-app/summary.md)) | El marco: qué se ve al abrirla, el menú, instalarla en el celular, los estados vacíos, cargando y sin conexión, los errores, el formato de importes y fechas | — | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 01 · Entrar ([`01-sign-in`](01-sign-in/summary.md)) | Entrar con la huella o con Google siendo el único usuario, cada vez que se abre; los celulares con la huella | 00 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 02 · Lector de tickets ([`02-receipt-reader`](02-receipt-reader/summary.md)) | Qué recibe (las fotos de un ticket) y qué devuelve cualquier lector; qué se lee; el control de que cierre; el QR; las lecturas fallidas; tiempo y costo de cada lectura. La IA (v1) y el OCR (v2) | 00 | 1 y 2 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 03 · Cargar un ticket ([`03-receipt-upload`](03-receipt-upload/summary.md)) | Sacar las fotos con la cámara o recibir el ticket por mail, leerlo, guardar solo lo que cierra, revisar lo que no, los repetidos, la copia chica de respaldo | 02, 05, 06 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 04 · Compras ([`04-purchases`](04-purchases/summary.md)) | La lista y el detalle de las compras con su copia del ticket, los descuentos, juntar renglones del mismo producto, corregir y borrar | 03 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 05 · Comercios ([`05-stores`](05-stores/summary.md)) | Los comercios, reconocidos por su CUIT, y sus sucursales; renombrarlos y unir sucursales | 00 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 06 · Productos ([`06-products`](06-products/summary.md)) | El mismo producto entre compras, su nombre y su unidad, unir productos dentro de un comercio, la evolución del precio | 05 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 07 · Análisis ([`07-analysis`](07-analysis/summary.md)) | El gasto del mes contra los meses anteriores y la inflación personal; cada número abre hasta sus compras | 04, 06 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 08 · Configuración ([`08-settings`](08-settings/summary.md)) | El lector elegido, la tolerancia, lo que cuesta leer tickets, los celulares con la huella, la dirección para los tickets por mail | 02 | 1 y 2 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 09 · Exportar ([`09-export`](09-export/summary.md)) | Llevarse los datos en una planilla | 04 | 1 | Reglas y pantallas escritas; Carlos confirma lo propuesto |
| 10 · Comparar lectores ([`10-reader-comparison`](10-reader-comparison/summary.md)) | El juego de tickets de prueba y la comparación de los dos lectores: aciertos, tiempo y costo | 02, 08 | 2 | Reglas y pantallas escritas; Carlos confirma lo propuesto |

**Lo que no está, y por qué:** no hay categorías, presupuesto ni alertas, ni carga a mano de compras
sin ticket: Carlos no los necesita. Entra cualquier compra con ticket, no solo de supermercados. Las copias de seguridad no son un capítulo: las resuelve el
diseño técnico (constitución, VI).

Los requerimientos no funcionales generales (un solo usuario, el celular primero, el costo cero,
los datos de Carlos) están en la [constitución](../project/constitution.md).
