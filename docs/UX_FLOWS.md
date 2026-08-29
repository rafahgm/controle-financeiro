# Fluxos de UX e arquitetura de informação

## 1. Princípios

- Mostrar primeiro a resposta financeira, depois o detalhe que a explica.
- Usar linguagem cotidiana em pt-BR e manter termos do glossário.
- Não esconder a diferença entre previsto e realizado.
- Tornar a fatura de destino explícita antes de salvar uma compra de cartão.
- Não atualizar valores financeiros de forma otimista.
- Oferecer a mesma capacidade em celular e desktop, adaptando composição.
- Cor reforça significado, mas texto, ícone e sinal também comunicam o estado.
- Toda ação destrutiva explica o impacto no histórico antes de confirmar.

## 2. Estrutura de navegação

### Rotas públicas

| Rota | Objetivo |
| --- | --- |
| `/login` | E-mail/senha e Google |
| `/register` | Cadastro por e-mail/senha |
| `/verify-email` | Estado e reenvio de verificação |
| `/forgot-password` | Solicitação de recuperação |
| `/reset-password` | Definição de nova senha pelo token |

### Rotas autenticadas

| Rota | Objetivo |
| --- | --- |
| `/dashboard` | Resumo e itens de atenção |
| `/transactions/income` | Entradas pontuais e recorrentes |
| `/transactions/expenses` | Saídas pontuais, recorrentes e parcelas |
| `/recurrences` | Visão consolidada das séries |
| `/credit-cards` | Cartões e faturas próximas |
| `/credit-cards/:id` | Detalhe do cartão e histórico de faturas |
| `/credit-cards/:id/invoices/:invoiceId` | Itens e pagamento de uma fatura |
| `/investments` | Carteira e alocação |
| `/investments/:id` | Movimentos e avaliações de uma posição |
| `/reports/monthly` | Resultado mês a mês |
| `/categories` | Categorias de entrada e saída |
| `/settings/profile` | Perfil e preferências |
| `/settings/security` | Senha, sessões e exclusão da conta |

### Shell

Usar os componentes de dashboard do Nuxt UI:

- desktop: sidebar recolhível, cabeçalho com mês/contexto e área principal;
- mobile: cabeçalho compacto, drawer de navegação e ação primária acessível;
- menu do usuário: perfil, tema, segurança e sair;
- busca global fica fora do MVP; não exibir controle sem função.

Ordem da navegação: Dashboard, Entradas, Saídas, Recorrências, Cartões,
Investimentos, Resultado mensal, Categorias e Configurações.

## 3. Autenticação e onboarding

### Cadastro por e-mail

1. Usuário informa nome, e-mail, senha e confirmação.
2. Validação ocorre no campo e novamente no servidor.
3. Após sucesso, exibir tela de verificação sem confirmar se outros endereços já
   existem além da mensagem segura do fluxo.
4. Permitir reenviar com cooldown visível.
5. Link válido autentica ou direciona ao login e inicia onboarding.

### Google

1. Botão “Continuar com Google”.
2. Preservar destino pretendido em parâmetro seguro same-origin.
3. Ao retornar, criar preferências/categorias de forma idempotente e redirecionar
   ao destino ou onboarding.

### Onboarding

Um painel curto, dispensável, apresenta quatro ações independentes:

- cadastrar salário/primeira entrada;
- cadastrar despesa recorrente;
- cadastrar cartão;
- cadastrar investimento.

O usuário pode concluir em qualquer ordem, dispensar e reabrir pelas configurações.
Nenhuma demonstração cria dados financeiros reais.

## 4. Dashboard

### Cabeçalho e filtros

- seletor do mês de referência, com atalhos “Mês anterior”, “Hoje” e “Próximo”;
- botão “Novo lançamento”, que escolhe Entrada ou Saída;
- indicador textual “Valores em regime de caixa”.

### KPIs

Para o mês selecionado:

1. Entradas — previsto e realizado;
2. Saídas — previsto e realizado;
3. Resultado operacional — previsto e realizado;
4. Fluxo de investimentos — aportes/resgates e líquido;
5. Fluxo total;
6. Patrimônio investido atual, rotulado como avaliação manual.

Valor negativo usa sinal e texto, não apenas vermelho. Skeletons preservam o
tamanho dos cards; erro apresenta retry sem substituir valores por zero.

### Gráficos TanStack Charts

- **Fluxo mensal:** barras agrupadas de entradas/despesas e linha de resultado.
  Eixo cobre seis meses anteriores, mês atual e 12 futuros. Tracejado/padrão de
  preenchimento diferencia previsão de realização.
- **Despesas por categoria:** gráfico de arco ou barras horizontais para o mês;
  alternador Previsto/Realizado. Categorias pequenas podem agrupar em “Outras”,
  mantendo o detalhamento na tabela.
- **Alocação de investimentos:** arco por classe usando a avaliação mais recente;
  posição sem avaliação aparece em aviso, não como zero silencioso.

Cada gráfico inclui `aria-label`, resumo com maior/menor valor, legenda navegável e
tabela recolhível com os números exatos. Tooltips funcionam por mouse e teclado.

### Itens de atenção

Listas ordenadas por urgência:

- lançamentos atrasados;
- faturas atrasadas/próximas;
- posições sem avaliação ou com avaliação acima de 90 dias.

O prazo de 90 dias é apenas lembrete de atualização, não avaliação de risco.

### Estado vazio

Explicar que ainda não há lançamentos e oferecer “Cadastrar primeira entrada” e
“Cadastrar primeira saída”. Cartões/investimentos vazios não bloqueiam o restante.

## 5. Entradas e saídas

### Lista

- tabs ou páginas distintas mantêm vocabulário claro;
- agrupamento por mês e paginação incremental;
- filtros em drawer no mobile: período, estado, categoria, pagamento e cartão;
- cada linha mostra descrição, categoria, data relevante, origem recorrente ou
  parcela, estado e valor;
- alternador previsto/realizado muda qual data é priorizada, não recalcula valor;
- cancelados ficam ocultos por padrão.

### Formulário de lançamento

Campos comuns:

- tipo definido pelo contexto;
- descrição;
- valor com máscara BRL e centavos obrigatoriamente normalizados;
- categoria, com criação rápida em modal aninhado;
- data esperada;
- “Já aconteceu” e data realizada;
- observações opcionais.

Para saída:

- meio de pagamento obrigatório;
- ao escolher cartão, selecionar cartão ativo ou usar “Cadastrar novo cartão” em
  modal preservando o rascunho;
- após cartão/data, mostrar “Esta compra irá para a fatura de …, vencimento …”;
- permitir trocar a fatura antes de salvar;
- seletor “À vista” ou “Parcelada”, com 2–60 parcelas e prévia de valores/faturas.

O formulário de recorrência troca a data por mês inicial, dia preferido e mês
final opcional. Parcelamento fica desabilitado e explica a incompatibilidade.

### Ações de estado

- “Marcar como recebido/pago” abre confirmação rápida da data efetiva;
- “Desfazer recebimento/pagamento” avisa que relatórios serão atualizados;
- item de cartão direciona para “Pagar fatura”, sem ação individual;
- “Cancelar” informa se é pontual, ocorrência ou parte de parcelamento;
- ocorrência recorrente oferece: “Somente esta”, “Esta e futuras” e “Toda a
  série”, conforme ação.

## 6. Recorrências

A página lista templates, não ocorrências. Mostrar tipo, descrição, valor,
categoria, dia, intervalo, próximo lançamento e estado.

### Edição

- Ao abrir a partir da página de séries: opções “Toda a série” ou “A partir de um
  mês”.
- Ao abrir uma ocorrência: “Somente esta ocorrência”, “Deste mês em diante” ou
  “Toda a série”.
- Antes de confirmar, explicar deterministicamente o escopo escolhido. Após o
  comando, usar as contagens retornadas pelo servidor para informar quantas
  ocorrências foram atualizadas, preservadas e canceladas; não estimar números no
  cliente.
- Se houver realizados futuros ao pivô, exibir aviso de preservação.

O dia 29–31 deve mostrar helper: “Em meses mais curtos, será usado o último dia”.

## 7. Cartões e faturas

### Lista de cartões

Card visual com apelido, emissor, finais, próxima fatura, vencimento e limite
informativo. Não mostrar “limite disponível” como exato porque o MVP não trata
todos os ajustes da operadora.

### Detalhe do cartão

- cabeçalho com configuração e ação de arquivar;
- carrossel/seletor de faturas por mês;
- resumo de total, fechamento, vencimento e estado;
- lista de itens por data, com parcela e categoria;
- distribuição por categoria;
- ações “Adicionar compra” e “Marcar fatura como paga”.

Fatura paga exibe data e bloqueia mutações de itens, com ação explícita “Desfazer
pagamento”. Fatura vazia mostra zero e orientação para adicionar compra.

### Parcelamento

A prévia antes de salvar lista número, valor e mês de cada parcela. Deve mostrar
centavos diferentes nas primeiras parcelas quando houver resto. Alteração do
grupo explica que parcelas em faturas pagas serão preservadas.

## 8. Investimentos

### Carteira

- KPI de valor total avaliado;
- gráfico de alocação por classe;
- lista de posições com instituição, classe/instrumento, benchmark, avaliação
  atual e data;
- identificação clara de posição sem avaliação;
- ações “Novo investimento” e “Atualizar valores”.

### Cadastro

- nome e instituição;
- classe → instrumento dependente;
- benchmark opcional;
- criação de item personalizado sem perder o rascunho;
- observações;
- avaliação inicial opcional, exigindo data quando valor for informado.

### Detalhe

- valor atual e data da avaliação;
- aportes realizados menos resgates realizados;
- diferença nominal, com explicação de que não é rentabilidade percentual;
- tabs Movimentações e Histórico de avaliações;
- ações Aportar, Resgatar e Atualizar valor.

Movimentos usam as mesmas affordances de previsto/realizado. Arquivar posição não
remove histórico nem zera seu valor silenciosamente.

## 9. Resultado mensal

### Controles

- seletor de intervalo com atalhos: ano atual, últimos 12 meses e próximos 12;
- padrão: seis meses anteriores, mês atual e 12 futuros;
- opção “Mostrar detalhamento”.

### Tabela

Cada linha possui:

- mês;
- entradas previstas/realizadas;
- despesas previstas/realizadas;
- resultado operacional previsto/realizado;
- aportes e resgates;
- fluxo de investimentos;
- fluxo total.

No mobile, o mês vira card expansível com os mesmos dados, sem eliminar colunas.
Expandir mostra categorias, faturas e links para lançamentos. Cabeçalho fixo e
legenda explicam regime de caixa e cartão.

Não mostrar saldo acumulado, pois contas/saldos não existem no MVP.

## 10. Categorias e configurações

Categorias são separadas por tabs Entrada/Saída. Ordenar ativas alfabeticamente e
arquivadas em seção recolhida. Antes de arquivar, mostrar quantidade de itens
afetados e explicar que o histórico permanecerá.

Configurações:

- perfil: nome (gerido pelo fluxo de conta), e-mail e origem de login;
- preferências: timezone e meses de previsão;
- segurança: alterar senha quando aplicável, sessões, sair de todas e excluir
  conta;
- aparência: claro, escuro ou sistema.

Exclusão de conta exige reautenticação, digitação de uma frase de confirmação e
explicação sobre retenção temporária em backups.

## 11. Estados transversais

| Estado | Comportamento |
| --- | --- |
| Loading inicial | Skeleton que preserva layout; não exibir zero temporário |
| Revalidação | Manter dados anteriores com indicador discreto |
| Vazio | Explicar o benefício e oferecer ação contextual |
| Erro recuperável | Mensagem pt-BR, `requestId` copiável e botão tentar novamente |
| 401 | Limpar estado sensível e redirecionar para login com retorno seguro |
| 403/404 | Mensagem neutra sem revelar titularidade |
| 409 | Explicar conflito e recarregar snapshot canônico |
| Offline | Preservar leitura já renderizada; bloquear escrita com orientação |
| Sucesso | Toast curto e foco devolvido ao ponto lógico |

Modais com formulário não fecham em erro. Ao sair com rascunho alterado, pedir
confirmação. Não persistir rascunhos financeiros em armazenamento durável no MVP.

## 12. Acessibilidade e responsividade

- Objetivo WCAG 2.2 AA; foco visível, ordem lógica e labels reais.
- Não usar placeholder como único rótulo.
- Erros ligados aos campos via descrição acessível e resumo de erro com foco.
- Modais prendem foco, fecham por Escape quando seguro e restauram foco.
- Alvos de toque com tamanho adequado; ações críticas não dependem de hover.
- Tabelas têm cabeçalhos associados; cards mobile mantêm rótulos dos valores.
- Valores negativos incluem sinal e descrição; previsto/realizado usam texto além
  de padrão visual.
- Respeitar `prefers-reduced-motion`; animação de gráfico não pode impedir leitura.
- Formatação pt-BR, mas conteúdo acessível expõe valor e data de forma inequívoca.

Viewports mínimos de teste: 320×568, 390×844, 768×1024 e 1440×900, além de zoom
de navegador em 200% nas jornadas críticas.
