// Cálculos compartilhados de metabolismo/peso — fonte única usada pelo
// dashboard (app/page.tsx) e pela aba "Metabolismo Basal" de treinos.
// Antes desta extração, TMB/TDEE viviam duplicados dentro de treinos/page.tsx.

export const ACTIVITY_LEVELS = {
  sedentario: { label: 'Sedentário', multiplier: 1.2, description: 'Pouco ou nenhum exercício' },
  leve: { label: 'Levemente Ativo', multiplier: 1.375, description: 'Exercício leve 1-3 dias/semana' },
  moderado: { label: 'Moderadamente Ativo', multiplier: 1.55, description: 'Exercício moderado 3-5 dias/semana' },
  ativo: { label: 'Muito Ativo', multiplier: 1.725, description: 'Exercício pesado 6-7 dias/semana' },
  muito_ativo: { label: 'Extremamente Ativo', multiplier: 1.9, description: 'Exercício muito pesado, trabalho físico' },
} as const

export type ActivityLevel = keyof typeof ACTIVITY_LEVELS
export type Sexo = 'masculino' | 'feminino'

// Fórmula de Mifflin-St Jeor (mais precisa que Harris-Benedict).
// TMB = (10 × peso em kg) + (6,25 × altura em cm) - (5 × idade em anos) + s
// s = +5 para homens, -161 para mulheres
export function calculateTMB(peso: number, altura: number, idade: number, sexo: Sexo): number {
  const s = sexo === 'masculino' ? 5 : -161
  const tmb = 10 * peso + 6.25 * altura - 5 * idade + s
  return Math.round(tmb)
}

export function calculateTDEE(tmb: number, nivelAtividade: ActivityLevel): number {
  return Math.round(tmb * ACTIVITY_LEVELS[nivelAtividade].multiplier)
}

// 1kg de gordura ≈ 7700 kcal — usado pra converter déficit/superávit calórico
// acumulado em variação de peso estimada.
export const KCAL_PER_KG = 7700

export type BmiClassification = 'abaixo_do_peso' | 'normal' | 'sobrepeso' | 'obesidade'

export function calculateBMI(peso: number, alturaCm: number): { imc: number; classificacao: BmiClassification } {
  const alturaM = alturaCm / 100
  const imc = peso / (alturaM * alturaM)
  let classificacao: BmiClassification = 'normal'
  if (imc < 18.5) classificacao = 'abaixo_do_peso'
  else if (imc >= 25 && imc < 30) classificacao = 'sobrepeso'
  else if (imc >= 30) classificacao = 'obesidade'
  return { imc: Math.round(imc * 10) / 10, classificacao }
}

// Dias consecutivos com registro, terminando na data mais recente informada
// (não necessariamente hoje — se o último registro foi ontem, a streak ainda
// conta até ontem; se foi há 3 dias, a streak "quebrou" e o valor é 0).
export function calculateStreak(datasISO: string[], hojeISO: string): number {
  if (!datasISO.length) return 0
  const unicas = Array.from(new Set(datasISO)).sort().reverse()
  const umDiaMs = 24 * 60 * 60 * 1000
  const hoje = new Date(hojeISO + 'T00:00:00Z').getTime()
  const maisRecente = new Date(unicas[0] + 'T00:00:00Z').getTime()

  // Streak só é válida se o último registro foi hoje ou ontem — mais que
  // isso, a sequência já quebrou.
  if (hoje - maisRecente > umDiaMs) return 0

  let streak = 1
  let anterior = maisRecente
  for (let i = 1; i < unicas.length; i++) {
    const atual = new Date(unicas[i] + 'T00:00:00Z').getTime()
    if (anterior - atual === umDiaMs) {
      streak++
      anterior = atual
    } else {
      break
    }
  }
  return streak
}

export interface TrendPoint { data: string; peso: number }

// Taxa média de variação de peso (kg/semana) na janela recente, por regressão
// linear simples sobre os últimos registros — usada pra projetar quando o
// usuário deve atingir a meta, sem depender só dos dois pontos extremos.
export function calculateTrend(logs: TrendPoint[]): { kgPorSemana: number; projecaoDias: number | null } {
  if (logs.length < 2) return { kgPorSemana: 0, projecaoDias: null }

  const ordenados = [...logs].sort((a, b) => a.data.localeCompare(b.data))
  const base = new Date(ordenados[0].data + 'T00:00:00Z').getTime()
  const pontos = ordenados.map((p) => ({
    x: (new Date(p.data + 'T00:00:00Z').getTime() - base) / (24 * 60 * 60 * 1000),
    y: p.peso,
  }))

  const n = pontos.length
  const somaX = pontos.reduce((s, p) => s + p.x, 0)
  const somaY = pontos.reduce((s, p) => s + p.y, 0)
  const somaXY = pontos.reduce((s, p) => s + p.x * p.y, 0)
  const somaX2 = pontos.reduce((s, p) => s + p.x * p.x, 0)
  const denom = n * somaX2 - somaX * somaX
  const inclinacaoPorDia = denom === 0 ? 0 : (n * somaXY - somaX * somaY) / denom

  return { kgPorSemana: Math.round(inclinacaoPorDia * 7 * 100) / 100, projecaoDias: null }
}

// Data estimada (dias a partir de hoje) pra atingir pesoMeta, dado o peso
// atual e a tendência (kg/semana). null se a tendência não vai na direção da
// meta (ex.: perdendo peso mas a meta é ganhar) ou se não há tendência.
export function projetarDiasParaMeta(pesoAtual: number, pesoMeta: number, kgPorSemana: number): number | null {
  const diferenca = pesoMeta - pesoAtual
  if (Math.abs(diferenca) < 0.05) return 0
  if (kgPorSemana === 0) return null
  if (Math.sign(diferenca) !== Math.sign(kgPorSemana)) return null
  const semanas = diferenca / kgPorSemana
  return Math.round(semanas * 7)
}
