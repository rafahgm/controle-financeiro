import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  createVerifiedUser,
  passwordResetToken,
  signIn,
  signUp,
  TEST_PASSWORD,
  verificationToken,
  verifyEmail,
} from '~~/test/fixtures/auth'
import { createMigrationPool, prepareTestSchema, truncateAll } from '~~/test/fixtures/database'
import { closeDb } from '#server/db/client'
import { serverAuth } from '#server/modules/auth/instance'
import { clearOutbox, lastEmailFor } from '#server/services/email/outbox'

describe('fluxos de senha e sessão', () => {
  const pool = createMigrationPool()

  beforeAll(async () => {
    await prepareTestSchema()
  })

  beforeEach(async () => {
    await truncateAll(pool)
    clearOutbox()
  })

  afterAll(async () => {
    await pool.end()
    await closeDb()
  })

  it('envia verificação no cadastro sem serviço externo', async () => {
    await signUp('ana@exemplo.test')

    const message = lastEmailFor('ana@exemplo.test', 'verification')

    expect(message).toBeDefined()
    expect(message?.url).toContain('token=')
  })

  it('recusa login antes da verificação', async () => {
    await signUp('bruno@exemplo.test')

    const response = await serverAuth().api.signInEmail({
      body: { email: 'bruno@exemplo.test', password: TEST_PASSWORD },
      asResponse: true,
    })

    expect(response.ok).toBe(false)
  })

  it('libera login depois de verificar o e-mail', async () => {
    await signUp('carla@exemplo.test')
    await verifyEmail('carla@exemplo.test')

    const headers = await signIn('carla@exemplo.test')
    const session = await serverAuth().api.getSession({ headers })

    expect(session?.user.email).toBe('carla@exemplo.test')
    expect(session?.user.emailVerified).toBe(true)
  })

  it('não autentica de novo com um token de verificação já usado', async () => {
    await signUp('davi@exemplo.test')
    await verifyEmail('davi@exemplo.test')

    const replay = await serverAuth().api.verifyEmail({
      query: { token: verificationToken('davi@exemplo.test') },
    })

    expect(replay.user).toBeNull()
  })

  it('envia recuperação de senha e revoga sessões ao redefinir', async () => {
    const user = await createVerifiedUser('elena@exemplo.test')

    await serverAuth().api.requestPasswordReset({
      body: { email: user.email, redirectTo: '/reset-password' },
    })

    await serverAuth().api.resetPassword({
      body: {
        newPassword: 'outra-senha-de-teste-123',
        token: passwordResetToken(user.email),
      },
    })

    // A sessão anterior deixa de valer (`docs/SECURITY.md` §3).
    const session = await serverAuth().api.getSession({ headers: user.headers })

    expect(session).toBeNull()
  })

  it('não revela se o e-mail existe ao pedir recuperação', async () => {
    const response = await serverAuth().api.requestPasswordReset({
      body: { email: 'inexistente@exemplo.test', redirectTo: '/reset-password' },
      asResponse: true,
    })

    expect(response.status).toBe(200)
    expect(lastEmailFor('inexistente@exemplo.test')).toBeUndefined()
  })
})
