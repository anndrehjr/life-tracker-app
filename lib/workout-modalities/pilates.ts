import type { ModalityConfig } from "./types"
import { INTENSIDADES_GERAIS } from "./types"
import { kcalPorMET } from "./met-tables"

const TIPOS = [
  { value: "solo", label: "Solo" },
  { value: "aparelho", label: "Aparelho" },
]

const MET_POR_INTENSIDADE = { muito_leve: 2.0, leve: 2.8, moderado: 3.5, intenso: 4.5, muito_intenso: 5.5 } as const

export const pilatesConfig: ModalityConfig = {
  id: "pilates",
  label: "Pilates",
  iconName: "PersonStanding",
  temExercicios: false,
  intensidades: INTENSIDADES_GERAIS,
  campos: [{ key: "tipo", label: "Tipo", tipo: "select", opcoes: TIPOS, opcional: true }],
  calcularCalorias({ duracaoMin, pesoUsuarioKg, intensidade }) {
    const met = MET_POR_INTENSIDADE[(intensidade as keyof typeof MET_POR_INTENSIDADE) ?? "moderado"] ?? MET_POR_INTENSIDADE.moderado
    return kcalPorMET(met, pesoUsuarioKg, duracaoMin)
  },
}
