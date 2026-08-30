import type { FieldError } from './problem'

/**
 * Erros de domínio traduzidos para Problem Details no limite HTTP
 * (`docs/API.md` §3). Nenhuma mensagem revela recurso de outro titular.
 */
export class ProblemError extends Error {
  readonly status: number
  readonly code: string
  readonly title: string
  readonly detail: string
  readonly fieldErrors: FieldError[] | undefined

  constructor(init: {
    status: number
    code: string
    title: string
    detail: string
    errors?: FieldError[]
  }) {
    super(`${init.code}: ${init.title}`)
    this.name = 'ProblemError'
    this.status = init.status
    this.code = init.code
    this.title = init.title
    this.detail = init.detail
    this.fieldErrors = init.errors
  }
}

export function unauthorized(): ProblemError {
  return new ProblemError({
    status: 401,
    code: 'UNAUTHENTICATED',
    title: 'Sessão necessária',
    detail: 'Entre na sua conta para continuar.',
  })
}

export function emailNotVerified(): ProblemError {
  return new ProblemError({
    status: 403,
    code: 'EMAIL_NOT_VERIFIED',
    title: 'E-mail não verificado',
    detail: 'Confirme seu endereço de e-mail para acessar seus dados.',
  })
}

/** Resposta neutra: não confirma se o recurso existe para outro titular. */
export function notFound(): ProblemError {
  return new ProblemError({
    status: 404,
    code: 'NOT_FOUND',
    title: 'Recurso não encontrado',
    detail: 'O recurso não existe ou não está disponível para esta conta.',
  })
}

export function validationFailed(errors: FieldError[]): ProblemError {
  return new ProblemError({
    status: 422,
    code: 'VALIDATION_ERROR',
    title: 'Dados inválidos',
    detail: 'Revise os campos informados.',
    errors,
  })
}

export function badRequest(detail: string): ProblemError {
  return new ProblemError({
    status: 400,
    code: 'BAD_REQUEST',
    title: 'Requisição inválida',
    detail,
  })
}

export function conflict(detail: string): ProblemError {
  return new ProblemError({
    status: 409,
    code: 'CONFLICT',
    title: 'Conflito de estado',
    detail,
  })
}

export function tooManyRequests(): ProblemError {
  return new ProblemError({
    status: 429,
    code: 'RATE_LIMITED',
    title: 'Muitas requisições',
    detail: 'Aguarde alguns instantes e tente novamente.',
  })
}
