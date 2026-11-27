import type { ModalityConfig } from "./types"
import { INTENSIDADES_GERAIS } from "./types"
import { kcalPorMET } from "./met-tables"

const ESTILOS = [
  { value: "livre", label: "Nado livre (crawl)" },
  { value: "costas", label: "Costas" },
  { value: "peito", label: "Peito" },
  { value: "borboleta", label: "Borboleta" },
  { value: "misto", label: "Misto" },
]

const MET_POR_INTENSIDADE = { muito_leve: 4.5, leve: 6.0, moderado: 8.3, intenso: 9.8, muito_intenso: 13.8 } as const

export const natacaoConfig: ModalityConfig = {
  id: "natacao",
  label: "Natação",
  iconName: "Waves",
  temExercicios: false,
  intensidades: INTENSIDADES_GERAIS,
  campos: [
    { key: "distancia_m", label: "Distância", tipo: "number", unidade: "m", opcional: true },
    { key: "estilo", label: "Estilo", tipo: "select", opcoes: ESTILOS, opcional: true },
  ],
  calcularCalorias({ duracaoMin, pesoUsuarioKg, intensidade }) {
    const met = MET_POR_INTENSIDADE[(intensidade as keyof typeof MET_POR_INTENSIDADE) ?? "moderado"] ?? MET_POR_INTENSIDADE.moderado
    return kcalPorMET(met, pesoUsuarioKg, duracaoMin)
  },
}
