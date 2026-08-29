import { describe, expect, it } from 'vitest'
import { parseServerEnv, ServerEnvError } from '#server/utils/env'

const validEnv = {
  NODE_ENV: 'development',
  DATABASE_URL: 'postgres://user:secret@localhost:5432/controle_financeiro',
}

describe('parseServerEnv', () => {
  it('aplica defaults documentados', () => {
    const env = parseServerEnv({ ...validEnv })

    expect(env.LOG_LEVEL).toBe('info')
    expect(env.APP_VERSION).toBe('dev')
    expect(env.DATABASE_POOL_MAX).toBe(10)
    expect(env.DATABASE_SSL_MODE).toBe('disable')
    expect(env.EMAIL_PROVIDER).toBe('console')
  })

  it('trata string vazia como ausente', () => {
    const env = parseServerEnv({ ...validEnv, MIGRATION_DATABASE_URL: '', LOG_LEVEL: '' })

    expect(env.MIGRATION_DATABASE_URL).toBeUndefined()
    expect(env.LOG_LEVEL).toBe('info')
  })

  it('rejeita DATABASE_URL ausente', () => {
    expect(() => parseServerEnv({ NODE_ENV: 'development' })).toThrow(ServerEnvError)
  })

  it('rejeita DATABASE_URL que não é PostgreSQL', () => {
    expect(() => parseServerEnv({ ...validEnv, DATABASE_URL: 'mysql://localhost/app' }))
      .toThrow(ServerEnvError)
  })

  it('não repete o valor de variável sensível na mensagem de erro', () => {
    try {
      parseServerEnv({ ...validEnv, DATABASE_URL: 'mysql://user:supersecret@localhost/app' })
      expect.unreachable('deveria ter lançado')
    }
    catch (error) {
      expect(error).toBeInstanceOf(ServerEnvError)
      expect((error as ServerEnvError).message).not.toContain('supersecret')
      expect((error as ServerEnvError).variables).toContain('DATABASE_URL')
    }
  })

  it('exige RESEND_API_KEY quando o provedor é resend', () => {
    expect(() => parseServerEnv({ ...validEnv, EMAIL_PROVIDER: 'resend' })).toThrow(ServerEnvError)
    expect(parseServerEnv({ ...validEnv, EMAIL_PROVIDER: 'resend', RESEND_API_KEY: 'chave' }))
      .toMatchObject({ EMAIL_PROVIDER: 'resend' })
  })

  it('recusa URL pública com barra final', () => {
    expect(() => parseServerEnv({ ...validEnv, NUXT_PUBLIC_APP_URL: 'https://app.example.com/' }))
      .toThrow(ServerEnvError)
  })

  describe('produção', () => {
    const productionEnv = {
      NODE_ENV: 'production',
      DATABASE_URL: 'postgres://user:secret@db:5432/controle_financeiro',
      DATABASE_SSL_MODE: 'require',
      NUXT_PUBLIC_APP_URL: 'https://app.example.com',
      EMAIL_PROVIDER: 'resend',
      RESEND_API_KEY: 'chave',
    }

    it('aceita configuração completa', () => {
      expect(parseServerEnv({ ...productionEnv })).toMatchObject({ NODE_ENV: 'production' })
    })

    it('recusa provedor de e-mail console', () => {
      expect(() => parseServerEnv({ ...productionEnv, EMAIL_PROVIDER: 'console' }))
        .toThrow(/EMAIL_PROVIDER/)
    })

    it('recusa origem pública sem HTTPS', () => {
      expect(() => parseServerEnv({ ...productionEnv, NUXT_PUBLIC_APP_URL: 'http://app.example.com' }))
        .toThrow(/NUXT_PUBLIC_APP_URL/)
    })

    it('recusa banco sem TLS', () => {
      expect(() => parseServerEnv({ ...productionEnv, DATABASE_SSL_MODE: 'disable' }))
        .toThrow(/DATABASE_SSL_MODE/)
    })

    it('recusa segredo de sessão curto', () => {
      expect(() => parseServerEnv({ ...productionEnv, BETTER_AUTH_SECRET: 'curto' }))
        .toThrow(/BETTER_AUTH_SECRET/)
    })
  })
})
