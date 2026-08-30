/**
 * Middleware de navegação. Melhora a UX evitando telas que o servidor
 * recusaria; o controle de acesso real é o `requireSession` do servidor
 * (`docs/SECURITY.md` §4).
 */

const PUBLIC_ROUTES = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
])

/** Rotas acessíveis com sessão ainda não verificada. */
const PENDING_VERIFICATION_ROUTES = new Set(['/verify-email'])

export default defineNuxtRouteMiddleware(async (to) => {
  const { ensureLoaded, user } = useAuthSession()

  await ensureLoaded()

  const isPublic = PUBLIC_ROUTES.has(to.path)
  const isPendingRoute = PENDING_VERIFICATION_ROUTES.has(to.path)

  if (!user.value) {
    if (isPublic || isPendingRoute) {
      return
    }

    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }

  if (!user.value.emailVerified) {
    return isPendingRoute ? undefined : navigateTo('/verify-email')
  }

  if (isPublic || isPendingRoute) {
    return navigateTo('/dashboard')
  }
})
