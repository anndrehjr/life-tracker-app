import type { ModalityConfig } from "./types"
import { INTENSIDADES_GERAIS } from "./types"
import { kcalPorMET } from "./met-tables"

const ESTILOS = [
  { value: "hatha", label: "Hatha" },
  { value: "vinyasa", label: "Vinyasa" },
  { value: "power", label: "Power Yoga" },
  { value: "yin", label: "Yin" },
]

const MET_POR_INTENSIDADE = { muito_leve: 1.8, leve: 2.5, moderado: 3.3, intenso: 4.0, muito_intenso: 4.5 } as const

export const yogaConfig: ModalityConfig = {
  id: "yoga",
  label: "Yoga",
  iconName: "Flower2",
  temExercicios: false,
  intensidades: INTENSIDADES_GERAIS,
  campos: [{ key: "estilo", label: "Estilo", tipo: "select", opcoes: ESTILOS, opcional: true }],
  calcularCalorias({ duracaoMin, pesoUsuarioKg, intensidade }) {
    const met = MET_POR_INTENSIDADE[(intensidade as keyof typeof MET_POR_INTENSIDADE) ?? "moderado"] ?? MET_POR_INTENSIDADE.moderado
    return kcalPorMET(met, pesoUsuarioKg, duracaoMin)
  },
}
