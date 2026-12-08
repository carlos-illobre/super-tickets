# Glosario

Las palabras del negocio, qué quieren decir y cómo se nombran en el código. Cada palabra tiene una
sola traducción: la de esta tabla. Una palabra nueva se agrega acá antes de usarla en el código
(constitución, principio X).

En el código se escriben en `camelCase` (variables, funciones), `PascalCase` (tipos) o
`snake_case` (tablas y columnas); en las rutas de la API, en plural y con guiones.

El analista funcional completa esta tabla durante la etapa 1.

| Castellano | Qué es | En el código |
|---|---|---|
| Ticket | El comprobante impreso que da el supermercado al pagar | `receipt` |
| Foto del ticket | La imagen del ticket sacada con el celular | `receiptPhoto` |
| Lector de tickets | La pieza que recibe la foto y devuelve la compra leída; hoy una IA, después un OCR | `receiptReader` |
| Compra | Lo que se cargó de un ticket: dónde, cuándo, los ítems, los descuentos y el total | `purchase` |
| Ítem | Un renglón de la compra: un producto, su cantidad, su precio y su importe | `item` |
| Comercio | Donde se hizo la compra | `store` |
