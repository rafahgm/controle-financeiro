# Convenções e contratos da API

O contrato executável do MVP está em [`openapi.yaml`](openapi.yaml). Este
documento explica decisões que não ficam claras apenas pelo schema.

## 1. Superfícies HTTP

- Better Auth é montado em `/api/auth/**` conforme sua integração oficial. Seus
  endpoints são gerados pela biblioteca e não são duplicados no OpenAPI do
  domínio.
- A API de produto fica em `/api/v1/**`.
- Health checks ficam em `/api/health/live` e `/api/health/ready`.
- Todas as rotas de produto exigem cookie de sessão; health checks são públicos.
- O browser usa `$fetch` com cookies same-origin. Não guardar token de sessão em
  localStorage.

## 2. Formato e nomes

- JSON UTF-8, propriedades em `camelCase`.
- Datas civis: `YYYY-MM-DD`.
- Meses: `YYYY-MM`.
- Timestamps: ISO 8601 UTC, como `2026-08-26T14:30:00Z`.
- Valores monetários: inteiro `amountMinor` em centavos; moeda vem como `BRL` nos
  DTOs agregados quando necessário.
- IDs: UUID em string, tratados como opacos pelo cliente.
- Campos ausentes em PATCH não mudam; `null` limpa somente campos declarados como
  anuláveis.
- Comandos financeiros rejeitam propriedades desconhecidas.

Respostas de item usam:

```json
{
  "data": {
    "id": "7b49ae81-14eb-4ae2-8909-b184683beec7"
  }
}
```

Coleções usam:

```json
{
  "data": [],
  "page": {
    "nextCursor": null
  }
}
```

Endpoints de relatório retornam um DTO agregado dentro de `data`, sem paginação.
DELETE bem-sucedido retorna `204 No Content`.

## 3. Erros

Erros usam `application/problem+json`, compatível com Problem Details:

```json
{
  "type": "https://controle-financeiro.local/problems/validation",
  "title": "Dados inválidos",
  "status": 422,
  "detail": "Revise os campos informados.",
  "instance": "/api/v1/transactions",
  "code": "VALIDATION_ERROR",
  "requestId": "req_01J...",
  "errors": [
    {
      "path": "amountMinor",
      "code": "too_small",
      "message": "O valor deve ser maior que zero."
    }
  ]
}
```

| Status | Uso |
| --- | --- |
| 400 | combinação semanticamente inválida ou query malformada |
| 401 | sessão ausente, expirada ou inválida |
| 403 | ação proibida sem confirmar se o recurso existe |
| 404 | recurso inexistente para o usuário atual |
| 409 | conflito de unicidade/estado ou alteração concorrente |
| 422 | campos não atendem ao schema |
| 429 | limite de requisições excedido |
| 500 | erro inesperado, sempre com `requestId` |
| 503 | dependência indisponível no readiness ou ação que a exige |

Nunca retorne stack trace, SQL, detalhes do provedor ou identificador de outro
titular.

## 4. Sessão e contexto

O handler chama `requireSession(event)`, que devolve `actor.userId` e
preferências. O servidor ignora qualquer `ownerId`, `userId`, timezone, locale ou
moeda enviados fora das propriedades explicitamente previstas.

A sessão também alimenta `withUserDb`, que abre a transação e configura RLS. Uma
rota autenticada que não usa esse wrapper para dados de domínio é um erro de
arquitetura.

Contas por senha precisam de e-mail verificado para `/api/v1/**`. Contas Google
seguem a marca de verificação fornecida pelo fluxo seguro do Better Auth.

## 5. Paginação, filtros e ordenação

- Paginação por cursor opaco, estável pela tupla de ordenação e ID.
- `limit`: padrão 25, mínimo 1, máximo 100.
- Listas financeiras ordenam por data descendente, depois `createdAt` e `id`, salvo
  endpoint que documente outra ordem.
- Intervalos `from`/`to` são inclusivos; `fromMonth`/`toMonth` também.
- Filtros repetidos podem ser arrays separados por vírgula somente quando o
  OpenAPI indicar; não inventar sintaxes por endpoint.
- `includeArchived=false` e `includeCancelled=false` são padrões.
- Estado é calculado no servidor com o timezone do usuário.

Cursor inválido retorna 400. Cursor pertencente a outra combinação de filtros não
é reutilizável e também retorna 400.

## 6. Operações de escrita

- POST retorna 201 e o recurso criado.
- PATCH retorna 200 e o snapshot atualizado.
- Ações de realizar/pagar usam `PUT .../settlement` ou `PUT .../payment`, pois
  definir uma data novamente é idempotente para o mesmo valor.
- Desfazer realização/pagamento usa DELETE no sub-recurso correspondente.
- DELETE do recurso financeiro significa cancelar/arquivar conforme o tipo; não
  é exclusão física comum.
- O cliente bloqueia reenvio enquanto aguarda resposta, mas constraints e
  transações continuam sendo a proteção contra concorrência.
- O MVP não promete idempotência geral para dois POSTs com corpos iguais. O
  cliente deve gerar uma ação por gesto; idempotency keys ficam para evolução.

### Alterações de recorrência

- `PATCH /recurrences/{id}?scope=series` reconcilia toda a série sem tocar em
  realizados/exceções.
- `PATCH /recurrences/{id}?scope=future&fromMonth=YYYY-MM` divide a série.
- DELETE usa os mesmos query params para encerrar/cancelar.
- Alterar uma única ocorrência usa o endpoint normal da transação e marca a
  exceção.

### Cartão

- Antes de criar compra, a interface consulta
  `/credit-cards/{id}/invoice-suggestion?purchaseOn=...`.
- A criação envia `invoiceReferenceMonth` confirmado. O servidor recalcula as
  datas e cria/obtém a fatura atomicamente.
- `installmentCount=1` cria uma transação; valores de 2 a 60 criam grupo e itens.
- `PUT /invoices/{id}/payment` não cria outra despesa.

## 7. Agregações

### Relatório mensal

`GET /reports/monthly` garante ocorrências do período e devolve todos os meses,
inclusive zeros. Intervalo máximo: 60 meses. `includeBreakdown=true` adiciona
agrupamentos; o padrão false mantém o payload compacto.

Os campos `expected` e `actual` usam as fórmulas de `DOMAIN_RULES.md`; não devem
ser recalculados no cliente.

### Dashboard

`GET /dashboard?referenceMonth=YYYY-MM` devolve:

- KPIs do mês;
- série temporal já ordenada;
- despesas por categoria;
- alocação por classe de investimento;
- faturas próximas;
- lançamentos atrasados;
- posições com avaliação desatualizada.

O cliente transforma esses arrays apenas em marcas/labels do TanStack Charts.

## 8. Cache e consistência

- Dados autenticados usam `Cache-Control: private, no-store` no MVP.
- Endpoints não usam cache compartilhado/CDN.
- Após uma escrita, a resposta contém o snapshot canônico e a interface invalida
  queries de lista, dashboard e relatório afetadas.
- Queries que materializam recorrências podem escrever antes de ler, mas mantêm a
  semântica externa de GET porque a escrita é determinística, idempotente e não
  observável como nova intenção do usuário.

## 9. Evolução do contrato

- Mudança aditiva opcional pode ocorrer em `/v1`.
- Remover/renomear campo, mudar enum ou semântica exige nova versão ou período de
  compatibilidade explícito.
- O OpenAPI deve ser validado em CI e gerar tipos de teste/cliente apenas se o
  código gerado for determinístico e commitado conforme decisão futura.
- Better Auth evolui separadamente; upgrade deve regenerar e revisar seu schema.

