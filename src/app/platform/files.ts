// Guardar un archivo que armó el servidor en el dispositivo, con su nombre: un enlace de descarga a
// los bytes ya bajados, que se toca solo y se suelta.
export function saveFile(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
