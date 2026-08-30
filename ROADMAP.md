# Roadmap do Controle Financeiro

O roadmap é orientado por dependências e gates, não por datas. Uma fase só termina
quando comportamento, testes, documentação e operação aplicáveis estão alinhados.
Não iniciar várias verticais incompletas se o gate da base anterior ainda falha.

Cada entrega e cada item de gate tem uma caixa de seleção. Marque um item apenas
quando ele estiver realmente pronto conforme a definição de pronto do `AGENTS.md`.
Uma fase só pode ser declarada concluída quando todas as suas caixas estão
marcadas.

## Visão de releases

```mermaid
flowchart LR
  M0[M0 Baseline documental]
  M1[M1 Fundação]
  M2[M2 Identidade e isolamento]
  M3[M3 Núcleo financeiro]
  M4[M4 Recorrências]
  M5[M5 Cartões e faturas]
  M6[M6 Investimentos]
  M7[M7 Relatórios e dashboard]
  M8[M8 Hardening e beta MVP]
  P1[Pós-MVP: contas e planejamento]
  P2[Produto: colaboração e automação]
  P3[Produto avançado]

  M0 --> M1 --> M2 --> M3 --> M4 --> M5 --> M6 --> M7 --> M8
  M8 --> P1 --> P2 --> P3
```

## MVP

### M0 — Baseline documental

**Status:** concluído em 2026-08-26.

**Objetivo:** tornar o produto decision-complete antes do scaffold.

Entregas:

- [x] especificação, arquitetura, domínio, modelo, API/OpenAPI e UX;
- [x] segurança, testes, operações e decisões;
- [x] `AGENTS.md` e symlink `CLAUDE.md`;
- [x] roadmap do MVP e produto final.

Gate:

- [x] todos os documentos ligados pelo README;
- [x] requisito funcional mapeável para domínio, dados, endpoint, UX e teste;
- [x] OpenAPI válido e sem referências quebradas;
- [x] decisões sem contradições conhecidas;
- [x] nenhum arquivo/configuração de Prettier.

### M1 — Fundação do repositório

**Status:** concluído em 2026-08-30.

**Objetivo:** criar uma aplicação vazia, executável e testável, sem antecipar
features.

Entregas:

- [x] inicializar Git, Nuxt 4, Nuxt UI 4, TypeScript estrito e pnpm;
- [x] configurar estrutura Nuxt 4 (`app`, `server`, `shared`, `test`);
- [x] configurar `@antfu/eslint-config`, sem Prettier;
- [x] adicionar TanStack Charts Vue, Zod, Vitest, Nuxt Test Utils e Playwright;
- [x] Docker Compose com PostgreSQL e health check;
- [x] Drizzle ORM/Kit, config separando runtime e migração;
- [x] `runtimeConfig` validado e `.env.example`;
- [x] CI inicial: install, lint, typecheck, unit, integração, build e OpenAPI;
- [x] shell Nuxt UI responsivo, temas e páginas placeholder somente para navegação;
- [x] health endpoints live/ready e logging estruturado/redigido.

Gate:

- [x] clone limpo sobe app e banco seguindo README;
- [x] CI verde sem warning ignorado;
- [x] build de produção inicia como container não-root;
- [x] readiness detecta banco indisponível;
- [x] nenhuma dependência/configuração de Prettier;
- [x] primeira migração vazia/infra aplica em banco limpo.

### M2 — Identidade, onboarding e isolamento

**Status:** entregas concluídas em 2026-08-30; gate aguardando a validação do
callback do Google em ambiente controlado.

**Objetivo:** estabelecer titularidade antes de persistir qualquer dado financeiro.

Entregas:

- [x] Better Auth + Drizzle, schema gerado na versão fixada;
- [x] cadastro/login por senha, verificação, reset e Google OAuth;
- [x] logout atual, revogação de sessões e exclusão de conta;
- [x] `EmailService`, console/harness e Resend;
- [x] preferências, temas e onboarding idempotente;
- [x] categorias padrão copiadas por usuário;
- [x] `requireSession`, `withUserDb`, runtime role e migration role;
- [x] RLS/`FORCE RLS`, helpers de repository e Problem Details;
- [x] rate limit/headers de segurança conforme ambiente.

Gate:

- [x] fluxos de senha e sessão testados sem serviço de e-mail externo no CI;
- [ ] callback Google validado em staging/configuração controlada;
- [x] usuário não verificado não acessa API de domínio;
- [x] testes com dois usuários provam isolamento na API, repository e SQL sem filtro;
- [x] conexão reutilizada não vaza contexto RLS;
- [x] exclusão revoga sessões e remove dados fixture do banco ativo.

### M3 — Categorias e lançamentos pontuais

**Objetivo:** entregar o primeiro fluxo financeiro completo e reconciliável.

Entregas:

- [ ] CRUD/arquivamento/restauração de categorias;
- [ ] entradas pontuais previstas/realizadas/canceladas;
- [ ] saídas PIX, boleto e débito automático;
- [ ] filtros, paginação e estados derivados;
- [ ] telas de entradas/saídas e formulários mobile/desktop;
- [ ] serviço de dinheiro, datas e relógio injetável;
- [ ] primeira versão do relatório mensal sem recorrência/cartão/investimento;
- [ ] testes de contratos, constraints e acessibilidade.

Gate:

- [ ] nenhum float no fluxo de dinheiro;
- [ ] datas permanecem estáveis em timezones testados;
- [ ] categoria usada é arquivada sem romper histórico;
- [ ] esperado/realizado em meses diferentes aparece corretamente;
- [ ] lista, formulário e relatório tratam vazio/loading/erro/sucesso;
- [ ] OpenAPI e implementação estão sincronizados.

### M4 — Recorrências mensais

**Objetivo:** automatizar entradas/saídas mensais com histórico imutável.

Entregas:

- [ ] `recurrence_series`, ocorrência e janela de geração;
- [ ] criação e consulta materializando 12 meses/sob demanda;
- [ ] edição/cancelamento de ocorrência, futuras e série;
- [ ] split de série, exceções e preservação de realizados;
- [ ] página de séries e UX de escopo/impacto;
- [ ] concorrência/idempotência e índices;
- [ ] integração das ocorrências ao relatório.

Gate:

- [ ] dias 29–31, bissexto e virada de ano cobertos;
- [ ] duas gerações concorrentes não duplicam ocorrência;
- [ ] alteração futura não muda snapshot realizado;
- [ ] cancelado não é regenerado nem somado;
- [ ] previsão de 12 meses concilia com ocorrências detalhadas;
- [ ] E2E de mudança futura aprovado.

### M5 — Cartões, faturas e parcelas

**Objetivo:** representar crédito no regime de caixa sem dupla contagem.

Entregas:

- [ ] CRUD/arquivamento de cartões;
- [ ] cálculo e endpoint de sugestão de fatura;
- [ ] faturas sob demanda, estados e detalhe;
- [ ] compra à vista e seleção explícita de fatura;
- [ ] grupo de parcelas, divisão de centavos e faturas consecutivas;
- [ ] despesas recorrentes associadas às faturas;
- [ ] pagamento integral e desfazer pagamento;
- [ ] cards/listas/gráficos de fatura e integração com relatórios/dashboard parcial.

Gate:

- [ ] matriz de fechamento/vencimento, meses curtos e virada do ano verde;
- [ ] R$ 100,00/3 soma exatamente R$ 100,00;
- [ ] fatura paga é imutável até desfazer pagamento;
- [ ] total derivado sempre igual aos itens ativos;
- [ ] compra não aparece no mês da compra e novamente na fatura;
- [ ] previsto usa vencimento e realizado usa pagamento;
- [ ] E2E de cartão parcelado aprovado.

### M6 — Investimentos

**Objetivo:** acompanhar carteira manual e seu efeito separado no caixa.

Entregas:

- [ ] seed global de classes, instrumentos e benchmarks;
- [ ] taxonomia personalizada com RLS;
- [ ] CRUD/arquivamento de posições;
- [ ] aportes e resgates previstos/realizados/cancelados;
- [ ] avaliações manuais e valor atual;
- [ ] diferença nominal explicada;
- [ ] carteira, detalhe, movimentos e gráfico de alocação;
- [ ] integração ao relatório e dashboard.

Gate:

- [ ] classe/instrumento/benchmark não são confundidos;
- [ ] item global é legível e imutável; item próprio permanece isolado;
- [ ] avaliação futura é rejeitada e a última válida é selecionada;
- [ ] aportes/resgates não alteram resultado operacional;
- [ ] total cash flow inclui investment net uma única vez;
- [ ] E2E de investimento aprovado.

### M7 — Resultado e dashboard completos

**Objetivo:** transformar dados corretos em visão clara e acessível.

Entregas:

- [ ] endpoint mensal com calendário de zeros e breakdown opcional;
- [ ] tabela mês a mês histórica/atual/futura;
- [ ] endpoint de dashboard com DTO dedicado;
- [ ] KPIs previsto/realizado;
- [ ] gráficos TanStack de fluxo, categorias e alocação;
- [ ] faturas próximas, atrasos e avaliações desatualizadas;
- [ ] tabelas/resumos equivalentes aos gráficos;
- [ ] navegação por período, invalidação após mutações e impressão útil.

Gate:

- [ ] cada total é rastreável a itens e concilia com relatório;
- [ ] gráfico e tabela acessível têm os mesmos valores;
- [ ] intervalo máximo e paginação protegem desempenho;
- [ ] objetivo p95 medido no conjunto de referência;
- [ ] Axe sem falha crítica/séria e jornada por teclado aprovada;
- [ ] UI funcional em 320 px, desktop, temas e 200% zoom.

### M8 — Hardening e beta do MVP

**Objetivo:** liberar uma versão segura, operável e recuperável.

Entregas:

- [ ] E2E completo das seis jornadas;
- [ ] revisão de ameaça, CSP, headers, rate limits e redaction;
- [ ] imagem OCI, staging e pipeline de release por digest;
- [ ] migração one-shot e estratégia de rollback;
- [ ] logs, métricas, alertas e runbook de incidente;
- [ ] backup, retenção e restore drill;
- [ ] política de privacidade/termos revisados externamente;
- [ ] revisão de performance/índices;
- [ ] documentação reconciliada com o comportamento final.

Gate de release MVP:

- [ ] lint, typecheck, unit, integração, E2E e build verdes;
- [ ] zero vulnerabilidade crítica conhecida aberta;
- [ ] isolamento multiusuário e logs sem conteúdo sensível comprovados;
- [ ] backup restaurado dentro do RTO inicial;
- [ ] smoke em staging e produção aprovado;
- [ ] requisitos do `PRODUCT_SPEC.md` rastreados e aceitos;
- [ ] nenhuma pendência financeira crítica ou decisão implícita.

## Definição funcional do MVP

Ao terminar M8, uma pessoa consegue:

1. criar e proteger sua conta;
2. cadastrar categorias, entradas e despesas pontuais/recorrentes;
3. controlar compras, parcelas e faturas de vários cartões;
4. registrar posições, aportes, resgates e valores de investimentos;
5. comparar previsto e realizado mês a mês;
6. visualizar histórico e 12 meses futuros em dashboard acessível;
7. comprovar cada total por seus itens sem visualizar dados de outro usuário.

## Produto final — evolução priorizada

### P1 — Contas, importação e planejamento

Pré-requisito: MVP estável e modelo de fluxo validado.

- [ ] contas bancárias/carteiras com saldo inicial;
- [ ] transferências neutras no resultado e saldo por conta;
- [ ] importação CSV/OFX com prévia, mapeamento e deduplicação;
- [ ] conciliação manual entre importado e lançado;
- [ ] orçamento mensal por categoria e rollover configurável;
- [ ] metas, reserva de emergência e calendário financeiro;
- [ ] exportação CSV/PDF e exportação portável da conta;
- [ ] notificações de vencimento e previsão negativa.

Decisões necessárias antes: regime de saldo, transferências, identificador de
duplicidade, fila/worker e canal/consentimento de notificações.

### P2 — Colaboração e automação

- [ ] migração de `owner_id` para espaços pessoais/workspaces sem perder histórico;
- [ ] famílias com convite, owner/admin/member/viewer e trilha de auditoria;
- [ ] regras de divisão/atribuição de despesas;
- [ ] Open Finance com consentimento, renovação, revogação e sincronização observável;
- [ ] categorização sugerida e regras automáticas confirmáveis;
- [ ] anexos e OCR de comprovantes com retenção segura;
- [ ] PWA, lançamentos rápidos e modo offline com estratégia de conflitos;
- [ ] API pública, webhooks, idempotency keys e integrações contábeis.

Decisões necessárias antes: base legal/fornecedor Open Finance, modelo de
workspace/autorização, storage de arquivos, fila, conflito offline e rate limits
públicos.

### P3 — Patrimônio e inteligência avançados

- [ ] posições por quantidade, preço médio, corretora e conta de custódia;
- [ ] cotações, proventos, eventos corporativos e benchmarks históricos;
- [ ] rentabilidade TWR/XIRR claramente definida;
- [ ] alocação-alvo, rebalanceamento e relatórios tributários informativos;
- [ ] multi-moeda com fonte/versionamento de câmbio;
- [ ] detecção de anomalias e previsões probabilísticas explicáveis;
- [ ] simulações e cenários sem misturar previsão com dados reais;
- [ ] multilíngue e expansão regional.

Qualquer funcionalidade de inteligência deve mostrar origem, grau de confiança e
possibilidade de correção. Não fornecer recomendação regulada ou prometer retorno
sem revisão jurídica e de produto específica.

## Itens continuamente transversais

Em todas as fases:

- revisar acessibilidade e mobile junto da feature, não ao final;
- atualizar OpenAPI/documentação no mesmo PR;
- adicionar regressão para todo bug financeiro/autorização;
- medir consultas antes de adicionar cache ou tabela de agregado;
- manter dependências e imagens atualizadas de forma controlada;
- registrar decisão quando mudar semântica, fronteira ou provedor;
- preservar compatibilidade de migração durante rollouts;
- revisar coleta de dados antes de adicionar analytics/observabilidade.
