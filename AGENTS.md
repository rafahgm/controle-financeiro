# Instruções para agentes

Este arquivo rege todo o repositório. `CLAUDE.md` deve permanecer um symlink
relativo para este arquivo; não mantenha uma segunda cópia das instruções.

## Estado do projeto

O repositório está na fase de especificação. Enquanto o milestone de fundação do
[ROADMAP.md](ROADMAP.md) não for executado, não assuma que comandos, dependências
ou diretórios de aplicação já existam. Ao iniciar a implementação, preserve as
decisões documentadas e crie apenas a infraestrutura prevista no milestone atual.

## Fontes de verdade e precedência

Em caso de conflito, use esta ordem:

1. solicitação atual e explícita do usuário;
2. este `AGENTS.md`;
3. decisões aceitas em `docs/DECISIONS.md`;
4. comportamento em `docs/PRODUCT_SPEC.md` e `docs/DOMAIN_RULES.md`;
5. contratos em `docs/openapi.yaml` e detalhes em `docs/API.md`;
6. estrutura em `ARCHITECTURE.md` e `docs/DATA_MODEL.md`;
7. UX, testes, operações e roadmap.

Não resolva uma contradição silenciosamente. Atualize no mesmo change set todos
os documentos afetados e registre uma decisão quando a mudança for arquitetural
ou alterar semântica financeira.

## Stack obrigatória

- Nuxt 4, Nuxt UI 4, Vue 3 e TypeScript com `strict: true`.
- Servidor Nitro no mesmo repositório; não criar um backend paralelo.
- PostgreSQL como único banco do MVP.
- Drizzle ORM/Kit, schema code-first e migrações SQL commitadas.
- Better Auth para autenticação; não criar implementação própria de senha ou
  sessão.
- `@tanstack/charts` com o adaptador Vue para gráficos.
- pnpm como gerenciador de pacotes.
- `@antfu/eslint-config` como lint e formatação de código.
- Não instalar Prettier, plugins de Prettier ou arquivos `.prettierrc`.

Ao adicionar dependências, use uma versão estável compatível com os majors acima,
fixe a resolução no lockfile e consulte documentação oficial. Não introduza uma
biblioteca para algo que a plataforma ou a pequena camada de domínio resolva com
clareza.

## Regras arquiteturais

- Organize por módulos de domínio: `auth`, `categories`, `transactions`,
  `recurrences`, `credit-cards`, `investments`, `reports` e `dashboard`.
- Componentes Vue lidam com apresentação e interação, nunca com SQL ou regras
  financeiras.
- Handlers Nitro autenticam, validam, chamam um serviço e traduzem a resposta
  HTTP. Não coloque regra de negócio no handler.
- Serviços de domínio controlam transações, invariantes e autorização contextual.
- Repositórios são a única camada que importa schema/cliente Drizzle.
- Código compartilhado entre cliente e servidor deve conter apenas tipos,
  schemas de validação e funções puras seguras para o navegador.
- Código com segredos, sessão, banco ou e-mail fica exclusivamente no servidor.
- Relatórios consomem serviços/repositórios dos módulos; módulos financeiros não
  dependem de `dashboard` nem de componentes da interface.
- Toda operação com dados de usuário executa dentro de `withUserDb(userId, fn)`,
  que configura o contexto RLS com `SET LOCAL` em uma transação.
- Nunca aceite `ownerId` enviado pelo cliente. Derive-o da sessão autenticada.

## Invariantes financeiras

Estas regras são obrigatórias; detalhes e exemplos estão em
`docs/DOMAIN_RULES.md`.

- Valores monetários são inteiros positivos em centavos (`amountMinor`). Nunca
  persista ou calcule dinheiro com ponto flutuante.
- A moeda do MVP é BRL. Sinais são derivados do tipo do lançamento; não grave
  despesas como valores negativos.
- Datas financeiras são datas civis sem horário. Timestamps técnicos são UTC.
- O regime do MVP é caixa e sempre separa previsto de realizado.
- Compra de cartão é reconhecida por sua fatura, não novamente como saída direta.
- Aporte e resgate aparecem em fluxo de investimentos separado do resultado
  operacional.
- Recorrências são mensais; dias inexistentes caem no último dia do mês sem
  alterar o dia preferido da série.
- Alterações de série nunca reescrevem ocorrências realizadas.
- A geração de ocorrências deve ser idempotente e protegida por constraint única.
- Parcelamento e recorrência são conceitos mutuamente exclusivos em uma mesma
  compra.
- Totais de fatura são derivados de seus itens; não persista um total mutável.
- Histórico de fluxos financeiros é cancelado/arquivado, não apagado fisicamente
  por CRUD comum. Uma avaliação manual comprovadamente errada pode ser removida
  conforme a exceção explícita de `DOMAIN_RULES.md`.

## Segurança e privacidade

- Toda rota financeira exige sessão válida no servidor.
- Toda query deve ter filtro explícito por proprietário, mesmo quando protegida
  por RLS.
- Teste acesso horizontal com pelo menos dois usuários para cada novo recurso.
- Use IDs imprevisíveis gerados no servidor.
- Valide corpo, parâmetros e query string com schemas estritos; rejeite campos
  desconhecidos em comandos financeiros.
- Não registre descrições, notas, valores, tokens, cookies, códigos de OAuth ou
  dados completos de cartão.
- O app armazena no máximo os quatro últimos dígitos do cartão. CVV, número
  completo e credenciais bancárias são proibidos.
- Segredos vêm de variáveis de ambiente e nunca entram no Git.
- Mensagens 403/404 não devem revelar recursos pertencentes a outro usuário.

## Convenções de código e UX

- Identificadores, nomes de arquivo, tabelas, endpoints e mensagens internas em
  inglês; textos do usuário e documentação em pt-BR.
- Prefira funções pequenas, tipos explícitos nas fronteiras e retornos imutáveis.
- Não use `any`; use `unknown` e faça narrowing quando a origem não for confiável.
- Use aliases Nuxt 4 (`~/` para `app`, `#server/` no servidor e `~~/` para a raiz)
  conforme a fronteira correta.
- Formulários financeiros devem aguardar confirmação do servidor. Não aplique
  atualização otimista a pagamentos, recorrências ou valores.
- Todo gráfico precisa de nome acessível, tooltip por teclado quando aplicável e
  alternativa textual/tabular. Cor nunca pode ser o único sinal.
- Componentes devem funcionar em viewport móvel e desktop e nos temas claro e
  escuro.

## Banco e migrações

- O schema Drizzle é a fonte estrutural; gere SQL com Drizzle Kit e revise-o antes
  de commitá-lo.
- Desenvolvimento pode usar `drizzle-kit push` apenas em banco descartável. CI,
  staging e produção usam exclusivamente migrações versionadas.
- Migrações aplicadas são imutáveis. Corrija com uma nova migração.
- Mudanças destrutivas usam expansão/migração/contração e precisam de estratégia
  de compatibilidade e rollback descrita em `docs/OPERATIONS.md`.
- Constraints e índices descritos em `docs/DATA_MODEL.md` são parte do contrato,
  não otimizações opcionais.
- Testes de integração usam PostgreSQL real; SQLite não é substituto válido para
  testar SQL, datas, constraints ou RLS.

## Testes e comandos esperados

Quando o scaffold existir, o `package.json` deverá expor ao menos:

```text
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:integration
pnpm test:e2e
pnpm build
```

Antes de usar um comando, confirme o script real no `package.json`. Durante o
desenvolvimento, rode o menor conjunto relevante; antes de concluir um milestone,
rode todo o gate indicado no roadmap.

Use relógio injetável e timezone explícito nos testes. Cubra sempre meses curtos,
ano bissexto, virada de ano, fechamento/vencimento de cartão, arredondamento de
parcelas, idempotência e isolamento entre usuários.

## Manutenção documental

Atualize junto com o código:

- requisito ou escopo: `PRODUCT_SPEC.md` e `ROADMAP.md`;
- cálculo ou regra financeira: `DOMAIN_RULES.md` e seus testes;
- tabela, constraint, índice ou RLS: `DATA_MODEL.md`;
- endpoint ou DTO: `openapi.yaml` e `API.md`;
- rota ou fluxo visível: `UX_FLOWS.md`;
- dependência ou fronteira: `ARCHITECTURE.md` e `DECISIONS.md`;
- configuração/deploy: `OPERATIONS.md` e `.env.example` quando existir;
- controle de segurança: `SECURITY.md`.

Não marque uma fase do roadmap como concluída se documentação e implementação
estiverem divergentes.

## Definição de pronto

Uma mudança está pronta somente quando:

- atende ao requisito e às regras de domínio aplicáveis;
- não rompe isolamento multiusuário nem duplica valores financeiros;
- possui testes proporcionais ao risco, incluindo falhas e limites;
- passa em lint, typecheck e testes relevantes;
- inclui migração revisada quando o schema muda;
- mantém OpenAPI, documentação e exemplos sincronizados;
- trata loading, vazio, erro, sucesso e acessibilidade na interface;
- não deixa TODO sem uma issue ou item explícito no roadmap.
