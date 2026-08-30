import { beforeEach, describe, expect, it } from 'vitest'
import { consume, RATE_LIMITS, resetRateLimit, ruleForAuthPath } from '#server/utils/rate-limit'

const rule = { name: 'teste', windowMs: 60_000, max: 3 }

describe('consume', () => {
  beforeEach(() => {
    resetRateLimit()
  })

  it('permite até o limite da janela', () => {
    const now = 1_000

    expect(consume('ip-a', rule, now).allowed).toBe(true)
    expect(consume('ip-a', rule, now).allowed).toBe(true)
    expect(consume('ip-a', rule, now).allowed).toBe(true)
    expect(consume('ip-a', rule, now).allowed).toBe(false)
  })

  it('conta cada cliente separadamente', () => {
    const now = 1_000

    consume('ip-a', rule, now)
    consume('ip-a', rule, now)
    consume('ip-a', rule, now)

    expect(consume('ip-b', rule, now).allowed).toBe(true)
  })

  it('conta cada regra separadamente', () => {
    const now = 1_000
    const outra = { name: 'outra', windowMs: 60_000, max: 3 }

    consume('ip-a', rule, now)
    consume('ip-a', rule, now)
    consume('ip-a', rule, now)

    expect(consume('ip-a', outra, now).allowed).toBe(true)
  })

  it('libera quando a janela expira', () => {
    const start = 1_000

    consume('ip-a', rule, start)
    consume('ip-a', rule, start)
    consume('ip-a', rule, start)

    expect(consume('ip-a', rule, start).allowed).toBe(false)
    expect(consume('ip-a', rule, start + 60_001).allowed).toBe(true)
  })

  it('informa quantos segundos faltam para reabrir', () => {
    const decision = consume('ip-a', rule, 1_000)

    expect(decision.retryAfterSeconds).toBeGreaterThan(0)
    expect(decision.retryAfterSeconds).toBeLessThanOrEqual(60)
  })
})

describe('ruleForAuthPath', () => {
  it('usa limites curtos nos fluxos sensíveis', () => {
    expect(ruleForAuthPath('/api/auth/sign-in/email')).toBe(RATE_LIMITS.signIn)
    expect(ruleForAuthPath('/api/auth/sign-up/email')).toBe(RATE_LIMITS.signUp)
    expect(ruleForAuthPath('/api/auth/request-password-reset')).toBe(RATE_LIMITS.passwordReset)
    expect(ruleForAuthPath('/api/auth/send-verification-email')).toBe(RATE_LIMITS.emailVerification)
  })

  it('cai no limite padrão para os demais caminhos', () => {
    expect(ruleForAuthPath('/api/auth/get-session')).toBe(RATE_LIMITS.authDefault)
  })
})
