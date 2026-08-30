import type { z } from 'zod'
import type { FieldError } from './problem'
import { validationFailed } from './errors'

/**
 * Ponte entre os schemas Zod compartilhados e o Problem Details da API. A
 * mensagem de cada campo é devolvida ao cliente; o valor recebido não.
 */
export function parseOrThrow<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input)

  if (result.success) {
    return result.data
  }

  const errors: FieldError[] = result.error.issues.map(issue => ({
    path: issue.path.map(segment => String(segment)).join('.'),
    code: issue.code,
    message: issue.message,
  }))

  throw validationFailed(errors)
}
