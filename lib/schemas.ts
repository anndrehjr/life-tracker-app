import { z } from 'zod'

const num = (max = 100000) => z.coerce.number().finite().min(-max).max(max)
const str = (max = 255) => z.string().max(max)
const optStr = (max = 2000) => z.string().max(max).optional().nullable()

export const AlimentoSchema = z.object({
  nome: str(120).min(1, 'Nome é obrigatório'),
  calorias: num(9000).optional().default(0),
  proteinas: num(1000).optional().default(0),
  carboidratos: num(1000).optional().default(0),
  gorduras: num(1000).optional().default(0),
  unidade: str(20).optional().default('g'),
  peso_unidade: num(10000).optional().default(100),
  categoria: str(60).optional().nullable(),
})

export const SuplementoSchema = z.object({
  nome: str(120).min(1, 'Nome é obrigatório'),
  dosagem: str(60).optional().default(''),
  unidade: str(20).optional().default('mg'),
  categoria: str(60).optional().default('Vitamina'),
  horario: str(30).optional().default('manha'),
  beneficios: optStr(1000).optional().default(''),
  instrucoes: optStr(1000).optional().default(''),
})

export const RegistroDiarioSchema = z.object({
  peso: num(500).optional().default(0),
  peso_manual: z.coerce.boolean().optional().default(false),
  calorias_consumidas: num(20000).optional().default(0),
  calorias_gastas: num(20000).optional().default(0),
  deficit: num(20000).optional().default(0),
  proteina: num(2000).optional().default(0),
  carbo: num(2000).optional().default(0),
  gordura: num(2000).optional().default(0),
  treino: z.coerce.boolean().optional().default(false),
  exercicio: optStr(500).optional().default(''),
  observacoes: optStr(2000).optional().default(''),
  sincronizado_nutricao: z.coerce.boolean().optional().default(false),
  calorias_treino: num(20000).optional().default(0),
})

// Schema dedicado para PATCH: sem .default() (um campo ausente deve permanecer ausente,
// não ser preenchido com valor padrão — RegistroDiarioSchema.partial() teria esse bug).
export const RegistroDiarioPatchSchema = z.object({
  peso: num(500).optional(),
  peso_manual: z.coerce.boolean().optional(),
  calorias_consumidas: num(20000).optional(),
  calorias_gastas: num(20000).optional(),
  deficit: num(20000).optional(),
  proteina: num(2000).optional(),
  carbo: num(2000).optional(),
  gordura: num(2000).optional(),
  treino: z.coerce.boolean().optional(),
  exercicio: optStr(500).optional(),
  observacoes: optStr(2000).optional(),
  sincronizado_nutricao: z.coerce.boolean().optional(),
  calorias_treino: num(20000).optional(),
})

const RefeicaoItemSchema = z.object({
  food_id: str(60).optional().nullable(),
  nome: str(120),
  quantidade: num(100000),
  tipo_quantidade: str(30).optional().default('gramas'),
  calorias: num(20000).optional().default(0),
  proteina: num(2000).optional().default(0),
  carbo: num(2000).optional().default(0),
  gordura: num(2000).optional().default(0),
})

const RefeicaoSchema = z.object({
  id: str(60).optional(),
  nome: str(120),
  itens: z.array(RefeicaoItemSchema).max(200).optional().default([]),
})

export const NutricaoDiariaSchema = z.object({
  total_calorias: num(50000).optional().default(0),
  total_proteina: num(5000).optional().default(0),
  total_carbo: num(5000).optional().default(0),
  total_gordura: num(5000).optional().default(0),
  refeicoes: z.array(RefeicaoSchema).max(50).optional().default([]),
})

const SupplementoDiarioItemSchema = z.object({
  supplement_id: str(60).optional().nullable(),
  nome: str(120),
  dosagem: str(60).optional().default(''),
  tomado: z.coerce.boolean().optional().default(false),
  horario_tomado: str(30).optional().nullable(),
})

export const SuplementosDiarioSchema = z.object({
  suplementos: z.array(SupplementoDiarioItemSchema).max(100).optional().default([]),
})

const SessaoExercicioSchema = z.object({
  template_exercise_id: str(60).optional().nullable(),
  nome: str(120),
  equipamento: optStr(120).optional().default(''),
  series_realizadas: num(200).optional().default(0),
  series_planejadas: num(200).optional().default(0),
  repeticoes_realizadas: num(2000).optional().default(0),
  repeticoes_planejadas: num(2000).optional().default(0),
  peso_usado: num(2000).optional().default(0),
  peso_anterior: num(2000).optional().nullable(),
  unidade_peso: str(30).optional().default('cada_lado'),
  concluido: z.coerce.boolean().optional().default(false),
  observacoes: optStr(1000).optional().nullable(),
})

const MODALIDADE_IDS = [
  'musculacao', 'corrida', 'caminhada', 'ciclismo', 'natacao',
  'funcional', 'crossfit', 'pilates', 'yoga', 'alongamento',
  'hiit', 'esportes', 'outro',
] as const

const SessaoTreinoSchema = z.object({
  id: str(60).optional(),
  template_id: str(60).optional().nullable(),
  template_letra: str(5).optional(),
  template_nome: str(120).optional(),
  modalidade: z.enum(MODALIDADE_IDS).optional().default('musculacao'),
  dados_modalidade: z.record(z.string(), z.unknown()).optional().nullable(),
  duracao: num(1440).optional().default(0),
  intensidade: str(30).optional().default('normal'),
  calorias_gastas: num(20000).optional().default(0),
  horario_inicio: str(30).optional().nullable(),
  horario_fim: str(30).optional().nullable(),
  observacoes: optStr(1000).optional().nullable(),
  exercicios: z.array(SessaoExercicioSchema).max(100).optional().default([]),
})

export const TreinoDiarioSchema = z.object({
  total_calorias: num(50000).optional().default(0),
  total_duracao: num(1440).optional().default(0),
  treinos: z.array(SessaoTreinoSchema).max(20).optional().default([]),
})

const TemplateExercicioSchema = z.object({
  nome: str(120).min(1),
  equipamento: optStr(120).optional().default(''),
  series: num(200).optional().default(3),
  repeticoes: num(2000).optional().default(12),
  peso_padrao: num(2000).optional().default(0),
  unidade_peso: str(30).optional().default('cada_lado'),
  observacoes: optStr(1000).optional().default(''),
})

export const WorkoutTemplateSchema = z.object({
  letra: optStr(5),
  nome: str(120).min(1, 'Nome é obrigatório'),
  descricao: optStr(500).optional().default(''),
  modalidade: z.enum(MODALIDADE_IDS).optional().default('musculacao'),
  dados_modalidade: z.record(z.string(), z.unknown()).optional().nullable(),
  duracao_estimada: num(1440).optional().default(60),
  intensidade_padrao: str(30).optional().default('normal'),
  exercicios: z.array(TemplateExercicioSchema).max(50).optional().default([]),
})

export const MetabolismoSchema = z.object({
  peso: num(500),
  altura: num(300),
  idade: z.coerce.number().int().min(1).max(150),
  sexo: z.enum(['masculino', 'feminino']),
  nivel_atividade: z.enum(['sedentario', 'leve', 'moderado', 'ativo', 'muito_ativo']),
  tmb: num(20000),
  tdee: num(20000),
})

export const MetaPesoSchema = z.object({
  peso_meta: num(500).nullable(),
})

export const LoginSchema = z.object({
  email: z.string().email('Email inválido').max(255),
  password: z.string().min(1, 'Senha é obrigatória').max(200),
})

export const ChangePasswordSchema = z.object({
  senhaAtual: z.string().min(1).max(200),
  novaSenha: z.string().min(8, 'A nova senha precisa ter pelo menos 8 caracteres').max(200),
})

export const RequestDeletionSchema = z.object({
  senhaAtual: z.string().min(1).max(200),
  confirmacao: z.literal('EXCLUIR'),
})

export const ForgotPasswordSchema = z.object({
  email: z.string().email('Email inválido').max(255),
})

export const ResetPasswordSchema = z.object({
  token: z.string().min(10).max(500),
  novaSenha: z.string().min(8, 'A nova senha precisa ter pelo menos 8 caracteres').max(200),
})

export const CriarTenantSchema = z.object({
  nome: str(120).min(1, 'Nome é obrigatório'),
  adminNome: str(120).min(1, 'Nome do administrador é obrigatório'),
  adminEmail: z.string().email('Email inválido').max(255),
  adminSenha: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres').max(200),
})

export const InviteUserSchema = z.object({
  nome: str(120).min(1, 'Nome é obrigatório'),
  email: z.string().email('Email inválido').max(255),
  senha: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres').max(200),
  role: z.enum(['member', 'cliente_admin']).optional().default('member'),
})

export const UpdateAccountUserSchema = z.object({
  ativo: z.boolean().optional(),
  role: z.enum(['member', 'cliente_admin']).optional(),
})

// Filtro opcional de intervalo/limite para as rotas de histórico
// (daily-logs, daily-nutrition, daily-workouts). Sem parâmetros, o
// comportamento continua o mesmo de sempre (histórico completo) — o
// filtro só existe para quando o volume de dados justificar usá-lo.
export const HistoryQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD').optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD').optional(),
  limit: z.coerce.number().int().min(1).max(2000).optional(),
})

export function validationError(error: z.ZodError) {
  return { error: 'Dados inválidos', detalhes: error.flatten().fieldErrors }
}
