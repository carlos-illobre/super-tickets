# ADR-009: El lector de tickets intercambiable y el juego de prueba

**Estado:** aceptado.

## Contexto

La constitución (IV) pide que leer el ticket sea una pieza aparte, detrás de una interfaz única:
recibe la foto y devuelve la compra leída, con lo que no pudo leer marcado. Pasar de la IA al OCR es
cambiar una configuración, y los dos se comparan con los mismos tickets: aciertos, tiempo y costo.
Todo ticket leído se controla solo, y nada se inventa. El capítulo 02 dice qué recibe (R1.1), qué
devuelve (R1.2), los pasos que informa (R1.6), los controles (R3) y las fallas (R5).

## Decisión

### Qué es del lector y qué no

**El lector solo transcribe.** Devuelve lo que está impreso, tal como está, y deja vacío lo que no
pudo leer. **Todo lo demás es del módulo `receipt-reader`, igual para cualquier lector:** convertir
los textos a números, el dígito verificador del CUIT, distinguir código de barras de código interno,
juntar renglones, decidir qué descuentos del pie son sobre la compra entera, los controles y el
cierre, el QR, el tiempo límite y el registro de cada lectura. Así un lector nuevo solo tiene que
leer bien, y la comparación (capítulo 10) mide solo eso.

### La interfaz

En `src/server/modules/receipt-reader/reader.ts`:

```ts
// Lo que recibe un lector (02 · R1.1): las imágenes de un ticket en orden, un PDF entero
// (un ticket en varias páginas) o el texto de un mail.
export type ReceiptInput =
  | { kind: 'images'; images: readonly { bytes: Uint8Array; mediaType: 'image/jpeg' }[] }
  | { kind: 'pdf'; bytes: Uint8Array; pageCount: number }
  | { kind: 'text'; text: string };

// Los dos primeros pasos los informa el lector, si puede; el tercero lo tilda el módulo al
// terminar los controles (02 · R1.6; 03 · R2.9).
export type ReaderStep = 'store-and-date' | 'lines-and-discounts';

export type ReadOptions = {
  signal: AbortSignal;                     // el módulo corta a los 2 minutos (02 · R5.3)
  onStep: (step: ReaderStep) => void;
};

export interface ReceiptReader {
  readonly id: 'ai' | 'ocr';
  readonly reportsSteps: boolean;          // si no, los pasos se tildan juntos (02 · E28)
  read(input: ReceiptInput, options: ReadOptions): Promise<ReaderResult>;
}

export type ReaderResult =
  | { ok: true; transcript: Transcript; costMicroUsd: number; model: string }
  | { ok: false; failure: ReaderFailure; transcript?: Transcript; costMicroUsd: number; model: string };

// Por qué no se pudo leer (02 · R5): la imagen no sirve (R5.1) o la lectura no terminó (R5.2).
export type ReaderFailure =
  | { kind: 'not-a-receipt' } | { kind: 'unreadable'; detail: 'blurry' | 'cut' }
  | { kind: 'no-credit' } | { kind: 'no-key' } | { kind: 'unavailable' } | { kind: 'timeout' };
```

**La transcripción** (`Transcript`, en `src/shared/contracts/receipt-reader.ts`) es lo que imprime el
ticket, en texto, con `null` en lo que no se leyó (02 · R1.3). Los importes y cantidades van como
texto tal cual («27.921,41», «1,095»): el lector no hace cuentas, y el módulo los convierte con
`src/shared/money/` (un texto que no se puede convertir queda vacío y marcado).

```ts
type Transcript = {
  store: { tradeName: string | null; taxId: string | null };          // nombre del encabezado
  branch: { number: string | null; address: string | null };          // el local, no lo fiscal
  date: string | null;  time: string | null;                          // tal cual: «06/12/2026», «18:54:54»
  receiptNumber: string | null;
  lines: {                                                            // en el orden del ticket
    description: string | null; code: string | null;
    quantity: string | null; byWeight: boolean;                       // «x Kg» o decimales (02 · R4.4)
    unitPrice: string | null; amount: string | null;                  // negativo en una anulación
    discounts: { name: string | null; amount: string | null }[];
    cleanName: string | null;                                         // 02 · R6.1
  }[];
  footerDiscounts: { name: string | null; amount: string | null }[];  // el bloque «Descuentos»
  subtotal: string | null; total: string | null; unitCount: string | null;
  notAReceipt: boolean;                                               // 02 · E22
};
```

**La compra leída** (`ReadPurchase`) es lo que arma el módulo con la transcripción y el QR: los
valores ya convertidos (centavos, milésimas, fechas), los renglones en el orden del ticket y lo
marcado al leer (`flags`, cada uno con el lugar del dato y su motivo: `unread` y `per-qr`). Los
controles (`checkPurchase`, en `src/shared/receipt/`) le suman lo que no pasa (`line-mismatch`,
`unit-count`, `footer-discount`, `doubtful-date`, `missing`, `not-balanced`), separan los descuentos
del pie y juntan los renglones en ítems (02 · R4.1: los controles de renglón y de unidades van antes
de juntar). Como se calculan de nuevo con cada corrección y con la tolerancia vigente, no se
guardan. Es lo que usan la carga (03), la revisión y la comparación (10).

### El lector elegido

El ajuste `selectedReader` (08 · R1) dice cuál lee; `main.ts` registra los lectores disponibles
(`adapters/receipt-readers/claude/` hoy; `ocr/` en la versión 2) y el módulo pide el elegido a cada
lectura. Cambiar de lector es cambiar ese ajuste: nada más se entera.

### El OCR de la versión 2

Se enchufa como otro adaptador que cumple `ReceiptReader`, en `src/server/adapters/receipt-readers/
ocr/`. Puede informar los pasos o no (`reportsSteps`). Cuál motor (Tesseract en el servidor, un
servicio gratuito) se decide en la versión 2, con su propio ADR: este diseño solo garantiza que entra
sin tocar el resto. «Leer con los dos» (10 · R4.1) llama a los dos lectores con la misma entrada; el
segundo solo registra su lectura.

### El juego de tickets de prueba

`tests/receipts/<ticket>/`, una carpeta por ticket (constitución, VIII):

```
tests/receipts/diarco-barrio-2026-12-06/
├── full.jpg, top.jpg, bottom.jpg   las fotos, sin datos internos (o mail.eml, o ticket.pdf)
├── expected.json                   lo que debería leerse
└── recorded/
    └── <modelo>/                   por ejemplo claude-haiku-5-5
        ├── full.http.json          la respuesta grabada de la IA para la entrada «full»
        └── top+bottom.http.json    la de la entrada «top» + «bottom»
```

**`expected.json`**, el formato de lo esperado: las entradas que valen para el ticket (cada una, una
lista de archivos en orden; todas tienen que dar lo mismo, 02 · E02), lo que dice el QR si lo trae,
y la compra que debería quedar, con los mismos nombres que la transcripción pero ya convertidos:

```json
{
  "inputs": [["full.jpg"], ["top.jpg", "bottom.jpg"]],
  "qr": { "taxId": "30607371799", "date": "2026-12-06", "receiptNumber": "02809-00202637",
          "totalCents": 7708215 },
  "expected": {
    "store": { "tradeName": "Diarco Barrio", "taxId": "30607371799" },
    "branch": { "number": "383", "address": "Av. San Martín 546" },
    "date": "2026-12-06", "time": "18:54", "receiptNumber": "02809-00202637",
    "lines": [
      { "description": "Cacao Nesquik 800 Gr", "code": "8445291121904",
        "quantityMilli": 1000, "unit": "unit", "unitPriceCents": 1315875, "amountCents": 1315875,
        "discounts": [{ "name": "15 % Billeteras Virtuales", "amountCents": 197381 }] },
      { "description": "Bife De Chorizo En Trozo x Kg", "code": "17637",
        "quantityMilli": 1095, "unit": "kg", "unitPriceCents": 2549900, "amountCents": 2792141,
        "discounts": [{ "name": "15 % En Cortes de Carne Vacuna Seleccionada", "amountCents": 418822 }] }
    ],
    "footerDiscounts": [
      { "name": "15 % Billeteras Virtuales", "amountCents": 413566 },
      { "name": "15 % En Cortes de Carne Vacuna Selecc", "amountCents": 787920 }
    ],
    "subtotalCents": 8909700, "totalCents": 7708215, "unitCount": 9
  },
  "after": { "itemCount": 5, "isBalanced": true, "flags": [] }
}
```

(En el archivo van los seis renglones; acá se muestran dos.) `qr` es `null` si el ticket no lo trae o
no se puede leer. `after` es lo que tiene que quedar después de los controles del módulo. Los nombres
de los descuentos y las descripciones se comparan sin distinguir mayúsculas, acentos ni espacios de
más; el nombre limpio no se compara (10 · R2.1 no lo cuenta). Lo esperado se arma con la compra ya
guardada y revisada (10 · R1.2).

**`recorded/`** guarda la respuesta HTTP entera de la IA (el cuerpo del flujo SSE y las cabeceras
que importan), grabada con `pnpm receipts:record <ticket>`, que llama de verdad y cuesta. Las pruebas
repiten esa respuesta con un `fetch` de mentira que se le pasa al cliente de la IA: prueban el
adaptador entero (el pedido, los pasos, el costo) sin salir a internet. Cada grabación guarda también
la huella (SHA-256) del pedido que la produjo y su parte de texto (el modelo, la instrucción, el
esquema), sin las imágenes en base64, que ya están en la carpeta: si el pedido cambia (otro modelo,
otro texto), la prueba avisa que la grabación quedó vieja. De la respuesta se guardan solo las
cabeceras que usa el adaptador; nunca la clave, ni el identificador de la organización.

**Las fotos del juego no traen datos internos:** `pnpm receipts:record` se niega a grabar una foto
con EXIF, ubicación o modelo del celular, y un control de `pnpm check` (`packages/checks`) falla si
alguna imagen de `tests/receipts/` los trae (constitución, VI). Las fotos se pasan antes por el mismo
achique que hace el celular.

**`pnpm receipts:compare`** lee todos los tickets con las grabaciones (o, con `--live`, llamando de
verdad) y muestra, por lector, los números del capítulo 10 (R2): datos acertados, tickets sin error,
datos dejados vacíos, tiempo y costo. Con `--model <modelo>` lee con otro modelo de la IA, para
decidir si conviene cambiar `RECEIPT_READER_MODEL` (ADR-010). Es la base de la comparación de la
versión 2.

## Opciones descartadas

- **Que el lector devuelva la compra ya armada** (ítems juntados, números): cada lector repetiría los
  controles, y un OCR tendría que reimplementar reglas del negocio.
- **Que el lector calcule lo que no ve** (el importe con cantidad por precio): lo prohíbe la
  constitución («nada se inventa»).
- **Grabar en las pruebas lo ya interpretado:** ver ADR-006.

## Consecuencias

- Los controles se prueban solos, con transcripciones armadas a mano, sin ningún lector.
- Sumar un ticket al juego es una carpeta con sus fotos, su `expected.json` y una grabación.
