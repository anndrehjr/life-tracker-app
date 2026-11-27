import type { ModalityConfig } from "./types"
import { INTENSIDADES_GERAIS } from "./types"
import { kcalPorMET } from "./met-tables"

const MET_POR_INTENSIDADE = { muito_leve: 3.0, leve: 4.5, moderado: 6.0, intenso: 8.0, muito_intenso: 10.0 } as const

export const outroConfig: ModalityConfig = {
  id: "outro",
  label: "Outro",
  iconName: "Sparkles",
  temExercicios: false,
  intensidades: INTENSIDADES_GERAIS,
  campos: [
    { key: "nome_atividade", label: "Nome da atividade", tipo: "text", opcional: true },
    { key: "calorias_manual", label: "Calorias (se souber o valor exato)", tipo: "number", unidade: "kcal", opcional: true },
  ],
  calcularCalorias({ duracaoMin, pesoUsuarioKg, intensidade, dadosModalidade }) {
    const manual = Number(dadosModalidade?.calorias_manual) || 0
    if (manual > 0) return Math.round(manual)
    const met = MET_POR_INTENSIDADE[(intensidade as keyof typeof MET_POR_INTENSIDADE) ?? "moderado"] ?? MET_POR_INTENSIDADE.moderado
    return kcalPorMET(met, pesoUsuarioKg, duracaoMin)
  },
}
