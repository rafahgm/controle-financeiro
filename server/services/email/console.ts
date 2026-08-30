import type { EmailService } from './types'
import process from 'node:process'
import { useLogger } from '#server/utils/logger'
import { recordEmail } from './outbox'

/**
 * Adaptador local. Guarda a mensagem no inbox em memória e registra apenas o
 * tipo do envio. A URL com token só é impressa em `development`, para que um
 * log de CI nunca contenha token (`docs/SECURITY.md` §9).
 */
export function createConsoleEmailService(environment: string): EmailService {
  function deliver(kind: 'verification' | 'password-reset', to: string, url: string): void {
    recordEmail({ kind, to, url, sentAt: new Date() })

    useLogger().info('email.sent', { operation: `email.${kind}` })

    if (environment === 'development') {
      process.stdout.write(`\n[email:${kind}] ${url}\n\n`)
    }
  }

  return {
    sendVerification: async ({ to, url }) => {
      deliver('verification', to, url)
    },
    sendPasswordReset: async ({ to, url }) => {
      deliver('password-reset', to, url)
    },
  }
}
