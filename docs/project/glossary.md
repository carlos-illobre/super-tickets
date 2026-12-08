# Glosario

Las palabras del negocio, qué quieren decir y cómo se nombran en el código. Cada palabra tiene una
sola traducción: la de esta tabla. Una palabra nueva se agrega acá antes de usarla en el código
(constitución, principio X).

En el código se escriben en `camelCase` (variables, funciones), `PascalCase` (tipos) o
`snake_case` (tablas y columnas); en las rutas de la API, en plural y con guiones.

El analista funcional completa esta tabla durante la etapa 1.

| Castellano | Qué es | En el código |
|---|---|---|
| Ticket | El comprobante que da el supermercado al pagar, impreso o por mail | `receipt` |
| Foto del ticket | La imagen del ticket sacada con el celular | `receiptPhoto` |
| Lector de tickets | La pieza que recibe las fotos del ticket (o el que llegó por mail) y devuelve la compra leída; hoy una IA, después un OCR | `receiptReader` |
| Compra | Lo que se cargó de un ticket: dónde, cuándo, los ítems, los descuentos y el total | `purchase` |
| Ítem | Un renglón de la compra: un producto, su cantidad, su precio y su importe | `item` |
| Comercio | La cadena de supermercados donde se hizo la compra (Diarco Barrio, Coto); tiene sus sucursales | `store` |
| Sucursal | El local de un comercio donde se hizo la compra (383 · San Martín 546) | `branch` |
| Lectura | Cada vez que un lector lee la foto de un ticket; tiene su resultado, su tiempo y su costo | `reading` |
| Producto | Lo que se compra; el mismo producto aparece en ítems de muchas compras | `product` |
| Código de barras | El número que identifica a un producto envasado (EAN), impreso en el ticket debajo de la descripción | `barcode` |
| Cantidad | Cuántas unidades, o cuánto peso, se compró en un ítem | `quantity` |
| Precio unitario | Lo que vale una unidad, o un kilo, del producto en el ticket, antes de los descuentos | `unitPrice` |
| Importe | Cantidad por precio unitario de un ítem, antes de los descuentos | `amount` |
| Descuento | Lo que se resta de un ítem o de la compra, por promoción o por medio de pago | `discount` |
| Total | Lo que se pagó por la compra, con los descuentos ya restados | `total` |
| Descripción | El texto de un renglón tal como viene en el ticket | `description` |
| Código interno | El código que un comercio le pone a un producto sin código de barras (el 17637 del bife); vale solo dentro de ese comercio | `internalCode` |
| Número de comprobante | El número fiscal del ticket (02809-00202637); sirve para reconocer un ticket repetido | `receiptNumber` |
| Ticket repetido | Un ticket que ya se había cargado antes | `duplicateReceipt` |
| Copia del ticket | La imagen muy chica, en blanco y negro, que queda de cada foto como respaldo; la foto original se borra | `receiptCopy` |
| Gasto del mes | Lo pagado en las compras de un mes calendario: los importes menos los descuentos | `monthlySpending` |
| Inflación personal | Cuánto subieron los precios de lo que compra Carlos, calculada solo con sus compras | `personalInflation` |
