/**
 * Validação de timezone IANA (`docs/SECURITY.md` §5). Usa o próprio runtime em
 * vez de uma lista mantida à mão, e funciona igual no cliente e no servidor.
 */

export const DEFAULT_TIMEZONE = 'America/Sao_Paulo'

export function isSupportedTimezone(value: string): boolean {
  if (value.trim() === '') {
    return false
  }

  try {
    new Intl.DateTimeFormat('pt-BR', { timeZone: value }).format()
    return true
  }
  catch {
    return false
  }
}
