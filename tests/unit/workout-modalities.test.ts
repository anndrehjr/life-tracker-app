import { describe, it, expect } from 'vitest'
import { MODALITIES, getModality } from '@/lib/workout-modalities'
import { metCorrida, metCaminhada, metCiclismo, kcalPorMET } from '@/lib/workout-modalities/met-tables'

describe('musculação — preserva exatamente a fórmula que já estava em produção', () => {
  it('60min intensidade normal = 350 kcal (350 kcal/h base × 1.0)', () => {
    expect(MODALITIES.musculacao.calcularCalorias({ duracaoMin: 60, pesoUsuarioKg: 999, intensidade: 'normal' })).toBe(350)
  })
  it('60min intensidade alta = 560 kcal (350 × 1.6) — não usa o peso do usuário, de propósito', () => {
    expect(MODALITIES.musculacao.calcularCalorias({ duracaoMin: 60, pesoUsuarioKg: 40, intensidade: 'alta' })).toBe(560)
    expect(MODALITIES.musculacao.calcularCalorias({ duracaoMin: 60, pesoUsuarioKg: 150, intensidade: 'alta' })).toBe(560)
  })
})

describe('corrida — MET derivado da velocidade quando há distância', () => {
  it('8km em 60min (8km/h, ponto exato da tabela: MET 8.3) com 70kg = 581 kcal', () => {
    const kcal = MODALITIES.corrida.calcularCalorias({
      duracaoMin: 60, pesoUsuarioKg: 70, dadosModalidade: { distancia_km: 8 },
    })
    expect(kcal).toBe(581)
  })
  it('sem distância informada, cai pra estimativa por intensidade', () => {
    const kcal = MODALITIES.corrida.calcularCalorias({ duracaoMin: 30, pesoUsuarioKg: 70, intensidade: 'leve' })
    expect(kcal).toBeGreaterThan(0)
  })
})

describe('caminhada — terreno de subida aumenta o gasto', () => {
  it('subida gasta mais que o mesmo tempo/intensidade em terreno plano', () => {
    const plano = MODALITIES.caminhada.calcularCalorias({ duracaoMin: 30, pesoUsuarioKg: 80, intensidade: 'moderado', dadosModalidade: { terreno: 'plano' } })
    const subida = MODALITIES.caminhada.calcularCalorias({ duracaoMin: 30, pesoUsuarioKg: 80, intensidade: 'moderado', dadosModalidade: { terreno: 'subida' } })
    expect(subida).toBeGreaterThan(plano)
  })
})

describe('outro — override manual de calorias tem prioridade sobre a estimativa', () => {
  it('com calorias_manual informado, ignora MET/intensidade', () => {
    const kcal = MODALITIES.outro.calcularCalorias({
      duracaoMin: 45, pesoUsuarioKg: 70, intensidade: 'muito_intenso', dadosModalidade: { calorias_manual: 250 },
    })
    expect(kcal).toBe(250)
  })
  it('sem override, usa a estimativa genérica por intensidade', () => {
    const kcal = MODALITIES.outro.calcularCalorias({ duracaoMin: 45, pesoUsuarioKg: 70, intensidade: 'moderado' })
    expect(kcal).toBeGreaterThan(0)
    expect(kcal).not.toBe(250)
  })
})

describe('tabelas de MET por velocidade — clampam nas pontas, interpolam no meio', () => {
  it('velocidade abaixo do menor ponto da tabela usa o MET mínimo', () => {
    expect(metCorrida(1)).toBe(8.3)
    expect(metCaminhada(1)).toBe(2.8)
    expect(metCiclismo(1)).toBe(4.0)
  })
  it('velocidade acima do maior ponto usa o MET máximo', () => {
    expect(metCorrida(100)).toBe(19.0)
    expect(metCiclismo(100)).toBe(15.8)
  })
  it('interpola entre dois pontos conhecidos', () => {
    const met = metCorrida(9.25) // meio do caminho entre 8.0 (8.3) e 9.7 (9.8)
    expect(met).toBeGreaterThan(8.3)
    expect(met).toBeLessThan(9.8)
  })
})

describe('kcalPorMET — fórmula padrão MET × peso × tempo(h)', () => {
  it('MET 8, 70kg, 60min = 560 kcal', () => {
    expect(kcalPorMET(8, 70, 60)).toBe(560)
  })
  it('metade do tempo, metade das calorias', () => {
    expect(kcalPorMET(8, 70, 30)).toBe(280)
  })
})

describe('getModality — nunca retorna undefined, mesmo com id inválido', () => {
  it('id desconhecido cai pra musculação (fallback seguro)', () => {
    expect(getModality('modalidade-que-nao-existe').id).toBe('musculacao')
  })
  it('todas as 13 modalidades têm calcularCalorias funcional', () => {
    for (const modalidade of Object.values(MODALITIES)) {
      const kcal = modalidade.calcularCalorias({ duracaoMin: 30, pesoUsuarioKg: 70, intensidade: 'moderado' })
      expect(kcal).toBeGreaterThanOrEqual(0)
    }
  })
})
