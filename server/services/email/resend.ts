import type { EmailKind, EmailService } from './types'
import { Resend } from 'resend'
import { useLogger } from '#server/utils/logger'
import { renderEmail } from './templates'
import { EmailDeliveryError } from './types'

/**
 * Primeiro adaptador produtivo (D-013). Falha de envio é observável, mas o
 * detalhe do provedor nunca chega ao usuário nem ao log.
 */
export function createResendEmailService(options: { apiKey: string, from: string }): EmailService {
  const client = new Resend(options.apiKey)

  async function deliver(kind: EmailKind, to: string, name: string, url: string): Promise<void> {
    const rendered = renderEmail(kind, { name, url })

    const result = await client.emails.send({
      from: options.from,
      to,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
    })

    if (result.error) {
      useLogger().error('email.failed', { operation: `email.${kind}`, errorCode: 'EMAIL_DELIVERY_FAILED' })
      throw new EmailDeliveryError(kind)
    }

    useLogger().info('email.sent', { operation: `email.${kind}` })
  }

  return {
    sendVerification: ({ to, name, url }) => deliver('verification', to, name, url),
    sendPasswordReset: ({ to, name, url }) => deliver('password-reset', to, name, url),
  }
}
