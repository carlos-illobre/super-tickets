// Qué puede importar a qué (ADR-007, arquitectura): las fronteras entre el servidor, la aplicación,
// lo compartido, los módulos, la plataforma, las vistas y los paquetes.
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    { name: 'sin-ciclos', severity: 'error', from: {}, to: { circular: true } },
    {
      name: 'app-y-server-solo-comparten-shared',
      severity: 'error',
      from: { path: '^src/(app|shared)/' },
      to: { path: '^src/server/' },
    },
    {
      name: 'server-no-importa-la-app',
      severity: 'error',
      from: { path: '^src/(server|shared)/' },
      to: { path: '^src/app/' },
    },
    {
      // Lo compartido es TypeScript puro: nada de afuera, salvo zod en los contratos.
      name: 'shared-sin-nada-de-afuera',
      severity: 'error',
      from: { path: '^src/shared/' },
      to: { dependencyTypes: ['npm', 'npm-dev', 'core'], pathNot: '/node_modules/zod/' },
    },
    {
      // Las capas de packages/ no saben nada de Super Tickets (ADR-008).
      name: 'paquetes-sin-la-aplicacion',
      severity: 'error',
      from: { path: '^packages/' },
      to: { path: '^(src|tools)/' },
    },
    {
      name: 'platform-sin-negocio',
      severity: 'error',
      from: { path: '^src/(server|app)/platform/' },
      to: { path: '^src/(server|app)/modules/' },
    },
    {
      name: 'entre-modulos-solo-la-fachada',
      severity: 'error',
      from: { path: '^src/(server|app)/modules/([^/]+)/' },
      to: {
        path: '^src/$1/modules/([^/]+)/',
        // La fachada es index.ts; una parte que se baja aparte tiene la suya en su carpeta.
        pathNot: ['^src/$1/modules/$2/', '^src/$1/modules/[^/]+/index\\.tsx?$',
          '^src/$1/modules/[^/]+/[^/]+/index\\.tsx?$',
        ],
      },
    },
    {
      // Solo main.ts conecta los adaptadores; los servidores de prueba (src/server/testing/) también,
      // con las respuestas grabadas en lugar del proveedor, y los comandos del juego de prueba
      // (src/server/tools/), que leen con el lector de verdad.
      name: 'nadie-importa-un-adaptador',
      severity: 'error',
      from: {
        pathNot: [
          '^src/server/main\\.ts$',
          '^src/server/adapters/',
          '^src/server/testing/',
          '^src/server/tools/',
        ],
      },
      to: { path: '^src/server/adapters/' },
    },
    {
      // La vista aparte (ADR-005): la lógica no conoce ninguna vista.
      name: 'la-logica-no-importa-vistas',
      severity: 'error',
      from: { path: '^src/app/(modules|platform|shell)/', pathNot: '-kit\\.tsx?$' },
      to: { path: ['^src/app/views/', '\\.(tsx|css)$'] },
    },
    {
      name: 'la-vista-solo-usa-el-modelo',
      severity: 'error',
      from: { path: '^src/app/views/', pathNot: 'kit\\.tsx?$' },
      // model.ts, o el de una pantalla que se baja aparte (receipt-upload/review/model.ts).
      to: { path: '^src/app/modules/', pathNot: ['^src/app/modules/[^/]+/model\\.ts$', '^src/app/modules/[^/]+/[^/]+/model\\.ts$'],
      },
    },
    {
      // De la plataforma, la vista usa solo su contrato (platform/view).
      name: 'la-vista-solo-usa-el-contrato',
      severity: 'error',
      from: { path: '^src/app/views/', pathNot: 'kit\\.tsx?$' },
      to: { path: '^src/app/(platform|shell)/', pathNot: '^src/app/platform/view/' },
    },
    {
      name: 'reglas-sin-tecnologia',
      severity: 'error',
      from: { path: '/rules\\.ts$' },
      to: { dependencyTypes: ['npm', 'npm-dev', 'core'] },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '\\.test\\.tsx?$' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.base.json' },
  },
};
