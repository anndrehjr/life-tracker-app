-- ============================================================================
-- Migração 005 — Meta de peso pro dashboard
-- ============================================================================
-- Aditiva, sem risco: só adiciona uma coluna nullable. Sem meta definida, o
-- dashboard simplesmente não mostra a seção de progresso/projeção.
-- ============================================================================

ALTER TABLE metabolismo_usuario ADD COLUMN IF NOT EXISTS peso_meta NUMERIC(5,2);
