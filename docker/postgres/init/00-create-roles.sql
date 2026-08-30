-- Papéis do banco local, espelhando a separação exigida por
-- `docs/SECURITY.md` §4 e `docs/DATA_MODEL.md` §8.
--
-- `app_runtime` é o papel de grupo que recebe os privilégios concedidos pelas
-- migrações. Ele não tem LOGIN, não é dono de tabela e não tem BYPASSRLS.
-- Cada ambiente cria o próprio papel de login e o torna membro do grupo.
--
-- O papel de migração local é o próprio dono do banco (`POSTGRES_USER`).

CREATE ROLE app_runtime NOLOGIN;

CREATE ROLE controle_financeiro_app LOGIN PASSWORD 'controle_financeiro_app';

GRANT app_runtime TO controle_financeiro_app;
