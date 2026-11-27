-- ============================================================================
-- Migração 002 — Autenticação multi-tenant (Master / Cliente)
-- ============================================================================
-- Cria a base de autenticação e isolamento por tenant, migra os dados
-- existentes para o tenant inicial e ativa Row-Level Security
-- como segunda camada de proteção (além do filtro na aplicação).
--
-- Rodar em uma única transação. Requer backup prévio do banco.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- PARTE 1 — Tabelas de autenticação e plataforma
-- ----------------------------------------------------------------------------

CREATE TABLE tenants (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome        VARCHAR(120) NOT NULL,
    status      VARCHAR(20) NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo','bloqueado','excluido')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_roles (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome        VARCHAR(50) NOT NULL UNIQUE,
    descricao   TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Master nunca pertence a um tenant; qualquer outro papel, obrigatoriamente pertence.
CREATE TABLE users (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID REFERENCES tenants(id) ON DELETE CASCADE,
    nome                    VARCHAR(120) NOT NULL,
    email                   VARCHAR(255) NOT NULL,
    senha_hash              TEXT NOT NULL,
    role                    VARCHAR(30) NOT NULL,
    ativo                   BOOLEAN NOT NULL DEFAULT TRUE,
    tentativas_login_falhas INT NOT NULL DEFAULT 0,
    bloqueado_ate           TIMESTAMPTZ,
    ultimo_login_em         TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT users_master_sem_tenant CHECK (
        (role = 'master' AND tenant_id IS NULL) OR (role <> 'master' AND tenant_id IS NOT NULL)
    )
);
CREATE UNIQUE INDEX users_email_key ON users(email);
CREATE INDEX idx_users_tenant ON users(tenant_id);

CREATE TABLE permissions (
    id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id   UUID NOT NULL REFERENCES user_roles(id) ON DELETE CASCADE,
    recurso   VARCHAR(60) NOT NULL,
    acao      VARCHAR(30) NOT NULL,
    UNIQUE(role_id, recurso, acao)
);

CREATE TABLE sessions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  TEXT NOT NULL UNIQUE,
    ip_address  VARCHAR(45),
    user_agent  TEXT,
    expires_at  TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revoked_at  TIMESTAMPTZ
);
CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);

CREATE TABLE password_reset_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  TEXT NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    used_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_prt_user ON password_reset_tokens(user_id);

CREATE TABLE audit_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID REFERENCES tenants(id) ON DELETE SET NULL,
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    acao        VARCHAR(100) NOT NULL,
    detalhes    JSONB,
    ip_address  VARCHAR(45),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_audit_tenant ON audit_logs(tenant_id, created_at DESC);
CREATE INDEX idx_audit_user ON audit_logs(user_id, created_at DESC);

CREATE TRIGGER trg_upd_tenants BEFORE UPDATE ON tenants FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_upd_users   BEFORE UPDATE ON users   FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ----------------------------------------------------------------------------
-- PARTE 2 — tenant_id nas tabelas de domínio + migração dos dados existentes
-- ----------------------------------------------------------------------------
-- alimentos fica de fora do backfill: tenant_id NULL = catálogo global,
-- compartilhado por todos os tenants (ver arquitetura na seção 19 do relatório).

INSERT INTO tenants (id, nome, status)
VALUES ('11111111-1111-1111-1111-111111111111', 'Tenant inicial', 'ativo');

ALTER TABLE alimentos ADD COLUMN tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
CREATE INDEX idx_alimentos_tenant ON alimentos(tenant_id);

ALTER TABLE registros_diarios ADD COLUMN tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
UPDATE registros_diarios SET tenant_id = '11111111-1111-1111-1111-111111111111';
ALTER TABLE registros_diarios ALTER COLUMN tenant_id SET NOT NULL;
ALTER TABLE registros_diarios DROP CONSTRAINT registros_diarios_data_key;
ALTER TABLE registros_diarios ADD CONSTRAINT registros_diarios_tenant_data_key UNIQUE (tenant_id, data);
CREATE INDEX idx_registros_tenant ON registros_diarios(tenant_id);

ALTER TABLE nutricao_diaria ADD COLUMN tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
UPDATE nutricao_diaria SET tenant_id = '11111111-1111-1111-1111-111111111111';
ALTER TABLE nutricao_diaria ALTER COLUMN tenant_id SET NOT NULL;
ALTER TABLE nutricao_diaria DROP CONSTRAINT nutricao_diaria_data_key;
ALTER TABLE nutricao_diaria ADD CONSTRAINT nutricao_diaria_tenant_data_key UNIQUE (tenant_id, data);
CREATE INDEX idx_nutricao_tenant ON nutricao_diaria(tenant_id);

ALTER TABLE refeicoes ADD COLUMN tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
UPDATE refeicoes SET tenant_id = '11111111-1111-1111-1111-111111111111';
ALTER TABLE refeicoes ALTER COLUMN tenant_id SET NOT NULL;
CREATE INDEX idx_refeicoes_tenant ON refeicoes(tenant_id);

ALTER TABLE refeicao_itens ADD COLUMN tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
UPDATE refeicao_itens SET tenant_id = '11111111-1111-1111-1111-111111111111';
ALTER TABLE refeicao_itens ALTER COLUMN tenant_id SET NOT NULL;
CREATE INDEX idx_refeicao_itens_tenant ON refeicao_itens(tenant_id);

ALTER TABLE workout_templates ADD COLUMN tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
UPDATE workout_templates SET tenant_id = '11111111-1111-1111-1111-111111111111';
ALTER TABLE workout_templates ALTER COLUMN tenant_id SET NOT NULL;
CREATE INDEX idx_workout_templates_tenant ON workout_templates(tenant_id);

ALTER TABLE template_exercicios ADD COLUMN tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
UPDATE template_exercicios SET tenant_id = '11111111-1111-1111-1111-111111111111';
ALTER TABLE template_exercicios ALTER COLUMN tenant_id SET NOT NULL;
CREATE INDEX idx_template_exercicios_tenant ON template_exercicios(tenant_id);

ALTER TABLE treinos_diarios ADD COLUMN tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
UPDATE treinos_diarios SET tenant_id = '11111111-1111-1111-1111-111111111111';
ALTER TABLE treinos_diarios ALTER COLUMN tenant_id SET NOT NULL;
ALTER TABLE treinos_diarios DROP CONSTRAINT treinos_diarios_data_key;
ALTER TABLE treinos_diarios ADD CONSTRAINT treinos_diarios_tenant_data_key UNIQUE (tenant_id, data);
CREATE INDEX idx_treinos_diarios_tenant ON treinos_diarios(tenant_id);

ALTER TABLE sessoes_treino ADD COLUMN tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
UPDATE sessoes_treino SET tenant_id = '11111111-1111-1111-1111-111111111111';
ALTER TABLE sessoes_treino ALTER COLUMN tenant_id SET NOT NULL;
CREATE INDEX idx_sessoes_treino_tenant ON sessoes_treino(tenant_id);

ALTER TABLE sessao_exercicios ADD COLUMN tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
UPDATE sessao_exercicios SET tenant_id = '11111111-1111-1111-1111-111111111111';
ALTER TABLE sessao_exercicios ALTER COLUMN tenant_id SET NOT NULL;
CREATE INDEX idx_sessao_exercicios_tenant ON sessao_exercicios(tenant_id);

-- metabolismo_usuario: a Fase 1 fixou um id global único (00000000-...-000000000001)
-- para corrigir o bug de duplicação (QUAL-01). Agora vira singleton POR TENANT.
ALTER TABLE metabolismo_usuario ADD COLUMN tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
UPDATE metabolismo_usuario SET tenant_id = '11111111-1111-1111-1111-111111111111';
ALTER TABLE metabolismo_usuario ALTER COLUMN tenant_id SET NOT NULL;
ALTER TABLE metabolismo_usuario ADD CONSTRAINT metabolismo_usuario_tenant_key UNIQUE (tenant_id);
CREATE INDEX idx_metabolismo_tenant ON metabolismo_usuario(tenant_id);

ALTER TABLE suplementos ADD COLUMN tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
UPDATE suplementos SET tenant_id = '11111111-1111-1111-1111-111111111111';
ALTER TABLE suplementos ALTER COLUMN tenant_id SET NOT NULL;
CREATE INDEX idx_suplementos_tenant ON suplementos(tenant_id);

ALTER TABLE registro_suplementos_diario ADD COLUMN tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
UPDATE registro_suplementos_diario SET tenant_id = '11111111-1111-1111-1111-111111111111';
ALTER TABLE registro_suplementos_diario ALTER COLUMN tenant_id SET NOT NULL;
ALTER TABLE registro_suplementos_diario DROP CONSTRAINT registro_suplementos_diario_data_key;
ALTER TABLE registro_suplementos_diario ADD CONSTRAINT registro_suplementos_diario_tenant_data_key UNIQUE (tenant_id, data);
CREATE INDEX idx_registro_suplementos_tenant ON registro_suplementos_diario(tenant_id);

ALTER TABLE suplemento_diario_itens ADD COLUMN tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
UPDATE suplemento_diario_itens SET tenant_id = '11111111-1111-1111-1111-111111111111';
ALTER TABLE suplemento_diario_itens ALTER COLUMN tenant_id SET NOT NULL;
CREATE INDEX idx_suplemento_diario_itens_tenant ON suplemento_diario_itens(tenant_id);

-- ----------------------------------------------------------------------------
-- PARTE 3 — Row-Level Security (segunda camada de isolamento)
-- ----------------------------------------------------------------------------
-- FORCE é essencial: sem ela, o dono das tabelas (o usuário do banco, o mesmo
-- usuário usado pela aplicação) ignora RLS por padrão e a proteção não existe
-- de fato. current_setting(..., true) com missing_ok=true faz a policy FALHAR
-- FECHADA (nenhuma linha visível) se a aplicação esquecer de definir o tenant
-- da sessão — é essa a garantia contra "consulta sem tenant_id".

ALTER TABLE alimentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE alimentos FORCE ROW LEVEL SECURITY;
CREATE POLICY alimentos_select ON alimentos FOR SELECT
  USING (tenant_id IS NULL OR tenant_id = current_setting('app.current_tenant', true)::uuid);
CREATE POLICY alimentos_insert ON alimentos FOR INSERT
  WITH CHECK (tenant_id = current_setting('app.current_tenant', true)::uuid);
CREATE POLICY alimentos_update ON alimentos FOR UPDATE
  USING (tenant_id = current_setting('app.current_tenant', true)::uuid)
  WITH CHECK (tenant_id = current_setting('app.current_tenant', true)::uuid);
CREATE POLICY alimentos_delete ON alimentos FOR DELETE
  USING (tenant_id = current_setting('app.current_tenant', true)::uuid);

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'registros_diarios','nutricao_diaria','refeicoes','refeicao_itens',
    'workout_templates','template_exercicios','treinos_diarios',
    'sessoes_treino','sessao_exercicios','metabolismo_usuario',
    'suplementos','registro_suplementos_diario','suplemento_diario_itens'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I USING (tenant_id = current_setting(''app.current_tenant'', true)::uuid) WITH CHECK (tenant_id = current_setting(''app.current_tenant'', true)::uuid)',
      t
    );
  END LOOP;
END $$;

COMMIT;
