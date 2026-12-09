// Un comercio o una sucursal que se quedó sin compras queda marcado hasta que la tarea del minuto lo
// borra; solo «Deshacer» le saca la marca (R1.5, R2.6; modules/README, «Deshacer»).
import type { Kysely } from 'kysely';
import type { Migration } from 'kysely/migration';

export const addOrphanedAt: Migration = {
  async up(db: Kysely<unknown>) {
    const schema = db.schema.withSchema('stores');
    await schema.alterTable('stores').addColumn('orphaned_at', 'timestamptz').execute();
    await schema.alterTable('branches').addColumn('orphaned_at', 'timestamptz').execute();
  },
};
