import { describe, expect, it } from 'vitest'
import { updatePreferencesSchema } from '~~/shared/schemas/preferences'

describe('updatePreferencesSchema', () => {
  it('aceita atualização parcial', () => {
    expect(updatePreferencesSchema.safeParse({ forecastMonths: 6 }).success).toBe(true)
    expect(updatePreferencesSchema.safeParse({ timezone: 'America/Manaus' }).success).toBe(true)
  })

  it('recusa corpo vazio', () => {
    expect(updatePreferencesSchema.safeParse({}).success).toBe(false)
  })

  it('recusa propriedade desconhecida', () => {
    expect(updatePreferencesSchema.safeParse({ locale: 'en-US' }).success).toBe(false)
    expect(updatePreferencesSchema.safeParse({ currencyCode: 'USD' }).success).toBe(false)
  })

  it('recusa horizonte fora de 1 a 24 meses', () => {
    expect(updatePreferencesSchema.safeParse({ forecastMonths: 0 }).success).toBe(false)
    expect(updatePreferencesSchema.safeParse({ forecastMonths: 25 }).success).toBe(false)
    expect(updatePreferencesSchema.safeParse({ forecastMonths: 1.5 }).success).toBe(false)
  })

  it('recusa fuso horário inexistente', () => {
    expect(updatePreferencesSchema.safeParse({ timezone: 'Mars/Olympus' }).success).toBe(false)
  })
})
