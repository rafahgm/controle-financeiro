# Operações e implantação

Este documento define o baseline provider-agnostic. A escolha concreta de cloud,
DNS e serviço PostgreSQL deve gerar uma decisão adicional, sem alterar o runtime
Node/Nitro nem os contratos de dados.

## 1. Ambientes

| Ambiente | Uso | Dados externos reais |
| --- | --- | --- |
| local | desenvolvimento individual | não |
| test/CI | testes automatizados efêmeros | não |
| staging | validação de release/migração | somente contas de teste |
| production | usuários reais | sim |

Cada ambiente tem banco, segredo Better Auth, credenciais Google e e-mail
separados. Copiar dump de produção para ambientes inferiores é proibido, salvo
processo aprovado de anonimização que ainda não faz parte do MVP.

## 2. Configuração

O `.env.example` lista os nomes e comentários de todas as variáveis; ele nunca
contém valor sensível.

### Obrigatórias

| Variável | Uso |
| --- | --- |
| `NODE_ENV` | `development`, `test` ou `production` |
| `DATABASE_URL` | conexão do papel de runtime PostgreSQL |
| `MIGRATION_DATABASE_URL` | conexão do job de migração, se papel separado |
| `BETTER_AUTH_SECRET` | segredo de sessão/autenticação com alta entropia |
| `BETTER_AUTH_URL` | origem canônica, sem barra final |
| `GOOGLE_CLIENT_ID` | OAuth do ambiente |
| `GOOGLE_CLIENT_SECRET` | segredo OAuth do ambiente |
| `EMAIL_PROVIDER` | `console` ou `resend` |
| `EMAIL_FROM` | remetente verificado |
| `NUXT_PUBLIC_APP_URL` | origem pública usada pela interface |
| `LOG_LEVEL` | nível mínimo de log estruturado |

### Condicionais/opcionais

| Variável | Condição |
| --- | --- |
| `RESEND_API_KEY` | obrigatória quando `EMAIL_PROVIDER=resend` |
| `TEST_DATABASE_URL` | obrigatória para `pnpm test:integration`, com o papel de runtime; o nome do banco precisa terminar em `_test` |
| `TEST_MIGRATION_DATABASE_URL` | obrigatória para `pnpm test:integration`, com o papel de migração do mesmo banco |
| `TRUST_PROXY_HEADERS` | `true` somente quando houver proxy confiável resolvendo o IP de origem |
| `DATABASE_POOL_MAX` | tamanho do pool, com default conservador |
| `DATABASE_SSL_MODE` | conforme provedor; produção exige TLS |
| `SENTRY_DSN` | opcional após revisão de redaction/privacidade |
| `APP_VERSION` | commit/tag injetado na imagem |

`BETTER_AUTH_SECRET` e `BETTER_AUTH_URL` são exigidos em qualquer ambiente.
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e `EMAIL_FROM` são exigidos em
produção; fora dela, as credenciais do Google são opcionais, mas precisam ser
informadas juntas — o provedor social só é registrado quando ambas existem.

Configuração é validada no startup por um plugin Nitro. Produção falha
imediatamente se usar provider de e-mail `console`, URL não HTTPS, segredo curto,
banco sem TLS ou variável obrigatória ausente. A mensagem de erro cita o nome da
variável rejeitada, nunca o valor.

Nenhum valor privado entra em `runtimeConfig.public` nem no bundle do cliente. A
configuração privada é lida de `process.env` por `serverEnv()`, e o
`runtimeConfig` guarda apenas `public.appUrl` e `public.appVersion` (D-016 em
`docs/DECISIONS.md`).

## 3. Desenvolvimento local

O Docker Compose do repositório fornece PostgreSQL em versão compatível com
produção, volume nomeado e health check. O app roda no host via pnpm para hot
reload.

Fluxo de desenvolvimento:

```text
cp .env.example .env
docker compose up -d postgres
pnpm install
pnpm db:migrate
pnpm dev
```

O Compose cria `controle_financeiro` para desenvolvimento e
`controle_financeiro_test` para os testes de integração.

Requisitos:

- porta/banco local configuráveis;
- credenciais locais sem reutilizar segredos reais;
- `EMAIL_PROVIDER=console` integrado a um inbox de desenvolvimento/harness, sem
  enviar para a internet;
- comando documentado para resetar somente o banco local explicitamente nomeado;
- seeds globais idempotentes e fixture demo opcional apenas em banco descartável.

Não montar código ou secrets dentro da imagem de produção além do necessário.

## 4. Build e imagem

- Build Nitro para preset Node server.
- Imagem OCI multi-stage: instalar com lockfile, testar/buildar, copiar apenas
  `.output` e dependências runtime necessárias.
- Executar como usuário não-root, filesystem somente leitura quando suportado e
  diretório temporário restrito.
- Não embutir `.env`, código-fonte desnecessário ou credenciais na camada da
  imagem.
- Injetar `APP_VERSION` e metadados OCI com commit/release.
- Fazer scan da imagem e gerar SBOM no pipeline de release.

## 5. Pipeline de CI

### Pull request

1. checkout e pnpm/Node fixados;
2. `pnpm install --frozen-lockfile`;
3. lint e typecheck;
4. parser/lint do OpenAPI e links documentais básicos;
5. iniciar PostgreSQL efêmero e aplicar todas as migrações;
6. unitários e integração em paralelo quando seguro;
7. build Nitro;
8. E2E para mudanças em jornada crítica;
9. audit de dependências, secret scan e relatório de artefatos.

### Release

1. repetir gates completos em commit imutável;
2. construir, escanear e publicar imagem por digest;
3. aplicar em staging;
4. migrar banco de staging e executar smoke/E2E;
5. confirmar compatibilidade e backup de produção;
6. executar migração de produção como job único;
7. liberar imagem por digest;
8. aguardar readiness e observar erros/latência;
9. executar smoke de login, dashboard e leitura de relatório.

Não aplicar migração automaticamente em cada réplica no startup.

## 6. Migrações e rollback

- SQL gerado pelo Drizzle Kit é revisado e commitado.
- O job usa lock do sistema de migração para impedir duas execuções.
- Release de aplicação deve ser compatível com o schema durante o rollout.
- Mudança destrutiva usa expandir → backfill verificável → troca de leitura/escrita
  → contração em release posterior.
- Migrações aplicadas nunca são editadas.
- Down migrations automáticas não são exigidas e não devem apagar dados para
  facilitar rollback.
- Se a aplicação nova falhar após migração aditiva, voltar a imagem anterior.
- Se uma migração tiver bug, interromper rollout e aplicar forward fix; restaurar
  backup somente diante de corrupção/perda confirmada e com decisão de incidente.

Cada migração de dados inclui:

- volume estimado e duração em staging;
- estratégia de lock/batch;
- consulta de verificação antes/depois;
- compatibilidade com versão anterior;
- ação de recuperação.

## 7. Health checks

### `/api/health/live`

- confirma apenas que o processo/event loop responde;
- não consulta banco ou serviços externos;
- payload mínimo `{ "status": "ok" }`;
- usado para reiniciar processo travado.

### `/api/health/ready`

- executa consulta PostgreSQL barata com timeout curto;
- confirma que migração/schema esperado está disponível, contando o journal de
  migrações do Drizzle;
- não depende de Google ou Resend para manter leitura financeira online;
- retorna 503 Problem Details se não puder servir tráfego.

Health checks não expõem versão do banco, stack, hostname interno ou segredos.
Endpoint/version metadata pode ficar protegido no painel operacional.

## 8. Banco e pool

- PostgreSQL gerenciado em produção com TLS, backups e point-in-time recovery
  quando disponível.
- Pool máximo por réplica calculado para não exceder limite do banco no pico de
  réplicas; default conservador e timeout de aquisição.
- Queries recebem timeout; relatórios limitam 60 meses.
- Transações de usuário são curtas. Não fazer chamada a Google/Resend dentro de
  transação do banco.
- `withUserDb` usa `SET LOCAL` e encerra transação antes de devolver conexão.
- Papel runtime possui CRUD apenas nas tabelas necessárias e não pode desabilitar
  RLS; papel de migração é separado.
- A migração cria o papel de grupo `app_runtime` (sem LOGIN, sem propriedade de
  tabela, sem `BYPASSRLS`) e concede a ele os privilégios de CRUD, inclusive por
  `ALTER DEFAULT PRIVILEGES` para as tabelas das próximas migrações. Cada
  ambiente cria o próprio papel de login e o torna membro do grupo; localmente
  isso é feito por `docker/postgres/init/00-create-roles.sql` e, no CI, por um
  passo equivalente do workflow.
- Staging executa o mesmo conjunto de extensões e configurações relevantes.

## 9. Recorrências e tarefas

O MVP não depende de scheduler. Geração ocorre atomicamente na criação e sob
demanda antes de consultas. Isso permite múltiplas réplicas sem coordenação de
cron.

Tarefas futuras (notificações, Open Finance, e-mails em lote) exigirão fila e
worker documentados antes de serem adicionadas. Não executar timers duráveis
dentro do processo web.

## 10. E-mail e dependências externas

- Timeout e retry curto com jitter somente para falhas transitórias; token de
  uso único não pode gerar mensagens ilimitadas.
- Reenvio explícito cria/usa fluxo suportado pelo Better Auth e respeita rate
  limit.
- Falha do Resend não derruba leitura/edição financeira de usuário já autenticado.
- Cadastro/reset exibem estado recuperável, com `requestId` para suporte.
- Métricas usam tipo de mensagem e resultado, sem destinatário/token.
- Google OAuth indisponível não impede login por senha de contas compatíveis.

## 11. Logs, métricas e alertas

### Logs estruturados

Campos allowlisted:

```text
timestamp, level, environment, appVersion, requestId,
routeTemplate, method, statusCode, durationMs, errorCode
```

Opcionalmente usar hash não reversível/rotativo do ID do usuário para correlação
curta. Regras completas de redaction estão em `SECURITY.md`.

### Métricas

- taxa e latência por template de rota/status;
- conexões do pool, timeout e duração de query por nome de operação;
- falhas de login, envio de e-mail e rate limit, sem e-mail/IP bruto em dashboard;
- conflitos de geração de recorrência;
- falhas de migração;
- memória, CPU, restart e readiness.

Não usar descrição, categoria, cartão ou valor como label de métrica.

### Alertas iniciais

- readiness falhando por mais de 2 minutos;
- taxa 5xx acima de 2% por 5 minutos, com piso de tráfego;
- p95 de API acima de 1 segundo por 10 minutos;
- pool esgotado ou timeout de banco;
- job de migração falhou;
- backup falhou ou não existe dentro da janela;
- aumento anormal de falhas de autenticação/rate limit.

Limiar deve ser ajustado com tráfego real; evitar alerta por ausência de uso.

## 12. Backups e recuperação

Baseline MVP:

- backup automático diário criptografado;
- retenção mínima de 30 dias;
- point-in-time recovery recomendado para produção;
- acesso de restore restrito e auditado;
- teste de restauração trimestral e antes da beta pública;
- objetivo inicial RPO ≤ 24 h e RTO ≤ 4 h, revisto conforme criticidade/usuários.

Restore drill:

1. restaurar em ambiente isolado sem saída de e-mail;
2. aplicar verificação de schema/migrações;
3. conferir contagens e checks de integridade;
4. executar smoke de relatório com dados sintéticos/anonimizados apropriados;
5. destruir o ambiente de restore com processo seguro;
6. registrar duração e falhas sem copiar conteúdo financeiro para tickets.

## 13. Retenção e exclusão

- Conta excluída é removida do banco ativo após reautenticação e confirmação.
- Revogar sessões antes da remoção.
- Backups mantêm o estado pelo prazo operacional e expiram automaticamente; a
  política pública deve informar isso.
- Logs operacionais têm retenção curta definida pela plataforma e não contêm
  conteúdo financeiro.
- Não restaurar seletivamente usuário excluído a partir de backup.

## 14. Incidentes

Classificar como crítico qualquer suspeita de acesso cruzado, vazamento de sessão,
segredo exposto, corrupção de totais ou perda de dados.

Fluxo mínimo:

1. conter: bloquear release/rota/credencial afetada sem destruir evidência;
2. preservar logs permitidos e identificar janela/versão;
3. rotacionar credenciais quando necessário;
4. avaliar usuários/dados potencialmente afetados;
5. corrigir com teste de regressão e revisão independente;
6. cumprir comunicação legal/contratual aplicável;
7. registrar post-mortem sem dados pessoais;
8. atualizar documentação, alertas e runbook.

Não use backup restore como primeira resposta a erro de cálculo sem antes entender
se a origem é leitura, código ou dados persistidos.

## 15. Checklist de produção

- [ ] Domínio HTTPS, cookies, OAuth e remetente de e-mail verificados.
- [ ] Runtime e migration roles separados; RLS validado.
- [ ] Migrações aplicadas em staging a partir de snapshot representativo.
- [ ] Geração de imagem reproduzível por digest e scan aprovado.
- [ ] Health checks ligados ao orquestrador.
- [ ] Logs/redaction, métricas e alertas testados.
- [ ] Backup e restore drill aprovados.
- [ ] Rate limits e headers de segurança ativos.
- [ ] Smoke de autenticação, dashboard e relatório aprovado.
- [ ] Política de privacidade e contato de suporte publicados.

