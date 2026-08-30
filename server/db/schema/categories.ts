import { sql } from 'drizzle-orm'
import { check, index, pgEnum, pgTable, text, timestamp, unique, uniqueIndex } from 'drizzle-orm/pg-core'
import { user } from './auth'

export const transactionKind = pgEnum('transaction_kind', ['income', 'expense'])

/**
 * Categorias de entrada e saída (`docs/DATA_MODEL.md` §4). O `kind` não muda
 * após a criação e categoria referenciada é arquivada, nunca apagada.
 */
export const categories = pgTable('categories', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  kind: transactionKind('kind').notNull(),
  name: text('name').notNull(),
  normalizedName: text('normalized_name').notNull(),
  icon: text('icon').notNull(),
  color: text('color').notNull(),
  archivedAt: timestamp('archived_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, table => [
  // Alvo das FKs compostas `(entity_id, owner_id)` das demais tabelas.
  unique('categories_id_owner_id_key').on(table.id, table.ownerId),
  uniqueIndex('categories_owner_kind_normalized_name_active_idx')
    .on(table.ownerId, table.kind, table.normalizedName)
    .where(sql`archived_at is null`),
  index('categories_owner_kind_archived_idx').on(table.ownerId, table.kind, table.archivedAt),
  check('categories_name_length', sql`char_length(${table.name}) between 1 and 60`),
  check('categories_normalized_name_length', sql`char_length(${table.normalizedName}) between 1 and 60`),
  check('categories_icon_length', sql`char_length(${table.icon}) between 1 and 80`),
  check('categories_color_length', sql`char_length(${table.color}) between 1 and 40`),
])
