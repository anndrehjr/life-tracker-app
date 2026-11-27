export type ModalityId =
  | "musculacao" | "corrida" | "caminhada" | "ciclismo" | "natacao"
  | "funcional" | "crossfit" | "pilates" | "yoga" | "alongamento"
  | "hiit" | "esportes" | "outro"

// Musculação mantém seus próprios 4 níveis (baixa/normal/normal_alta/alta,
// já usados em produção) — as outras 12 modalidades usam esta escala nova de
// 5 níveis, pedida explicitamente pelo usuário.
export type IntensidadeGeral = "muito_leve" | "leve" | "moderado" | "intenso" | "muito_intenso"

export const INTENSIDADES_GERAIS: { value: IntensidadeGeral; label: string }[] = [
  { value: "muito_leve", label: "Muito leve" },
  { value: "leve", label: "Leve" },
  { value: "moderado", label: "Moderado" },
  { value: "intenso", label: "Intenso" },
  { value: "muito_intenso", label: "Muito intenso" },
]

export interface ModalityFieldDef {
  key: string
  label: string
  tipo: "number" | "select" | "text"
  unidade?: string
  opcoes?: { value: string; label: string }[]
  opcional?: boolean
}

export interface CalcularCaloriasParams {
  duracaoMin: number
  pesoUsuarioKg: number
  intensidade?: string
  dadosModalidade?: Record<string, unknown>
}

export interface ModalityConfig {
  id: ModalityId
  label: string
  iconName: string
  // Musculação/funcional/crossfit usam a lista de exercícios (séries/reps/
  // carga) já existente; as demais usam os `campos` abaixo em vez disso.
  temExercicios: boolean
  intensidades: { value: string; label: string }[]
  campos: ModalityFieldDef[]
  calcularCalorias: (params: CalcularCaloriasParams) => number
}
