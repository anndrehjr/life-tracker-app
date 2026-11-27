import type { ModalityConfig } from "./types"
import { INTENSIDADES_GERAIS } from "./types"
import { kcalPorMET } from "./met-tables"

const MET_POR_INTENSIDADE = { muito_leve: 3.0, leve: 4.5, moderado: 6.0, intenso: 8.0, muito_intenso: 10.0 } as const

export const esportesConfig: ModalityConfig = {
  id: "esportes",
  label: "Esportes em geral",
  iconName: "Trophy",
  temExercicios: false,
  intensidades: INTENSIDADES_GERAIS,
  campos: [{ key: "esporte", label: "Qual esporte", tipo: "text", opcional: true }],
  calcularCalorias({ duracaoMin, pesoUsuarioKg, intensidade }) {
    const met = MET_POR_INTENSIDADE[(intensidade as keyof typeof MET_POR_INTENSIDADE) ?? "moderado"] ?? MET_POR_INTENSIDADE.moderado
    return kcalPorMET(met, pesoUsuarioKg, duracaoMin)
  },
}
