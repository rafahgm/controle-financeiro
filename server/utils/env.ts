import process from 'node:process'
import { z } from 'zod'

/**
 * Validação da configuração de ambiente descrita em `.env.example` e
 * `docs/OPERATIONS.md`. As variáveis de autenticação e e-mail já são aceitas,
 * mas só se tornam obrigatórias quando o M2 do `ROADMAP.md` for implementado.
 */

const LOG_LEVELS = ['debug', 'info', 'warn', 'error'] as const
const SSL_MODES = ['disable', 'require', 'verify-full'] as const
const EMAIL_PROVIDERS = ['console', 'resend'] as const
const NODE_ENVS = ['development', 'test', 'production'] as const

/** Variáveis cujo valor pode aparecer em mensagem de erro sem risco. */
const NON_SENSITIVE_VARIABLES = new Set([
  'NODE_ENV',
  'LOG_LEVEL',
  'APP_VERSION',
  'NUXT_PUBLIC_APP_URL',
  'DATABASE_POOL_MAX',
  'DATABASE_SSL_MODE',
  'EMAIL_PROVIDER',
  'EMAIL_FROM',
  'BETTER_AUTH_URL',
])

function emptyToUndefined(value: unknown): unknown {
  return typeof value === 'string' && value.trim() === '' ? undefined : value
}

const postgresUrl = z
  .string()
  .min(1)
  .refine(value => /^postgres(?:ql)?:\/\//.test(value), 'deve ser uma URL PostgreSQL')

const optionalPostgresUrl = z.preprocess(emptyToUndefined, postgresUrl.optional())
const optionalSecret = z.preprocess(emptyToUndefined, z.string().min(1).optional())
const optionalUrl = z.preprocess(
  emptyToUndefined,
  z
    .url('deve ser uma URL absoluta')
    .refine(value => !value.endsWith('/'), 'não pode terminar com barra')
    .optional(),
)

const serverEnvSchema = z
  .object({
    NODE_ENV: z.preprocess(emptyToUndefined, z.enum(NODE_ENVS).default('development')),
    LOG_LEVEL: z.preprocess(emptyToUndefined, z.enum(LOG_LEVELS).default('info')),
    APP_VERSION: z.preprocess(emptyToUndefined, z.string().min(1).default('dev')),
    NUXT_PUBLIC_APP_URL: z.preprocess(
      emptyToUndefined,
      z
        .url('deve ser uma URL absoluta')
        .refine(value => !value.endsWith('/'), 'não pode terminar com barra')
        .default('http://localhost:3000'),
    ),

    DATABASE_URL: postgresUrl,
    MIGRATION_DATABASE_URL: optionalPostgresUrl,
    TEST_DATABASE_URL: optionalPostgresUrl,
    DATABASE_POOL_MAX: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(1).max(100).default(10),
    ),
    DATABASE_SSL_MODE: z.preprocess(emptyToUndefined, z.enum(SSL_MODES).default('disable')),

    BETTER_AUTH_SECRET: optionalSecret,
    BETTER_AUTH_URL: optionalUrl,
    GOOGLE_CLIENT_ID: optionalSecret,
    GOOGLE_CLIENT_SECRET: optionalSecret,

    EMAIL_PROVIDER: z.preprocess(emptyToUndefined, z.enum(EMAIL_PROVIDERS).default('console')),
    EMAIL_FROM: optionalSecret,
    RESEND_API_KEY: optionalSecret,

    SENTRY_DSN: optionalSecret,
  })
  .superRefine((env, ctx) => {
    function reject(path: string, message: string): void {
      ctx.addIssue({ code: 'custom', path: [path], message })
    }

    if (env.EMAIL_PROVIDER === 'resend' && !env.RESEND_API_KEY) {
      reject('RESEND_API_KEY', 'é obrigatória quando EMAIL_PROVIDER=resend')
    }

    if (env.NODE_ENV !== 'production') {
      return
    }

    if (env.EMAIL_PROVIDER === 'console') {
      reject('EMAIL_PROVIDER', 'não pode ser `console` em produção')
    }

    if (!env.NUXT_PUBLIC_APP_URL.startsWith('https://')) {
      reject('NUXT_PUBLIC_APP_URL', 'deve usar HTTPS em produção')
    }

    if (env.DATABASE_SSL_MODE === 'disable') {
      reject('DATABASE_SSL_MODE', 'produção exige TLS no banco')
    }

    if (env.BETTER_AUTH_URL && !env.BETTER_AUTH_URL.startsWith('https://')) {
      reject('BETTER_AUTH_URL', 'deve usar HTTPS em produção')
    }

    if (env.BETTER_AUTH_SECRET && env.BETTER_AUTH_SECRET.length < 32) {
      reject('BETTER_AUTH_SECRET', 'precisa de pelo menos 32 caracteres')
    }
  })

export type ServerEnv = z.infer<typeof serverEnvSchema>

export class ServerEnvError extends Error {
  readonly variables: string[]

  constructor(variables: string[], detail: string) {
    super(`Configuração de ambiente inválida: ${detail}. Consulte .env.example.`)
    this.name = 'ServerEnvError'
    this.variables = variables
  }
}

/**
 * Valida uma fonte arbitrária de variáveis. Mensagens nunca repetem o valor de
 * uma variável sensível, apenas o nome e o motivo da rejeição.
 */
export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source)

  if (result.success) {
    return result.data
  }

  const variables: string[] = []
  const details: string[] = []

  for (const issue of result.error.issues) {
    const name = issue.path.join('.') || '(raiz)'

    if (!variables.includes(name)) {
      variables.push(name)
    }

    details.push(
      NON_SENSITIVE_VARIABLES.has(name) ? `${name} ${issue.message}` : `${name} é inválida`,
    )
  }

  throw new ServerEnvError(variables, details.join('; '))
}

let cached: ServerEnv | undefined

/** Configuração validada do processo. Memoizada após o primeiro acesso. */
export function serverEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env)
  return cached
}

/** Apenas para testes: descarta a memoização. */
export function resetServerEnv(): void {
  cached = undefined
}
