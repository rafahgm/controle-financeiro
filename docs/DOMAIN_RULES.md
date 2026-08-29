# Regras de domínio financeiro

Este documento é a fonte canônica da semântica financeira. O modelo de dados,
API, interface e testes devem produzir exatamente os comportamentos descritos
aqui.

## 1. Glossário

| Termo de interface | Termo técnico | Definição |
| --- | --- | --- |
| Entrada | `income` | Dinheiro que entra no fluxo operacional |
| Saída/Despesa | `expense` | Dinheiro que sai do fluxo operacional |
| Previsto | `planned` | Possui data esperada, mas ainda não foi efetivado |
| Realizado | `settled` | Possui data efetiva de recebimento/pagamento |
| Atrasado | `overdue` | Previsto, não cancelado e com data de impacto anterior a hoje |
| Cancelado | `cancelled` | Preservado no histórico, excluído de todos os totais |
| Série | `recurrence series` | Template mensal que origina ocorrências |
| Ocorrência | `occurrence` | Lançamento concreto de uma série em um mês |
| Fatura | `invoice` | Conjunto de itens de cartão com fechamento e vencimento |
| Parcela | `installment` | Parte de uma compra pontual distribuída entre faturas |
| Aporte | `contribution` | Caixa transferido para uma posição de investimento |
| Resgate | `redemption` | Caixa retirado de uma posição de investimento |
| Avaliação | `valuation` | Valor manual de uma posição em uma data |
| Resultado operacional | `operational net` | Entradas menos despesas, sem aportes/resgates |
| Fluxo de investimentos | `investment net` | Resgates menos aportes |
| Fluxo total | `total cash flow` | Resultado operacional mais fluxo de investimentos |

“Realizado” não significa conciliação bancária. Significa apenas que o usuário
confirmou a data efetiva.

## 2. Dinheiro

### Representação

- A API e o domínio usam `amountMinor`: inteiro positivo em centavos.
- O PostgreSQL usa `bigint` com `CHECK (amount_minor > 0)` e limite máximo
  `9_007_199_254_740_991`, preservando conversão segura para `number` no
  JavaScript.
- O MVP aceita somente `BRL`; o código de moeda vem das preferências e não pode
  variar por lançamento.
- Campos de entrada formatados (`R$ 1.234,56`) são convertidos para `123456` sem
  passar por aritmética binária em reais.
- Valores derivados podem ser negativos, mas valores persistidos de lançamento,
  parcela, movimento ou avaliação são sempre não negativos e, quando representam
  fluxo, estritamente maiores que zero.
- O tipo define o sinal: entrada e resgate somam; despesa e aporte subtraem.

### Divisão de parcelas

Para valor `V` e quantidade `N`:

```text
base = floor(V / N)
remainder = V mod N
installment[i] = base + 1, para i <= remainder
installment[i] = base, para os demais
```

Assim, os centavos restantes ficam nas primeiras parcelas e a soma é exatamente
`V`.

Exemplo: R$ 100,00 em 3 parcelas gera R$ 33,34, R$ 33,33 e R$ 33,33.

## 3. Datas, meses e timezone

- Timestamps técnicos (`createdAt`, `updatedAt`, sessões) são `timestamptz` em UTC.
- Datas financeiras (`expectedOn`, `settledOn`, `closesOn`, `dueOn`, `valuedOn`)
  são `date`, sem horário.
- Mês de referência usa `YYYY-MM` e representa o calendário civil do usuário.
- “Hoje” é calculado no timezone da preferência do usuário; o padrão é
  `America/Sao_Paulo`.
- O servidor recebe e devolve datas ISO `YYYY-MM-DD`. Não use `Date` do JavaScript
  para fazer aritmética de calendário sem uma biblioteca/API que preserve data
  civil e timezone explícito.
- Intervalos de relatórios são inclusivos por mês: `fromMonth <= month <= toMonth`.
- O limite de uma consulta pública é 60 meses; o padrão do dashboard é seis meses
  anteriores, mês atual e 12 meses futuros.

### Ajuste de dia

`clampDay(year, month, preferredDay)` retorna o menor valor entre o dia preferido
e o último dia do mês. O dia preferido original nunca é substituído no template.

Exemplo para uma série com dia 31:

| Mês | Data gerada |
| --- | --- |
| 2027-01 | 2027-01-31 |
| 2027-02 | 2027-02-28 |
| 2027-03 | 2027-03-31 |
| 2028-02 | 2028-02-29 |

Feriados, finais de semana e antecipação/postergação por instituição não são
ajustados no MVP.

## 4. Estado de lançamentos

O estado de API é derivado, não uma coluna mutável independente:

1. `cancelled`, se `cancelledAt` existe;
2. `settled`, se uma entrada/despesa não-cartão possui `settledOn`;
3. para item de cartão, `settled` se a fatura possui `paidOn`;
4. `overdue`, se a data de impacto prevista é anterior a hoje;
5. `planned` nos demais casos.

A data de impacto prevista é:

- `expectedOn` para entrada, despesa não-cartão e movimento de investimento;
- `invoice.dueOn` para item de cartão.

A data de impacto realizada é:

- `settledOn` para entrada, despesa não-cartão e movimento de investimento;
- `invoice.paidOn` para item de cartão.

### Realizar e desfazer

- Realizar exige uma data efetiva.
- A data efetiva pode ser anterior ou posterior à esperada.
- Desfazer remove a data efetiva e devolve o item a previsto/atrasado.
- Itens cancelados devem ser restaurados antes de realizar.
- Item de cartão não pode ser realizado individualmente; a ação ocorre na fatura.
- Lançamento realizado é historicamente protegido. Para mudar valor, tipo,
  categoria ou meio de pagamento, o usuário primeiro desfaz a realização.

### Cancelamento

- Cancelar preenche `cancelledAt` e exclui o item de todas as agregações.
- Restaurar limpa `cancelledAt` somente se dependências ainda forem válidas.
- Uma fatura paga torna seus itens imutáveis. O pagamento deve ser desfeito antes
  de editar, cancelar ou restaurar um item.
- Arquivamento de categoria, cartão ou investimento não cancela dados existentes.

## 5. Resultado mensal

O MVP usa regime de caixa. Para cada mês `M`:

```text
expectedIncome(M) = soma das entradas não canceladas com expectedOn em M
expectedExpense(M) = despesas não-cartão por expectedOn em M
                   + itens de faturas por invoice.dueOn em M

actualIncome(M) = soma das entradas não canceladas com settledOn em M
actualExpense(M) = despesas não-cartão por settledOn em M
                 + itens de faturas por invoice.paidOn em M

expectedOperationalNet = expectedIncome - expectedExpense
actualOperationalNet = actualIncome - actualExpense

expectedInvestmentNet = expectedRedemptions - expectedContributions
actualInvestmentNet = actualRedemptions - actualContributions

expectedTotalCashFlow = expectedOperationalNet + expectedInvestmentNet
actualTotalCashFlow = actualOperationalNet + actualInvestmentNet
```

Regras importantes:

- O previsto inclui itens já realizados usando sua data esperada; ele representa
  “o que era/é esperado”, enquanto realizado usa somente datas efetivas.
- Cancelados não entram em nenhum total.
- Compras de cartão não entram por `expectedOn`/data da compra; entram uma vez por
  vencimento/pagamento da fatura.
- Limite e total de patrimônio não são fluxo e não participam do resultado.
- Resultado mensal não é saldo de conta. O MVP não calcula saldo acumulado.

### Exemplo

Em setembro há salário previsto e recebido de R$ 5.000, aluguel pago de R$ 1.500,
uma fatura de R$ 800 vencida e paga, aporte de R$ 500 e resgate de R$ 100:

```text
operational net = 5.000 - (1.500 + 800) = 2.700
investment net  = 100 - 500 = -400
total cash flow = 2.700 - 400 = 2.300
```

## 6. Recorrências mensais

### Template

Uma série contém:

- tipo (`income` ou `expense`);
- descrição, valor e categoria;
- `preferredDay` entre 1 e 31;
- `startMonth` e `endMonth` opcional;
- para despesa, meio de pagamento e cartão quando necessário;
- data de criação, alteração e arquivamento.

Uma série de despesa de cartão gera uma compra à vista por mês. Série não pode
possuir grupo de parcelas.

### Janela e geração

- Na criação, gerar do `startMonth` até o menor entre `endMonth` e 12 meses após o
  mês atual. Se a série começa no futuro, gerar 12 meses a partir do começo,
  limitado por `endMonth`.
- Antes de consultar relatório, dashboard, lista ou fatura, garantir as
  ocorrências que interceptam o intervalo pedido.
- Chave única: `(recurrenceSeriesId, occurrenceMonth)`.
- A operação roda na mesma transação e usa `INSERT ... ON CONFLICT DO NOTHING`.
- Cada ocorrência copia valor, descrição, categoria, data e pagamento do template.
  Ela não depende do template para reconstruir seu histórico.
- `occurrenceMonth` identifica a posição na série, mesmo quando o impacto da
  fatura acontece em outro mês.

### Edição de uma ocorrência

- Altera apenas o lançamento materializado e marca `isException = true`.
- Pode mudar valor, descrição, categoria e data esperada.
- Se mudar data/cartão, recalcula ou seleciona outra fatura ainda não paga.
- Nunca muda o template.

### Edição “deste mês em diante”

Para um `pivotMonth`:

1. bloquear a série para alteração;
2. encerrar a série original no mês anterior ao pivô;
3. criar nova série com os novos dados, `startMonth = pivotMonth` e referência
   `supersedesSeriesId` para a anterior;
4. preservar ocorrências realizadas e exceções explícitas;
5. cancelar ocorrências não realizadas da série antiga a partir do pivô;
6. gerar ocorrências da nova série, sem sobrescrever itens preservados;
7. concluir tudo atomicamente.

Se já houver ocorrência realizada no ou após o pivô, ela permanece vinculada à
série antiga e a nova série começa a produzir somente os meses sem ocorrência
preservada. A interface deve avisar isso antes de confirmar.

### Edição de toda a série

- Atualiza o template original.
- Reconcilia todas as ocorrências não realizadas e não marcadas como exceção.
- Ocorrências realizadas e exceções mantêm seus snapshots.
- Alterar `startMonth` não remove histórico; meses retirados são cancelados.
- Reduzir `endMonth` cancela ocorrências futuras não realizadas após o novo fim.

### Exclusão/encerramento

- Ocorrência: cancelar somente o lançamento escolhido.
- Futuras: encerrar a série antes do pivô e cancelar pendentes a partir dele.
- Série: arquivar o template e cancelar todas as ocorrências não realizadas;
  realizadas permanecem consultáveis.
- Nenhuma dessas ações executa `DELETE` físico.

## 7. Cartões e faturas

### Configuração do cartão

- `closingDay` e `dueDay`: 1 a 31.
- Limite é informativo e opcional; não bloqueia lançamento acima do disponível.
- Últimos quatro dígitos devem conter exatamente quatro números quando fornecidos.
- Um cartão arquivado continua aparecendo no histórico, mas não aceita compras.

### Cálculo da fatura sugerida

Dada `purchaseOn`:

1. calcule o fechamento no mês da compra com `clampDay`;
2. se `purchaseOn <= closingDate`, use esse fechamento; caso contrário, use o
   fechamento do mês seguinte;
3. calcule o vencimento no mês do fechamento;
4. se esse vencimento não for estritamente posterior ao fechamento, use o
   vencimento do mês seguinte;
5. `referenceMonth` é o `YYYY-MM` do vencimento.

Exemplo: fechamento 25, vencimento 5.

- compra em 2026-08-20 → fecha 2026-08-25 → vence 2026-09-05;
- compra em 2026-08-26 → fecha 2026-09-25 → vence 2026-10-05.

Compra exatamente no fechamento vai para a fatura corrente por padrão. Como
operadoras usam horários/regras próprios, a interface mostra a sugestão e permite
selecionar outra fatura não paga.

### Fatura

- Chave única: `(creditCardId, referenceMonth)`.
- `totalAmountMinor` é calculado e nunca persistido.
- `open`: hoje é anterior ou igual ao fechamento e não está paga.
- `closed`: fechamento passou, vencimento ainda não passou e não está paga.
- `overdue`: vencimento passou e não está paga.
- `paid`: possui `paidOn`, independentemente das demais datas.
- Registrar pagamento é integral; pagamento parcial está fora do MVP.
- Desfazer pagamento remove `paidOn` e recalcula o estado derivado.
- Fatura paga e seus itens são imutáveis até o pagamento ser desfeito.
- Uma fatura não é uma nova despesa. Ela agrupa despesas já registradas.

### Compra parcelada

- Uma compra pontual pode ter `installmentCount` entre 2 e 60.
- O usuário escolhe/confirma a primeira fatura.
- Parcelas seguintes vão para faturas de meses de referência consecutivos.
- Cada parcela é uma transação própria, ligada ao mesmo `installmentGroupId`, com
  `installmentNumber` e `installmentCount`.
- A descrição exibida recebe sufixo `n/N`, sem alterar a descrição-base do grupo.
- Editar o grupo antes de qualquer fatura paga pode redistribuir todas as parcelas.
- Depois de uma parcela paga, descrição/categoria podem ser alteradas somente nas
  parcelas futuras; valor total e quantidade não podem ser recalculados no MVP.
- Cancelar uma parcela futura não redistribui seu valor.

## 8. Investimentos

### Classificação

São dimensões diferentes:

- classe: agrupamento amplo, como Renda fixa ou Renda variável;
- instrumento: produto, como CDB, Ação ou FII;
- benchmark: referência opcional, como CDI, IPCA ou IFIX.

Itens globais vêm do seed. Itens próprios podem ser criados, editados e arquivados
pelo usuário. Um instrumento deve apontar para uma classe; benchmark é independente.

### Posição

Uma posição representa um investimento lógico em uma instituição. Não controla
quantidade de cotas, conta de custódia ou eventos tributários. Posições com o
mesmo instrumento podem existir separadamente.

### Movimentos

- `contribution` subtrai do caixa no fluxo de investimentos.
- `redemption` soma ao caixa no fluxo de investimentos.
- Previsto/realizado/cancelado segue as mesmas regras de data de lançamentos.
- Movimento não altera automaticamente a avaliação da posição.

### Avaliações

- Cada atualização de valor cria um snapshot com `valuedOn` e `amountMinor`.
- Só pode haver uma avaliação por posição/data; uma nova submissão na mesma data
  atualiza explicitamente a existente.
- A avaliação mais recente até hoje é o valor atual.
- Avaliações futuras são proibidas.
- O total da carteira é a soma das avaliações atuais das posições ativas e
  arquivadas que ainda possuam valor; a interface identifica posições arquivadas.
- `nominalDifference = currentValue - (settledContributions - settledRedemptions)`.
  Esse valor é informativo e não deve ser chamado de rentabilidade percentual,
  pois ignora tempo e rendimentos distribuídos.

## 9. Categorias e arquivamento

- Categorias têm tipo imutável `income` ou `expense`.
- Nome normalizado (`trim`, espaços internos colapsados e comparação
  case-insensitive) deve ser único por usuário/tipo entre categorias não
  arquivadas.
- Categoria arquivada não aparece como opção padrão, mas permanece nos filtros e
  lançamentos históricos.
- Restaurar falha com conflito se já existir categoria ativa de mesmo nome/tipo.
- Categorias de sistema são copiadas para o usuário no onboarding; depois disso
  são categorias comuns e editáveis daquele usuário.

## 10. Ordenação e arredondamento de relatórios

- Agregue sempre em centavos e formate apenas na borda de apresentação.
- Meses em ordem cronológica ascendente nos gráficos e descendente nas listas de
  detalhe, salvo escolha explícita do usuário.
- Dentro do dia, ordenar por `expectedOn`, depois `createdAt`, depois `id`.
- Percentuais de gráficos são calculados a partir dos centavos agregados. A soma
  visual pode diferir de 100% por arredondamento; valores absolutos são canônicos.
- Meses sem movimentos no intervalo solicitado retornam uma linha com zeros; não
  crie lançamentos fictícios.

## 11. Casos deliberadamente não tratados

- ajuste por dia útil;
- mudança automática de fechamento/vencimento por operadora;
- pagamento parcial, juros, multa, estorno ou crédito em fatura;
- recorrência com reajuste automático;
- conversão de moeda;
- dividendos, rendimentos e imposto como eventos de carteira;
- saldo bancário ou transferência entre contas.

Adicionar qualquer caso acima exige atualizar produto, domínio, dados, API,
testes e decisões antes da implementação.

