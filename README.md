# Controle Financeiro

Aplicação web de finanças pessoais em Nuxt 4, Nitro e PostgreSQL. Controla
entradas, saídas pontuais e recorrentes, cartões de crédito, faturas, parcelas e
investimentos, separando sempre o previsto do realizado.

Os milestones **M1 — Fundação** e **M2 — Identidade, onboarding e isolamento**
do [roadmap](ROADMAP.md) estão entregues: a aplicação tem contas por senha e
Google, verificação de e-mail, recuperação, exclusão de conta, preferências,
categorias padrão e isolamento multiusuário garantido por RLS. As telas
financeiras continuam sendo placeholders de navegação; o próximo milestone é o
**M3 — Categorias e lançamentos pontuais**.

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Regras obrigatórias para qualquer contribuição (`CLAUDE.md` é um symlink) |
| [ROADMAP.md](ROADMAP.md) | Milestones, entregas e gates |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Camadas, módulos e fronteiras |
| [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md) | Escopo e requisitos do produto |
| [docs/DOMAIN_RULES.md](docs/DOMAIN_RULES.md) | Regras financeiras, dinheiro, datas e recorrências |
| [docs/DATA_MODEL.md](docs/DATA_MODEL.md) | Tabelas, constraints, índices e RLS |
| [docs/API.md](docs/API.md) | Convenções de contrato HTTP |
| [docs/openapi.yaml](docs/openapi.yaml) | Contrato executável da API |
| [docs/UX_FLOWS.md](docs/UX_FLOWS.md) | Rotas, telas e estados de interface |
| [docs/SECURITY.md](docs/SECURITY.md) | Autenticação, autorização, logs e privacidade |
| [docs/TESTING.md](docs/TESTING.md) | Estratégia e matriz de testes |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Configuração, deploy, migrações e incidentes |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Decisões aceitas e itens adiados |

## Requisitos

- Node.js 24 (o [mise](https://mise.jdx.dev) do repositório instala a LTS).
- pnpm 11 (`corepack enable`).
- Docker com Compose, para o PostgreSQL local.

## Como subir o projeto

```bash
cp .env.example .env
docker compose up -d postgres
pnpm install
pnpm db:migrate
pnpm dev
```

A aplicação abre em `http://localhost:3000` e redireciona para `/dashboard`.

O Compose cria dois bancos — `controle_financeiro`, usado pelo desenvolvimento, e
`controle_financeiro_test`, usado exclusivamente pelos testes de integração — e
dois papéis: o dono do schema, que roda as migrações, e `controle_financeiro_app`,
o papel de runtime da aplicação, que não é dono das tabelas e está sujeito ao RLS.
Nenhum segredo real deve entrar no `.env`; os valores do exemplo são locais.

Em desenvolvimento, `EMAIL_PROVIDER=console` não envia nada para a internet: o
link de verificação ou de recuperação é impresso no terminal do servidor e fica
disponível para os testes num inbox em memória.

Para recriar o banco local do zero, apagando os dados:

```bash
docker compose down -v && docker compose up -d postgres && pnpm db:migrate
```

## Comandos

| Comando | O que faz |
| --- | --- |
| `pnpm dev` | Servidor de desenvolvimento com hot reload |
| `pnpm build` | Build Nitro de produção (`preset node-server`) |
| `pnpm preview` | Executa o build de produção localmente |
| `pnpm lint` / `pnpm lint:fix` | ESLint com `@antfu/eslint-config` (sem Prettier) |
| `pnpm typecheck` | Verificação de tipos com TypeScript estrito |
| `pnpm test:unit` | Testes unitários e de componente |
| `pnpm test:integration` | Testes contra PostgreSQL real |
| `pnpm test:e2e` | Jornadas Playwright |
| `pnpm openapi:lint` | Valida `docs/openapi.yaml` |
| `pnpm db:generate` | Gera SQL de migração a partir do schema Drizzle |
| `pnpm db:migrate` | Aplica as migrações versionadas |
| `pnpm db:push` | Sincroniza o schema **somente em banco local descartável** |
| `pnpm db:studio` | Abre o Drizzle Studio |

O gate de pull request é `lint`, `typecheck`, `test:unit`, `test:integration`,
`openapi:lint` e `build`, executado por [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Estrutura

```text
app/      interface Nuxt (páginas, layouts, componentes e utilidades de UI)
server/   API Nitro, módulos de domínio, repositórios e acesso ao banco
shared/   tipos, schemas de validação e funções puras usadas nos dois lados
test/     unitários, integração, e2e e fixtures
docs/     especificação, contratos e operação
```

## Autenticação e isolamento

Contas usam [Better Auth](https://better-auth.com) com e-mail/senha e Google. Uma
conta por senha só acessa `/api/v1/**` depois de confirmar o e-mail. Cada
requisição de domínio resolve a sessão no servidor, deriva o titular dela e
executa dentro de `withUserDb`, que abre uma transação e define
`app.current_user_id` com `SET LOCAL`. As tabelas de domínio têm
`FORCE ROW LEVEL SECURITY`: mesmo uma consulta que esqueça o filtro por
proprietário não enxerga linhas de outro titular.

Para configurar o Google localmente, preencha `GOOGLE_CLIENT_ID` e
`GOOGLE_CLIENT_SECRET` no `.env` e cadastre
`http://localhost:3000/api/auth/callback/google` como URI de redirecionamento.
Sem essas variáveis a aplicação sobe normalmente e apenas o login por senha fica
disponível.

## Health checks

| Rota | Uso |
| --- | --- |
| `/api/health/live` | O processo responde; não consulta o banco |
| `/api/health/ready` | Alcança o PostgreSQL e confirma o schema migrado; responde 503 em Problem Details quando não pode servir tráfego |

## Imagem de produção

```bash
docker build --build-arg APP_VERSION="$(git rev-parse --short HEAD)" -t controle-financeiro .
```

A imagem executa como usuário não-root e não aplica migrações no startup: a
migração é uma tarefa única antes de liberar a versão, conforme
[docs/OPERATIONS.md](docs/OPERATIONS.md).
