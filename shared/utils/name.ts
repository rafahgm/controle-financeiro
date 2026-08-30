/**
 * Normalização de nomes usada para unicidade (`docs/DATA_MODEL.md` §1).
 * Função pura e segura no navegador: o formulário mostra o mesmo conflito que
 * o banco vai recusar.
 */

/** Remove espaços nas pontas e colapsa espaços internos. */
export function collapseSpaces(value: string): string {
  return value.trim().replaceAll(/\s+/g, ' ')
}

/**
 * Forma canônica para comparação: NFC, espaços colapsados e caixa baixa.
 * Não remove acento — "Saúde" e "Saude" são categorias diferentes.
 */
export function normalizeName(value: string): string {
  return collapseSpaces(value).normalize('NFC').toLowerCase()
}
