// La base de datos de una aplicación con módulos: abrir PostgreSQL o PGlite, migrar cada esquema y
// saber si contesta; y los archivos guardados por contenido (files.ts). Los tipos de las tablas están en table-types.ts y lo de las pruebas, en testing/.
export {
  inMemoryUrl,
  type ModuleSchema,
  migrate,
  openDatabase,
  ping,
  useMemoryTemplate,
} from './db.ts';
export { diskFiles, type FileStore, memoryFiles } from './files.ts';
