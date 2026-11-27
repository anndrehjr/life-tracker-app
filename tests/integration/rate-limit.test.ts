import { describe, it, expect, beforeAll } from 'vitest'
import { TestClient } from './client'
import { getSharedMaster, loginAs, ensureTenant } from './setup'

// Tenant só deste teste, de propósito: disparar o rate limit deixa o
// usuário sem conseguir escrever por ~1 minuto — isolar aqui evita que isso
// atrapalhe qualquer outro teste que rode em seguida.
const RATE_LIMIT_TENANT_NOME = 'TESTE AUTOMATIZADO — RATE LIMIT — não apagar manualmente'
const RATE_LIMIT_EMAIL = 'teste-rate-limit@lifetracker.local'
const RATE_LIMIT_SENHA = 'senha-rate-limit-automatizado-2026'

describe('Rate limit (proteção contra abuso/automação)', () => {
  let client: TestClient

  beforeAll(async () => {
    const master = await getSharedMaster()
    await ensureTenant(master, RATE_LIMIT_TENANT_NOME, 'Suíte — Rate Limit', RATE_LIMIT_EMAIL, RATE_LIMIT_SENHA)
    client = await loginAs(RATE_LIMIT_EMAIL, RATE_LIMIT_SENHA)
  })

  it(
    'após 60 requisições de escrita em menos de um minuto, a 61ª é bloqueada com 429',
    async () => {
      const attempt = () => client.patch('/api/daily-logs/2099-03-01', { peso: 1 })
      const results: number[] = []
      for (let i = 0; i < 61; i++) {
        const res = await attempt()
        results.push(res.status)
      }
      // As primeiras 60 não devem ser 429 (podem ser 404, já que a data não
      // existe — o que importa aqui é que não são bloqueadas por rate limit).
      expect(results.slice(0, 60).every((s) => s !== 429)).toBe(true)
      expect(results[60]).toBe(429)
    },
    30000
  )
})
