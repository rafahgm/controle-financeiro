import type { EmailService } from './types'
import { serverEnv } from '#server/utils/env'
import { createConsoleEmailService } from './console'
import { createResendEmailService } from './resend'

export type { EmailService, PasswordResetEmail, VerificationEmail } from './types'

let cached: EmailService | undefined

/**
 * Seleciona o adaptador por `EMAIL_PROVIDER`. A validação de ambiente já
 * impede `console` em produção e exige `RESEND_API_KEY` quando o provedor é
 * `resend`, de modo que a seleção aqui não precisa repetir essas regras.
 */
export function useEmailService(): EmailService {
  if (!cached) {
    const env = serverEnv()

    cached = env.EMAIL_PROVIDER === 'resend'
      ? createResendEmailService({
          apiKey: env.RESEND_API_KEY ?? '',
          from: env.EMAIL_FROM ?? '',
        })
      : createConsoleEmailService(env.NODE_ENV)
  }

  return cached
}

/** Apenas para testes: descarta a memoização. */
export function resetEmailService(): void {
  cached = undefined
}
