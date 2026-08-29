import process from 'node:process'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxt/eslint'],

  ssr: true,

  devtools: { enabled: true },

  app: {
    head: {
      htmlAttrs: { lang: 'pt-BR' },
      titleTemplate: '%s · Controle Financeiro',
      title: 'Controle Financeiro',
    },
  },

  css: ['~/assets/css/main.css'],

  // `runtimeConfig` guarda apenas o que a interface precisa ler. Configuração
  // privada fica em `server/utils/env.ts`, validada a partir das variáveis
  // documentadas em `.env.example` (ver D-016 em `docs/DECISIONS.md`).
  runtimeConfig: {
    public: {
      appUrl: process.env.NUXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
      appVersion: process.env.APP_VERSION ?? 'dev',
    },
  },

  // A raiz não tem conteúdo próprio: o shell abre no dashboard.
  routeRules: {
    '/': { redirect: { to: '/dashboard', statusCode: 302 } },
  },

  future: { compatibilityVersion: 4 },
  compatibilityDate: '2025-07-15',

  nitro: {
    preset: 'node-server',
  },

  typescript: {
    strict: true,
    typeCheck: false,
  },

  eslint: {
    config: {
      standalone: false,
      stylistic: true,
    },
  },
})
