# Estratégia de testes

## 1. Objetivos

Os testes priorizam três riscos: dinheiro incorreto, calendário incorreto e acesso
entre usuários. Cobertura percentual não substitui casos de domínio. Toda correção
de bug financeiro ou de autorização deve adicionar um teste de regressão.

## 2. Ferramentas planejadas

- Vitest para funções puras, serviços e testes de integração.
- `@nuxt/test-utils` para composables, componentes e runtime Nuxt/Nitro.
- Playwright para jornadas E2E em navegador.
- PostgreSQL real efêmero via Testcontainers local ou service container no CI.
- OpenAPI lint/validation no CI.
- Axe integrado aos testes de componente/E2E para problemas automatizáveis de
  acessibilidade.

SQLite, mocks de SQL e snapshots de DTO não substituem os testes de integração
com PostgreSQL/RLS.

## 3. Pirâmide e responsabilidades

### Unitários

Funções puras, sem Nuxt nem banco:

- dinheiro, divisão de parcelas e formatação/parsing;
- calendário civil, `clampDay` e intervalos mensais;
- cálculo de ciclo de cartão;
- estado derivado de transação/fatura;
- fórmulas de resultado mensal;
- normalização de nomes;
- composição dos DTOs de gráficos a partir de agregados.

Serviços de domínio podem usar repositórios fake somente para explorar branches
de orquestração; invariantes apoiadas em constraints precisam de integração real.

### Integração

- migrações e seeds em PostgreSQL vazio;
- constraints, FKs compostas, índices únicos e checks;
- políticas RLS e `withUserDb` com pool;
- repositórios e serviços em transações;
- handlers Nitro, validação, status e Problem Details;
- materialização concorrente;
- agregações mensais e faturas;
- Better Auth com e-mail fake e sessão real quando viável.

### Componentes/Nuxt

- formulários e validação pt-BR;
- renderização dos estados loading/vazio/erro/sucesso;
- tabela alternativa dos gráficos;
- foco de modal, mensagens de erro e comportamento responsivo essencial;
- composables de fetch/invalidação sem atualização financeira otimista.

### E2E

Somente jornadas críticas completas, evitando testar todas as combinações pela UI.
E-mail usa harness que captura links sem provedor externo. Google OAuth é coberto
por teste de integração/configuração e um smoke test controlado fora do CI comum;
o E2E diário não depende do Google.

## 4. Controle de tempo e dados

- Serviços recebem `Clock`/`todayFor(timezone)` injetável.
- Cada teste declara data e timezone; não depende do relógio da máquina.
- Baseline recomendado: `2026-08-26`, `America/Sao_Paulo`.
- Testes de DST usam também um timezone com transição, embora datas financeiras
  permaneçam civis.
- IDs fixos/gerados deterministicamente em fixtures, sem reutilizar dados entre
  testes.
- Teste limpa schema/banco isolado, não uma base compartilhada de desenvolvimento.
- O banco de integração vem de `TEST_DATABASE_URL` e o helper recusa qualquer
  banco cujo nome não termine em `_test`.
- Fixtures monetárias usam centavos no nome: `salary5000 = 500_000`.

Conjunto de referência de desempenho por usuário:

- 10 anos/120 meses;
- 20 séries ativas;
- 10.000 lançamentos;
- 5 cartões e 120 faturas;
- 60 compras parceladas;
- 30 posições, 1.000 movimentos e 1.000 avaliações.

## 5. Matriz unitária de domínio

### Dinheiro

| Caso | Resultado esperado |
| --- | --- |
| `10000 / 3` parcelas | `[3334, 3333, 3333]` |
| `1 / 2` parcelas | rejeitar: parcela zero não é permitida |
| zero ou negativo | 422/erro de domínio |
| decimal em `amountMinor` | 422 |
| maior que `Number.MAX_SAFE_INTEGER` | 422/check do banco |
| parse `R$ 1.234,56` | `123456` |
| soma de muitos itens | inteiro exato, sem epsilon |

### Calendário e recorrência

| Caso | Resultado esperado |
| --- | --- |
| dia 31 em 2027-02 | 2027-02-28 |
| dia 31 em 2028-02 | 2028-02-29 |
| março após fevereiro ajustado | volta ao dia 31 |
| série com início após fim | rejeitar |
| fim inclusivo | gera ocorrência no `endMonth` |
| range fora da série | não gera ocorrência |
| duas gerações do mesmo range | uma ocorrência por mês |
| geração concorrente | sem erro exposto e sem duplicata |
| cancelar ocorrência | chave permanece e não é recriada |
| editar ocorrência | `isException=true`, template intacto |
| editar futuras | série dividida no pivô |
| realizado após pivô | snapshot preservado |
| editar série completa | só pendentes não-exceção reconciliados |

### Ciclo de cartão

Cartão base: fechamento 25, vencimento 5.

| Compra | Fatura esperada |
| --- | --- |
| 2026-08-24 | fecha 2026-08-25, vence 2026-09-05 |
| 2026-08-25 | mesma fatura por regra padrão |
| 2026-08-26 | fecha 2026-09-25, vence 2026-10-05 |
| 2026-12-26 | cruza para fatura 2027-02 |

Cobrir também:

- fechamento/vencimento 29, 30 e 31 em fevereiro;
- cartão fechamento 5/vencimento 10 no mesmo mês;
- usuário sobrescrevendo fatura sugerida;
- 60 parcelas cruzando anos;
- edição de fechamento sem mudar faturas existentes;
- item cancelado removido do total;
- fatura paga bloqueando mutação;
- desfazer pagamento reabrindo estado correto;
- total derivado igual à soma de itens ativos.

### Resultado mensal

Usar um fixture mínimo com salário, aluguel, fatura, aporte e resgate e conferir
todos os campos, não apenas o total final.

Casos obrigatórios:

- esperado e realizado no mesmo mês;
- efetivação antecipada no mês anterior;
- efetivação atrasada no mês seguinte;
- compra em agosto/fatura vencendo em setembro;
- pagamento da fatura em outubro;
- nenhuma soma da data de compra em agosto;
- fatura com itens de várias categorias;
- cancelado fora de todos os totais;
- aporte/resgate fora do operacional e dentro do total;
- mês vazio retornado com zeros;
- resultado negativo preservando sinal.

### Investimentos

- classe/instrumento compatíveis;
- item global legível e não editável;
- item próprio invisível ao outro usuário;
- avaliação futura rejeitada;
- upsert explícito na mesma data;
- avaliação mais recente até hoje escolhida;
- valor zero válido;
- diferença nominal com aporte e resgate realizados;
- movimentos previstos não alteram diferença realizada;
- posição arquivada preserva histórico.

## 6. Matriz de autorização/RLS

Para cada recurso (`category`, `transaction`, `recurrence`, `card`, `invoice`,
`installment group`, `investment`, `movement`, `valuation`, taxonomia própria):

1. usuário A cria;
2. usuário B tenta GET/listar por filtro, PATCH, DELETE e ação de estado;
3. API retorna 404/resultado vazio sem nome, valor ou existência;
4. repository chamado com contexto B e ID de A não retorna linha;
5. SQL deliberadamente sem `owner_id`, sob contexto B, é bloqueado pelo RLS;
6. tentativa de criar vínculo B → recurso A falha por RLS/FK composta;
7. sem `app.current_user_id`, leitura retorna vazio e escrita falha;
8. contexto não vaza quando conexões do pool são reutilizadas.

Taxonomia global é a única exceção de leitura e continua imutável pelo runtime.

## 7. Contratos HTTP

Para cada operação do OpenAPI:

- exemplo feliz valida contra o schema de resposta;
- corpo com campo desconhecido retorna 422;
- UUID/data/mês inválido retorna 422/400 conforme localização;
- sessão ausente retorna 401;
- recurso de outro usuário não vaza existência;
- conflito de nome/estado retorna 409 com `code` estável;
- erro inesperado usa Problem Details e `requestId`;
- DELETE retorna 204 sem corpo;
- endpoints paginados mantêm ordenação sem duplicar/perder item;
- intervalo acima de 60 meses é rejeitado;
- `Cache-Control: private, no-store` está presente em dados autenticados.

O arquivo `openapi.yaml` deve passar em parser YAML e validador OpenAPI. Testes de
contrato detectam endpoint implementado fora do spec ou resposta incompatível.

## 8. Jornadas E2E

### E2E-01 — Primeiro mês

1. cadastrar por e-mail e capturar verificação;
2. verificar, entrar e dispensar onboarding;
3. criar salário recorrente e aluguel recorrente;
4. criar saída PIX e marcar movimentos como realizados;
5. conferir dashboard e relatório com os valores exatos.

### E2E-02 — Cartão parcelado

1. cadastrar cartão fechamento 25/vencimento 5;
2. comprar R$ 100,00 em três parcelas após fechamento;
3. confirmar `[33,34; 33,33; 33,33]` e faturas consecutivas;
4. pagar primeira fatura em data diferente do vencimento;
5. conferir previsto no vencimento e realizado no pagamento, sem dupla contagem.

### E2E-03 — Mudança futura

1. criar salário recorrente de R$ 5.000,00;
2. realizar duas ocorrências;
3. alterar para R$ 5.500,00 a partir do terceiro mês;
4. confirmar série dividida, passado intacto e previsão atualizada.

### E2E-04 — Investimentos

1. criar CDB/Renda fixa/CDI;
2. registrar aporte realizado e avaliação atual;
3. registrar resgate futuro;
4. confirmar carteira, diferença nominal e separação dos fluxos.

### E2E-05 — Isolamento

1. criar dados com A;
2. autenticar B em contexto/browser separado;
3. tentar URLs e IDs conhecidos de A;
4. confirmar respostas neutras e dashboard sem dados de A.

### E2E-06 — Recuperação e sessões

Verificar recuperação sem enumeração, reset, invalidação de sessão anterior, sair
de todas as sessões e acesso subsequente retornando 401.

## 9. Acessibilidade e visual

- Axe sem violações críticas/sérias nas páginas das jornadas.
- Navegação completa por teclado em formulário, modal, tabela e gráficos.
- Foco vai ao primeiro erro e retorna ao gatilho após fechar modal.
- Gráfico e tabela alternativa exibem os mesmos valores.
- Tema claro/escuro mantém contraste.
- Testar 320×568, 390×844, 768×1024 e 1440×900.
- Testar 200% de zoom, `prefers-reduced-motion` e textos longos plausíveis.
- Screenshots podem detectar regressão de layout, mas não devem substituir
  assertions semânticas.

## 10. Desempenho e concorrência

No conjunto de referência:

- `/dashboard` e relatório de 24 meses: objetivo p95 ≤ 500 ms no ambiente de
  benchmark, com plano de consulta registrado;
- lista paginada: p95 ≤ 250 ms;
- materializar janela comum: p95 ≤ 300 ms sem duplicatas;
- criar 60 parcelas: uma transação e p95 ≤ 500 ms.

Executar concorrência controlada para:

- duas materializações da mesma série/range;
- dois pagamentos da mesma fatura;
- edição/cancelamento simultâneo de ocorrência;
- criação concorrente de categoria com mesmo nome;
- reuso de conexões com contextos de usuários diferentes.

O objetivo é correção primeiro; números orientam regressão, não promessa pública
antes de medir infraestrutura real.

## 11. Cobertura e gates

Metas mínimas iniciais:

- funções de domínio: 90% de branches e 95% de linhas;
- serviços/repositórios: 80% de branches e linhas;
- handlers: ao menos um teste de contrato feliz e um de falha por operação;
- componentes: cobrir jornadas/estados, sem meta percentual artificial.

Gate de pull request:

```text
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:integration
pnpm build
```

E2E completo pode rodar em PRs que tocam jornada crítica e obrigatoriamente na
branch principal/release. Nenhum teste flaky é simplesmente reexecutado até
passar: deve ser isolado com issue e responsável, ou corrigido antes do gate.

## 12. Evidência de release

Guardar por release:

- versão/commit e lockfile;
- resultado dos gates;
- migrações aplicadas em ambiente efêmero;
- relatório de vulnerabilidades e secret scan;
- resultado E2E e acessibilidade;
- plano de consulta do dashboard no conjunto de referência;
- confirmação de backup/restore exigida pelo milestone.

