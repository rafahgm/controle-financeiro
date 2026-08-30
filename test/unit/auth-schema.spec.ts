import { getAuthTables } from 'better-auth/db'
import { getTableColumns } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { account, session, user, verification } from '#server/db/schema/auth'

/**
 * O Better Auth é dono do próprio schema (D-005). Este teste falha assim que a
 * versão instalada passar a exigir um campo que o schema Drizzle não tem, que
 * foi exatamente como `account.issuer` apareceu.
 */

const options = {
  emailAndPassword: { enabled: true },
  socialProviders: { google: { clientId: 'x', clientSecret: 'y' } },
  user: { deleteUser: { enabled: true } },
}

const drizzleTables = { user, session, account, verification }

describe('schema do Better Auth', () => {
  const required = getAuthTables(options)

  for (const [key, table] of Object.entries(required)) {
    it(`tabela \`${table.modelName}\` tem todos os campos exigidos`, () => {
      const drizzleTable = drizzleTables[key as keyof typeof drizzleTables]

      expect(drizzleTable, `tabela ${key} ausente no schema Drizzle`).toBeDefined()

      const columns = new Set(Object.keys(getTableColumns(drizzleTable)))
      const missing = Object.keys(table.fields).filter(field => !columns.has(field))

      expect(missing).toEqual([])
      expect(columns.has('id')).toBe(true)
    })
  }
})
