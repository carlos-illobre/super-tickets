// Las cantidades en milésimas enteras (ADR-004): 1,095 kg es 1095 y 3 unidades es 3000. Así el
// peso y las unidades se cuentan igual, sin coma flotante.

const quantity = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,3}))?$/;

export const thousandths = 1_000;

// La cantidad en milésimas, o nada si el texto no es una cantidad.
export function parseQuantity(text: string): number | undefined {
  const found = quantity.exec(text.trim());
  if (!found) return undefined;
  const [, whole = '', decimals = ''] = found;
  return Number(whole.replaceAll('.', '')) * thousandths + Number(decimals.padEnd(3, '0'));
}

// El importe de una cantidad a un precio unitario, en centavos, redondeado como el ticket: la
// mitad se aleja del cero.
export function amountOf(quantityThousandths: number, unitPriceCents: number): number {
  const exact = (quantityThousandths * Math.abs(unitPriceCents)) / thousandths;
  return Math.sign(unitPriceCents) * Math.round(exact);
}
