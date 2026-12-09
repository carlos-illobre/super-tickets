// Los textos de Configuración (08; maqueta 3), en castellano.
export const texts = {
  screen: 'Configuración',
  trustedDevices: 'Celulares con la huella',
  thisDevice: 'este',
  since: (date: string) => `Habilitado el ${date}`,
  lastUsed: (when: string) => `Último uso: ${when}`,
  today: (time: string) => `hoy, ${time}`,
  remove: 'Quitar',
  removed: (name: string) => `Se quitó la huella de ${name}`,
  undo: 'Deshacer',
  none: 'Ningún celular entra con la huella.',
  trustHere: 'Usar la huella en este celular',
  failed: 'No se pudo traer los celulares. Revisá la conexión.',
  retry: 'Reintentar',
};
