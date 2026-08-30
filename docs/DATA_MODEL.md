# Modelo de dados

Status: modelo lógico do MVP  
Banco: PostgreSQL  
ORM/migrações: Drizzle ORM e Drizzle Kit

## 1. Convenções

- Tabelas e colunas usam `snake_case`; propriedades TypeScript usam `camelCase`.
- IDs são UUIDs gerados pela aplicação e armazenados como `text`, compatíveis com
  os IDs do Better Auth.
- Toda tabela de domínio possui `owner_id`, `created_at` e `updated_at` quando
  mutável.
- Datas financeiras são `date`; meses são `date` sempre no primeiro dia.
- Valores monetários são `bigint` em centavos, maiores que zero e limitados ao
  maior inteiro seguro do JavaScript.
- Cancelamento usa `cancelled_at`; arquivamento de cadastros usa `archived_at`.
- Nomes normalizados são gerados no serviço com trim, colapso de espaços e
  lowercase Unicode consistente.
- Todas as referências entre entidades de usuário usam FK composta
  `(entity_id, owner_id)`, apoiada por `UNIQUE (id, owner_id)`. Isso impede vínculos
  entre titulares mesmo quando a aplicação erra.
- Colunas enum usam enums PostgreSQL quando o conjunto é fechado no MVP; valores
  públicos correspondem aos enums do OpenAPI.

## 2. Diagrama entidade-relacionamento

As tabelas `session`, `account` e `verification` do Better Auth foram omitidas do
diagrama para legibilidade.

```mermaid
erDiagram
  USER ||--|| USER_PREFERENCES : has
  USER ||--o{ CATEGORY : owns
  USER ||--o{ RECURRENCE_SERIES : owns
  USER ||--o{ TRANSACTION : owns
  USER ||--o{ CREDIT_CARD : owns
  USER ||--o{ CARD_INVOICE : owns
  USER ||--o{ INSTALLMENT_GROUP : owns
  USER ||--o{ INVESTMENT_TAXONOMY_ITEM : customizes
  USER ||--o{ INVESTMENT : owns

  CATEGORY ||--o{ TRANSACTION : classifies
  CATEGORY ||--o{ RECURRENCE_SERIES : templates
  RECURRENCE_SERIES ||--o{ TRANSACTION : generates
  RECURRENCE_SERIES o|--o{ RECURRENCE_SERIES : supersedes
  CREDIT_CARD ||--o{ CARD_INVOICE : has
  CREDIT_CARD ||--o{ TRANSACTION : charges
  CARD_INVOICE ||--o{ TRANSACTION : contains
  INSTALLMENT_GROUP ||--o{ TRANSACTION : splits_into

  INVESTMENT_TAXONOMY_ITEM o|--o{ INVESTMENT_TAXONOMY_ITEM : parent
  INVESTMENT_TAXONOMY_ITEM ||--o{ INVESTMENT : classifies
  INVESTMENT ||--o{ INVESTMENT_MOVEMENT : has
  INVESTMENT ||--o{ INVESTMENT_VALUATION : valued_by
```

## 3. Autenticação e preferências

### Tabelas Better Auth

`user`, `session`, `account` e `verification` serão geradas pela CLI do Better Auth
na versão fixada no lockfile e incorporadas ao schema Drizzle/migração inicial.
Não copie manualmente um schema de outra versão. Requisitos adicionais:

- o schema versionado é comparado com `getAuthTables()` da versão instalada por
  `test/unit/auth-schema.spec.ts`, que falha quando a biblioteca passa a exigir
  um campo ausente;
- IDs de usuário são UUIDs em texto gerados no servidor;
- e-mail é único conforme o schema do Better Auth;
- tabelas de autenticação não recebem RLS de domínio;
- acesso a elas ocorre somente pelo Better Auth e pelo serviço controlado de
  exclusão de conta.

### `user_preferences`

| Coluna | Tipo | Regra |
| --- | --- | --- |
| `user_id` | text PK/FK | `user.id`, cascade ao excluir conta |
| `timezone` | text | IANA válida; padrão `America/Sao_Paulo` |
| `locale` | text | `pt-BR` no MVP |
| `currency_code` | char(3) | `BRL` no MVP |
| `forecast_months` | smallint | 1–24; padrão 12 |
| `onboarding_completed_at` | timestamptz nullable | conclusão/dispensa do checklist |
| `created_at` | timestamptz | default `now()` |
| `updated_at` | timestamptz | atualizado pela aplicação |

Preferências são criadas na mesma transação do onboarding idempotente.

## 4. Categorias

### `categories`

| Coluna | Tipo | Regra |
| --- | --- | --- |
| `id` | text PK | UUID |
| `owner_id` | text FK | obrigatório |
| `kind` | `transaction_kind` | `income` ou `expense` |
| `name` | text | 1–60 caracteres após trim |
| `normalized_name` | text | usado para unicidade |
| `icon` | text | chave de ícone permitida, máx. 80 |
| `color` | text | cor semântica/token permitido, máx. 40 |
| `archived_at` | timestamptz nullable | arquivamento lógico |
| `created_at`, `updated_at` | timestamptz | auditoria técnica |

Constraints/índices:

- `UNIQUE (id, owner_id)`;
- índice parcial único `(owner_id, kind, normalized_name) WHERE archived_at IS NULL`;
- índice `(owner_id, kind, archived_at)`.

`kind` não pode mudar após criação. Categoria referenciada não é apagada
fisicamente.

## 5. Recorrências e lançamentos

### Enums

```text
transaction_kind = income | expense
payment_method = pix | credit_card | boleto | automatic_debit
```

Estado de lançamento é derivado de datas e não possui enum persistido.

### `recurrence_series`

| Coluna | Tipo | Regra |
| --- | --- | --- |
| `id` | text PK | UUID |
| `owner_id` | text FK | obrigatório |
| `kind` | transaction_kind | entrada ou despesa |
| `description` | text | 1–120 caracteres |
| `notes` | text nullable | até 2.000 caracteres |
| `amount_minor` | bigint | `> 0` e inteiro seguro |
| `category_id` | text | FK composta para categoria do mesmo titular/tipo |
| `preferred_day` | smallint | 1–31 |
| `start_month` | date | primeiro dia do mês |
| `end_month` | date nullable | primeiro dia, `>= start_month` |
| `payment_method` | payment_method nullable | obrigatório apenas para despesa |
| `credit_card_id` | text nullable | obrigatório apenas para cartão |
| `supersedes_series_id` | text nullable | série anterior ao split, mesmo titular |
| `archived_at` | timestamptz nullable | série encerrada/cancelada |
| `created_at`, `updated_at` | timestamptz | auditoria técnica |

Checks:

- mês deve ser primeiro dia (`date_trunc('month', value) = value`);
- entrada não possui pagamento/cartão;
- despesa exige pagamento;
- `credit_card` exige cartão e outros meios proíbem cartão;
- categoria deve possuir o mesmo `kind` (validado no serviço e por trigger de
  integridade, pois FK não compara enum entre tabelas);
- não permitir auto-referência em `supersedes_series_id`.

Índices:

- `(owner_id, archived_at, start_month, end_month)` para localizar séries ativas;
- `(credit_card_id, owner_id)` quando não nulo;
- `(supersedes_series_id)`.

### `transactions`

Representa uma entrada, despesa, ocorrência ou parcela concreta.

| Coluna | Tipo | Regra |
| --- | --- | --- |
| `id` | text PK | UUID |
| `owner_id` | text FK | obrigatório |
| `kind` | transaction_kind | entrada ou despesa |
| `description` | text | 1–120 caracteres |
| `notes` | text nullable | até 2.000 caracteres |
| `amount_minor` | bigint | `> 0` e inteiro seguro |
| `category_id` | text | mesma titularidade e tipo |
| `expected_on` | date | data esperada/compra |
| `settled_on` | date nullable | proibido em item de cartão |
| `payment_method` | payment_method nullable | obrigatório para despesa |
| `credit_card_id` | text nullable | cartão do mesmo titular |
| `invoice_id` | text nullable | fatura do mesmo cartão/titular |
| `recurrence_series_id` | text nullable | origem recorrente |
| `occurrence_month` | date nullable | primeiro dia do mês da série |
| `is_exception` | boolean | default false |
| `installment_group_id` | text nullable | compra parcelada |
| `installment_number` | smallint nullable | 1..`installment_count` |
| `installment_count` | smallint nullable | 2–60 |
| `cancelled_at` | timestamptz nullable | cancelamento lógico |
| `created_at`, `updated_at` | timestamptz | auditoria técnica |

Checks principais:

- entrada: sem `payment_method`, cartão, fatura ou parcelas;
- despesa: exige `payment_method`;
- cartão: exige `credit_card_id` e `invoice_id`, proíbe `settled_on`;
- não-cartão: proíbe cartão e fatura;
- recorrência: `recurrence_series_id` e `occurrence_month` aparecem juntos;
- parcela: grupo, número e total aparecem juntos;
- recorrência e parcela são mutuamente exclusivas;
- `is_exception` só pode ser true em ocorrência;
- `installment_number <= installment_count`.

Unicidade/índices:

- `UNIQUE (id, owner_id)`;
- índice parcial único `(recurrence_series_id, occurrence_month)` quando a série
  não é nula; cancelados continuam ocupando a chave;
- `(owner_id, kind, expected_on)` incluindo itens não cancelados;
- `(owner_id, settled_on)` quando não nulo e não cancelado;
- `(owner_id, category_id, expected_on)`;
- `(invoice_id, cancelled_at)`;
- `(installment_group_id, installment_number)` único quando grupo não nulo.

### `installment_groups`

| Coluna | Tipo | Regra |
| --- | --- | --- |
| `id` | text PK | UUID |
| `owner_id` | text FK | obrigatório |
| `description` | text | descrição-base |
| `total_amount_minor` | bigint | soma original |
| `installment_count` | smallint | 2–60 |
| `category_id` | text | categoria de saída |
| `credit_card_id` | text | cartão ativo na criação |
| `first_invoice_id` | text | fatura confirmada pelo usuário |
| `created_at`, `updated_at` | timestamptz | auditoria técnica |

O grupo não participa de agregações. Seus itens em `transactions` são a fonte de
verdade do fluxo.

## 6. Cartões e faturas

### `credit_cards`

| Coluna | Tipo | Regra |
| --- | --- | --- |
| `id` | text PK | UUID |
| `owner_id` | text FK | obrigatório |
| `nickname` | text | 1–60 caracteres |
| `issuer` | text | 1–80 caracteres |
| `brand` | text nullable | 1–40 caracteres |
| `last_four` | char(4) nullable | somente dígitos |
| `limit_amount_minor` | bigint nullable | `> 0`, informativo |
| `closing_day` | smallint | 1–31 |
| `due_day` | smallint | 1–31 |
| `color` | text | token/cor permitida |
| `archived_at` | timestamptz nullable | arquivamento lógico |
| `created_at`, `updated_at` | timestamptz | auditoria técnica |

Índices: `UNIQUE (id, owner_id)` e `(owner_id, archived_at, nickname)`.

Mudanças de fechamento/vencimento valem para faturas novas. Faturas existentes
mantêm as datas snapshot; uma fatura futura sem itens e sem pagamento pode ser
recalculada explicitamente.

### `card_invoices`

| Coluna | Tipo | Regra |
| --- | --- | --- |
| `id` | text PK | UUID |
| `owner_id` | text FK | obrigatório |
| `credit_card_id` | text | FK composta |
| `reference_month` | date | primeiro dia do mês do vencimento |
| `closes_on` | date | fechamento snapshot |
| `due_on` | date | `> closes_on` |
| `paid_on` | date nullable | pagamento integral |
| `created_at`, `updated_at` | timestamptz | auditoria técnica |

Constraints/índices:

- `UNIQUE (id, owner_id)`;
- `UNIQUE (credit_card_id, reference_month)`;
- `(owner_id, due_on, paid_on)`;
- não existe coluna de total ou estado.

Faturas podem ser criadas sob demanda pelo cálculo de ciclo mesmo antes de terem
itens. Uma rotina de manutenção pode remover faturas vazias, futuras e nunca
pagas; isso não é necessário para a correção.

## 7. Investimentos

### Enum

```text
investment_taxonomy_kind = class | instrument | benchmark
investment_movement_type = contribution | redemption
```

### `investment_taxonomy_items`

| Coluna | Tipo | Regra |
| --- | --- | --- |
| `id` | text PK | UUID |
| `owner_id` | text nullable | null para item global |
| `kind` | investment_taxonomy_kind | dimensão |
| `code` | text nullable | obrigatório/único para item global |
| `label` | text | 1–80 caracteres |
| `normalized_label` | text | unicidade do usuário |
| `parent_id` | text nullable | instrumento → classe |
| `sort_order` | smallint | ordem de apresentação |
| `archived_at` | timestamptz nullable | apenas itens próprios |
| `created_at`, `updated_at` | timestamptz | auditoria técnica |

Regras:

- item global: `owner_id IS NULL`, `code IS NOT NULL`, editável apenas por
  migração/seed;
- item próprio: `owner_id IS NOT NULL`, `code IS NULL`;
- apenas instrumento pode ter pai, e o pai deve ser classe global ou do mesmo
  titular;
- benchmark e classe não têm pai;
- unicidade global `(kind, code)` e parcial por usuário
  `(owner_id, kind, normalized_label) WHERE archived_at IS NULL`.

### `investments`

| Coluna | Tipo | Regra |
| --- | --- | --- |
| `id` | text PK | UUID |
| `owner_id` | text FK | obrigatório |
| `name` | text | 1–100 caracteres |
| `institution` | text | 1–100 caracteres |
| `class_id` | text | item de taxonomia `class` visível ao usuário |
| `instrument_id` | text | item `instrument` compatível com a classe |
| `benchmark_id` | text nullable | item `benchmark` visível ao usuário |
| `notes` | text nullable | até 2.000 caracteres |
| `archived_at` | timestamptz nullable | arquivamento lógico |
| `created_at`, `updated_at` | timestamptz | auditoria técnica |

As relações de taxonomia aceitam item global ou do titular e são validadas por
serviço/trigger. Índices: `(owner_id, archived_at)`, `(owner_id, class_id)` e
`UNIQUE (id, owner_id)`.

### `investment_movements`

| Coluna | Tipo | Regra |
| --- | --- | --- |
| `id` | text PK | UUID |
| `owner_id` | text FK | obrigatório |
| `investment_id` | text | FK composta |
| `type` | investment_movement_type | aporte ou resgate |
| `amount_minor` | bigint | `> 0` e inteiro seguro |
| `expected_on` | date | data prevista |
| `settled_on` | date nullable | data realizada |
| `notes` | text nullable | até 2.000 caracteres |
| `cancelled_at` | timestamptz nullable | cancelamento lógico |
| `created_at`, `updated_at` | timestamptz | auditoria técnica |

Índices: `(owner_id, expected_on, type)`, `(owner_id, settled_on)` e
`(investment_id, expected_on)`.

### `investment_valuations`

| Coluna | Tipo | Regra |
| --- | --- | --- |
| `id` | text PK | UUID |
| `owner_id` | text FK | obrigatório |
| `investment_id` | text | FK composta |
| `valued_on` | date | não pode estar no futuro do usuário |
| `amount_minor` | bigint | `>= 0` e inteiro seguro |
| `created_at`, `updated_at` | timestamptz | auditoria técnica |

Constraints/índices: `UNIQUE (investment_id, valued_on)` e índice
`(owner_id, valued_on DESC)`. Avaliação aceita zero para posição encerrada.

## 8. Row-Level Security

RLS é obrigatório em todas as tabelas de domínio, incluindo preferências. O papel
de runtime não é proprietário das tabelas e não possui `BYPASSRLS`.

Política conceitual para tabelas com proprietário obrigatório:

```sql
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions FORCE ROW LEVEL SECURITY;

CREATE POLICY transactions_owner_all ON transactions
  USING (
    owner_id = nullif(current_setting('app.current_user_id', true), '')
  )
  WITH CHECK (
    owner_id = nullif(current_setting('app.current_user_id', true), '')
  );
```

Para taxonomia, `SELECT` permite `owner_id IS NULL OR owner_id = current user`.
INSERT/UPDATE/DELETE permitem somente `owner_id = current user`; o seed global usa
papel de migração.

`withUserDb` deve:

1. validar que `userId` veio de sessão;
2. abrir transação Drizzle;
3. executar `set_config('app.current_user_id', userId, true)` parametrizado;
4. executar callback na mesma conexão/transação;
5. fazer commit/rollback, garantindo que o valor local não escape ao pool.

Repositórios ainda incluem `owner_id` nas cláusulas. Testes provam que ausência do
filtro não ultrapassa RLS e que ausência do contexto retorna zero linhas/falha.

## 9. Cascatas e retenção

- Exclusão confirmada da conta remove dados de domínio por cascade em uma tarefa
  transacional e revoga sessões antes de apagar o usuário.
- Exclusões CRUD de categoria, cartão, série e investimento usam restrição ou
  arquivamento; não usam cascade.
- Apagar uma série fisicamente é proibido enquanto houver ocorrências.
- Apagar cartão é proibido enquanto houver faturas/compras.
- Apagar investimento é proibido enquanto houver movimentos/avaliações.
- A política operacional de backup pode manter cópias criptografadas até o fim da
  retenção; isso deve ser informado na política de privacidade.

## 10. Migrações e seeds

- Schema Drizzle em arquivos por contexto, exportados por um índice único.
- `drizzle-kit generate` produz SQL; cada migração é revisada e commitada.
- CI aplica todas as migrações em PostgreSQL vazio e também sobre fixture da
  versão anterior quando houver mudança compatível.
- Produção usa `drizzle-kit migrate` em job único; nunca `push`.
- Seeds globais de taxonomia usam códigos estáveis e upsert idempotente.
- Categorias padrão são criadas por serviço de onboarding, não como linhas
  globais referenciadas por todos.
- Mudança destrutiva segue expandir → migrar/backfill → alterar aplicação →
  contrair em release posterior.

## 11. Consultas de relatório

Não criar tabela de totais no MVP. Relatórios usam CTEs/agregações sobre os dados
canônicos:

- série materializada antes da consulta;
- itens cancelados filtrados;
- despesas não-cartão agrupadas por `expected_on`/`settled_on`;
- itens de cartão ligados à fatura e agrupados por `due_on`/`paid_on`;
- movimentos agrupados separadamente;
- calendário mensal gerado no PostgreSQL para preencher meses sem dados.

Índices acima devem ser confirmados com `EXPLAIN (ANALYZE, BUFFERS)` usando o
conjunto de referência descrito em `TESTING.md` antes do gate beta.

