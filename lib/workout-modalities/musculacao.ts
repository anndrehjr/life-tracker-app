import type { ModalityConfig } from "./types"

// Mesmos 4 níveis e mesma fórmula que já estavam em produção
// (WORKOUT_CATEGORIES.academia, app/treinos/page.tsx) — encapsulados aqui
// sem alterar nenhum número. É a única modalidade que não usa o peso do
// usuário no cálculo, de propósito: preserva o comportamento e os valores
// que quem já usa o app está acostumado a ver.
const INTENSIDADES_MUSCULACAO = [
  { value: "baixa", label: "Intensidade Baixa", multiplier: 0.7 },
  { value: "normal", label: "Intensidade Normal", multiplier: 1.0 },
  { value: "normal_alta", label: "Normal para Alta", multiplier: 1.3 },
  { value: "alta", label: "Intensidade Alta", multiplier: 1.6 },
]

const BASE_KCAL_POR_HORA = 350

export const musculacaoConfig: ModalityConfig = {
  id: "musculacao",
  label: "Musculação",
  iconName: "Dumbbell",
  temExercicios: true,
  intensidades: INTENSIDADES_MUSCULACAO.map(({ value, label }) => ({ value, label })),
  campos: [],
  calcularCalorias({ duracaoMin, intensidade }) {
    const nivel = INTENSIDADES_MUSCULACAO.find((i) => i.value === intensidade) ?? INTENSIDADES_MUSCULACAO[1]
    return Math.round((duracaoMin / 60) * BASE_KCAL_POR_HORA * nivel.multiplier)
  },
}
