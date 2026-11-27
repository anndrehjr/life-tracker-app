import { describe, it, expect } from 'vitest'
import {
  hashPassword, verifyPassword, generateOpaqueToken, hashToken,
  timingSafeEqualStr, isLockedOut,
} from '@/lib/auth'

describe('hash de senha (bcrypt)', () => {
  it('gera hashes diferentes para a mesma senha (salt aleatório)', async () => {
    const h1 = await hashPassword('minha-senha-123')
    const h2 = await hashPassword('minha-senha-123')
    expect(h1).not.toBe(h2)
  })

  it('verifica corretamente senha certa e rejeita senha errada', async () => {
    const hash = await hashPassword('senha-correta-123')
    expect(await verifyPassword('senha-correta-123', hash)).toBe(true)
    expect(await verifyPassword('senha-errada-999', hash)).toBe(false)
  })
})

describe('tokens opacos (sessão / redefinição de senha)', () => {
  it('gera tokens diferentes a cada chamada', () => {
    expect(generateOpaqueToken()).not.toBe(generateOpaqueToken())
  })

  it('hashToken é determinístico — mesmo token sempre gera o mesmo hash', () => {
    const token = generateOpaqueToken()
    expect(hashToken(token)).toBe(hashToken(token))
  })

  it('tokens diferentes geram hashes diferentes', () => {
    expect(hashToken('token-a')).not.toBe(hashToken('token-b'))
  })
})

describe('timingSafeEqualStr', () => {
  it('compara strings iguais como true', () => {
    expect(timingSafeEqualStr('abc123', 'abc123')).toBe(true)
  })
  it('compara strings diferentes (mesmo tamanho) como false', () => {
    expect(timingSafeEqualStr('abc123', 'xyz789')).toBe(false)
  })
  it('compara strings de tamanhos diferentes como false, sem lançar erro', () => {
    expect(timingSafeEqualStr('curta', 'muito-mais-longa')).toBe(false)
  })
})

describe('isLockedOut — bloqueio de conta por tentativas', () => {
  it('sem bloqueado_ate, conta não está bloqueada', () => {
    expect(isLockedOut({ bloqueado_ate: null })).toBe(false)
  })
  it('com bloqueado_ate no futuro, conta está bloqueada', () => {
    const futuro = new Date(Date.now() + 60_000).toISOString()
    expect(isLockedOut({ bloqueado_ate: futuro })).toBe(true)
  })
  it('com bloqueado_ate no passado, conta não está mais bloqueada', () => {
    const passado = new Date(Date.now() - 60_000).toISOString()
    expect(isLockedOut({ bloqueado_ate: passado })).toBe(false)
  })
})
