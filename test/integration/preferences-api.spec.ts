import { $fetch as $fetchRaw, fetch as fetchApp, setup } from '@nuxt/test-utils/e2e'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createVerifiedUser, signUp, TEST_PASSWORD } from '~~/test/fixtures/auth'
import { createMigrationPool, prepareTestSchema, testDatabaseUrl, truncateAll } from '~~/test/fixtures/database'
import { closeDb } from '#server/db/client'
import { clearOutbox } from '#server/services/email/outbox'

/**
 * Contrato HTTP de `/api/v1/me/preferences` com dois titulares reais
 * (`ROADMAP.md`, gate do M2: isolamento provado na API).
 */

const PORT = 31_003
const ORIGIN = `http://localhost:${PORT}`

const pool = createMigrationPool()

await prepareTestSchema()
await truncateAll(pool)
clearOutbox()

const alice = await createVerifiedUser('api-alice@exemplo.test')
const bob = await createVerifiedUser('api-bob@exemplo.test')

await signUp('api-sem-verificar@exemplo.test')

await setup({
  server: true,
  port: PORT,
  setupTimeout: 240_000,
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'error',
    DATABASE_URL: testDatabaseUrl(),
    DATABASE_POOL_MAX: '4',
    BETTER_AUTH_SECRET: 'integration-test-secret-with-enough-length',
    BETTER_AUTH_URL: ORIGIN,
    NUXT_PUBLIC_APP_URL: ORIGIN,
    EMAIL_PROVIDER: 'console',
    EMAIL_FROM: 'nao-responda@teste.local',
  },
})

async function signInOverHttp(email: string): Promise<string> {
  const response = await fetchApp('/api/auth/sign-in/email', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: TEST_PASSWORD }),
  })

  if (!response.ok) {
    throw new Error(`Login HTTP falhou para ${email}: ${response.status}`)
  }

  return response.headers
    .getSetCookie()
    .map(cookie => cookie.split(';')[0])
    .join('; ')
}

describe('gET/PATCH /api/v1/me/preferences', () => {
  let aliceCookie: string
  let bobCookie: string

  beforeAll(async () => {
    aliceCookie = await signInOverHttp(alice.email)
    bobCookie = await signInOverHttp(bob.email)
  })

  afterAll(async () => {
    await pool.end()
    await closeDb()
  })

  it('recusa requisição sem sessão com Problem Details', async () => {
    const response = await fetchApp('/api/v1/me/preferences')
    const problem = await response.json()

    expect(response.status).toBe(401)
    expect(response.headers.get('content-type')).toContain('application/problem+json')
    expect(problem).toMatchObject({ status: 401, code: 'UNAUTHENTICATED' })
    expect(problem.requestId).toBeTruthy()
  })

  it('recusa conta sem e-mail verificado', async () => {
    const response = await fetchApp('/api/auth/sign-in/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'api-sem-verificar@exemplo.test', password: TEST_PASSWORD }),
    })

    // O próprio login já é barrado enquanto o e-mail não for confirmado.
    expect(response.ok).toBe(false)
  })

  it('devolve as preferências do titular autenticado', async () => {
    const response = await fetchApp('/api/v1/me/preferences', {
      headers: { cookie: aliceCookie },
    })
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(body.data).toMatchObject({
      timezone: 'America/Sao_Paulo',
      locale: 'pt-BR',
      currencyCode: 'BRL',
      forecastMonths: 12,
      onboardingCompleted: false,
    })
  })

  it('não deixa a alteração de um titular vazar para o outro', async () => {
    const updated = await $fetchRaw<{ data: { timezone: string } }>('/api/v1/me/preferences', {
      method: 'PATCH',
      headers: { 'cookie': aliceCookie, 'content-type': 'application/json' },
      body: { timezone: 'America/Manaus', forecastMonths: 6 },
    })

    expect(updated.data.timezone).toBe('America/Manaus')

    const others = await $fetchRaw<{ data: { timezone: string, forecastMonths: number } }>(
      '/api/v1/me/preferences',
      { headers: { cookie: bobCookie } },
    )

    expect(others.data.timezone).toBe('America/Sao_Paulo')
    expect(others.data.forecastMonths).toBe(12)
  })

  it('rejeita propriedade desconhecida com 422', async () => {
    const response = await fetchApp('/api/v1/me/preferences', {
      method: 'PATCH',
      headers: { 'cookie': aliceCookie, 'content-type': 'application/json' },
      body: JSON.stringify({ locale: 'en-US' }),
    })
    const problem = await response.json()

    expect(response.status).toBe(422)
    expect(problem.code).toBe('VALIDATION_ERROR')
    expect(problem.errors?.length).toBeGreaterThan(0)
  })

  it('rejeita timezone inexistente', async () => {
    const response = await fetchApp('/api/v1/me/preferences', {
      method: 'PATCH',
      headers: { 'cookie': aliceCookie, 'content-type': 'application/json' },
      body: JSON.stringify({ timezone: 'Mars/Olympus' }),
    })

    expect(response.status).toBe(422)
  })
})
