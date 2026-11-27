-- ============================================================================
-- Migração 004 — Papel "member" (usuário de equipe dentro de um tenant)
-- ============================================================================
-- Hoje cada tenant só tem o usuário cliente_admin criado junto com a conta.
-- Esta migração permite que o cliente_admin convide outras pessoas para a
-- própria conta. Decisão de produto: dados dentro de um tenant são
-- compartilhados entre todos os seus usuários (é o mesmo "diário" de
-- saúde/fitness da conta, não um por pessoa) — coerente com o
-- comportamento já existente hoje (o schema tem tenant_id nas tabelas de
-- domínio, não user_id). Ver documentação da Fase 3 no relatório.
-- ============================================================================

BEGIN;

INSERT INTO user_roles (nome, descricao) VALUES
  ('member', 'Usuário de equipe de um tenant — acessa os dados da conta, não gerencia usuários nem configurações');

-- member: mesmo acesso de dados que cliente_admin, mas sem gerenciar
-- usuários da conta (essa permissão fica só com cliente_admin).
INSERT INTO permissions (role_id, recurso, acao)
SELECT id, recurso, acao FROM user_roles, (VALUES
  ('alimentos','criar'), ('alimentos','ler'), ('alimentos','atualizar'), ('alimentos','excluir'),
  ('treinos','criar'), ('treinos','ler'), ('treinos','atualizar'), ('treinos','excluir'),
  ('nutricao','criar'), ('nutricao','ler'), ('nutricao','atualizar'), ('nutricao','excluir'),
  ('suplementos','criar'), ('suplementos','ler'), ('suplementos','atualizar'), ('suplementos','excluir')
) AS p(recurso, acao)
WHERE user_roles.nome = 'member';

COMMIT;
