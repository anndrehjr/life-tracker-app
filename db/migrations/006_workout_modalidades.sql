-- ============================================================================
-- Migração 006 — Treinos multi-modalidade
-- ============================================================================
-- "letra" (Treino A/B/C) só faz sentido pra rotinas de musculação — vira
-- opcional. "modalidade" identifica o tipo de atividade; "dados_modalidade"
-- guarda os campos específicos de cada uma (distância, ritmo, estilo de
-- nado etc.) como JSON solto — assim, adicionar uma modalidade nova no
-- futuro não exige coluna nova nem migração, só um novo arquivo de config
-- em lib/workout-modalities/.
-- ============================================================================

ALTER TABLE workout_templates ALTER COLUMN letra DROP NOT NULL;
ALTER TABLE workout_templates ADD COLUMN IF NOT EXISTS modalidade VARCHAR(30) NOT NULL DEFAULT 'musculacao';
ALTER TABLE workout_templates ADD COLUMN IF NOT EXISTS dados_modalidade JSONB;

ALTER TABLE sessoes_treino ADD COLUMN IF NOT EXISTS modalidade VARCHAR(30) NOT NULL DEFAULT 'musculacao';
ALTER TABLE sessoes_treino ADD COLUMN IF NOT EXISTS dados_modalidade JSONB;
