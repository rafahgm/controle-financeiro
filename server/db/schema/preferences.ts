import { sql } from 'drizzle-orm'
import { char, check, pgTable, smallint, text, timestamp } from 'drizzle-orm/pg-core'
import { user } from './auth'

/**
 * Preferências do titular (`docs/DATA_MODEL.md` §3). Criadas na mesma transação
 * do onboarding idempotente e protegidas por RLS como qualquer tabela de
 * domínio.
 */
export const userPreferences = pgTable('user_preferences', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  timezone: text('timezone').notNull().default('America/Sao_Paulo'),
  locale: text('locale').notNull().default('pt-BR'),
  currencyCode: char('currency_code', { length: 3 }).notNull().default('BRL'),
  forecastMonths: smallint('forecast_months').notNull().default(12),
  onboardingCompletedAt: timestamp('onboarding_completed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, table => [
  check('user_preferences_forecast_months_range', sql`${table.forecastMonths} between 1 and 24`),
  check('user_preferences_locale_mvp', sql`${table.locale} = 'pt-BR'`),
  check('user_preferences_currency_mvp', sql`${table.currencyCode} = 'BRL'`),
  check('user_preferences_timezone_present', sql`char_length(${table.timezone}) between 1 and 100`),
])
