import { fileURLToPath } from 'node:url'
import { defineVitestConfig } from '@nuxt/test-utils/config'
import { defineConfig } from 'vitest/config'

const rootDir = fileURLToPath(new URL('.', import.meta.url))
const alias = {
  '~~': rootDir,
  '~': fileURLToPath(new URL('./app', import.meta.url)),
  '#server': fileURLToPath(new URL('./server', import.meta.url)),
}

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: 'unit',
          environment: 'node',
          include: ['test/unit/**/*.spec.ts'],
          exclude: ['test/unit/**/*.nuxt.spec.ts'],
        },
      },
      {
        resolve: { alias },
        test: {
          name: 'integration',
          environment: 'node',
          include: ['test/integration/**/*.spec.ts'],
          setupFiles: ['test/fixtures/environment.ts'],
          // O teste de contrato HTTP constrói a aplicação antes de subir.
          hookTimeout: 300_000,
          testTimeout: 30_000,
          // Bancos de teste compartilham schema; evitar corrida entre arquivos.
          fileParallelism: false,
        },
      },
      defineVitestConfig({
        test: {
          name: 'nuxt',
          environment: 'nuxt',
          include: ['test/unit/**/*.nuxt.spec.ts'],
        },
      }),
    ],
  },
})
