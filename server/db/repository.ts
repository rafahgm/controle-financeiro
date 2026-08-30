import type { SQL } from 'drizzle-orm'
import type { PgColumn } from 'drizzle-orm/pg-core'
import { and, eq, isNull } from 'drizzle-orm'

/**
 * Helpers de repositório. Existem para tornar impossível esquecer o filtro de
 * titularidade: `ownerId` é sempre obrigatório e nunca opcional
 * (`docs/SECURITY.md` §4).
 */

export interface OwnedTable {
  ownerId: PgColumn
}

export interface ArchivableTable {
  archivedAt: PgColumn
}

export function ownedBy(table: OwnedTable, ownerId: string): SQL {
  return eq(table.ownerId, ownerId)
}

export function notArchived(table: ArchivableTable): SQL {
  return isNull(table.archivedAt)
}

export function activeOwnedBy(table: OwnedTable & ArchivableTable, ownerId: string): SQL {
  return and(ownedBy(table, ownerId), notArchived(table)) as SQL
}
