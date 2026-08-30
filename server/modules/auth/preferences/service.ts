import type { UpdatePreferencesCommand } from '~~/shared/schemas/preferences'
import type { PreferencesDto } from '~~/shared/types/preferences'
import type { Actor } from '#server/modules/auth/session'
import type { PreferencesRow } from './repository'
import { withUserDb } from '#server/db/context'
import { ensureUserOnboarding } from '#server/modules/auth/onboarding/service'
import { notFound } from '#server/utils/errors'
import { findPreferences, updatePreferencesRow } from './repository'

function toDto(row: PreferencesRow): PreferencesDto {
  return {
    timezone: row.timezone,
    locale: 'pt-BR',
    currencyCode: 'BRL',
    forecastMonths: row.forecastMonths,
    onboardingCompleted: row.onboardingCompletedAt !== null,
    updatedAt: row.updatedAt.toISOString(),
  }
}

/**
 * Lê as preferências do titular. Se a conta ainda não passou pelo onboarding
 * (por exemplo, criada antes deste milestone), executa-o de forma idempotente
 * antes de responder.
 */
export async function getPreferences(actor: Actor): Promise<PreferencesDto> {
  const existing = await withUserDb(actor.userId, tx => findPreferences(tx, actor.userId))

  if (existing) {
    return toDto(existing)
  }

  await ensureUserOnboarding(actor.userId)

  const created = await withUserDb(actor.userId, tx => findPreferences(tx, actor.userId))

  if (!created) {
    throw notFound()
  }

  return toDto(created)
}

/**
 * Atualiza timezone, horizonte de previsão e a marca de onboarding. Locale e
 * moeda são fixos no MVP (PREF-002) e nem chegam ao comando.
 */
export async function updatePreferences(
  actor: Actor,
  command: UpdatePreferencesCommand,
): Promise<PreferencesDto> {
  await ensureUserOnboarding(actor.userId)

  const row = await withUserDb(actor.userId, tx => updatePreferencesRow(tx, actor.userId, {
    ...(command.timezone === undefined ? {} : { timezone: command.timezone }),
    ...(command.forecastMonths === undefined ? {} : { forecastMonths: command.forecastMonths }),
    ...(command.onboardingCompleted === undefined
      ? {}
      : { onboardingCompletedAt: command.onboardingCompleted ? new Date() : null }),
  }))

  if (!row) {
    throw notFound()
  }

  return toDto(row)
}
