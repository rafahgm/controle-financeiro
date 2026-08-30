/** DTO de preferências conforme `docs/openapi.yaml` (`Preferences`). */
export interface PreferencesDto {
  timezone: string
  locale: 'pt-BR'
  currencyCode: 'BRL'
  forecastMonths: number
  onboardingCompleted: boolean
  updatedAt: string
}
