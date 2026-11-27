-- ============================================================================
-- Migração 003 — Seed inicial: papéis e permissões.
-- Nenhuma conta é criada aqui: use `npm run create-master` (scripts/create-master.mjs).
-- ============================================================================

BEGIN;

INSERT INTO user_roles (nome, descricao) VALUES
  ('master', 'Super administrador da plataforma — gerencia todos os tenants'),
  ('cliente_admin', 'Administrador de um tenant — acesso completo aos dados do próprio tenant');

-- Permissões do papel master: acesso total à gestão da plataforma
INSERT INTO permissions (role_id, recurso, acao)
SELECT id, recurso, acao FROM user_roles, (VALUES
  ('tenants','criar'), ('tenants','ler'), ('tenants','atualizar'), ('tenants','excluir'),
  ('usuarios','criar'), ('usuarios','ler'), ('usuarios','atualizar'), ('usuarios','excluir'),
  ('auditoria','ler'), ('configuracoes_globais','ler'), ('configuracoes_globais','atualizar')
) AS p(recurso, acao)
WHERE user_roles.nome = 'master';

-- Permissões do papel cliente_admin: acesso total aos próprios dados de domínio
INSERT INTO permissions (role_id, recurso, acao)
SELECT id, recurso, acao FROM user_roles, (VALUES
  ('alimentos','criar'), ('alimentos','ler'), ('alimentos','atualizar'), ('alimentos','excluir'),
  ('treinos','criar'), ('treinos','ler'), ('treinos','atualizar'), ('treinos','excluir'),
  ('nutricao','criar'), ('nutricao','ler'), ('nutricao','atualizar'), ('nutricao','excluir'),
  ('suplementos','criar'), ('suplementos','ler'), ('suplementos','atualizar'), ('suplementos','excluir'),
  ('usuarios_do_tenant','criar'), ('usuarios_do_tenant','ler'), ('usuarios_do_tenant','atualizar')
) AS p(recurso, acao)
WHERE user_roles.nome = 'cliente_admin';

COMMIT;
