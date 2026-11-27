import { describe, it, expect } from 'vitest'
import { n, b, buildHistoryFilter } from '@/lib/db'

describe('n() — conversão numérica tolerante', () => {
  it('converte string numérica', () => { expect(n('12.5')).toBe(12.5) })
  it('null/undefined viram 0', () => { expect(n(null)).toBe(0); expect(n(undefined)).toBe(0) })
  it('texto não numérico vira 0', () => { expect(n('abc')).toBe(0) })
  it('já sendo número, mantém', () => { expect(n(42)).toBe(42) })
})

describe('b() — conversão booleana tolerante', () => {
  it('valores truthy viram true', () => { expect(b(1)).toBe(true); expect(b('x')).toBe(true) })
  it('valores falsy viram false', () => { expect(b(0)).toBe(false); expect(b(null)).toBe(false); expect(b('')).toBe(false) })
})

describe('buildHistoryFilter() — monta WHERE/LIMIT das rotas de histórico', () => {
  it('sem nenhum parâmetro, não gera filtro nem limite', () => {
    const { where, limitClause, values } = buildHistoryFilter({})
    expect(where).toBe('')
    expect(limitClause).toBe('')
    expect(values).toEqual([])
  })

  it('com from e to, gera as duas condições na ordem certa', () => {
    const { where, values } = buildHistoryFilter({ from: '2026-01-01', to: '2026-02-01' })
    expect(where).toBe('data >= $1 AND data <= $2')
    expect(values).toEqual(['2026-01-01', '2026-02-01'])
  })

  it('com limit, gera a cláusula LIMIT com o próximo placeholder', () => {
    const { limitClause, values } = buildHistoryFilter({ limit: 10 })
    expect(limitClause).toBe('LIMIT $1')
    expect(values).toEqual([10])
  })

  it('from + to + limit juntos numeram os placeholders em sequência', () => {
    const { where, limitClause, values } = buildHistoryFilter({ from: '2026-01-01', to: '2026-02-01', limit: 5 })
    expect(where).toBe('data >= $1 AND data <= $2')
    expect(limitClause).toBe('LIMIT $3')
    expect(values).toEqual(['2026-01-01', '2026-02-01', 5])
  })

  it('respeita dateColumn e paramOffset customizados (uso em JOINs, ex.: nd.data)', () => {
    const { where, values } = buildHistoryFilter({ from: '2026-01-01' }, 'nd.data', 2)
    expect(where).toBe('nd.data >= $2')
    expect(values).toEqual(['2026-01-01'])
  })
})
