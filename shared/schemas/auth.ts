import { z } from 'zod'

/**
 * Schemas dos formulários de conta. Ficam em `shared/` porque o formulário e o
 * servidor precisam concordar nas mesmas regras; o hash e a sessão continuam
 * sendo responsabilidade exclusiva do Better Auth (D-005).
 */

/** Espelha `emailAndPassword.minPasswordLength` em `server/utils/auth.ts`. */
export const MIN_PASSWORD_LENGTH = 12
export const MAX_PASSWORD_LENGTH = 128

const email = z.email('Informe um e-mail válido.')

const password = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `A senha precisa de ao menos ${MIN_PASSWORD_LENGTH} caracteres.`)
  .max(MAX_PASSWORD_LENGTH, 'A senha é longa demais.')

export const signInSchema = z.object({
  email,
  password: z.string().min(1, 'Informe sua senha.'),
})

export const signUpSchema = z
  .object({
    name: z.string().trim().min(1, 'Informe seu nome.').max(80, 'Nome longo demais.'),
    email,
    password,
    passwordConfirmation: z.string(),
  })
  .refine(value => value.password === value.passwordConfirmation, {
    path: ['passwordConfirmation'],
    message: 'As senhas não coincidem.',
  })

export const requestPasswordResetSchema = z.object({ email })

export const resetPasswordSchema = z
  .object({
    password,
    passwordConfirmation: z.string(),
  })
  .refine(value => value.password === value.passwordConfirmation, {
    path: ['passwordConfirmation'],
    message: 'As senhas não coincidem.',
  })

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Informe a senha atual.'),
    password,
    passwordConfirmation: z.string(),
  })
  .refine(value => value.password === value.passwordConfirmation, {
    path: ['passwordConfirmation'],
    message: 'As senhas não coincidem.',
  })

export type SignInForm = z.infer<typeof signInSchema>
export type SignUpForm = z.infer<typeof signUpSchema>
export type RequestPasswordResetForm = z.infer<typeof requestPasswordResetSchema>
export type ResetPasswordForm = z.infer<typeof resetPasswordSchema>
export type ChangePasswordForm = z.infer<typeof changePasswordSchema>
