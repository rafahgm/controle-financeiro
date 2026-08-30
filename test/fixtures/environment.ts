import process from 'node:process'
import { testDatabaseUrl } from './database'

/**
 * Aponta o código de servidor para o banco de teste antes de qualquer módulo
 * ler a configuração. Carregado como `setupFiles` do projeto de integração.
 */
process.env.NODE_ENV = 'test'
process.env.DATABASE_URL = testDatabaseUrl()
process.env.LOG_LEVEL = 'error'
// Pool de uma conexão: garante que os testes de vazamento de contexto RLS
// realmente reutilizem a mesma conexão física.
process.env.DATABASE_POOL_MAX = '1'
process.env.EMAIL_PROVIDER = 'console'
process.env.EMAIL_FROM = 'nao-responda@teste.local'
process.env.BETTER_AUTH_SECRET ||= 'integration-test-secret-with-enough-length'
process.env.BETTER_AUTH_URL ||= 'http://localhost:3000'
process.env.NUXT_PUBLIC_APP_URL ||= 'http://localhost:3000'
