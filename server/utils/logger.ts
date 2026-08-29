import process from 'node:process'
import { serverEnv } from '#server/utils/env'

/**
 * Logging estruturado com allowlist. Nenhum campo fora de `LOG_FIELDS` é
 * serializado, o que impede que descrição, valor, token ou cookie cheguem ao
 * log mesmo por engano. Regras completas em `docs/SECURITY.md`.
 */

export const LOG_LEVELS = ['debug', 'info', 'warn', 'error'] as const
export type LogLevel = (typeof LOG_LEVELS)[number]

const LEVEL_WEIGHT: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
}

export const LOG_FIELDS = [
  'requestId',
  'routeTemplate',
  'method',
  'statusCode',
  'durationMs',
  'errorCode',
  'operation',
  'userHash',
  'count',
] as const

export type LogField = (typeof LOG_FIELDS)[number]
export type LogFields = Partial<Record<LogField, string | number>>

export interface LogEntry extends LogFields {
  timestamp: string
  level: LogLevel
  environment: string
  appVersion: string
  message: string
}

export interface Logger {
  debug: (message: string, fields?: LogFields) => void
  info: (message: string, fields?: LogFields) => void
  warn: (message: string, fields?: LogFields) => void
  error: (message: string, fields?: LogFields) => void
}

export interface LoggerOptions {
  level: LogLevel
  environment: string
  appVersion: string
  now?: () => Date
  write?: (entry: LogEntry) => void
}

/** Mantém somente os campos da allowlist, descartando qualquer outro. */
export function pickLogFields(fields: Readonly<Record<string, unknown>>): LogFields {
  const picked: LogFields = {}

  for (const field of LOG_FIELDS) {
    const value = fields[field]

    if (typeof value === 'string' || typeof value === 'number') {
      picked[field] = value
    }
  }

  return picked
}

function defaultWrite(entry: LogEntry): void {
  const line = `${JSON.stringify(entry)}\n`
  const stream = entry.level === 'error' || entry.level === 'warn' ? process.stderr : process.stdout
  stream.write(line)
}

export function createLogger(options: LoggerOptions): Logger {
  const { level, environment, appVersion } = options
  const now = options.now ?? (() => new Date())
  const write = options.write ?? defaultWrite
  const threshold = LEVEL_WEIGHT[level]

  function log(entryLevel: LogLevel, message: string, fields: LogFields = {}): void {
    if (LEVEL_WEIGHT[entryLevel] < threshold) {
      return
    }

    write({
      timestamp: now().toISOString(),
      level: entryLevel,
      environment,
      appVersion,
      message,
      ...pickLogFields(fields),
    })
  }

  return {
    debug: (message, fields) => log('debug', message, fields),
    info: (message, fields) => log('info', message, fields),
    warn: (message, fields) => log('warn', message, fields),
    error: (message, fields) => log('error', message, fields),
  }
}

let cached: Logger | undefined

/** Logger do processo, configurado pelas variáveis validadas. */
export function useLogger(): Logger {
  if (!cached) {
    const env = serverEnv()

    cached = createLogger({
      level: env.LOG_LEVEL,
      environment: env.NODE_ENV,
      appVersion: env.APP_VERSION,
    })
  }

  return cached
}

/** Apenas para testes: descarta a memoização. */
export function resetLogger(): void {
  cached = undefined
}
