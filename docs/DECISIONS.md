# Registro de decisões

Este arquivo registra decisões de produto/arquitetura aceitas. Não é um histórico
de todas as mudanças. Ao substituir uma decisão, mantenha a anterior marcada como
superseded e aponte para a nova.

| ID | Decisão | Status |
| --- | --- | --- |
| D-001 | Documentação antes do scaffold | Accepted |
| D-002 | Monólito modular Nuxt/Nitro | Accepted |
| D-003 | Node + PostgreSQL provider-agnostic | Accepted |
| D-004 | Drizzle e migrações SQL versionadas | Accepted |
| D-005 | Better Auth com senha e Google | Accepted |
| D-006 | Contas pessoais isoladas no MVP | Accepted |
| D-007 | Brasil, pt-BR, BRL e regime de caixa | Accepted |
| D-008 | Previsto e realizado separados | Accepted |
| D-009 | Recorrência mensal materializada | Accepted |
| D-010 | Cartão reconhecido pela fatura | Accepted |
| D-011 | Parcelamento no MVP | Accepted |
| D-012 | Investimentos com movimentos e avaliações | Accepted |
| D-013 | E-mail por interface, Resend inicial | Accepted |
| D-014 | Antfu ESLint sem Prettier | Accepted |
| D-015 | RLS como segunda barreira de titularidade | Accepted |
| D-016 | Configuração privada validada a partir do processo | Accepted |

## D-001 — Documentação antes do scaffold

- **Data:** 2026-08-26
- **Contexto:** repositório vazio; todo o app dependerá do planejamento.
- **Decisão:** a primeira entrega contém somente documentação, OpenAPI e instruções
  para agentes. Scaffold inicia no primeiro milestone técnico.
- **Consequência:** nenhum comando de app é presumido até esse milestone; mudanças
  de requisito devem primeiro atualizar esta baseline.

## D-002 — Monólito modular Nuxt/Nitro

- **Data:** 2026-08-26
- **Decisão:** frontend Vue/Nuxt e API Nitro são uma unidade implantável, separada
  internamente por módulos de domínio e camadas.
- **Alternativas:** SPA + backend separado; microsserviços.
- **Motivo:** reduz coordenação, preserva tipos compartilhados e é suficiente para
  o volume/integrações do MVP.
- **Consequência:** não colocar regra em handlers/componentes; extração de serviço
  só diante de necessidade medida.

## D-003 — Node + PostgreSQL provider-agnostic

- **Data:** 2026-08-26
- **Decisão:** runtime Node/Nitro em container e PostgreSQL local/gerenciado.
- **Alternativas:** NuxtHub/Cloudflare; backend orientado ao Supabase.
- **Motivo:** portabilidade e suporte completo a transações/RLS/driver PostgreSQL.
- **Consequência:** não depender de APIs exclusivas de edge ou de um provedor no
  domínio; Supabase pode hospedar o PostgreSQL no futuro sem mudar a arquitetura.

## D-004 — Drizzle e migrações versionadas

- **Data:** 2026-08-26
- **Decisão:** schema code-first com Drizzle; gerar, revisar e commitar SQL.
- **Consequência:** `push` somente em banco local descartável; produção usa job de
  migração. Constraints e RLS são parte do schema versionado.

## D-005 — Better Auth com senha e Google

- **Data:** 2026-08-26
- **Decisão:** e-mail/senha, verificação, reset e Google OAuth no MVP.
- **Alternativas:** somente e-mail; magic link.
- **Consequência:** Better Auth é proprietário do schema/fluxo de sessão conforme
  a versão fixada. O app não implementa hash, token ou OAuth manualmente.

## D-006 — Contas pessoais isoladas no MVP

- **Data:** 2026-08-26
- **Decisão:** cada usuário acessa apenas seus dados. Não há workspace/família.
- **Consequência:** todas as entidades têm `owner_id`. Compartilhamento futuro
  exigirá migração explícita para `workspace_id`, papéis e convites; não simular
  compartilhamento reutilizando `owner_id`.

## D-007 — Brasil, pt-BR, BRL e regime de caixa

- **Data:** 2026-08-26
- **Decisão:** textos em pt-BR, identificadores em inglês, moeda única BRL e
  resultado por movimentação de caixa.
- **Consequência:** dinheiro em centavos; datas civis no timezone do usuário;
  competência e multi-moeda ficam adiados.

## D-008 — Previsto e realizado separados

- **Data:** 2026-08-26
- **Decisão:** lançamento/movimento possui data esperada e data efetiva opcional;
  relatórios retornam os dois conjuntos.
- **Consequência:** atraso é derivado e não deve ser persistido como estado
  independente. Alterar data efetiva pode mover o realizado de mês sem mudar o
  previsto.

## D-009 — Recorrência mensal materializada

- **Data:** 2026-08-26
- **Decisão:** template mensal + ocorrências concretas, geradas por 12 meses e sob
  demanda, com edição de ocorrência/futuras/série.
- **Alternativas:** calcular séries somente em leitura; criar tudo infinitamente;
  cron obrigatório.
- **Motivo:** faturas, realização e exceções precisam de identidade persistente.
- **Consequência:** unique por série/mês, snapshot por ocorrência e split para
  mudanças futuras. Realizados nunca são reescritos.

## D-010 — Cartão reconhecido pela fatura

- **Data:** 2026-08-26
- **Decisão:** no previsto, itens impactam o vencimento; no realizado, o pagamento
  integral. A data de compra serve ao ciclo/detalhe.
- **Alternativas:** reconhecer na compra; oferecer caixa/competência alternáveis.
- **Consequência:** total da fatura deriva dos itens e a fatura não cria nova
  despesa. Pagamento parcial/estorno não entram no MVP.

## D-011 — Parcelamento no MVP

- **Data:** 2026-08-26
- **Decisão:** compra pontual de cartão pode gerar 2–60 parcelas em faturas
  consecutivas; resto de centavos vai para as primeiras.
- **Consequência:** grupo e itens persistidos, transação atômica e recorrência
  mutuamente exclusiva.

## D-012 — Investimentos com movimentos e avaliações

- **Data:** 2026-08-26
- **Decisão:** posição, aporte, resgate e histórico de avaliações manuais, com
  taxonomia global + personalizada.
- **Alternativas:** somente valor atual; carteira completa por quantidade/preço.
- **Consequência:** CDI é benchmark, CDB é instrumento e Renda fixa é classe.
  Diferença nominal não é anunciada como rentabilidade percentual.

## D-013 — E-mail por interface, Resend inicial

- **Data:** 2026-08-26
- **Decisão:** domínio/auth dependem de `EmailService`; console/harness em dev e
  Resend como primeiro adaptador produtivo.
- **Consequência:** trocar provedor não altera os fluxos. Produção falha se o
  provider local estiver ativo.

## D-014 — Antfu ESLint sem Prettier

- **Data:** 2026-08-26
- **Decisão:** `@antfu/eslint-config` cuida de lint e estilo.
- **Consequência:** não instalar Prettier nem manter configuração duplicada;
  formatar pelo ESLint e revisar upgrades do preset.

## D-015 — RLS como segunda barreira de titularidade

- **Data:** 2026-08-26
- **Decisão:** filtro da aplicação + FK composta + PostgreSQL RLS/`FORCE RLS`.
- **Alternativa:** somente filtro nos repositórios.
- **Motivo:** reduzir impacto de uma query acidentalmente não filtrada.
- **Consequência:** toda operação de domínio roda em transação com `SET LOCAL`; CI
  precisa de PostgreSQL real e testes do pool/contexto.

## D-016 — Configuração privada validada a partir do processo

- **Data:** 2026-08-29
- **Contexto:** `docs/OPERATIONS.md` define os nomes das variáveis de ambiente
  (`DATABASE_URL`, `BETTER_AUTH_SECRET` e outras). O `runtimeConfig` do Nuxt
  materializa seus defaults no build e, em produção, é imutável e só aceita
  sobrescrita por variáveis com o prefixo `NUXT_`.
- **Decisão:** a configuração privada é lida e validada de `process.env` por
  `server/utils/env.ts`, invocado por um plugin Nitro no startup. O
  `runtimeConfig` guarda apenas o que a interface precisa ler
  (`public.appUrl` e `public.appVersion`).
- **Alternativas:** duplicar cada variável com prefixo `NUXT_`; mutar o
  `runtimeConfig` no startup, o que falha no build de produção.
- **Consequência:** nenhum valor privado entra em `runtimeConfig.public` nem é
  embutido no bundle; o processo falha no startup quando a configuração é
  inválida. Código de servidor obtém configuração por `serverEnv()`.

## Itens adiados que exigem nova decisão

- modelo `workspace` e papéis para compartilhamento familiar;
- contas bancárias, transferências e semântica de saldo;
- importação/Open Finance e estratégia de deduplicação/conciliação;
- múltiplas moedas e fonte de câmbio;
- pagamento parcial, juros, estornos e créditos de fatura;
- eventos avançados e cotação de investimentos;
- fila/worker para notificações e sincronizações;
- provedor de produção, SLOs finais e região de dados;
- idempotency keys gerais para POST;
- exportação portável e política final de retenção/LGPD.
- licença do código/repositório antes da primeira distribuição pública.
