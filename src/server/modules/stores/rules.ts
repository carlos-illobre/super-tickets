// Lo que decide el módulo de los comercios, sin tecnología: cómo se llama un comercio nuevo y una
// sucursal, qué la reconoce, y cómo se muestra el comercio de cada compra (05 · R1.6, R1.7).
import { formatTaxId } from '@super-tickets/shared/tax-id';
import { normalizeText } from '@super-tickets/shared/text';

export type StoreInput = {
  taxId: string | null;
  tradeName: string | null;
  branchNumber: string | null;
  branchAddress: string | null;
  // El elegido en la revisión (R1.4).
  storeId?: string | null;
};

// Lo que hace falta para mostrar el comercio de una compra: el nombre que tiene, el de la cadena
// que lo creó y su CUIT, que con la cadena decide el logo.
export type StoreSummary = { name: string; readName: string; taxId: string | null };

export type Logo = 'carrefour' | 'disco' | 'diarco';

// La cadena de una compra: su nombre, su logo (si es una de las tres) o su inicial, y uno de los 8
// colores de la paleta.
export type Chain = { name: string; logo: Logo | null; initial: string; color: number };

// Las cadenas con logo, por su primera palabra, y el CUIT de su empresa (R1.6): Carrefour (INC
// S.A.), Disco (Jumbo Retail Argentina S.A., también de Jumbo y Vea) y Diarco.
const logos: Record<string, { logo: Logo; taxId: string }> = {
  carrefour: { logo: 'carrefour', taxId: '30687310434' },
  disco: { logo: 'disco', taxId: '30708772964' },
  diarco: { logo: 'diarco', taxId: '30607371799' },
};

// El logo de la cadena impresa (R1.6, R1.7): hace falta que la primera palabra sea la de una de las
// tres y que el CUIT sea el de su empresa. «Carrefour Market» y «Diarco Barrio» también; Jumbo y Vea,
// con el CUIT de Disco, no.
export function logoOf(taxId: string | null, printedChain: string): Logo | null {
  const known = logos[normalizeText(printedChain).split(' ')[0] as string];
  return known !== undefined && known.taxId === taxId ? known.logo : null;
}

const colorCount = 8;

// El nombre del encabezado (R1.2); sin él, el CUIT.
export const newStoreName = (input: StoreInput) =>
  input.tradeName ?? formatTaxId(input.taxId as string);

// «383 · Av. San Martín 546», o lo que tenga (R2.1). Sin nada no hay sucursal (R2.3): ver branchKey.
export const branchName = (input: StoreInput) =>
  [input.branchNumber, input.branchAddress].filter((part) => part !== null).join(' · ');

// Lo que reconoce la sucursal (R2.2): el número; sin número, la dirección.
export function branchKey(input: StoreInput) {
  if (input.branchNumber !== null)
    return { kind: 'number' as const, key: normalizeText(input.branchNumber) };
  if (input.branchAddress !== null)
    return { kind: 'address' as const, key: normalizeText(input.branchAddress) };
  return null;
}

// Un número estable para el mismo texto.
const hash = (text: string) =>
  [...text].reduce((sum, letter) => (sum * 31 + (letter.codePointAt(0) as number)) % 1_000_003, 7);

// La cadena impresa en el ticket (R1.7): si es la que le dio nombre al comercio, con el nombre que
// tiene ahora; si no, la suya. El color y el logo salen de la cadena impresa, así no cambian al
// renombrar (R1.6; E17).
export function chainOf(store: StoreSummary, tradeName: string | null): Chain {
  const printed = tradeName ?? store.readName;
  const own = normalizeText(printed) === normalizeText(store.readName);
  const name = own ? store.name : printed;
  return {
    name,
    logo: logoOf(store.taxId, printed),
    initial: normalizeText(name).charAt(0).toUpperCase() || '?',
    color: hash(normalizeText(printed)) % colorCount,
  };
}

// Lo que quedó sin compras se borra pasado un minuto: así «Deshacer» lo recupera (R1.5, R2.6).
export const orphanLifeMs = 60_000;
