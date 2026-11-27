// Valores de MET (Metabolic Equivalent of Task) aproximados a partir do
// Compendium of Physical Activities (Ainsworth et al.) — referência padrão
// usada por apps de saúde/fitness pra estimar gasto calórico:
// kcal = MET × peso(kg) × tempo(horas).
//
// As tabelas por velocidade são simplificadas (poucos pontos + interpolação
// linear) — não são um valor clínico exato, são uma estimativa razoável,
// como a fórmula que qualquer app de treino usa.

interface MetPoint { kmh: number; met: number }

function metPorVelocidade(kmh: number, tabela: MetPoint[]): number {
  if (kmh <= tabela[0].kmh) return tabela[0].met
  const ultimo = tabela[tabela.length - 1]
  if (kmh >= ultimo.kmh) return ultimo.met

  for (let i = 0; i < tabela.length - 1; i++) {
    const a = tabela[i]
    const b = tabela[i + 1]
    if (kmh >= a.kmh && kmh <= b.kmh) {
      const fracao = (kmh - a.kmh) / (b.kmh - a.kmh)
      return a.met + fracao * (b.met - a.met)
    }
  }
  return ultimo.met
}

const CORRIDA_MET: MetPoint[] = [
  { kmh: 8.0, met: 8.3 },
  { kmh: 9.7, met: 9.8 },
  { kmh: 10.8, met: 10.5 },
  { kmh: 11.3, met: 11.0 },
  { kmh: 12.9, met: 11.8 },
  { kmh: 14.5, met: 12.8 },
  { kmh: 16.1, met: 14.5 },
  { kmh: 17.7, met: 16.0 },
  { kmh: 19.3, met: 19.0 },
]

const CAMINHADA_MET: MetPoint[] = [
  { kmh: 3.2, met: 2.8 },
  { kmh: 4.0, met: 3.0 },
  { kmh: 4.8, met: 3.5 },
  { kmh: 5.6, met: 4.3 },
  { kmh: 6.4, met: 5.0 },
  { kmh: 7.2, met: 7.0 },
]

const CICLISMO_MET: MetPoint[] = [
  { kmh: 16, met: 4.0 },
  { kmh: 19, met: 6.8 },
  { kmh: 22, met: 8.0 },
  { kmh: 25, met: 10.0 },
  { kmh: 30, met: 12.0 },
  { kmh: 35, met: 15.8 },
]

export function metCorrida(kmh: number): number { return metPorVelocidade(kmh, CORRIDA_MET) }
export function metCaminhada(kmh: number): number { return metPorVelocidade(kmh, CAMINHADA_MET) }
export function metCiclismo(kmh: number): number { return metPorVelocidade(kmh, CICLISMO_MET) }

export function kcalPorMET(met: number, pesoKg: number, duracaoMin: number): number {
  return Math.round(met * pesoKg * (duracaoMin / 60))
}
