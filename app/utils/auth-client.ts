import { createAuthClient } from 'better-auth/vue'

/**
 * Cliente oficial do Better Auth (`docs/SECURITY.md` §3). Só é usado para
 * mutações de conta; a leitura da sessão passa por `useAuthSession`, que
 * funciona também no SSR. O cookie é same-origin e nunca é copiado para
 * armazenamento do navegador.
 */
export const authClient = createAuthClient()
