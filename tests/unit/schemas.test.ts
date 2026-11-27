import { describe, it, expect } from 'vitest'
import {
  AlimentoSchema, RegistroDiarioSchema, RegistroDiarioPatchSchema,
  LoginSchema, ChangePasswordSchema, MetabolismoSchema, HistoryQuerySchema,
} from '@/lib/schemas'

describe('AlimentoSchema', () => {
  it('aceita um alimento válido e aplica os defaults', () => {
    const parsed = AlimentoSchema.parse({ nome: 'Arroz' })
    expect(parsed.nome).toBe('Arroz')
    expect(parsed.calorias).toBe(0)
    expect(parsed.unidade).toBe('g')
    expect(parsed.peso_unidade).toBe(100)
  })

  it('rejeita nome vazio', () => {
    const result = AlimentoSchema.safeParse({ nome: '' })
    expect(result.success).toBe(false)
  })

  it('rejeita calorias fora do intervalo permitido', () => {
    const result = AlimentoSchema.safeParse({ nome: 'X', calorias: 999999 })
    expect(result.success).toBe(false)
  })

  it('rejeita tipos errados (calorias como texto não numérico)', () => {
    const result = AlimentoSchema.safeParse({ nome: 'X', calorias: 'muito' })
    expect(result.success).toBe(false)
  })
})

describe('RegistroDiarioSchema (PUT) vs RegistroDiarioPatchSchema (PATCH)', () => {
  it('PUT preenche todos os campos ausentes com defaults', () => {
    const parsed = RegistroDiarioSchema.parse({})
    expect(parsed.peso).toBe(0)
    expect(parsed.calorias_consumidas).toBe(0)
    expect(parsed.treino).toBe(false)
  })

  it('PATCH NÃO deve preencher campos ausentes — só valida o que foi enviado', () => {
    // Este é o bug que a Fase 1 evitou deliberadamente: usar
    // RegistroDiarioSchema.partial() aqui preencheria peso com 0 mesmo
    // que o cliente não tenha enviado o campo peso.
    const parsed = RegistroDiarioPatchSchema.parse({ peso: 80 })
    expect(parsed.peso).toBe(80)
    expect(parsed.calorias_consumidas).toBeUndefined()
    expect(parsed.treino).toBeUndefined()
  })
})

describe('LoginSchema', () => {
  it('exige email válido', () => {
    expect(LoginSchema.safeParse({ email: 'nao-e-email', password: 'x' }).success).toBe(false)
    expect(LoginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(true)
  })
})

describe('ChangePasswordSchema', () => {
  it('exige nova senha com pelo menos 8 caracteres', () => {
    expect(ChangePasswordSchema.safeParse({ senhaAtual: 'a', novaSenha: '1234567' }).success).toBe(false)
    expect(ChangePasswordSchema.safeParse({ senhaAtual: 'a', novaSenha: '12345678' }).success).toBe(true)
  })
})

describe('MetabolismoSchema', () => {
  it('só aceita os valores de enum conhecidos para sexo e nível de atividade', () => {
    const base = { peso: 70, altura: 170, idade: 30, tmb: 1500, tdee: 2000 }
    expect(MetabolismoSchema.safeParse({ ...base, sexo: 'masculino', nivel_atividade: 'ativo' }).success).toBe(true)
    expect(MetabolismoSchema.safeParse({ ...base, sexo: 'outro', nivel_atividade: 'ativo' }).success).toBe(false)
    expect(MetabolismoSchema.safeParse({ ...base, sexo: 'masculino', nivel_atividade: 'super_ativo' }).success).toBe(false)
  })
})

describe('HistoryQuerySchema', () => {
  it('aceita from/to no formato AAAA-MM-DD e limit numérico', () => {
    const parsed = HistoryQuerySchema.parse({ from: '2026-01-01', to: '2026-02-01', limit: '10' })
    expect(parsed.from).toBe('2026-01-01')
    expect(parsed.limit).toBe(10)
  })

  it('rejeita datas em formato errado', () => {
    expect(HistoryQuerySchema.safeParse({ from: '01/01/2026' }).success).toBe(false)
  })

  it('todos os campos são opcionais (retrocompatível com chamadas sem filtro)', () => {
    expect(HistoryQuerySchema.safeParse({}).success).toBe(true)
  })
})
