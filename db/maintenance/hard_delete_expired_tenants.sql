-- ============================================================================
-- Exclusão física de tenants em retenção (LGPD art. 16 — direito ao
-- esquecimento aplicado após um prazo de retenção, não instantaneamente).
-- ============================================================================
-- Um tenant marcado como 'excluido' (via /api/master/tenants/[id] DELETE ou
-- /api/account/request-deletion) fica inacessível na hora, mas os dados só
-- são apagados de verdade aqui, depois de RETENTION_DAYS. Isso dá uma janela
-- de arrependimento/recuperação e tempo para qualquer obrigação legal de
-- guarda antes do apagamento definitivo.
--
-- ON DELETE CASCADE em tenant_id cuida de todas as 13 tabelas de domínio,
-- de users e, por consequência, de sessions e password_reset_tokens.
-- audit_logs.tenant_id/user_id são ON DELETE SET NULL — o histórico de
-- auditoria (obrigação legal / interesse legítimo em segurança) permanece,
-- mas perde qualquer vínculo com o tenant ou usuário excluído.
--
-- Rodar via cron (ver /etc/cron.d/saude-db-backup no VPS para o padrão de
-- agendamento usado neste projeto). Idempotente: não faz nada se não houver
-- tenant elegível.
-- ============================================================================

DELETE FROM tenants
WHERE status = 'excluido'
  AND updated_at < NOW() - INTERVAL '30 days';
