# Glosario

Las palabras del negocio, qué quieren decir y cómo se nombran en el código. Cada palabra tiene una
sola traducción: la de esta tabla. Una palabra nueva se agrega acá antes de usarla en el código
(constitución, principio X).

En el código se escriben en `camelCase` (variables, funciones), `PascalCase` (tipos) o
`snake_case` (tablas y columnas); en las rutas de la API, en plural y con guiones.

El analista funcional completa esta tabla durante la etapa 1.

| Castellano | Qué es | En el código |
|---|---|---|
| Ticket | El comprobante que da un comercio al pagar, impreso o por mail | `receipt` |
| Foto del ticket | La imagen del ticket sacada con el celular | `receiptPhoto` |
| Lector de tickets | La pieza que recibe las fotos del ticket (o el que llegó por mail) y devuelve la compra leída; hoy una IA, después un OCR | `receiptReader` |
| Compra | Lo que se cargó de un ticket: dónde, cuándo, los ítems, los descuentos y el total | `purchase` |
| Ítem | Un producto dentro de una compra, con su cantidad, su precio y su importe; sale de uno o más renglones del ticket | `item` |
| Comercio | La empresa donde se hizo la compra, reconocida por su CUIT, con todas sus sucursales y formatos (Diarco y Diarco Barrio son uno) | `store` |
| Sucursal | El local de un comercio donde se hizo la compra (383 · Av. San Martín 546) | `branch` |
| Lectura | Cada vez que un lector lee la foto de un ticket; tiene su resultado, su tiempo y su costo | `reading` |
| Producto | Lo que se compra; el mismo producto aparece en ítems de muchas compras. Es el mismo por su código de barras, en cualquier comercio; sin él, por su código interno o su descripción, dentro del comercio | `product` |
| Código de barras | El número que identifica a un producto envasado (EAN), impreso en el ticket debajo de la descripción | `barcode` |
| Cantidad | Cuántas unidades, o cuánto peso, se compró en un ítem | `quantity` |
| Precio unitario | Lo que vale una unidad, o un kilo, del producto en el ticket, antes de los descuentos | `unitPrice` |
| Importe | Cantidad por precio unitario de un ítem, antes de los descuentos | `amount` |
| Descuento | Lo que se resta de un ítem o de la compra entera, con su nombre («15 % Billeteras Virtuales») | `discount` |
| Total | Lo que se pagó por la compra, con los descuentos ya restados | `total` |
| Descripción | El texto de un renglón tal como viene en el ticket | `description` |
| Código interno | El código que un comercio le pone a un producto sin código de barras (el 17637 del bife); vale solo dentro de ese comercio | `internalCode` |
| Número de comprobante | El número fiscal del ticket (02809-00202637); sirve para reconocer un ticket repetido | `receiptNumber` |
| Ticket repetido | Un ticket que ya se había cargado antes | `duplicateReceipt` |
| Copia del ticket | La imagen muy chica, en blanco y negro, que queda de cada foto como respaldo; la foto original se borra | `receiptCopy` |
| Gasto del mes | La suma de los totales de las compras de un mes calendario: lo que salió del bolsillo, con los descuentos ya restados | `monthlySpending` |
| Inflación personal | Cuánto subieron los precios de lo que compra Carlos de un mes al otro, calculada solo con sus compras | `personalInflation` |
| CUIT | El número fiscal de la empresa que vende; reconoce al comercio | `taxId` |
| Unidad | Cómo se vende un producto: por unidad («un.») o por peso («kg») | `unit` |
| Cantidad de unidades | Las unidades que el ticket dice que se compraron; sirve para controlar la lectura | `unitCount` |
| Lo pagado | Lo que costó un ítem: el importe menos sus descuentos y su parte de los de la compra entera | `paidAmount` |
| Ahorro | La suma de todos los descuentos de una compra | `savings` |
| Cerrar (un ticket) | Que los importes de los renglones menos los descuentos den el total impreso, dentro de la tolerancia | `isBalanced` |
| Tolerancia | Cuánto puede no cerrar un ticket y darse igual por bueno; la ajusta Carlos | `balanceTolerance` |
| Ticket en curso | Un ticket cargado que todavía no se guardó: se está leyendo, espera revisión, es repetido o no se pudo leer | `pendingReceipt` |
| Revisión | El paso en que Carlos mira y corrige un ticket que no cierra o tiene algo marcado | `review` |
| Nombre limpio | El nombre de un producto que propone el lector, con marca, tipo y contenido | `cleanName` |
| Evolución del precio | El precio de un producto mes a mes | `priceHistory` |
| Cobertura | Qué parte de lo comprado en un mes entró en el cálculo de la inflación personal | `coverage` |
| Juego de tickets de prueba | Tickets de verdad con lo que debería leerse de cada uno, para probar y comparar lectores | `receiptTestSet` |
| Renglón | Una línea del ticket tal como está impresa; los renglones iguales del mismo producto se juntan en un ítem | `receiptLine` |
| Subtotal | La suma que imprime el ticket antes de los descuentos; se lee pero no se usa para el cierre | `subtotal` |
| Marcado | Un dato que el lector no pudo leer o que no pasó un control, señalado para que Carlos lo mire | `flagged` |
| QR fiscal | El código QR del ticket, que trae el CUIT, la fecha, el número de comprobante y el total | `fiscalQr` |
| Precio del mes | El precio de un producto en un mes: la suma de sus importes dividida la suma de sus cantidades | `monthlyPrice` |
| Costo de la lectura | Lo que cobró el lector por una lectura, en dólares; sumado por mes, es el gasto en lecturas | `readingCost` |
| Lector elegido | El lector que lee los tickets que se cargan; se elige en Configuración | `selectedReader` |
| Dirección de tickets | La dirección de mail de Super Tickets a la que Carlos reenvía los tickets que le llegan por mail | `receiptsAddress` |
| Celular con la huella | Un celular que Carlos habilitó para entrar con la huella | `trustedDevice` |
| Dueño | La única cuenta que entra a Super Tickets: la de Carlos | `owner` |
| Sesión | El tiempo entre que Carlos entra y sale (o se le vuelve a pedir entrar) | `session` |
| Dispositivo | Un celular o una computadora, como lo reconoce la aplicación para saber qué ofrecerle al entrar | `device` |
| Parte (del ticket) | Cada foto de un ticket largo, en orden | `receiptPart` |
| Tema | Cómo se ve la aplicación: claro u oscuro | `theme` |
| Compra leída | Lo que devuelve la lectura de un ticket, ya controlado: los datos convertidos, los renglones juntados y lo marcado | `readPurchase` |
| Transcripción | Lo que el lector devuelve de un ticket: lo impreso, en texto y tal cual, con lo que no leyó vacío; el módulo lo convierte en la compra leída | `transcript` |
| Paso de la lectura | Cada uno de los tres pasos que se tildan mientras se lee un ticket: «Comercio y fecha», «Productos y descuentos», «Comprobar el total» | `readingStep` |
| Descuento del pie | Cada descuento del bloque «Descuentos» al final del ticket; resume los de los renglones | `footerDiscount` |
| Descuento sobre la compra entera | Un descuento que no es de ningún ítem; se reparte en lo pagado | `purchaseDiscount` |
| Aviso | El mensaje corto que aparece en cualquier pantalla («Guardada: …», «Deshacer») | `notice` |
| Destino del menú | Cada pantalla a la que lleva el menú de abajo: Inicio, Compras, Gastos, Productos y Más | `tab` |
| Unir | Juntar dos productos (o dos sucursales) que son el mismo y quedaron separados: las compras de los dos quedan en uno; no se separan después | `merge` |
| Cadena | El nombre comercial impreso en el ticket (Jumbo, Disco, Vea); varias cadenas pueden ser un solo comercio por su CUIT, y cada compra muestra la suya | `chain` |
| Marca del comercio | Lo que se muestra al lado del nombre de un comercio o de una compra: el logo de Carrefour, Disco o Diarco, o un círculo de color con la inicial | `mark` (`logo`, `initial`, `color`) |
| Servicio | Un servicio de afuera que usa la aplicación y que Carlos configura en Configuración: la IA que lee los tickets o la casilla de los tickets por mail (08 · R7) | `service` (`ai`, `mail`) |
| Clave (de un servicio) | Un dato secreto de un servicio: la clave de Anthropic o la contraseña de aplicación de la casilla; se escribe y nunca se muestra | `secret` |
| Probar (un servicio) | Comprobar que los datos de un servicio andan, antes de guardarlos y sin guardarlos | `test` |
| Confirmación | Volver a poner la huella, o entrar de nuevo con Google, para guardar un servicio aunque la sesión esté abierta | `confirmation` |
| Clave maestra | La clave del servidor con la que se protegen los datos de los servicios guardados en la base; no se guarda en la base | `masterKey` |
| Planilla | El archivo de Excel con todas las compras y sus ítems, en dos hojas, para llevarse los datos (09) | `spreadsheet` |
