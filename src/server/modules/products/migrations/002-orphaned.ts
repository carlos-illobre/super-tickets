// Un producto que se quedó sin compras queda marcado hasta que la tarea del minuto lo borra; solo
// «Deshacer» le saca la marca (R1.7; modules/README, «Deshacer»). Con índice, para la tarea.
import type { Kysely } from 'kysely';
import type { Migration } from 'kysely/migration';

export const addOrphanedAt: Migration = {
  async up(db: Kysely<unknown>) {
    const schema = db.schema.withSchema('products');
    await schema.alterTable('products').addColumn('orphaned_at', 'timestamptz').execute();
    await schema
      .createIndex('products_orphaned')
      .on('products')
      .column('orphaned_at')
      .where('orphaned_at', 'is not', null)
      .execute();
  },
};
