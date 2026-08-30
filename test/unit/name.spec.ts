import { describe, expect, it } from 'vitest'
import { collapseSpaces, normalizeName } from '~~/shared/utils/name'

describe('normalizeName', () => {
  it('remove espaços das pontas e colapsa os internos', () => {
    expect(collapseSpaces('  Conta   de   luz ')).toBe('Conta de luz')
  })

  it('iguala apenas diferenças de caixa e espaço', () => {
    expect(normalizeName(' Salário  ')).toBe(normalizeName('salário'))
    expect(normalizeName('SALÁRIO')).toBe('salário')
  })

  it('mantém acento como diferença significativa', () => {
    expect(normalizeName('Saúde')).not.toBe(normalizeName('Saude'))
  })

  it('normaliza formas Unicode equivalentes', () => {
    // "Saúde" com U+00FA e com "u" + acento combinante.
    expect(normalizeName('Saúde')).toBe(normalizeName('Saúde'))
  })
})
