import type { H3Event } from 'h3'
import { serverEnv } from '#server/utils/env'
import { tooManyRequests } from '#server/utils/errors'

/**
 * Limite de requisições em processo (`docs/SECURITY.md` §8).
 *
 * É complementar ao limite do proxy/plataforma, não substituto: como cada
 * réplica tem o próprio mapa, os números aqui são folgados para uso normal e
 * finitos para conter abuso.
 *
 * O limitador embutido do Better Auth fica desligado porque o handler recebe um
 * `Request` da web sem endereço de origem, o que o faria cair num balde único
 * compartilhado por todos os clientes. Aqui temos o evento H3 e resolvemos o IP
 * corretamente.
 */

export interface RateLimitRule {
  name: string
  windowMs: number
  max: number
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE

export const RATE_LIMITS = {
  domainApi: { name: 'domain-api', windowMs: MINUTE, max: 300 },
  authDefault: { name: 'auth', windowMs: MINUTE, max: 100 },
  signIn: { name: 'auth-sign-in', windowMs: MINUTE, max: 10 },
  signUp: { name: 'auth-sign-up', windowMs: HOUR, max: 10 },
  passwordReset: { name: 'auth-password-reset', windowMs: HOUR, max: 5 },
  emailVerification: { name: 'auth-email-verification', windowMs: HOUR, max: 5 },
} as const satisfies Record<string, RateLimitRule>

const MAX_BUCKETS = 10_000

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

export interface RateLimitDecision {
  allowed: boolean
  retryAfterSeconds: number
}

/**
 * Contabiliza uma requisição na janela. Exposto para teste: o comportamento do
 * balde não deveria exigir um servidor de pé para ser verificado.
 */
export function consume(key: string, rule: RateLimitRule, now: number): RateLimitDecision {
  const bucketKey = `${rule.name}:${key}`
  const existing = buckets.get(bucketKey)
  const bucket = existing && existing.resetAt > now
    ? existing
    : { count: 0, resetAt: now + rule.windowMs }

  if (!existing || existing.resetAt <= now) {
    // Evita crescimento indefinido do mapa em processo longo.
    if (buckets.size >= MAX_BUCKETS) {
      buckets.clear()
    }

    buckets.set(bucketKey, bucket)
  }

  bucket.count += 1

  return {
    allowed: bucket.count <= rule.max,
    retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
  }
}

/** Apenas para testes: zera as janelas acumuladas. */
export function resetRateLimit(): void {
  buckets.clear()
}

/** Regra aplicável a um caminho do Better Auth. */
export function ruleForAuthPath(path: string): RateLimitRule {
  if (path.includes('/sign-in')) {
    return RATE_LIMITS.signIn
  }

  if (path.includes('/sign-up')) {
    return RATE_LIMITS.signUp
  }

  if (path.includes('password-reset') || path.includes('forget-password') || path.includes('reset-password')) {
    return RATE_LIMITS.passwordReset
  }

  if (path.includes('verification') || path.includes('verify-email')) {
    return RATE_LIMITS.emailVerification
  }

  return RATE_LIMITS.authDefault
}

function clientKey(event: H3Event): string {
  const env = serverEnv()

  // `x-forwarded-for` só é confiável quando o ambiente declara ter um proxy na
  // frente; do contrário qualquer cliente escolheria o próprio balde.
  return getRequestIP(event, { xForwardedFor: env.TRUST_PROXY_HEADERS }) ?? 'unknown'
}

export function enforceRateLimit(event: H3Event, rule: RateLimitRule = RATE_LIMITS.domainApi): void {
  if (serverEnv().NODE_ENV !== 'production') {
    return
  }

  const decision = consume(clientKey(event), rule, Date.now())

  if (decision.allowed) {
    return
  }

  setResponseHeader(event, 'retry-after', decision.retryAfterSeconds)

  throw tooManyRequests()
}
