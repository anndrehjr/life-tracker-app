import type { ModalityConfig } from "./types"
import { INTENSIDADES_GERAIS } from "./types"
import { kcalPorMET } from "./met-tables"

const MET_POR_INTENSIDADE = { muito_leve: 4.0, leve: 6.0, moderado: 8.0, intenso: 10.0, muito_intenso: 12.0 } as const

export const crossfitConfig: ModalityConfig = {
  id: "crossfit",
  label: "Crossfit",
  iconName: "Flame",
  temExercicios: true,
  intensidades: INTENSIDADES_GERAIS,
  campos: [{ key: "wod", label: "Nome do WOD", tipo: "text", opcional: true }],
  calcularCalorias({ duracaoMin, pesoUsuarioKg, intensidade }) {
    const met = MET_POR_INTENSIDADE[(intensidade as keyof typeof MET_POR_INTENSIDADE) ?? "moderado"] ?? MET_POR_INTENSIDADE.moderado
    return kcalPorMET(met, pesoUsuarioKg, duracaoMin)
  },
}
