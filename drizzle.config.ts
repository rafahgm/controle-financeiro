import process from 'node:process'
import { defineConfig } from 'drizzle-kit'

// Config exclusiva de migração: usa o papel de migração quando ele existir e
// nunca é importada pelo runtime da aplicação.
const url = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL

if (!url) {
  throw new Error('Defina MIGRATION_DATABASE_URL ou DATABASE_URL para usar o Drizzle Kit.')
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './server/db/schema/index.ts',
  out: './server/db/migrations',
  dbCredentials: { url },
  strict: true,
  verbose: true,
})
