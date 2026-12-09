// El CUIT: once dígitos, el último verificador (02 · R3.6). Uno que no cumple la cuenta se toma
// como no leído: lo más probable es que se haya leído mal un dígito.
const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

export function isValidTaxId(digits: string): boolean {
  if (!/^\d{11}$/.test(digits)) return false;
  const sum = weights.reduce((total, weight, index) => total + weight * Number(digits[index]), 0);
  const check = 11 - (sum % 11);
  // Si la cuenta da 11, el dígito es 0; si da 10, ese CUIT no existe.
  return (check === 11 ? 0 : check) === Number(digits[10]);
}

// Los once dígitos de un CUIT escrito con guiones o espacios, o nada si no es un CUIT válido.
export function parseTaxId(text: string): string | undefined {
  const digits = text.replaceAll(/[\s-]/g, '');
  return isValidTaxId(digits) ? digits : undefined;
}

export const formatTaxId = (digits: string): string =>
  `${digits.slice(0, 2)}-${digits.slice(2, 10)}-${digits.slice(10)}`;
