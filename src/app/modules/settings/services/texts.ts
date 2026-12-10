// Los textos de los servicios en Configuración (08 · R7; pantallas 1 y 3; maqueta 3), en castellano.
import type { MailFieldName, ServiceSource } from '@super-tickets/shared/contracts/services';

export const texts = {
  section: 'Servicios',
  ai: 'La IA que lee los tickets',
  mail: 'Los tickets por mail',
  hint: 'Guardar un servicio pide la huella otra vez. Las claves no se muestran nunca.',
  noMasterKey: 'Para guardar desde acá falta un paso en el servidor.',
  sources: {
    app: 'Guardado en la aplicación',
    server: 'Del servidor',
    none: 'Sin configurar',
  } satisfies Record<ServiceSource, string>,
  // Una clave: nunca entera (R7.2).
  secret: (last4: string | null) =>
    last4 === null ? 'Configurada' : `Configurada, termina en …${last4}`,
  keyRow: 'Clave',
  modelRow: 'Modelo',
  passwordRow: 'Contraseña',
  missing: (names: string[]) => `Faltan datos: ${names.join(', ')}`,
  missingNames: {
    host: 'el servidor de la casilla',
    user: 'la casilla',
    password: 'la contraseña de aplicación',
    receiptsAddress: 'la dirección de los tickets',
    ownerAddress: 'tu dirección',
  } satisfies Record<MailFieldName, string>,
  // La hoja de cada servicio (pantalla 3).
  aiIntro: 'Lee las fotos de los tickets. La clave se saca de la consola de Anthropic.',
  mailIntro: 'La casilla de Gmail que recibe los tickets que reenviás.',
  apiKey: 'Clave de Anthropic',
  model: 'Modelo que lee los tickets',
  modelNote: 'Haiku es el más barato; probalo con el juego de prueba antes de cambiar.',
  host: 'Servidor de la casilla',
  user: 'Casilla',
  password: 'Contraseña de aplicación',
  receiptsAddress: 'Dirección de los tickets',
  ownerAddress: 'Tu dirección, desde la que reenviás',
  secretPlaceholder: 'Escribí una nueva para cambiarla',
  keepSecret: 'Dejalo vacío para seguir con esta.',
  clearKey: 'Borrar la clave guardada',
  clearPassword: 'Borrar la contraseña guardada',
  test: 'Probar',
  testing: 'Probando…',
  save: 'Guardar',
  close: 'Cerrar',
  works: 'Anda',
  aiWorks: 'La clave sirve y el modelo existe. No se gastó nada.',
  mailWorks: 'Se entró a la casilla.',
  fails: 'No anda',
  problems: {
    'rejected-key': 'La clave no sirve: revisá que esté completa en la consola de Anthropic.',
    'unknown-model': 'El modelo no existe: elegí otro.',
    'ai-unreachable': 'No se pudo llegar a Anthropic, probá de nuevo.',
    rejected:
      'La casilla no aceptó la contraseña: generá otra contraseña de aplicación en la cuenta de Google.',
    'mail-unreachable': 'No se pudo llegar al servidor de la casilla.',
  },
  // Los errores de cada dato (R7.9) y de guardar (R7.5).
  needed: 'Falta este dato',
  badAddress: 'Escribí una dirección de mail',
  badHost: 'Escribí el nombre del servidor, como imap.gmail.com',
  tooLong: 'Es demasiado larga',
  passwordRequired: 'Escribí la contraseña para probar otra casilla',
  notConfirmed: 'No se guardó: hacía falta confirmar que sos vos',
  saveFailed: 'No se guardó. Revisá la conexión y probá de nuevo.',
  savedAi: 'Se guardó la IA',
  savedMail: 'Se guardaron los datos del mail',
  // La confirmación con Google (R7.5; 01 · R3.5).
  confirmTitle: 'Confirmá que sos vos',
  confirmGoogle: (what: string) =>
    `Este celular no tiene la huella: entrá de nuevo con Google para guardar ${what}.`,
  whatAi: 'la IA',
  whatMail: 'los datos del mail',
  google: 'Continuar con Google',
  cancel: 'Cancelar',
};
