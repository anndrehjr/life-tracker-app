// Camada única de acesso à API — centraliza fetch, headers e tratamento de
// erro. Antes cada página reimplementava isso do zero (35 chamadas fetch()
// cruas espalhadas pelo app); agora é um lugar só, o que importa de verdade
// quando, por exemplo, a autenticação muda (como aconteceu nas Fases 1-2) ou
// quando um novo header precisa ser enviado em toda chamada.

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}) as { error?: string })
    throw new Error(data.error || `Erro ${res.status}`)
  }
  return res.json()
}

// ---------------------------------------------------------------------------
// Tipos compartilhados
// ---------------------------------------------------------------------------

export interface DailyLog {
  data: string
  peso: number
  peso_manual: boolean
  calorias_consumidas: number
  calorias_gastas: number
  deficit: number
  proteina: number
  carbo: number
  gordura: number
  treino: boolean
  exercicio: string
  observacoes: string
  sincronizado_nutricao?: boolean
}

export interface MealItem {
  food_id: string
  nome: string
  quantidade: number
  tipo_quantidade: 'gramas' | 'unidade'
  calorias: number
  proteina: number
  carbo: number
  gordura: number
}

export interface Meal {
  id: string
  nome: string
  itens: MealItem[]
}

export interface DailyNutrition {
  data: string
  total_calorias: number
  total_proteina: number
  total_carbo: number
  total_gordura: number
  refeicoes: Meal[]
}

export interface Supplement {
  id: string
  nome: string
  dosagem: string
  unidade: string
  categoria: string
  horario: string
  beneficios: string
  instrucoes?: string
}

export interface DailySupplementItem {
  supplement_id: string
  nome: string
  dosagem: string
  tomado: boolean
  horario_tomado?: string
}

export interface DailySupplementLog {
  data: string
  suplementos: DailySupplementItem[]
  total_tomados: number
  total_pendentes: number
}

export interface FitnessConfig {
  tdee: number
  atualizado_em: string
}

export interface MetabolismoData {
  peso: number
  altura: number
  idade: number
  sexo: 'masculino' | 'feminino'
  nivel_atividade: 'sedentario' | 'leve' | 'moderado' | 'ativo' | 'muito_ativo'
  tmb: number
  tdee: number
  peso_meta: number | null
  atualizado_em: string
}

export interface Alimento {
  id: string
  nome: string
  calorias: number
  proteinas: number
  carboidratos: number
  gorduras: number
  unidade: string
  peso_unidade: number
  categoria: string
  global: boolean
}

export interface TemplateExercicio {
  id: string
  nome: string
  equipamento: string
  series: number
  repeticoes: number
  peso_padrao: number
  unidade_peso: string
  observacoes: string
  ordem: number
}

export interface WorkoutTemplate {
  id: string
  letra: string | null
  nome: string
  descricao: string
  modalidade: string
  dados_modalidade: Record<string, unknown> | null
  duracao_estimada: number
  intensidade_padrao: string
  criado_em: string
  atualizado_em: string
  exercicios: TemplateExercicio[]
}

export interface DailyExercise {
  template_exercise_id: string
  nome: string
  equipamento: string
  series_realizadas: number
  series_planejadas: number
  repeticoes_realizadas: number
  repeticoes_planejadas: number
  peso_usado: number
  peso_anterior?: number
  unidade_peso: string
  concluido: boolean
  observacoes?: string
}

export interface DailyWorkoutSession {
  id: string
  template_id: string
  template_letra: string
  template_nome: string
  modalidade: string
  dados_modalidade: Record<string, unknown> | null
  exercicios: DailyExercise[]
  duracao: number
  intensidade: string
  calorias_gastas: number
  horario_inicio: string
  horario_fim?: string
  observacoes?: string
}

export interface DailyWorkout {
  data: string
  treinos: DailyWorkoutSession[]
  total_calorias: number
  total_duracao: number
}

export interface DashboardSummary {
  temRegistros: boolean
  temPerfilMetabolismo: boolean
  pesoAtual: number | null
  dataUltimoPeso: string | null
  variacaoAnterior: number | null
  variacaoSemana: number | null
  variacaoMes: number | null
  pesoInicial: number | null
  pesoPerdidoDesdeInicio: number | null
  streak: number
  maiorStreak: number
  imc: { imc: number; classificacao: 'abaixo_do_peso' | 'normal' | 'sobrepeso' | 'obesidade' } | null
  meta: { pesoMeta: number | null; percentualProgresso: number | null; projecaoDias: number | null }
  historico: { data: string; peso: number }[]
  conquistas: { id: string; titulo: string; descricao: string; atingida: boolean }[]
}

// ---------------------------------------------------------------------------
// Registros diários (fitness)
// ---------------------------------------------------------------------------

export const getDailyLogs = () => api<DailyLog[]>('/api/daily-logs')
export const getDailyLog = (date: string) => api<DailyLog | null>(`/api/daily-logs/${date}`)
export const saveDailyLog = (date: string, body: DailyLog) =>
  api<DailyLog>(`/api/daily-logs/${date}`, { method: 'PUT', body: JSON.stringify(body) })
export const deleteDailyLog = (date: string) =>
  api<{ success: true }>(`/api/daily-logs/${date}`, { method: 'DELETE' })

export const getFitnessConfig = () => api<FitnessConfig | null>('/api/user-data/fitness-config')

// ---------------------------------------------------------------------------
// Nutrição
// ---------------------------------------------------------------------------

export const getDailyNutrition = (date: string) => api<DailyNutrition | null>(`/api/daily-nutrition/${date}`)
export const saveDailyNutrition = (date: string, body: DailyNutrition) =>
  api<DailyNutrition>(`/api/daily-nutrition/${date}`, { method: 'PUT', body: JSON.stringify(body) })
export const getDailyNutritionHistory = () => api<DailyNutrition[]>('/api/daily-nutrition')

// ---------------------------------------------------------------------------
// Suplementos
// ---------------------------------------------------------------------------

export const getSupplements = () => api<Supplement[]>('/api/suplementos')
export const createSupplement = (body: Omit<Supplement, 'id'>) =>
  api<Supplement>('/api/suplementos', { method: 'POST', body: JSON.stringify(body) })
export const updateSupplement = (id: string, body: Omit<Supplement, 'id'>) =>
  api<Supplement>(`/api/suplementos/${id}`, { method: 'PUT', body: JSON.stringify(body) })
export const deleteSupplement = (id: string) =>
  api<{ success: true }>(`/api/suplementos/${id}`, { method: 'DELETE' })

export const getDailySupplementLog = (date: string) => api<DailySupplementLog | null>(`/api/daily-supplements/${date}`)
export const saveDailySupplementLog = (date: string, body: DailySupplementLog) =>
  api<DailySupplementLog>(`/api/daily-supplements/${date}`, { method: 'PUT', body: JSON.stringify(body) })

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export const getDashboard = () => api<DashboardSummary>('/api/dashboard')

// ---------------------------------------------------------------------------
// Metabolismo
// ---------------------------------------------------------------------------

export const getMetabolism = () => api<MetabolismoData | null>('/api/user-data/metabolism')
export const saveMetabolism = (body: Omit<MetabolismoData, 'peso_meta' | 'atualizado_em'>) =>
  api<MetabolismoData>('/api/user-data/metabolism', { method: 'PUT', body: JSON.stringify(body) })
export const updateMetaPeso = (peso_meta: number | null) =>
  api<MetabolismoData>('/api/user-data/metabolism', { method: 'PATCH', body: JSON.stringify({ peso_meta }) })

// ---------------------------------------------------------------------------
// Alimentos
// ---------------------------------------------------------------------------

export const getAlimentos = () => api<Alimento[]>('/api/alimentos')
export const createAlimento = (body: Omit<Alimento, 'id' | 'global'>) =>
  api<Alimento>('/api/alimentos', { method: 'POST', body: JSON.stringify(body) })
export const updateAlimento = (id: string, body: Omit<Alimento, 'id' | 'global'>) =>
  api<Alimento>(`/api/alimentos/${id}`, { method: 'PUT', body: JSON.stringify(body) })
export const deleteAlimento = (id: string) =>
  api<{ success: true }>(`/api/alimentos/${id}`, { method: 'DELETE' })

// ---------------------------------------------------------------------------
// Treinos
// ---------------------------------------------------------------------------

export const getWorkoutTemplates = () => api<WorkoutTemplate[]>('/api/workout-templates')
export const createWorkoutTemplate = (body: Omit<WorkoutTemplate, 'id' | 'criado_em' | 'atualizado_em'>) =>
  api<WorkoutTemplate>('/api/workout-templates', { method: 'POST', body: JSON.stringify(body) })
export const updateWorkoutTemplate = (id: string, body: Omit<WorkoutTemplate, 'id' | 'criado_em' | 'atualizado_em'>) =>
  api<WorkoutTemplate>(`/api/workout-templates/${id}`, { method: 'PUT', body: JSON.stringify(body) })
export const deleteWorkoutTemplate = (id: string) =>
  api<{ success: true }>(`/api/workout-templates/${id}`, { method: 'DELETE' })

export const getDailyWorkout = (date: string) => api<DailyWorkout | null>(`/api/daily-workouts/${date}`)
export const saveDailyWorkout = (date: string, body: DailyWorkout) =>
  api<DailyWorkout>(`/api/daily-workouts/${date}`, { method: 'PUT', body: JSON.stringify(body) })
export const getDailyWorkouts = (params?: { from?: string; to?: string; limit?: number }) => {
  const qs = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
  return api<DailyWorkout[]>(`/api/daily-workouts${qs}`)
}
