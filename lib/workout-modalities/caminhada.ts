import type { ModalityConfig } from "./types"
import { INTENSIDADES_GERAIS } from "./types"
import { kcalPorMET, metCaminhada } from "./met-tables"

const TERRENOS = [
  { value: "plano", label: "Plano" },
  { value: "trilha", label: "Trilha" },
  { value: "subida", label: "Subida/morro" },
  { value: "esteira", label: "Esteira" },
]

const MET_POR_INTENSIDADE = { muito_leve: 2.5, leve: 3.0, moderado: 3.8, intenso: 5.0, muito_intenso: 7.0 } as const

export const caminhadaConfig: ModalityConfig = {
  id: "caminhada",
  label: "Caminhada",
  iconName: "Footprints",
  temExercicios: false,
  intensidades: INTENSIDADES_GERAIS,
  campos: [
    { key: "distancia_km", label: "Distância", tipo: "number", unidade: "km" },
    { key: "terreno", label: "Terreno", tipo: "select", opcoes: TERRENOS, opcional: true },
    { key: "passos", label: "Passos", tipo: "number", opcional: true },
  ],
  calcularCalorias({ duracaoMin, pesoUsuarioKg, intensidade, dadosModalidade }) {
    const distanciaKm = Number(dadosModalidade?.distancia_km) || 0
    let met = distanciaKm > 0 && duracaoMin > 0
      ? metCaminhada(distanciaKm / (duracaoMin / 60))
      : MET_POR_INTENSIDADE[(intensidade as keyof typeof MET_POR_INTENSIDADE) ?? "moderado"] ?? MET_POR_INTENSIDADE.moderado
    // Subida custa mais energia que o terreno plano pra mesma velocidade —
    // ajuste aproximado, não um valor de tabela.
    if (dadosModalidade?.terreno === "subida") met *= 1.2
    return kcalPorMET(met, pesoUsuarioKg, duracaoMin)
  },
}
