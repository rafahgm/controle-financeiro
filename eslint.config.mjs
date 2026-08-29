// @ts-check
import antfu from '@antfu/eslint-config'
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  antfu({
    vue: true,
    typescript: true,
    ignores: [
      // SQL e metadados gerados pelo Drizzle Kit: revisados na íntegra, mas
      // não formatados pelo ESLint.
      'server/db/migrations/**',
      // Saídas de build e de teste.
      '.output/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
    ],
  }),
  {
    // Trechos de código dentro da documentação são ilustrativos e não
    // precisam obedecer às convenções de estilo do runtime.
    files: ['**/*.md/**'],
    rules: {
      'ts/method-signature-style': 'off',
      'ts/consistent-type-definitions': 'off',
      'unused-imports/no-unused-vars': 'off',
      'no-console': 'off',
    },
  },
  {
    // `trustPolicy: no-downgrade` recomendado pelo preset rejeita entradas já
    // presentes no lockfile e impede `pnpm install`. Revisitar junto da
    // política de dependências do M8 (`docs/SECURITY.md` §13).
    files: ['pnpm-workspace.yaml'],
    rules: {
      'pnpm/yaml-enforce-settings': 'off',
    },
  },
  {
    // O contrato OpenAPI é validado pelo Redocly (`pnpm openapi:lint`); a
    // citação de valores segue o schema, não o estilo YAML padrão do preset.
    files: ['docs/openapi.yaml'],
    rules: {
      'yaml/plain-scalar': 'off',
    },
  },
  {
    rules: {
      // Forçar <template> no topo do arquivo, depois script, depois style
      'vue/block-order': [
        'error',
        { order: ['template', 'script', 'style'] },
      ],

      // Forçar nova linha entre cada atributo
      'vue/max-attributes-per-line': [
        'error',
        {
          singleline: { max: 1 },
          multiline: { max: 1 },
        },
      ],

      'vue/first-attribute-linebreak': [
        'error',
        {
          singleline: 'beside',
          multiline: 'below',
        },
      ],

      // Forçar nova linha entre cada tag
      'vue/padding-line-between-tags': [
        'error',
        [{
          blankLine: 'always',
          prev: '*',
          next: '*',
        }],
      ],

      // Forçar nova linha após elementos de uma linha
      'vue/singleline-html-element-content-newline': [
        'error',
        {
          ignoreWhenNoAttributes: true,
          ignoreWhenEmpty: true,
        },
      ],

      // Forçar o uso de useTemplateRef
      'vue/prefer-use-template-ref': ['error'],

      // Forçar nova linha entre propriedades de várias linhas
      'vue/new-line-between-multi-line-property': ['error', { minLineOfMultilineProperty: 2 }],

      // Forçar defineOptions para nomear componentes
      'vue/prefer-define-options': ['error'],

      // Forçar PascalCase para nomes de componentes
      'vue/component-name-in-template-casing': [
        'error',
        'PascalCase',
        {
          registeredComponentsOnly: true,
          ignores: [],
        },
      ],

      // Forçar <script setup lang="ts"> em arquivos .vue
      'vue/block-lang': [
        'error',
        { script: { lang: 'ts' } },
      ],

      // Forçar <script setup> em arquivos .vue
      'vue/component-api-style': [
        'error',
        ['script-setup'],
      ],

      // Forçar emits tipados
      'vue/define-emits-declaration': ['error', 'type-based'],

      // Forçar a ordem das define macros
      'vue/define-macros-order': ['error', { order: ['defineProps', 'defineEmits'] }],

      // Forçar props tipadas
      'vue/define-props-declaration': ['error', 'type-based'],

      // Certificar que <button> tenha atributo type
      'vue/html-button-has-type': ['error', {
        button: true,
        submit: true,
        reset: true,
      }],

      // Forçar espaços em branco ao redor do conteúdo do comentário
      'vue/html-comment-content-spacing': ['error', 'always'],

      // Forçar que todas as props com valores padrão sejam opcionais
      'vue/no-required-prop-with-default': ['error', { autofix: false }],

      // Forçar refs a terem tipos definidos
      'vue/require-typed-ref': ['error'],
    },
  },
)
