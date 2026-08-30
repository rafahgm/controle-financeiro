import { describe, expect, it } from 'vitest'
import { DEFAULT_TIMEZONE, isSupportedTimezone } from '~~/shared/utils/timezone'

describe('isSupportedTimezone', () => {
  it('aceita o padrão do MVP', () => {
    expect(isSupportedTimezone(DEFAULT_TIMEZONE)).toBe(true)
  })

  it('aceita outros fusos brasileiros', () => {
    expect(isSupportedTimezone('America/Manaus')).toBe(true)
    expect(isSupportedTimezone('America/Noronha')).toBe(true)
  })

  it('recusa valor inexistente ou vazio', () => {
    expect(isSupportedTimezone('Mars/Olympus')).toBe(false)
    expect(isSupportedTimezone('')).toBe(false)
    expect(isSupportedTimezone('   ')).toBe(false)
  })
})
