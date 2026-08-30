import { serverAuth } from '#server/modules/auth/instance'
import { lastEmailFor } from '#server/services/email/outbox'

/**
 * Cria contas reais pelo próprio Better Auth, capturando o link de verificação
 * no inbox em memória. Nenhum serviço de e-mail externo participa
 * (`ROADMAP.md`, gate do M2).
 */

export const TEST_PASSWORD = 'senha-de-teste-123'

export interface TestUser {
  id: string
  email: string
  password: string
  /** Cabeçalhos com o cookie de sessão, prontos para `getSession`. */
  headers: Headers
}

/** O link de verificação leva o token na query string. */
export function verificationToken(email: string): string {
  const token = new URL(verificationLink(email)).searchParams.get('token')

  if (!token) {
    throw new Error('O link de verificação não contém token.')
  }

  return token
}

/** O link de redefinição leva o token no último segmento do caminho. */
export function passwordResetToken(email: string): string {
  const token = new URL(passwordResetLink(email)).pathname.split('/').at(-1)

  if (!token) {
    throw new Error('O link de redefinição não contém token.')
  }

  return token
}

function cookieHeaders(response: Response): Headers {
  const cookies = response.headers.getSetCookie()
  const headers = new Headers()

  headers.set('cookie', cookies.map(cookie => cookie.split(';')[0]).join('; '))

  return headers
}

export async function signUp(email: string, name = 'Pessoa de Teste'): Promise<void> {
  await serverAuth().api.signUpEmail({
    body: { name, email, password: TEST_PASSWORD },
    asResponse: true,
  })
}

export function verificationLink(email: string): string {
  const message = lastEmailFor(email, 'verification')

  if (!message) {
    throw new Error(`Nenhum e-mail de verificação para ${email}.`)
  }

  return message.url
}

export function passwordResetLink(email: string): string {
  const message = lastEmailFor(email, 'password-reset')

  if (!message) {
    throw new Error(`Nenhum e-mail de redefinição para ${email}.`)
  }

  return message.url
}

export async function verifyEmail(email: string): Promise<void> {
  await serverAuth().api.verifyEmail({ query: { token: verificationToken(email) } })
}

export async function signIn(email: string): Promise<Headers> {
  const response = await serverAuth().api.signInEmail({
    body: { email, password: TEST_PASSWORD },
    asResponse: true,
  })

  if (!response.ok) {
    throw new Error(`Falha ao autenticar ${email}: ${response.status}`)
  }

  return cookieHeaders(response)
}

/** Conta verificada e autenticada, pronta para exercitar rotas de domínio. */
export async function createVerifiedUser(email: string): Promise<TestUser> {
  await signUp(email)
  await verifyEmail(email)

  const headers = await signIn(email)
  const session = await serverAuth().api.getSession({ headers })

  if (!session) {
    throw new Error(`Sessão não criada para ${email}.`)
  }

  return { id: session.user.id, email, password: TEST_PASSWORD, headers }
}
