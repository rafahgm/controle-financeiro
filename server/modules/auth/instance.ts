import { randomUUID } from 'node:crypto'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db } from '#server/db/client'
import { revokeAllSessions } from '#server/modules/auth/account/service'
import { ensureUserOnboarding } from '#server/modules/auth/onboarding/service'
import { useEmailService } from '#server/services/email'
import { serverEnv } from '#server/utils/env'

/**
 * Instância única do Better Auth (D-005). A biblioteca é proprietária do schema
 * de sessão e do hash de senha; o app não implementa nada disso.
 *
 * O schema Drizzle usado pelo adaptador vem do próprio cliente
 * (`drizzle(pool, { schema })`), então as tabelas geradas em
 * `server/db/schema/auth.ts` são descobertas automaticamente.
 */

const MINUTE = 60
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

function socialProviders(env: ReturnType<typeof serverEnv>) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return {}
  }

  return {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      // Somente escopos de identidade (`docs/SECURITY.md` §3).
      scope: ['openid', 'email', 'profile'],
    },
  }
}

function buildAuth() {
  const env = serverEnv()
  const isProduction = env.NODE_ENV === 'production'

  return betterAuth({
    appName: 'Controle Financeiro',
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: [env.BETTER_AUTH_URL, env.NUXT_PUBLIC_APP_URL],

    database: drizzleAdapter(db(), { provider: 'pg' }),

    advanced: {
      database: {
        // IDs imprevisíveis gerados no servidor (`docs/DATA_MODEL.md` §1).
        generateId: () => randomUUID(),
      },
      useSecureCookies: isProduction,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
      },
    },

    session: {
      expiresIn: 30 * DAY,
      updateAge: DAY,
      // Exclusão de conta e troca de senha exigem sessão recente.
      freshAge: 15 * MINUTE,
    },

    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await useEmailService().sendPasswordReset({ to: user.email, name: user.name, url })
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      expiresIn: HOUR,
      sendVerificationEmail: async ({ user, url }) => {
        await useEmailService().sendVerification({ to: user.email, name: user.name, url })
      },
    },

    socialProviders: socialProviders(env),

    user: {
      deleteUser: {
        enabled: true,
        // Sessões saem antes do usuário; o restante dos dados de domínio cai
        // por cascade (`docs/DATA_MODEL.md` §9).
        beforeDelete: async (user) => {
          await revokeAllSessions(user.id)
        },
      },
    },

    databaseHooks: {
      user: {
        create: {
          // Preferências e categorias padrão nascem junto da conta (ONB-001).
          after: async (user) => {
            await ensureUserOnboarding(user.id)
          },
        },
      },
    },

    // O limite de `/api/auth/**` é aplicado em `server/api/auth/[...all].ts`,
    // que tem o evento H3 e consegue resolver o endereço de origem. O
    // limitador embutido recebe apenas um `Request` da web e cairia num balde
    // único compartilhado por todos os clientes.
    rateLimit: { enabled: false },
  })
}

let cached: ReturnType<typeof buildAuth> | undefined

export function serverAuth(): ReturnType<typeof buildAuth> {
  cached ??= buildAuth()
  return cached
}

/** Apenas para testes: descarta a memoização. */
export function resetServerAuth(): void {
  cached = undefined
}
