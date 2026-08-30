/** Recorte da sessão que a interface consome. */
export interface SessionUser {
  id: string
  name: string
  email: string
  emailVerified: boolean
  image: string | null
}
