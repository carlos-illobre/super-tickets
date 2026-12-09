// Las cabeceras de un mail crudo, en orden y desplegadas (RFC 5322): lo que hace falta para mirar el
// remitente, el destinatario y lo que dejó escrito quien lo recibió, sin abrir el cuerpo.

export type Header = { name: string; value: string };

// Las cabeceras van hasta la primera línea vacía; una línea que empieza con espacio sigue a la
// anterior.
export function headersOf(raw: Uint8Array): Header[] {
  const text = Buffer.from(raw).toString('latin1');
  const end = text.search(/\r?\n\r?\n/);
  const block = end === -1 ? text : text.slice(0, end);
  const unfolded = block.replace(/\r?\n[ \t]+/g, ' ');
  return unfolded.split(/\r?\n/).flatMap((line) => {
    const colon = line.indexOf(':');
    if (colon <= 0) return [];
    return [
      { name: line.slice(0, colon).trim().toLowerCase(), value: line.slice(colon + 1).trim() },
    ];
  });
}

export const valuesOf = (headers: readonly Header[], name: string) =>
  headers.filter((header) => header.name === name).map((header) => header.value);

// Las direcciones de una cabecera de direcciones (From, To, Cc), en minúsculas.
export function addressesIn(value: string): string[] {
  const found = value.match(/[^\s<>,;:"()[\]]+@[^\s<>,;:"()[\]]+/g) ?? [];
  return found.map((address) => address.toLowerCase());
}

export const domainOf = (address: string) => address.slice(address.lastIndexOf('@') + 1);
