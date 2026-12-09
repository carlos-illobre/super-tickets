// La forma de lo que entra y sale por la API que no es de ningún módulo: la versión de los contratos
// con que se armó la aplicación y la cabecera que la lleva en cada pedido. Si el servidor ya no la
// acepta, contesta 426 y la aplicación toma la versión nueva (modules/README, «La versión del
// contrato»). Sube cuando un cambio de la API deja de servirle a la aplicación vieja.
import * as z from 'zod/mini';

export const contractVersion = 2;
export const contractHeader = 'X-Contract-Version';

// Lo que vuelve sin cuerpo (204).
export const noContent = z.null();

// Los topes de lo que escribe Carlos al corregir (la revisión, una compra): textos de hasta 200
// letras e importes de hasta mil millones de pesos, en centavos; vacíos, nulos.
const maxCents = 100_000_000_000;
export const limitedText = (max = 200) => z.nullable(z.string().check(z.maxLength(max)));
export const limitedCents = z.nullable(z.int().check(z.minimum(-maxCents), z.maximum(maxCents)));
export const limitedDiscount = z.object({ name: limitedText(), amountCents: limitedCents });
export const limitedQuantity = z.nullable(
  z.int().check(z.minimum(-1_000_000_000), z.maximum(1_000_000_000)),
);
