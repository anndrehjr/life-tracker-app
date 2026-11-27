-- ============================================================================
-- Migração 007 — Catálogo global de alimentos (tenant_id NULL, visível a todos os tenants).
-- Valores aproximados por 100 g, de tabelas públicas de composição de alimentos.
-- A política de INSERT exige tenant_id do tenant atual; por isso a RLS é liberada só durante este seed.
-- ============================================================================

BEGIN;
ALTER TABLE alimentos NO FORCE ROW LEVEL SECURITY;

INSERT INTO alimentos (tenant_id, nome, calorias, proteinas, carboidratos, gorduras, unidade, peso_unidade, categoria)
SELECT NULL, v.nome, v.cal, v.prot, v.carb, v.gord, 'g', 100, v.cat
FROM (VALUES
  ('Arroz branco cozido',        128, 2.5, 28.1, 0.2, 'Cereais'),
  ('Feijão preto cozido',         77, 4.5, 14.0, 0.5, 'Leguminosas'),
  ('Peito de frango cozido',     163, 31.5, 0.0, 3.2, 'Carnes'),
  ('Carne bovina (patinho) grelhada', 219, 35.9, 0.0, 7.3, 'Carnes'),
  ('Ovo de galinha cozido',      146, 13.3, 0.6, 9.5, 'Ovos'),
  ('Leite integral',              61, 3.2, 4.7, 3.3, 'Laticínios'),
  ('Pão francês',                300, 8.0, 58.6, 3.1, 'Cereais'),
  ('Banana prata',                98, 1.3, 26.0, 0.1, 'Frutas'),
  ('Maçã',                        56, 0.3, 15.2, 0.0, 'Frutas'),
  ('Batata cozida',               52, 1.2, 11.9, 0.0, 'Tubérculos'),
  ('Batata-doce cozida',          77, 0.6, 18.4, 0.1, 'Tubérculos'),
  ('Macarrão cozido',            102, 3.4, 19.9, 0.5, 'Cereais'),
  ('Azeite de oliva',            884, 0.0, 0.0, 100.0, 'Óleos'),
  ('Aveia em flocos',            394, 13.9, 66.6, 8.5, 'Cereais'),
  ('Brócolis cozido',             25, 2.1, 4.4, 0.5, 'Vegetais'),
  ('Atum em conserva (natural)', 118, 26.0, 0.0, 1.0, 'Peixes')
) AS v(nome, cal, prot, carb, gord, cat)
WHERE NOT EXISTS (SELECT 1 FROM alimentos a WHERE a.tenant_id IS NULL AND a.nome = v.nome);

ALTER TABLE alimentos FORCE ROW LEVEL SECURITY;
COMMIT;
