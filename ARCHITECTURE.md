# Arquitetura do Controle Financeiro

Status: aceita para o MVP  
Última revisão: 2026-08-26

## 1. Contexto e objetivos

O sistema é uma aplicação web de finanças pessoais com dados sensíveis e forte
dependência de calendário. A arquitetura deve favorecer consistência financeira,
isolamento entre usuários, rastreabilidade de alterações e uma implementação que
possa ser conduzida incrementalmente por agentes sem espalhar regras por páginas
e endpoints.

Objetivos arquiteturais:

- uma única aplicação implantável, com frontend e API no mesmo ciclo de versão;
- regras financeiras puras e testáveis, independentes da interface;
- PostgreSQL como última barreira de isolamento multiusuário;
- projeções reproduzíveis, sem jobs obrigatórios ou dupla contagem;
- contratos HTTP explícitos e versionados;
- desenvolvimento local próximo da produção;
- caminho de evolução sem exigir microsserviços no MVP.

Não são objetivos do MVP sincronização bancária, processamento de pagamentos,
cotação de ativos, colaboração entre usuários, multi-moeda ou execução em edge
runtime.

## 2. Visão do sistema

```mermaid
C4Context
  title Contexto do Controle Financeiro
  Person(user, "Usuário", "Pessoa que controla as próprias finanças")
  System(app, "Controle Financeiro", "Dashboard, lançamentos, cartões, investimentos e previsões")
  System_Ext(google, "Google OAuth", "Autenticação social")
  System_Ext(email, "Provedor de e-mail", "Verificação e recuperação de conta")
  SystemDb_Ext(postgres, "PostgreSQL", "Dados de autenticação e domínio")

  Rel(user, app, "Usa", "HTTPS")
  Rel(app, google, "Autentica", "OAuth 2.0 / OIDC")
  Rel(app, email, "Envia mensagens", "API HTTPS")
  Rel(app, postgres, "Persiste e consulta", "TLS/PostgreSQL")
```

```mermaid
flowchart LR
  Browser[Nuxt UI no navegador]
  SSR[Nuxt SSR]
  API[Nitro /api/v1]
  Auth[Better Auth]
  Domain[Serviços de domínio]
  Repo[Repositórios Drizzle]
  DB[(PostgreSQL + RLS)]
  Mail[EmailService]

  Browser -->|$fetch| API
  SSR -->|request scoped fetch| API
  API --> Auth
  API --> Domain
  Domain --> Repo
  Repo --> DB
  Auth --> DB
  Auth --> Mail
```

O deploy é um monólito modular. “Módulo” representa uma fronteira de código e de
dependência, não um processo separado.

## 3. Stack e decisões de plataforma

| Área | Escolha | Motivo |
| --- | --- | --- |
| Web | Nuxt 4 + Vue 3 | SSR, roteamento, API Nitro e tipos em um projeto |
| UI | Nuxt UI 4 | Componentes acessíveis e estrutura pronta para dashboard |
| Gráficos | `@tanstack/charts/vue` | Definições tipadas e adaptador Vue oficial |
| API | Nitro/h3, REST `/api/v1` | Mesma implantação e contratos simples de inspecionar |
| Validação | Zod/Standard Schema | Schemas reutilizáveis entre formulário e servidor |
| Autenticação | Better Auth | Senha, sessão, Google OAuth e fluxos de conta consolidados |
| Dados | PostgreSQL | Transações, constraints, agregações de período e RLS |
| ORM | Drizzle ORM/Kit | Schema TypeScript e SQL de migração revisável |
| Tooling | pnpm, TypeScript estrito, Antfu ESLint | Toolchain única sem Prettier |
| Runtime | Node LTS suportado pelo Nuxt adotado | Compatibilidade com driver PostgreSQL e container portátil |

As versões patch/minor serão fixadas no lockfile no milestone de fundação. Major
upgrades exigem decisão registrada e execução isolada de feature work.

Referências: [estrutura Nuxt 4](https://nuxt.com/docs/4.x/directory-structure),
[servidor Nitro](https://nuxt.com/docs/4.x/getting-started/server),
[Nuxt UI](https://ui.nuxt.com/docs/components/),
[TanStack Charts](https://tanstack.com/charts/latest/docs/reference/index),
[Better Auth para Nuxt](https://better-auth.com/docs/integrations/nuxt) e
[migrações Drizzle](https://orm.drizzle.team/docs/migrations).

## 4. Estrutura planejada

```text
.
├── app/
│   ├── assets/
│   ├── components/
│   │   ├── charts/
│   │   ├── finance/
│   │   └── ui/
│   ├── composables/
│   ├── layouts/
│   ├── middleware/
│   ├── pages/
│   ├── plugins/
│   └── utils/
├── server/
│   ├── api/
│   │   ├── auth/
│   │   └── v1/
│   ├── db/
│   │   ├── migrations/
│   │   └── schema/
│   ├── modules/
│   │   ├── auth/
│   │   ├── categories/
│   │   ├── credit-cards/
│   │   ├── dashboard/
│   │   ├── investments/
│   │   ├── recurrences/
│   │   ├── reports/
│   │   └── transactions/
│   ├── plugins/
│   ├── services/
│   │   └── email/
│   └── utils/
├── shared/
│   ├── contracts/
│   ├── schemas/
│   ├── types/
│   └── utils/
├── test/
│   ├── e2e/
│   ├── fixtures/
│   ├── integration/
│   └── unit/
└── docs/
```

Cada módulo de servidor pode conter `service.ts`, `repository.ts`, `queries.ts`,
`errors.ts` e testes próximos quando isso melhorar a coesão. O schema do banco é
separado por contexto, mas exportado por um índice único para o Drizzle Kit.

## 5. Módulos e dependências

```mermaid
flowchart TD
  Auth[auth/preferences]
  Categories[categories]
  Transactions[transactions]
  Recurrences[recurrences]
  Cards[credit-cards/invoices]
  Investments[investments]
  Reports[reports]
  Dashboard[dashboard]

  Recurrences --> Transactions
  Transactions --> Categories
  Cards --> Transactions
  Investments --> Categories
  Reports --> Transactions
  Reports --> Cards
  Reports --> Investments
  Dashboard --> Reports
  Dashboard --> Cards
  Dashboard --> Investments
  Auth -. fornece contexto .-> Categories
  Auth -. fornece contexto .-> Transactions
  Auth -. fornece contexto .-> Cards
  Auth -. fornece contexto .-> Investments
```

- `auth/preferences`: instancia Better Auth, resolve sessão e carrega locale,
  timezone e horizonte padrão. Não conhece regras financeiras.
- `categories`: mantém categorias de entrada/saída e taxonomias iniciais do
  usuário.
- `transactions`: fonte de verdade de entradas e despesas individuais; entende
  previsto/realizado e pagamento, mas delega cálculo de ciclo de cartão.
- `recurrences`: mantém templates, materializa ocorrências e aplica operações por
  escopo.
- `credit-cards`: calcula ciclos, cria faturas, distribui parcelas e controla
  pagamento da fatura.
- `investments`: mantém posições, movimentos, taxonomia e avaliações manuais.
- `reports`: compõe lançamentos, faturas e investimentos em resultados mensais.
- `dashboard`: produz DTOs de visualização; não implementa cálculo financeiro
  alternativo.

Dependências entre módulos passam por funções públicas do módulo. Importar um
repositório de outro módulo diretamente é proibido.

## 6. Camadas de uma requisição

```mermaid
sequenceDiagram
  participant U as Browser/SSR
  participant H as Nitro handler
  participant A as Session guard
  participant V as Validator
  participant S as Domain service
  participant D as withUserDb
  participant P as PostgreSQL/RLS

  U->>H: HTTP request + cookie
  H->>A: requireSession(event)
  A-->>H: userId + preferences
  H->>V: params/query/body
  V-->>H: typed command
  H->>S: execute(command, actor)
  S->>D: transaction for userId
  D->>P: BEGIN + SET LOCAL app.current_user_id
  S->>P: repository queries with owner filter
  P-->>S: rows allowed by RLS
  S-->>H: domain result
  H-->>U: DTO or Problem Details
```

O guard deve rodar no servidor mesmo quando middleware de rota já protegeu a
página. Middleware do cliente melhora navegação, mas não é controle de acesso.

### Erros

Erros de validação, autenticação, conflito e domínio são tipos conhecidos e
traduzidos no limite HTTP. Erros inesperados recebem `requestId`, são registrados
sem dados financeiros e retornam uma mensagem genérica. O contrato segue
`application/problem+json`, detalhado em `docs/API.md`.

## 7. Consistência e transações

Devem ser atômicas:

- criação de série e primeira janela de ocorrências;
- divisão/suspensão de série e reconciliação de ocorrências futuras;
- criação de compra parcelada, grupo, itens, faturas e vínculos;
- alteração de cartão que recalcule apenas itens ainda não pagos;
- pagamento ou estorno de pagamento de fatura;
- criação de investimento com sua primeira avaliação;
- exclusão de conta e remoção/cancelamento coordenado de dados.

Relatórios executam leitura consistente dentro de uma transação quando combinam
várias consultas. Constraints únicas são a garantia final de idempotência; locks
de linha são usados ao modificar série ou pagamento de fatura concorrente.

## 8. Projeções e recorrências

Não haverá cron obrigatório. Ao criar uma série, o serviço materializa desde o
mês inicial relevante até 12 meses após o mês atual, respeitando o fim opcional.
Consultas de períodos chamam `ensureOccurrences(from, to)` antes da leitura. A
constraint `(recurrence_series_id, occurrence_month)` torna chamadas concorrentes
seguras.

```mermaid
sequenceDiagram
  participant R as Report service
  participant S as Recurrence service
  participant DB as PostgreSQL

  R->>S: ensureOccurrences(user, from, to)
  S->>DB: select active series intersecting range
  loop each series/month
    S->>DB: insert occurrence on conflict do nothing
  end
  R->>DB: aggregate requested period
  DB-->>R: monthly rows
```

Ocorrências guardam um snapshot dos campos financeiros. Assim, uma mudança de
categoria ou valor na série não altera histórico realizado. As operações de
edição estão especificadas em `docs/DOMAIN_RULES.md`.

## 9. Fluxo de cartões e resultado

Uma despesa de cartão pertence simultaneamente a uma categoria e a uma fatura.
Para previsão, seu impacto ocorre na data de vencimento da fatura. Para realizado,
ocorre na data em que a fatura foi marcada como paga. O relatório agrega itens de
uma fatura uma única vez e permite detalhamento por item/categoria.

```mermaid
flowchart LR
  Purchase[Compra ou parcela]
  Invoice[Fatura calculada/selecionada]
  Expected[Resultado previsto no vencimento]
  Payment[Pagamento da fatura]
  Actual[Resultado realizado no pagamento]

  Purchase --> Invoice
  Invoice --> Expected
  Invoice --> Payment
  Payment --> Actual
```

O total não é armazenado na fatura. É sempre `SUM(transactions.amount_minor)` dos
itens não cancelados, impedindo divergência entre cabeçalho e itens.

## 10. Dashboard e renderização

As páginas podem usar SSR para sessão, preferências e primeiro carregamento. Os
gráficos serão componentes client-side finos que recebem DTOs serializáveis do
servidor. Definições TanStack Charts devem ser memoizadas/computed a partir dos
DTOs e destruídas automaticamente pelo adaptador Vue.

O endpoint de dashboard retorna números já agregados. O cliente não recalcula
resultados a partir de listas paginadas. Toda visualização possui uma tabela ou
resumo textual equivalente para acessibilidade e conferência.

## 11. Banco, RLS e autenticação

As tabelas do Better Auth são geradas conforme a versão fixada e ficam fora das
políticas financeiras. IDs de usuário são UUIDs representados como texto para
compatibilidade com o adaptador. Todas as tabelas de domínio usam `owner_id`
referenciando `user.id`.

O papel de runtime não possui `BYPASSRLS`. Em cada transação autenticada:

```sql
SET LOCAL app.current_user_id = '<session-user-id>';
```

Políticas comparam `owner_id` com
`nullif(current_setting('app.current_user_id', true), '')`. Tabelas de taxonomia
permitem leitura adicional de linhas globais com `owner_id IS NULL`, mas somente
o papel de migração pode escrevê-las. `FORCE ROW LEVEL SECURITY` é habilitado nas
tabelas de domínio.

Better Auth usa sua rota própria `/api/auth/**`. As demais rotas usam um helper
central para obter a sessão a partir dos headers do evento. A configuração exata
e os fluxos de e-mail estão em `docs/SECURITY.md`.

## 12. Implantação

```mermaid
flowchart LR
  Proxy[HTTPS proxy / platform]
  App1[Nuxt/Nitro container]
  App2[Nuxt/Nitro replica]
  DB[(Managed PostgreSQL)]
  Resend[Resend API]
  Google[Google OAuth]
  Migrator[One-shot migration task]

  Proxy --> App1
  Proxy --> App2
  App1 --> DB
  App2 --> DB
  App1 --> Resend
  App2 --> Resend
  App1 --> Google
  App2 --> Google
  Migrator --> DB
```

O artefato de produção é uma imagem OCI do build Nitro para Node. Migração é uma
tarefa única antes de liberar a nova versão; instâncias da aplicação nunca
executam migrações automaticamente no startup. A geração preguiçosa de
recorrências torna as réplicas stateless.

## 13. Requisitos não funcionais

- **Segurança:** isolamento por sessão, filtro e RLS; TLS em trânsito; segredos
  externos; dados mínimos de cartão.
- **Correção:** nenhuma soma monetária em float; cálculos e calendário com testes
  determinísticos; operações compostas transacionais.
- **Desempenho:** consultas de dashboard para 24 meses em até 500 ms no p95 no
  conjunto de referência do MVP; índices definidos no modelo de dados.
- **Acessibilidade:** objetivo WCAG 2.2 AA nas jornadas principais.
- **Portabilidade:** ambiente local via Docker Compose e deploy Node/PostgreSQL
  sem dependência obrigatória de um provedor.
- **Observabilidade:** logs estruturados com `requestId`, health checks e métricas
  de latência/erro sem conteúdo financeiro.
- **Recuperação:** backups automáticos e restauração testada, conforme
  `docs/OPERATIONS.md`.

## 14. Evolução

O monólito só deve ser dividido diante de uma necessidade medida. Integrações
futuras como Open Finance e notificações podem começar como módulos e workers no
mesmo repositório. Eventos de domínio internos podem ser introduzidos quando
houver consumidores assíncronos reais; não haverá broker no MVP.

Mudanças nas decisões desta arquitetura devem ser registradas em
`docs/DECISIONS.md` antes ou junto da implementação.

