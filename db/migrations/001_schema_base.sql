-- Life Tracker — esquema base PostgreSQL v1.0
-- Usa gen_random_uuid() nativo do PG13+ (sem extensao)

CREATE TABLE alimentos (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firebase_id    VARCHAR(255) UNIQUE,
    nome           VARCHAR(255) NOT NULL,
    calorias       NUMERIC(10,2) NOT NULL DEFAULT 0,
    proteinas      NUMERIC(10,2) NOT NULL DEFAULT 0,
    carboidratos   NUMERIC(10,2) NOT NULL DEFAULT 0,
    gorduras       NUMERIC(10,2) NOT NULL DEFAULT 0,
    unidade        VARCHAR(10) NOT NULL DEFAULT 'g',
    peso_unidade   NUMERIC(10,2) NOT NULL DEFAULT 100,
    categoria      VARCHAR(50),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_alimentos_nome      ON alimentos(nome);
CREATE INDEX idx_alimentos_categoria ON alimentos(categoria);

CREATE TABLE registros_diarios (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    data                  DATE NOT NULL UNIQUE,
    peso                  NUMERIC(5,2) NOT NULL DEFAULT 0,
    peso_manual           BOOLEAN NOT NULL DEFAULT FALSE,
    calorias_consumidas   NUMERIC(10,2) NOT NULL DEFAULT 0,
    calorias_gastas       NUMERIC(10,2) NOT NULL DEFAULT 0,
    deficit               NUMERIC(10,2) NOT NULL DEFAULT 0,
    proteina              NUMERIC(10,2) NOT NULL DEFAULT 0,
    carbo                 NUMERIC(10,2) NOT NULL DEFAULT 0,
    gordura               NUMERIC(10,2) NOT NULL DEFAULT 0,
    treino                BOOLEAN NOT NULL DEFAULT FALSE,
    exercicio             TEXT,
    observacoes           TEXT,
    sincronizado_nutricao BOOLEAN NOT NULL DEFAULT FALSE,
    calorias_treino       NUMERIC(10,2) NOT NULL DEFAULT 0,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_registros_data ON registros_diarios(data DESC);

CREATE TABLE nutricao_diaria (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    data            DATE NOT NULL UNIQUE,
    total_calorias  NUMERIC(10,2) NOT NULL DEFAULT 0,
    total_proteina  NUMERIC(10,2) NOT NULL DEFAULT 0,
    total_carbo     NUMERIC(10,2) NOT NULL DEFAULT 0,
    total_gordura   NUMERIC(10,2) NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_nutricao_data ON nutricao_diaria(data DESC);

CREATE TABLE refeicoes (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nutricao_diaria_id UUID NOT NULL REFERENCES nutricao_diaria(id) ON DELETE CASCADE,
    firebase_meal_id   VARCHAR(255),
    nome               VARCHAR(255) NOT NULL,
    ordem              INT NOT NULL DEFAULT 0,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_refeicoes_nd ON refeicoes(nutricao_diaria_id);

CREATE TABLE refeicao_itens (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    refeicao_id      UUID NOT NULL REFERENCES refeicoes(id) ON DELETE CASCADE,
    alimento_id      UUID REFERENCES alimentos(id) ON DELETE SET NULL,
    food_firebase_id VARCHAR(255),
    nome             VARCHAR(255) NOT NULL,
    quantidade       NUMERIC(10,2) NOT NULL DEFAULT 0,
    tipo_quantidade  VARCHAR(20) NOT NULL DEFAULT 'gramas' CHECK (tipo_quantidade IN ('gramas','unidade')),
    calorias         NUMERIC(10,2) NOT NULL DEFAULT 0,
    proteina         NUMERIC(10,2) NOT NULL DEFAULT 0,
    carbo            NUMERIC(10,2) NOT NULL DEFAULT 0,
    gordura          NUMERIC(10,2) NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_ri_refeicao ON refeicao_itens(refeicao_id);
CREATE INDEX idx_ri_alimento ON refeicao_itens(alimento_id);

CREATE TABLE workout_templates (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firebase_id        VARCHAR(255) UNIQUE,
    letra              VARCHAR(5) NOT NULL,
    nome               VARCHAR(255) NOT NULL,
    descricao          TEXT,
    duracao_estimada   INT NOT NULL DEFAULT 60,
    intensidade_padrao VARCHAR(50) NOT NULL DEFAULT 'normal',
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE template_exercicios (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id  UUID NOT NULL REFERENCES workout_templates(id) ON DELETE CASCADE,
    firebase_id  VARCHAR(255) UNIQUE,
    nome         VARCHAR(255) NOT NULL,
    equipamento  VARCHAR(255),
    series       INT NOT NULL DEFAULT 3,
    repeticoes   INT NOT NULL DEFAULT 12,
    peso_padrao  NUMERIC(10,2) NOT NULL DEFAULT 0,
    unidade_peso VARCHAR(20) NOT NULL DEFAULT 'cada_lado' CHECK (unidade_peso IN ('cada_lado','total','corpo')),
    observacoes  TEXT,
    ordem        INT NOT NULL DEFAULT 0,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_te_template ON template_exercicios(template_id);

CREATE TABLE treinos_diarios (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    data           DATE NOT NULL UNIQUE,
    total_calorias NUMERIC(10,2) NOT NULL DEFAULT 0,
    total_duracao  INT NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_treinos_data ON treinos_diarios(data DESC);

CREATE TABLE sessoes_treino (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treino_diario_id UUID NOT NULL REFERENCES treinos_diarios(id) ON DELETE CASCADE,
    firebase_id      VARCHAR(255) UNIQUE,
    template_id      UUID REFERENCES workout_templates(id) ON DELETE SET NULL,
    template_letra   VARCHAR(5),
    template_nome    VARCHAR(255),
    duracao          INT NOT NULL DEFAULT 0,
    intensidade      VARCHAR(50),
    calorias_gastas  NUMERIC(10,2) NOT NULL DEFAULT 0,
    horario_inicio   VARCHAR(10),
    horario_fim      VARCHAR(10),
    observacoes      TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_st_diario ON sessoes_treino(treino_diario_id);

CREATE TABLE sessao_exercicios (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sessao_id             UUID NOT NULL REFERENCES sessoes_treino(id) ON DELETE CASCADE,
    template_exercicio_id UUID REFERENCES template_exercicios(id) ON DELETE SET NULL,
    nome                  VARCHAR(255) NOT NULL,
    equipamento           VARCHAR(255),
    series_realizadas     INT NOT NULL DEFAULT 0,
    series_planejadas     INT NOT NULL DEFAULT 0,
    repeticoes_realizadas INT NOT NULL DEFAULT 0,
    repeticoes_planejadas INT NOT NULL DEFAULT 0,
    peso_usado            NUMERIC(10,2) NOT NULL DEFAULT 0,
    peso_anterior         NUMERIC(10,2),
    unidade_peso          VARCHAR(20) DEFAULT 'cada_lado',
    concluido             BOOLEAN NOT NULL DEFAULT FALSE,
    observacoes           TEXT,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_se_sessao ON sessao_exercicios(sessao_id);

CREATE TABLE metabolismo_usuario (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    peso            NUMERIC(5,2) NOT NULL,
    altura          NUMERIC(5,2) NOT NULL,
    idade           INT NOT NULL,
    sexo            VARCHAR(20) NOT NULL CHECK (sexo IN ('masculino','feminino')),
    nivel_atividade VARCHAR(20) NOT NULL CHECK (nivel_atividade IN ('sedentario','leve','moderado','ativo','muito_ativo')),
    tmb             NUMERIC(10,2) NOT NULL,
    tdee            NUMERIC(10,2) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE suplementos (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firebase_id VARCHAR(255) UNIQUE,
    nome        VARCHAR(255) NOT NULL,
    dosagem     VARCHAR(50),
    unidade     VARCHAR(20),
    categoria   VARCHAR(50),
    horario     VARCHAR(30),
    beneficios  TEXT,
    instrucoes  TEXT,
    ativo       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_suplementos_ativo ON suplementos(ativo);

CREATE TABLE registro_suplementos_diario (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    data            DATE NOT NULL UNIQUE,
    total_tomados   INT NOT NULL DEFAULT 0,
    total_pendentes INT NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_rsd_data ON registro_suplementos_diario(data DESC);

CREATE TABLE suplemento_diario_itens (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    registro_id    UUID NOT NULL REFERENCES registro_suplementos_diario(id) ON DELETE CASCADE,
    suplemento_id  UUID REFERENCES suplementos(id) ON DELETE SET NULL,
    nome           VARCHAR(255) NOT NULL,
    dosagem        VARCHAR(50),
    tomado         BOOLEAN NOT NULL DEFAULT FALSE,
    horario_tomado VARCHAR(10),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_sdi_registro   ON suplemento_diario_itens(registro_id);
CREATE INDEX idx_sdi_suplemento ON suplemento_diario_itens(suplemento_id);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$ language 'plpgsql';

DO $$ DECLARE t TEXT;
BEGIN FOREACH t IN ARRAY ARRAY[
    'alimentos','registros_diarios','nutricao_diaria','refeicoes',
    'refeicao_itens','workout_templates','template_exercicios',
    'treinos_diarios','sessoes_treino','sessao_exercicios',
    'metabolismo_usuario','suplementos','registro_suplementos_diario',
    'suplemento_diario_itens'
] LOOP
    EXECUTE format('CREATE TRIGGER trg_upd_%I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()', t, t);
END LOOP; END; $$;
