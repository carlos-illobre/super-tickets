// El código de un renglón: código de barras si tiene 8, 12 o 13 dígitos y su dígito verificador da
// (02 · R4.5); si no, el código interno del comercio. Uno de 12 dígitos (UPC-A) se guarda como el de
// 13 con un 0 adelante, que es el mismo producto (06 · R1.1).
export type ProductCode = { kind: 'barcode' | 'internal'; code: string };

// El dígito verificador de los EAN y UPC: de derecha a izquierda, sin contarlo, pesos 3 y 1.
function hasValidCheckDigit(digits: string): boolean {
  const body = [...digits.slice(0, -1)].reverse();
  const sum = body.reduce((total, digit, index) => total + Number(digit) * (index % 2 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === Number(digits.at(-1));
}

export function classifyCode(text: string): ProductCode {
  const code = text.trim();
  if (!/^(\d{8}|\d{12,13})$/.test(code) || !hasValidCheckDigit(code))
    return { kind: 'internal', code };
  return { kind: 'barcode', code: code.length === 12 ? `0${code}` : code };
}
