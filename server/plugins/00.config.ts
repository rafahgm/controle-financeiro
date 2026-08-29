import { serverEnv } from '#server/utils/env'
import { useLogger } from '#server/utils/logger'

/**
 * Valida a configuração antes de aceitar tráfego: um processo mal configurado
 * deve falhar no startup (`docs/OPERATIONS.md` §2).
 *
 * A configuração privada não passa por `runtimeConfig` porque em produção ele
 * é imutável e só aceita sobrescrita por variáveis com prefixo `NUXT_`, o que
 * conflitaria com os nomes documentados. Ver D-016 em `docs/DECISIONS.md`.
 */
export default defineNitroPlugin(() => {
  serverEnv()

  useLogger().info('app.started', { operation: 'startup' })
})
