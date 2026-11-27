import type { ModalityConfig } from "./types"
import { INTENSIDADES_GERAIS } from "./types"
import { kcalPorMET } from "./met-tables"

const MET_POR_INTENSIDADE = { muito_leve: 5.0, leve: 6.0, moderado: 8.0, intenso: 12.5, muito_intenso: 15.0 } as const

export const hiitConfig: ModalityConfig = {
  id: "hiit",
  label: "HIIT",
  iconName: "Timer",
  temExercicios: false,
  intensidades: INTENSIDADES_GERAIS,
  campos: [{ key: "rounds", label: "Rounds", tipo: "number", opcional: true }],
  calcularCalorias({ duracaoMin, pesoUsuarioKg, intensidade }) {
    const met = MET_POR_INTENSIDADE[(intensidade as keyof typeof MET_POR_INTENSIDADE) ?? "moderado"] ?? MET_POR_INTENSIDADE.moderado
    return kcalPorMET(met, pesoUsuarioKg, duracaoMin)
  },
}
