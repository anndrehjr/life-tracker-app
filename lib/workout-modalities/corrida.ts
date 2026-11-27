import type { ModalityConfig } from "./types"
import { INTENSIDADES_GERAIS } from "./types"
import { kcalPorMET, metCorrida } from "./met-tables"

const TERRENOS = [
  { value: "asfalto", label: "Asfalto" },
  { value: "trilha", label: "Trilha" },
  { value: "esteira", label: "Esteira" },
  { value: "pista", label: "Pista de atletismo" },
]

const MET_POR_INTENSIDADE = { muito_leve: 6.0, leve: 7.5, moderado: 9.8, intenso: 12.8, muito_intenso: 16.0 } as const

export const corridaConfig: ModalityConfig = {
  id: "corrida",
  label: "Corrida",
  iconName: "Zap",
  temExercicios: false,
  intensidades: INTENSIDADES_GERAIS,
  campos: [
    { key: "distancia_km", label: "Distância", tipo: "number", unidade: "km" },
    { key: "terreno", label: "Terreno", tipo: "select", opcoes: TERRENOS, opcional: true },
  ],
  calcularCalorias({ duracaoMin, pesoUsuarioKg, intensidade, dadosModalidade }) {
    const distanciaKm = Number(dadosModalidade?.distancia_km) || 0
    // Com distância informada, o MET vem da velocidade real (mais preciso);
    // sem distância, cai pra uma estimativa por nível de intensidade.
    const met = distanciaKm > 0 && duracaoMin > 0
      ? metCorrida(distanciaKm / (duracaoMin / 60))
      : MET_POR_INTENSIDADE[(intensidade as keyof typeof MET_POR_INTENSIDADE) ?? "moderado"] ?? MET_POR_INTENSIDADE.moderado
    return kcalPorMET(met, pesoUsuarioKg, duracaoMin)
  },
}
