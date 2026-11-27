import type { ModalityConfig } from "./types"
import { INTENSIDADES_GERAIS } from "./types"
import { kcalPorMET } from "./met-tables"

// Alongamento é intrinsecamente leve — a variação por intensidade é pequena,
// diferente das outras modalidades.
const MET_POR_INTENSIDADE = { muito_leve: 2.0, leve: 2.3, moderado: 2.5, intenso: 2.8, muito_intenso: 3.0 } as const

export const alongamentoConfig: ModalityConfig = {
  id: "alongamento",
  label: "Alongamento",
  iconName: "StretchHorizontal",
  temExercicios: false,
  intensidades: INTENSIDADES_GERAIS,
  campos: [],
  calcularCalorias({ duracaoMin, pesoUsuarioKg, intensidade }) {
    const met = MET_POR_INTENSIDADE[(intensidade as keyof typeof MET_POR_INTENSIDADE) ?? "moderado"] ?? MET_POR_INTENSIDADE.moderado
    return kcalPorMET(met, pesoUsuarioKg, duracaoMin)
  },
}
