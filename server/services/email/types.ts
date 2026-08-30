/**
 * Contrato de e-mail transacional (`docs/SECURITY.md` §9). Nenhum template
 * carrega dado financeiro, e o endereço nunca chega a log ou métrica.
 */

export interface VerificationEmail {
  to: string
  name: string
  /** Link absoluto na origem canônica, com token de uso único. */
  url: string
}

export interface PasswordResetEmail {
  to: string
  name: string
  url: string
}

export interface EmailService {
  sendVerification: (input: VerificationEmail) => Promise<void>
  sendPasswordReset: (input: PasswordResetEmail) => Promise<void>
}

export type EmailKind = 'verification' | 'password-reset'

export class EmailDeliveryError extends Error {
  readonly kind: EmailKind

  constructor(kind: EmailKind) {
    super(`Falha ao enviar e-mail do tipo ${kind}.`)
    this.name = 'EmailDeliveryError'
    this.kind = kind
  }
}
