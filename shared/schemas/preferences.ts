import { z } from 'zod'
import { isSupportedTimezone } from '../utils/timezone'

/**
 * Contrato de `PATCH /api/v1/me/preferences` (`docs/openapi.yaml`). Estrito:
 * propriedade desconhecida é rejeitada, e locale/moeda não são editáveis no MVP.
 */
export const updatePreferencesSchema = z
  .strictObject({
    timezone: z
      .string()
      .min(1)
      .max(100)
      .refine(isSupportedTimezone, 'informe um fuso horário IANA válido'),
    forecastMonths: z.int().min(1).max(24),
    onboardingCompleted: z.boolean(),
  })
  .partial()
  .refine(value => Object.keys(value).length > 0, 'informe ao menos um campo')

export type UpdatePreferencesCommand = z.infer<typeof updatePreferencesSchema>
