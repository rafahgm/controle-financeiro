import type { UserDb } from '#server/db/context'
import { eq } from 'drizzle-orm'
import { userPreferences } from '#server/db/schema'

/**
 * Única camada que fala Drizzle para preferências. O filtro por titular é
 * explícito mesmo com RLS ativo (`docs/SECURITY.md` §4).
 */

export interface PreferencesRow {
  userId: string
  timezone: string
  locale: string
  currencyCode: string
  forecastMonths: number
  onboardingCompletedAt: Date | null
  updatedAt: Date
}

export async function findPreferences(
  tx: UserDb,
  ownerId: string,
): Promise<PreferencesRow | undefined> {
  const [row] = await tx
    .select({
      userId: userPreferences.userId,
      timezone: userPreferences.timezone,
      locale: userPreferences.locale,
      currencyCode: userPreferences.currencyCode,
      forecastMonths: userPreferences.forecastMonths,
      onboardingCompletedAt: userPreferences.onboardingCompletedAt,
      updatedAt: userPreferences.updatedAt,
    })
    .from(userPreferences)
    .where(eq(userPreferences.userId, ownerId))
    .limit(1)

  return row
}

export interface PreferencesPatch {
  timezone?: string
  forecastMonths?: number
  onboardingCompletedAt?: Date | null
}

export async function updatePreferencesRow(
  tx: UserDb,
  ownerId: string,
  patch: PreferencesPatch,
): Promise<PreferencesRow | undefined> {
  const [row] = await tx
    .update(userPreferences)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(userPreferences.userId, ownerId))
    .returning({
      userId: userPreferences.userId,
      timezone: userPreferences.timezone,
      locale: userPreferences.locale,
      currencyCode: userPreferences.currencyCode,
      forecastMonths: userPreferences.forecastMonths,
      onboardingCompletedAt: userPreferences.onboardingCompletedAt,
      updatedAt: userPreferences.updatedAt,
    })

  return row
}
