# Segurança e privacidade

Dados financeiros pessoais são sensíveis mesmo sem integração bancária. Este
documento define o baseline do MVP; não substitui revisão especializada antes de
produção nem avaliação jurídica da política de privacidade.

## 1. Objetivos e fronteiras

Proteger:

- identidade, e-mail e sessões;
- descrições, notas, valores, categorias e datas financeiras;
- metadados de cartão permitidos;
- existência e relacionamento de recursos;
- segredos de banco, OAuth e e-mail.

Fora da confiança:

- todo dado recebido do browser;
- parâmetros de rota, query, cookies e headers não validados;
- conteúdo retornado por provedores externos;
- logs e ferramentas de observabilidade como destino de dados sensíveis;
- código client-side para impor autorização.

## 2. Ameaças e controles

| Ameaça | Controle primário | Verificação |
| --- | --- | --- |
| IDOR/acesso horizontal | sessão → `owner_id`, FK composta e RLS | testes com dois usuários em toda entidade |
| Roubo/fixação de sessão | cookies seguros do Better Auth, rotação e revogação | testes de login/logout/sessões |
| CSRF | proteção same-site/origin do Better Auth e validação de origem em mutações | testes com origem inválida |
| XSS armazenado | Vue escaping, CSP, sanitização/limites; sem `v-html` com dados do usuário | testes de payloads e CSP |
| SQL injection | Drizzle e parâmetros; SQL bruto somente parametrizado e revisado | lint/review e testes negativos |
| Credential stuffing | rate limit no edge/proxy e nos endpoints de autenticação | teste 429 e alertas |
| Enum/valor inválido | schemas estritos + checks do PostgreSQL | testes 422 e constraint |
| Dupla contagem/corrupção | transações, uniques e regras de domínio | testes de concorrência e reconciliação |
| Vazamento em log | allowlist de campos e redaction | teste de captura de logs |
| Segredo no repositório | `.env` ignorado, secret scanning e CI | scanner em PR |
| Dependência vulnerável | lockfile, atualização controlada e audit | job periódico e revisão |
| Backup exposto | criptografia, acesso restrito e retenção | restore drill e revisão de acesso |

## 3. Autenticação

### Better Auth

- Usar o adaptador Drizzle/PostgreSQL oficial compatível com a versão fixada.
- Montar handler em `/api/auth/[...all]` e usar cliente Vue oficial.
- Segredo de autenticação com alta entropia, diferente por ambiente.
- URL canônica explícita; hosts/origens confiáveis em allowlist.
- Cookies `HttpOnly`, `Secure` em produção, escopo mínimo e política `SameSite`
  compatível com o OAuth sem abrir envio cross-site desnecessário.
- Renovação, duração e cache de sessão seguem configuração explícita documentada
  no código; logout atual revoga sessão e “sair de todos” revoga as demais.
- Não criar JWT próprio nem copiar cookie para armazenamento do navegador.

### E-mail e senha

- Hash e verificação de senha são responsabilidade do Better Auth.
- Contas por senha só acessam `/api/v1` após verificação de e-mail.
- Resposta de cadastro/recuperação não confirma de maneira enumerável se e-mail já
  está cadastrado.
- Tokens de verificação/reset são de uso único, expiram e nunca aparecem em logs.
- Após reset de senha, revogar sessões existentes conforme capacidade do Better
  Auth; se a versão não oferecer atomicamente, implementar pelo serviço de conta.
- Alteração sensível e exclusão exigem sessão recente ou reautenticação.

### Google OAuth

- Usar Authorization Code flow gerenciado pelo Better Auth.
- Callback cadastrado exatamente por ambiente e sempre HTTPS em produção.
- Validar state/PKCE/nonce conforme a biblioteca; não desabilitar proteções para
  facilitar desenvolvimento.
- Solicitar somente scopes de identidade necessários (`openid`, `email`,
  `profile`).
- Vinculação de conta deve exigir e-mail verificado e seguir a política do Better
  Auth; nunca vincular apenas por parâmetro fornecido pelo cliente.

## 4. Autorização e RLS

### Camada HTTP

Todas as rotas `/api/v1/**`:

1. obtêm sessão dos headers no servidor;
2. exigem e-mail verificado quando aplicável;
3. derivam `actor.userId`;
4. validam entrada;
5. executam serviço com `withUserDb`.

Página protegida também usa middleware Nuxt, mas isso serve apenas à UX.

### Aplicação

- Repositórios recebem `ownerId` obrigatório, nunca opcional.
- Toda seleção/mutação inclui `owner_id = actor.userId`.
- Recursos não visíveis ao ator são tratados como 404; ações proibidas por estado
  podem ser 409/403 sem revelar outro titular.
- Relações são carregadas com a mesma titularidade e FKs compostas.

### Banco

- Runtime conecta com papel sem `SUPERUSER`, propriedade de tabela ou
  `BYPASSRLS`.
- Papel separado e mais privilegiado executa migrações; não fica disponível ao
  processo web após a release quando a plataforma permitir.
- `FORCE ROW LEVEL SECURITY` em tabelas de domínio.
- `SET LOCAL` parametrizado dentro da mesma transação/conexão; nunca `SET` global
  em pool.
- Sem contexto de usuário, políticas retornam zero linhas e rejeitam escrita.
- Taxonomia global é somente leitura para runtime.

Testes de RLS devem executar queries deliberadamente sem o filtro da aplicação e
com usuário trocado para provar a segunda barreira.

## 5. Validação e segurança de conteúdo

- Schemas estritos em corpo, query e parâmetros; limites de tamanho antes de
  executar domínio/banco.
- `Content-Type: application/json` obrigatório em mutações JSON.
- Descrições e notas são texto simples. `v-html` com conteúdo do usuário é
  proibido.
- Links externos não são aceitos como campo financeiro no MVP.
- Icon e color usam allowlists/tokens, não HTML/CSS arbitrário.
- Timezone precisa existir na lista IANA suportada pelo runtime.
- Datas e meses são validados lexical e semanticamente.
- Filtros possuem limites de intervalo e paginação para evitar consultas abusivas.
- Uploads não existem no MVP.

## 6. Dados de cartão e pagamentos

O app não processa pagamentos e não deve coletar:

- PAN/número completo;
- CVV/CVC;
- senha, token ou credencial bancária;
- imagem da frente/verso do cartão;
- validade, salvo decisão futura justificada.

Somente apelido, emissor, bandeira opcional e quatro últimos dígitos opcionais são
armazenados. A interface deixa claro que o registro é organizacional e não conecta
à operadora.

## 7. Proteções web

Configurar no proxy/Nitro, com teste em produção:

- HTTPS obrigatório e HSTS após validação de todos os subdomínios;
- `Content-Security-Policy` com `default-src 'self'`, allowlists mínimas para
  scripts/styles/fontes e `connect-src` somente necessários; preferir nonce/hash a
  `unsafe-inline`;
- `frame-ancestors 'none'` ou `X-Frame-Options: DENY`;
- `X-Content-Type-Options: nosniff`;
- `Referrer-Policy: strict-origin-when-cross-origin` ou mais restritiva;
- `Permissions-Policy` desabilitando sensores/capacidades não usadas;
- CORS desabilitado para origens externas no MVP;
- limite de tamanho de body e timeout no proxy.

Mudanças necessárias ao SSR/hydration devem ser testadas, não resolvidas liberando
origens amplas na CSP.

Estado atual: `server/plugins/20.security-headers.ts` aplica `nosniff`,
`X-Frame-Options`, `Referrer-Policy` e `Permissions-Policy` em todos os
ambientes. A CSP com nonce por requisição e o HSTS são aplicados apenas em
produção, porque o servidor de desenvolvimento depende de `eval` e do WebSocket
do HMR — afrouxar a política para acomodá-los enfraqueceria justamente o
ambiente que precisa dela. A revisão final da CSP em ambiente real faz parte do
M8.

## 8. Rate limiting e abuso

Aplicar no proxy/plataforma por IP e, quando autenticado, também por usuário:

- login, cadastro, recuperação e reenvio de e-mail: limites curtos e progressivos;
- OAuth callback: proteção contra bursts sem bloquear o fluxo legítimo;
- mutações financeiras: limite alto o bastante para uso normal, mas finito;
- relatórios/dashboard: limite e cache privado no request, sem cache compartilhado;
- health checks: permitir probes internos e limitar exposição pública.

Os números concretos dependem da plataforma e serão registrados em configuração
de deploy. Respostas usam 429 e `Retry-After`; não registrar senha ou corpo ao
detectar abuso.

Estado atual: `server/utils/rate-limit.ts` aplica limites em processo, ativos em
produção, tanto na superfície de domínio quanto em `/api/auth/**`. O limitador
embutido do Better Auth fica desligado de propósito: o handler recebe um
`Request` da web sem endereço de origem e cairia em um balde único compartilhado
por todos os clientes. O endereço só é lido de `x-forwarded-for` quando
`TRUST_PROXY_HEADERS=true`, para que um cliente sem proxy na frente não escolha o
próprio balde. Como cada réplica tem o próprio mapa, esses limites são
complementares ao limite do proxy, não substitutos.

## 9. E-mail

Definir interface server-only:

```ts
interface EmailService {
  sendVerification(input: VerificationEmail): Promise<void>
  sendPasswordReset(input: PasswordResetEmail): Promise<void>
}
```

Adaptadores:

- `ConsoleEmailService` em desenvolvimento/teste, imprimindo apenas tipo e URL
  local redigida/armazenada em harness de teste, nunca o token em log de CI;
- `ResendEmailService` como primeiro adaptador de produção;
- seleção por `EMAIL_PROVIDER`, falhando no startup quando configuração de
  produção estiver incompleta.

Templates escapam nome/conteúdo, usam link para a origem canônica e não incluem
dados financeiros. Falha de envio é observável e permite reenvio seguro; não
retorne detalhes do provedor ao usuário.

## 10. Segredos e ambientes

- `.env` local no `.gitignore`; apenas `.env.example` sem valores reais.
- Segredos fornecidos por secret manager/variáveis protegidas da plataforma.
- Separar credenciais e projetos Google/Resend por ambiente.
- Rotacionar `BETTER_AUTH_SECRET` com plano que reconheça invalidação de sessões.
- Usuário do banco por ambiente e privilégio mínimo.
- Não expor variáveis privadas via `runtimeConfig.public` ou prefixo público.
- CI de forks não recebe segredos de produção.
- Habilitar secret scanning no repositório e revogar imediatamente qualquer
  segredo commitado; apagar o commit não basta.

Variáveis completas estão em `OPERATIONS.md`.

## 11. Logs e observabilidade

### Campos permitidos

- timestamp, nível, ambiente e versão;
- `requestId`, nome da rota normalizado, método, status e duração;
- ID interno do usuário preferencialmente hash/pseudônimo rotativo;
- código de erro e nome da operação;
- métricas numéricas agregadas como quantidade de registros, sem valores.

### Campos proibidos

- e-mail/nome quando não estritamente necessário;
- descrição, notas, categoria personalizada e instituição;
- `amountMinor`, totais e composição de carteira;
- cookie, token, Authorization header ou URL com token;
- corpo completo de requests/responses;
- PAN, CVV ou credenciais externas.

Sanitização é centralizada. Testes capturam logs de erros simulados e verificam
que sentinelas sensíveis não aparecem.

## 12. Privacidade, exportação e exclusão

- Coletar apenas dados requeridos pelas funcionalidades.
- Política de privacidade deve explicar finalidade, provedores, retenção e contato
  antes da beta pública.
- Exportação portável da conta é desejável no produto final; exclusão já faz parte
  do MVP.
- Exclusão exige reautenticação, revoga sessões e remove dados ativos do banco.
- Backups criptografados expiram pela retenção operacional e não são restaurados
  seletivamente para reativar uma conta apagada.
- Solicitações e obrigações legais devem ser validadas com assessoria adequada à
  LGPD antes do lançamento; esta documentação não presume conformidade jurídica.

## 13. Dependências e pipeline

- Lockfile obrigatório; instalação em CI com `--frozen-lockfile`.
- Dependabot/Renovate pode abrir PRs agrupados, nunca fazer merge automático de
  major ou bibliotecas de auth/banco.
- Rodar auditoria de dependências e secret scan no CI.
- Imagem de produção sem devDependencies desnecessárias e executada como usuário
  não-root.
- Produzir SBOM e assinar imagem quando a plataforma de produção for escolhida.
- Não usar script remoto, CDN de JavaScript ou telemetria não revisada.

## 14. Checklist de release de segurança

- [ ] Cookies e callbacks verificados no domínio real com HTTPS.
- [ ] RLS/`FORCE RLS` ativo e papel de runtime sem bypass.
- [ ] Matriz de dois usuários verde em API e banco.
- [ ] CSP e headers validados sem exceções amplas.
- [ ] Rate limits exercitados e 429 não enumerável.
- [ ] Logs inspecionados para dados sensíveis.
- [ ] Secret scan e auditoria sem achado crítico aberto.
- [ ] Backup criptografado e restauração testada.
- [ ] Fluxos de verificação/reset e revogação de sessão testados.
- [ ] Política de privacidade e termos revisados antes da beta pública.

