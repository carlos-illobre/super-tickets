# receipt-reader (02 · Lector de tickets)

El contrato de los lectores, lo que se hace con lo que leen (convertir, controlar, juntar renglones,
el QR) y el registro de cada lectura con su costo. No tiene pantallas propias: lo que cuesta leer se
ve en Configuración (08), y el avance, en los tickets en curso (03). Decisiones: ADR-009 (la
interfaz y el juego de prueba) y ADR-010 (el lector con IA).

## Tablas (esquema `receipt_reader`)

| Tabla | Columnas |
|---|---|
| `readings` | `id`, `started_at`, `reader` (`ai` \| `ocr`), `model`, `image_count`, `duration_ms`, `cost_usd_micros`, `outcome` (`read` \| `not-a-receipt` \| `unreadable` \| `no-credit` \| `no-key` \| `unavailable` \| `timeout` \| `refused` \| `invalid`), `ending` (`pending-review` \| `saved` \| `failed` \| `discarded` \| `purchase-deleted`), `purchase_id` (nulo), `pending_receipt_id` (nulo), `for_comparison` (bool, versión 2), `result` (`jsonb`: la `ReadPurchase`, para la comparación de la versión 2) |

`refused` es el modelo que se negó (ADR-010) e `invalid`, una respuesta que no cumple el contrato de la
transcripción; las dos se ven como «No se pudo leer este ticket», con «Reintentar». `result` guarda
solo lo leído del ticket, sin la foto; se borra a los 90 días si la lectura no es de
una compra guardada.

## La fachada (`index.ts`)

```ts
read(input: ReceiptInput, options: {
  signal: AbortSignal;                       // se corta a los 2 minutos (R5.3)
  onStep: (step: ReadingStep) => void;       // 'store-and-date' | 'lines-and-discounts' | 'total-check'
  qr: FiscalQr | null;
  pendingReceiptId: string;
}): Promise<ReadingOutcome>;
setEnding(readingId, ending, purchaseId?): Promise<void>;
monthCosts(month): Promise<{ totalMicroUsd: number; readings: ReadingRow[] }>;
monthlyTotals(): Promise<{ month: string; totalMicroUsd: number }[]>;
```

`ReadingOutcome` es `{ ok: true; purchase: ReadPurchase; readingId }` o `{ ok: false; failure;
partial?: ReadPurchase; readingId }`. `ReadPurchase` y la lista de marcas (`flags`) están en ADR-009.

**Los pasos:** el lector informa `store-and-date` y `lines-and-discounts`; `total-check` lo tilda el
módulo al terminar sus controles. Un lector con `reportsSteps: false` no informa nada y los tres se
tildan juntos (R1.6; 03 · R2.9).

## Una foto que no se pudo leer (`rules.ts`, `unreadable`)

La transcripción de una foto que no sirve (ADR-010, «El tiempo y las fallas») se reconoce así, con
los datos de los renglones que cuentan (descripción, cantidad, precio e importe):

- **Borrosa** si más de la mitad de esos datos están vacíos, o si no hay ni renglones ni comercio,
  fecha y total.
- **Cortada** si hay renglones pero no se leyó ni el comercio ni la fecha ni el total (faltan las
  puntas del ticket).

La lectura queda fallida (`unreadable`, con su motivo) y lo que se leyó se devuelve aparte, para
«Completar a mano» (02 · R5.1).

## Eventos

No publica. Escucha de `purchases` «compra guardada» (pone `saved` y la compra), «compra borrada»
(pone `purchase-deleted`, la lectura sigue con su costo: 08 · R3.2) y, en la versión 2, «compra
corregida» para volver a comparar (10 · R4.3). De `receipt-upload` recibe por la fachada
`setEnding` al quedar para revisar, al fallar y al descartar.

## Cuentas (en `src/shared/receipt/`, puras y con sus pruebas)

`checkPurchase(read, { toleranceCents, today })` las corre todas sobre una compra leída y devuelve lo
marcado, los ítems ya juntados, los descuentos sobre la compra entera, la cuenta del cierre y si
cierra (R3.7). La usan receipt-upload al terminar de leer, la revisión y el detalle de la compra.

- **`parseAmount`, `parseQuantity`:** «27.921,41» → 2792141 centavos; «1,095» → 1095 milésimas; lo que
  no se entiende queda nulo y marcado `unread` (R1.3).
- **`taxId.isValid`** (`src/shared/tax-id/`): el dígito verificador del CUIT; uno que no da, nulo
  (R3.6).
- **`barcode.classify`** (`src/shared/barcode/`): 8, 12 o 13 dígitos con verificador correcto es
  código de barras (12 se guarda como 13 con un 0 adelante, 06 · R1.1); si no, interno (R4.5).
- **`checkLine`:** |cantidad × precio unitario − importe| ≤ 1 centavo por renglón juntado (R3.1;
  04 · R4.2). Con milésimas: `round(quantityMilli × unitPriceCents / 1000)`.
- **`checkUnits`:** suma de cantidades por unidad + 1 por renglón por peso = unidades del ticket
  (R3.2).
- **`splitFooterDiscounts`:** cada descuento del pie se busca por nombre en los renglones; si está,
  se compara la suma (marca `footer-discount` si difiere); si no, es descuento sobre la compra
  entera (R3.4).
- **`checkBalance`:** |Σ importes − Σ descuentos − total| ≤ tolerancia → cierra; si no, «no cierra por
  $ X» (R3.3). El subtotal impreso no se usa.
- **`mergeLines`:** después de los controles, junta los renglones con el mismo código, descripción y
  precio unitario (R4.1); resta las devoluciones del ítem igual, y si queda en cero no lo guarda
  (R4.2).
- **`applyQr`:** compara CUIT, fecha, número y total con el QR; manda el QR y marca `per-qr` (R2.2).
- **`isDoubtfulDate`:** posterior a hoy o de más de un año atrás (R3.8), con «hoy» de
  `src/shared/time/`.
- **El costo** (ADR-010): de `usage` y la tabla de precios de `packages/ai-extract`, en micro-dólares.

## Seguridad

- **Datos:** lo leído de cada ticket (comercio, fecha, renglones) y el costo. El lector no devuelve
  ni se guarda nada de lo que 02 deja fuera (medio de pago, CAE, cajero): la instrucción y el esquema
  de la IA no lo piden, y el esquema no admite campos de más.
- **Quién:** solo el servidor llama a los lectores; ninguna ruta propia.
- **Entrada de afuera:** la respuesta de la IA es de afuera: se valida contra el esquema (Zod) antes
  de usarla, se tratan sus textos como datos (nunca como instrucciones) y nada de lo leído se ejecuta
  ni se interpreta como HTML. El texto de un mail que se manda a leer va como dato del usuario, no en
  la instrucción. Una respuesta que no cumple el esquema es una lectura fallida.
- **Secretos:** la clave de la IA, solo en el servidor: sellada en la base o en el `.env`
  (`ANTHROPIC_API_KEY`); nunca en un registro, una respuesta ni el contenedor `images`. El adaptador
  `claude` no la guarda: recibe una función (`credentials()`, que `main.ts` conecta con
  `settings.ai()`) y la llama al empezar cada lectura, así la próxima usa la clave y el modelo
  nuevos sin reiniciar (08 · R7.7; ADR-018). Sin clave o sin modelo, la lectura falla con «Falta
  configurar la clave de la IA: cargala en Configuración» (R7.3). Las grabaciones del juego de prueba se guardan sin el encabezado de la
  clave.
