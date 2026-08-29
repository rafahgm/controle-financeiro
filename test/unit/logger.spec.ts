import type { LogEntry } from '#server/utils/logger'
import { describe, expect, it } from 'vitest'
import { createLogger, pickLogFields } from '#server/utils/logger'

function collect(level: 'debug' | 'info' | 'warn' | 'error' = 'debug') {
  const entries: LogEntry[] = []

  const logger = createLogger({
    level,
    environment: 'test',
    appVersion: 'test-version',
    now: () => new Date('2026-08-26T14:30:00Z'),
    write: entry => entries.push(entry),
  })

  return { entries, logger }
}

describe('pickLogFields', () => {
  it('mantém somente os campos da allowlist', () => {
    const picked = pickLogFields({
      requestId: 'req-1',
      statusCode: 200,
      description: 'Aluguel de agosto',
      amountMinor: 500_000,
      cookie: 'session=abc',
      authorization: 'Bearer token',
    })

    expect(picked).toEqual({ requestId: 'req-1', statusCode: 200 })
  })

  it('descarta valores que não são string nem número', () => {
    const picked = pickLogFields({ requestId: { id: 'req-1' }, method: ['GET'], durationMs: null })

    expect(picked).toEqual({})
  })
})

describe('createLogger', () => {
  it('emite entrada estruturada com metadados fixos', () => {
    const { entries, logger } = collect()

    logger.info('http.request', { requestId: 'req-1', method: 'GET', statusCode: 200 })

    expect(entries).toEqual([
      {
        timestamp: '2026-08-26T14:30:00.000Z',
        level: 'info',
        environment: 'test',
        appVersion: 'test-version',
        message: 'http.request',
        requestId: 'req-1',
        method: 'GET',
        statusCode: 200,
      },
    ])
  })

  it('não emite abaixo do nível configurado', () => {
    const { entries, logger } = collect('warn')

    logger.debug('ignorado')
    logger.info('ignorado')
    logger.warn('registrado')
    logger.error('registrado')

    expect(entries.map(entry => entry.level)).toEqual(['warn', 'error'])
  })

  it('não deixa campo sensível chegar ao log mesmo quando informado', () => {
    const { entries, logger } = collect()

    logger.error('http.error', {
      requestId: 'req-2',
      // @ts-expect-error campo proibido pela allowlist
      description: 'Salário',
    })

    expect(JSON.stringify(entries)).not.toContain('Salário')
  })
})
