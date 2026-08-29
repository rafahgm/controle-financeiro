-- M1 — baseline de infraestrutura.
--
-- Nenhuma tabela de domínio é criada nesta fase: o modelo descrito em
-- `docs/DATA_MODEL.md` entra a partir do M2, junto com as políticas de RLS.
--
-- A migração existe para que um banco limpo registre o journal do Drizzle, que
-- é o mesmo sinal consultado pelo readiness em
-- `server/api/health/ready.get.ts` para confirmar que o schema esperado está
-- disponível.
SELECT 1;
