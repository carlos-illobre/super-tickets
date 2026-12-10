// Los textos de la cámara (03 · pantalla 1; maqueta 3), en castellano. Van aparte de los de Inicio:
// se bajan con la cámara, no con el arranque (ADR-005).
export const cameraTexts = {
  appName: 'Super Tickets',
  camera: 'Cámara',
  part: (number: number) => `Parte ${number}`,
  guide: 'Que el ticket entre derecho en el marco',
  shoot: 'Sacar la foto',
  cancel: 'Cancelar',
  back: 'Volver',
  retake: 'Volver a sacar',
  addPart: 'Agregar otra parte',
  read: (count: number) => `Leer ticket · ${count} ${count === 1 ? 'foto' : 'fotos'}`,
  partsTitle: 'Partes del ticket',
  partsIntro:
    'En orden, de arriba hacia abajo. Lo que se repite entre dos fotos se cuenta una sola vez.',
  repeat: 'Repetir',
  remove: 'Borrar',
  removePart: (number: number) => `Borrar la parte ${number}`,
  repeatPart: (number: number) => `Repetir la parte ${number}`,
  partLimit: 'Llegaste al tope de 20 fotos por ticket: leé este y cargá el resto como otro ticket',
  photoFailed: 'No se pudo sacar la foto. Probá de nuevo.',
  denied: 'Super Tickets no tiene permiso para usar la cámara',
  deniedAfter: 'Después volvé y tocá «Cargar ticket».',
};
