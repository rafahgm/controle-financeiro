# Especificação do produto

Status: baseline do MVP  
Idioma da interface: pt-BR  
Mercado inicial: Brasil  
Moeda: BRL

## 1. Visão

O Controle Financeiro ajuda uma pessoa a entender o que recebeu, gastou,
investiu e ainda espera movimentar. A experiência deve responder rapidamente:

1. Como está meu mês?
2. Para onde meu dinheiro está indo?
3. Quais contas e faturas ainda vencem?
4. Como os próximos meses devem terminar?
5. Quanto tenho investido e quanto movimentei em investimentos?

O produto não oferece aconselhamento financeiro. Ele organiza informações
inseridas pelo usuário e apresenta cálculos transparentes e conferíveis.

## 2. Público e necessidades

### Persona primária

Pessoa física no Brasil que possui receitas e despesas mensais, usa um ou mais
cartões de crédito e mantém investimentos. Pode não conhecer contabilidade e
espera termos cotidianos, formulários curtos e resultados previsíveis.

### Necessidades principais

- registrar uma vez o que se repete todo mês;
- distinguir planejamento do que realmente aconteceu;
- compreender faturas sem somar compras duas vezes;
- antecipar meses apertados;
- acompanhar aportes, resgates e valor da carteira sem planilha;
- acessar apenas os próprios dados em qualquer dispositivo.

## 3. Objetivos e indicadores

### Objetivos do MVP

- permitir que um usuário configure sua visão financeira em uma única sessão;
- manter lançamentos mensais e faturas conciliáveis com o relatório;
- projetar 12 meses sem manutenção manual de cada ocorrência;
- oferecer uma visão útil em celular e desktop;
- proteger dados entre contas mesmo diante de erro de aplicação.

### Indicadores para a fase beta

- 100% dos totais exibidos rastreáveis até seus itens de origem;
- zero acesso cruzado em testes automatizados de autorização;
- zero divergência conhecida entre faturas e resultado mensal;
- conclusão das jornadas críticas sem erro em viewport móvel e desktop;
- nenhuma falha crítica de acessibilidade nas jornadas críticas;
- restauração de backup validada antes da abertura da beta.

Métricas comportamentais e analytics só serão adicionados com política de
privacidade e consentimento definidos; não são requisito do MVP.

## 4. Escopo do MVP

### Incluído

- contas pessoais independentes;
- cadastro por e-mail/senha e Google;
- verificação de e-mail, recuperação de senha, logout e gestão básica da conta;
- preferências de timezone e horizonte padrão;
- categorias de entrada e saída;
- entradas e despesas pontuais;
- entradas e despesas recorrentes mensalmente;
- estados previsto, realizado, atrasado e cancelado;
- PIX, cartão de crédito, boleto e débito automático;
- cartões, faturas, compras à vista e parceladas;
- investimentos, aportes, resgates, avaliações e taxonomia;
- resultados mensais históricos, atuais e futuros;
- dashboard com gráficos e listas de atenção;
- temas claro/escuro e interface responsiva.

### Fora do MVP

- espaços familiares, convites e papéis;
- contas bancárias, saldo inicial, transferências e conciliação;
- importação de extratos ou conexão Open Finance;
- recorrências semanais, anuais ou regras RRULE livres;
- juros, multa, cashback, estorno e pagamento parcial de fatura;
- múltiplas moedas ou conversão cambial;
- cotações automáticas, custódia, quantidade, preço médio e tributação;
- orçamento por categoria, metas, notificações e recomendações;
- anexos, OCR, API pública e webhooks.

## 5. Requisitos funcionais

Os identificadores são permanentes e devem ser usados no roadmap e nos testes.

### Autenticação e preferências

- **AUTH-001:** cadastrar conta com nome, e-mail e senha.
- **AUTH-002:** autenticar com Google.
- **AUTH-003:** verificar o endereço de e-mail antes de liberar dados financeiros
  para contas por senha.
- **AUTH-004:** solicitar e concluir recuperação de senha sem revelar se o e-mail
  existe.
- **AUTH-005:** encerrar a sessão atual e permitir encerrar todas as sessões.
- **AUTH-006:** excluir a própria conta mediante reautenticação e confirmação
  explícita; a operação remove os dados conforme a política de retenção.
- **PREF-001:** usar `America/Sao_Paulo`, `pt-BR`, BRL e 12 meses como padrões.
- **PREF-002:** permitir alterar timezone e horizonte entre 1 e 24 meses; locale e
  moeda permanecem fixos no MVP.

### Onboarding

- **ONB-001:** após o primeiro acesso, criar preferências e categorias padrão de
  forma idempotente.
- **ONB-002:** mostrar um checklist opcional para cadastrar primeira entrada,
  primeira saída, cartão e investimento.
- **ONB-003:** permitir ignorar passos e retornar ao dashboard vazio.

### Categorias

- **CAT-001:** listar categorias separadas entre entrada e saída.
- **CAT-002:** criar e editar nome, ícone e cor.
- **CAT-003:** impedir nomes iguais sem considerar maiúsculas dentro do mesmo tipo.
- **CAT-004:** arquivar categoria em uso e excluí-la fisicamente apenas quando
  nunca referenciada.
- **CAT-005:** não permitir mudar o tipo de uma categoria já utilizada.

Categorias padrão sugeridas:

- entradas: Salário, Bônus, Freelance, Rendimentos, Reembolso, Outros;
- saídas: Moradia, Alimentação, Transporte, Saúde, Educação, Lazer, Assinaturas,
  Impostos, Compras e Outros.

### Entradas e saídas

- **TXN-001:** criar lançamento pontual com descrição, valor, categoria e data
  esperada.
- **TXN-002:** registrar data realizada na criação ou posteriormente.
- **TXN-003:** despesas exigem um meio de pagamento permitido.
- **TXN-004:** cartão de crédito exige um cartão ativo e uma fatura de destino.
- **TXN-005:** listar e filtrar por período, tipo, estado, categoria, meio de
  pagamento e cartão.
- **TXN-006:** editar lançamento não realizado; lançamento realizado preserva sua
  data e valor histórico, exigindo ação explícita de desfazer realização antes de
  alterar campos financeiros.
- **TXN-007:** cancelar um lançamento, removendo-o dos totais e preservando-o no
  histórico com filtro próprio.
- **TXN-008:** marcar entrada ou despesa não-cartão como realizada e desfazer essa
  marcação.
- **TXN-009:** impedir valor zero, negativo, fracionário em centavos ou acima do
  limite monetário documentado.
- **TXN-010:** não permitir editar item de fatura paga sem antes desfazer o
  pagamento da fatura.

### Recorrências

- **REC-001:** criar série mensal para entrada ou saída, com mês inicial, dia
  preferido e mês final opcional.
- **REC-002:** materializar ocorrências do período necessário e 12 meses futuros
  de forma idempotente.
- **REC-003:** editar/cancelar uma única ocorrência sem alterar a série.
- **REC-004:** editar a partir de um mês, dividindo a série e preservando o passado.
- **REC-005:** editar toda a série sem reescrever ocorrências realizadas.
- **REC-006:** encerrar a partir de um mês ou cancelar todas as ocorrências ainda
  não realizadas.
- **REC-007:** indicar visualmente que um lançamento pertence a uma série e quando
  é uma exceção.
- **REC-008:** usar o último dia em meses que não possuem o dia preferido.

### Cartões e faturas

- **CARD-001:** cadastrar apelido, emissor, bandeira, últimos quatro dígitos,
  limite, fechamento, vencimento e cor.
- **CARD-002:** arquivar cartão sem apagar faturas; cartão arquivado não aceita
  novas compras.
- **CARD-003:** sugerir a fatura a partir da data de compra e permitir que o
  usuário escolha outra fatura não paga.
- **CARD-004:** criar compra à vista ou parcelada, distribuindo centavos sem perda.
- **CARD-005:** mostrar faturas passadas e futuras com total, vencimento, estado e
  itens por categoria.
- **CARD-006:** marcar fatura integralmente paga em uma data e desfazer o pagamento.
- **CARD-007:** considerar fatura atrasada após o vencimento quando não paga.
- **CARD-008:** refletir alterações de item imediatamente no total derivado.
- **CARD-009:** preservar compras recorrentes como uma cobrança por fatura, não
  como parcelamento.
- **CARD-010:** não armazenar número completo, validade ou CVV.

### Investimentos

- **INV-001:** cadastrar investimento com nome, instituição, classe, instrumento,
  benchmark opcional e observações.
- **INV-002:** fornecer taxonomia brasileira padrão e permitir valores
  personalizados do usuário.
- **INV-003:** registrar aportes e resgates com data esperada e data realizada.
- **INV-004:** registrar avaliações manuais datadas; a mais recente representa o
  valor atual.
- **INV-005:** exibir valor atual, fluxo líquido aportado e diferença nominal
  informativa, sem alegar rentabilidade temporal.
- **INV-006:** arquivar investimento preservando movimentos e avaliações.
- **INV-007:** separar movimentações de investimento do resultado operacional.

Taxonomia inicial mínima:

- classes: Renda fixa, Renda variável, Fundos, Previdência, Criptoativos e Outros;
- instrumentos: CDB, LCI/LCA, Tesouro Direto, Debênture, Ação, FII, ETF, Fundo de
  investimento, Previdência privada e Criptoativo;
- benchmarks: CDI, Selic, IPCA, Ibovespa e IFIX.

### Resultado mensal

- **RPT-001:** exibir uma linha por mês com previsto e realizado para entradas,
  despesas, resultado operacional, aportes, resgates, fluxo de investimentos e
  fluxo total.
- **RPT-002:** incluir meses passados, atual e qualquer intervalo futuro
  solicitado, com padrão de 12 meses à frente.
- **RPT-003:** permitir expandir o mês por tipo, categoria, fatura e lançamento.
- **RPT-004:** explicar a fórmula e o motivo de compras de cartão aparecerem no
  mês da fatura.
- **RPT-005:** não confundir fluxo mensal com saldo bancário ou patrimônio.
- **RPT-006:** exportação de arquivo fica fora do MVP; a tabela permanece
  selecionável e imprimível pelo navegador.

### Dashboard

- **DSH-001:** selecionar um mês de referência e mostrar KPIs previstos/realizados.
- **DSH-002:** gráfico combinado de entradas, despesas e resultado ao longo do
  tempo, incluindo previsão.
- **DSH-003:** gráfico de despesas por categoria no mês.
- **DSH-004:** gráfico de alocação atual de investimentos por classe.
- **DSH-005:** listar faturas próximas, lançamentos atrasados e avaliações de
  investimento desatualizadas.
- **DSH-006:** todo gráfico terá resumo textual e tabela acessível equivalente.
- **DSH-007:** estados sem dados devem orientar a próxima ação, sem fabricar zeros
  históricos ou dados de demonstração na conta real.

## 6. Modelo de estados

### Lançamento

```mermaid
stateDiagram-v2
  [*] --> Previsto
  Previsto --> Realizado: informar data realizada
  Previsto --> Cancelado: cancelar
  Previsto --> Atrasado: data esperada passou (derivado)
  Atrasado --> Realizado: informar data realizada
  Atrasado --> Cancelado: cancelar
  Realizado --> Previsto: desfazer realização
  Cancelado --> Previsto: restaurar, se permitido
```

Para item de cartão, “realizado” deriva do pagamento da fatura. Não existe ação de
pagamento individual.

### Fatura

```mermaid
stateDiagram-v2
  [*] --> Aberta
  Aberta --> Fechada: fechamento passou (derivado)
  Aberta --> Paga: registrar pagamento
  Fechada --> Atrasada: vencimento passou (derivado)
  Fechada --> Paga: registrar pagamento
  Atrasada --> Paga: registrar pagamento
  Paga --> Aberta: desfazer pagamento antes do fechamento
  Paga --> Fechada: desfazer pagamento após o fechamento
  Paga --> Atrasada: desfazer pagamento após o vencimento
```

## 7. Jornadas críticas

1. **Primeiro mês:** cadastrar, verificar e-mail, entrar, criar salário recorrente,
   aluguel recorrente e uma despesa PIX; conferir resultado.
2. **Cartão:** cadastrar cartão, lançar compra parcelada, conferir parcelas nas
   faturas e pagar uma fatura; conferir o mês de realização.
3. **Mudança de recorrência:** aumentar salário a partir de um mês e comprovar que
   meses realizados não mudaram.
4. **Investimentos:** criar CDB indexado ao CDI, registrar aporte e avaliação;
   conferir resultado operacional separado do fluxo investido.
5. **Previsão:** navegar pelos próximos 12 meses e identificar mês negativo.

Os passos detalhados e os estados de tela estão em `UX_FLOWS.md`.

## 8. Requisitos não funcionais

- **NFR-001 — isolamento:** nenhum usuário acessa metadados ou dados financeiros
  de outro usuário.
- **NFR-002 — precisão:** dinheiro não usa float e somas preservam todos os
  centavos.
- **NFR-003 — tempo:** datas financeiras não mudam por serialização ou timezone.
- **NFR-004 — acessibilidade:** jornadas críticas almejam WCAG 2.2 AA.
- **NFR-005 — responsividade:** suporte funcional a partir de 320 px de largura.
- **NFR-006 — desempenho:** dashboard de 24 meses em até 500 ms p95 no conjunto de
  referência, excluindo latência de rede externa.
- **NFR-007 — resiliência:** submissões desabilitam repetição durante a resposta e
  operações compostas são transacionais.
- **NFR-008 — auditabilidade:** cancelamentos, datas de criação/alteração e origem
  recorrente permanecem identificáveis.
- **NFR-009 — portabilidade:** execução local e produção usam runtime Node e
  PostgreSQL, sem serviço proprietário obrigatório.
- **NFR-010 — privacidade:** coletar apenas dados necessários e permitir exclusão
  de conta.

## 9. Critério de aceite do MVP

O MVP só está completo quando todos os requisitos incluídos possuem:

- regra de domínio implementada e documentada;
- contrato HTTP validado;
- fluxo responsivo com estados vazio/loading/erro/sucesso;
- teste unitário ou de integração proporcional ao risco;
- teste E2E para as cinco jornadas críticas;
- isolamento multiusuário testado;
- valores do dashboard reconciliados com o relatório e os itens de origem;
- gate final do `ROADMAP.md` aprovado.

