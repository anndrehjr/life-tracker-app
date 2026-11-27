import type { ModalityConfig } from "./types"
import { INTENSIDADES_GERAIS } from "./types"
import { kcalPorMET, metCiclismo } from "./met-tables"

const MET_POR_INTENSIDADE = { muito_leve: 4.0, leve: 5.5, moderado: 8.0, intenso: 10.0, muito_intenso: 13.0 } as const

export const ciclismoConfig: ModalityConfig = {
  id: "ciclismo",
  label: "Ciclismo",
  iconName: "Bike",
  temExercicios: false,
  intensidades: INTENSIDADES_GERAIS,
  campos: [
    { key: "distancia_km", label: "Distância", tipo: "number", unidade: "km" },
    { key: "elevacao_m", label: "Elevação ganha", tipo: "number", unidade: "m", opcional: true },
  ],
  calcularCalorias({ duracaoMin, pesoUsuarioKg, intensidade, dadosModalidade }) {
    const distanciaKm = Number(dadosModalidade?.distancia_km) || 0
    let met = distanciaKm > 0 && duracaoMin > 0
      ? metCiclismo(distanciaKm / (duracaoMin / 60))
      : MET_POR_INTENSIDADE[(intensidade as keyof typeof MET_POR_INTENSIDADE) ?? "moderado"] ?? MET_POR_INTENSIDADE.moderado
    const elevacao = Number(dadosModalidade?.elevacao_m) || 0
    // Elevação alta (>500m no percurso) custa energia extra — ajuste
    // aproximado (+15%), não um valor de tabela.
    if (elevacao > 500) met *= 1.15
    return kcalPorMET(met, pesoUsuarioKg, duracaoMin)
  },
}
