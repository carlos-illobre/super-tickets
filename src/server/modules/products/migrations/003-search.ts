// La búsqueda de productos por palabras empezadas (06 · R4.1; diseño de products, «La búsqueda»): un
// índice de trigramas sobre lo que encuentra la búsqueda, para que «lech» no recorra la tabla entera.
import { type Kysely, sql } from 'kysely';
import type { Migration } from 'kysely/migration';

export const addSearchIndex: Migration = {
  async up(db: Kysely<unknown>) {
    await sql`create extension if not exists pg_trgm`.execute(db);
    await sql`create index products_search on products.products using gin (search_text gin_trgm_ops)`.execute(
      db,
    );
  },
};
