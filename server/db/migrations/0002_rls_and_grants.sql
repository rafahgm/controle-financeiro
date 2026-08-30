-- Segunda barreira de titularidade (D-015) e separação de papéis
-- (`docs/SECURITY.md` §4, `docs/DATA_MODEL.md` §8).
--
-- `app_runtime` é um papel de grupo sem LOGIN, sem propriedade de tabela e sem
-- BYPASSRLS. Cada ambiente cria o próprio papel de login e o torna membro deste
-- grupo; o papel que executa esta migração continua sendo o dono do schema.

DO $$
BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
		CREATE ROLE app_runtime NOLOGIN;
	END IF;
END
$$;
--> statement-breakpoint

GRANT USAGE ON SCHEMA public TO app_runtime;
--> statement-breakpoint

-- Tabelas do Better Auth: acesso completo pelo runtime e sem RLS de domínio.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "user", "session", "account", "verification" TO app_runtime;
--> statement-breakpoint

-- Tabelas de domínio: acesso completo, mas sempre filtrado pelas políticas.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "user_preferences", "categories" TO app_runtime;
--> statement-breakpoint

-- Tabelas criadas pelas próximas migrações já nascem acessíveis ao runtime.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_runtime;
--> statement-breakpoint

ALTER TABLE "user_preferences" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "user_preferences" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "user_preferences_owner_all" ON "user_preferences"
	USING ("user_id" = nullif(current_setting('app.current_user_id', true), ''))
	WITH CHECK ("user_id" = nullif(current_setting('app.current_user_id', true), ''));
--> statement-breakpoint

ALTER TABLE "categories" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "categories" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "categories_owner_all" ON "categories"
	USING ("owner_id" = nullif(current_setting('app.current_user_id', true), ''))
	WITH CHECK ("owner_id" = nullif(current_setting('app.current_user_id', true), ''));
