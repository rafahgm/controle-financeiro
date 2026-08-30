import type { SessionUser } from '~~/shared/types/session'

interface GetSessionResponse {
  user?: SessionUser | null
}

/**
 * Estado de sessão compartilhado entre SSR e cliente. A fonte é sempre o
 * servidor: nada é derivado de armazenamento do navegador.
 */
export function useAuthSession() {
  const user = useState<SessionUser | null>('auth:user', () => null)
  const loaded = useState<boolean>('auth:loaded', () => false)

  async function refresh(): Promise<SessionUser | null> {
    const headers = import.meta.server ? useRequestHeaders(['cookie']) : undefined

    try {
      const session = await $fetch<GetSessionResponse | null>('/api/auth/get-session', { headers })

      user.value = session?.user ?? null
    }
    catch {
      user.value = null
    }

    loaded.value = true

    return user.value
  }

  /** Carrega a sessão apenas uma vez por navegação. */
  async function ensureLoaded(): Promise<SessionUser | null> {
    if (loaded.value) {
      return user.value
    }

    return refresh()
  }

  function clear(): void {
    user.value = null
    loaded.value = true
  }

  return {
    user,
    loaded,
    refresh,
    ensureLoaded,
    clear,
    isAuthenticated: computed(() => user.value !== null),
    isVerified: computed(() => user.value?.emailVerified === true),
  }
}
