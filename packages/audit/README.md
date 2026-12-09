# @carlos-illobre/audit

La auditoría de un servidor: qué pasó y cuándo, en SQLite (`node:sqlite`), un archivo por año
(`<año>.sqlite`). Solo se agregan eventos (`{ type, data }`); no se cambian ni se borran. Se escriben
por tandas: cuando se juntan `batchSize` o pasado `flushEveryMs`, en una sola transacción.

```ts
const audit = createAudit({
  path: '/data/audit',
  now: () => new Date(),
  timeZone: 'America/Argentina/Buenos_Aires',
});
audit.record({ type: 'sign-in', data: { method: 'google' } });
```

## De dónde sale

De `src/server/platform/storage/audit/` de Ferrebress (`write.ts` y `schema.ts`, en el commit
`b278702`; su ADR-004). Qué cambió:

- Sin la consulta de la pantalla de auditoría (acá no hay pantalla), sin colores, sin la tabla de
  personas ni los destinos: solo escribir y leer un año entero.
- La zona horaria con que se cuenta el año y la hora se pasan al armarla.
- Sin comprimir los datos ni separar en columnas quién y a quién: acá hay una sola persona y pocos
  eventos por día; cada evento guarda su tipo y sus datos en JSON.
