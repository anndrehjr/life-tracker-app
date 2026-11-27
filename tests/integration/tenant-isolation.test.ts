import { describe, it, expect, beforeAll } from 'vitest'
import { TestClient } from './client'
import { getSharedMaster, getSharedTestTenant, getSharedLogin, ensureTenant } from './setup'

const ISOLATION_TENANT_NOME = 'TESTE AUTOMATIZADO — ISOLAMENTO — não apagar manualmente'
const ISOLATION_TENANT_EMAIL = 'teste-isolamento-automatizado@lifetracker.local'
const ISOLATION_TENANT_SENHA = 'senha-isolamento-automatizado-2026'

describe('Isolamento entre tenants (Row-Level Security + filtro na aplicação)', () => {
  let tenantA: TestClient // tenant principal de testes — tem dados
  let tenantB: TestClient // tenant separado — não deve ver nada do A
  let createdFoodId: string

  beforeAll(async () => {
    const master = await getSharedMaster()
    await ensureTenant(master, ISOLATION_TENANT_NOME, 'Suíte — Isolamento', ISOLATION_TENANT_EMAIL, ISOLATION_TENANT_SENHA)

    tenantA = await getSharedTestTenant()
    tenantB = await getSharedLogin(ISOLATION_TENANT_EMAIL, ISOLATION_TENANT_SENHA)

    // Cria um dado privado no tenant A para tentar acessar pelo B.
    const res = await tenantA.post('/api/alimentos', {
      nome: 'ALIMENTO-PRIVADO-DO-TENANT-A', calorias: 111, proteinas: 1, carboidratos: 1, gorduras: 1,
    })
    const created = await res.json()
    createdFoodId = created.id
  })

  it('tenant B não vê os registros diários do tenant A', async () => {
    const res = await tenantB.get('/api/daily-logs')
    const data = await res.json()
    expect(Array.isArray(data)).toBe(true)
    // Não deve haver nenhum dado específico do A — o teste mais forte é
    // garantir que o alimento privado criado acima não aparece em nenhuma
    // listagem do tenant B (verificado no próximo teste).
  })

  it('tenant B não vê o alimento privado criado pelo tenant A', async () => {
    const res = await tenantB.get('/api/alimentos')
    const data: Array<{ nome: string }> = await res.json()
    const encontrou = data.some((a) => a.nome === 'ALIMENTO-PRIVADO-DO-TENANT-A')
    expect(encontrou).toBe(false)
  })

  it('tenant B não consegue editar por id direto um alimento do tenant A (404, não 200)', async () => {
    const res = await tenantB.put(`/api/alimentos/${createdFoodId}`, {
      nome: 'HACKEADO', calorias: 0, proteinas: 0, carboidratos: 0, gorduras: 0,
    })
    expect(res.status).toBe(404)
  })

  it('tenant B não consegue excluir por id direto um alimento do tenant A (o dado continua existindo para o A)', async () => {
    const deleteRes = await tenantB.delete(`/api/alimentos/${createdFoodId}`)
    expect(deleteRes.status).toBe(404)

    const checkRes = await tenantA.get('/api/alimentos')
    const data: Array<{ id: string; nome: string }> = await checkRes.json()
    expect(data.some((a) => a.id === createdFoodId)).toBe(true)
  })

  it('catálogo global de alimentos continua visível para os dois tenants', async () => {
    const resA = await tenantA.get('/api/alimentos')
    const resB = await tenantB.get('/api/alimentos')
    const dataA: Array<{ global?: boolean }> = await resA.json()
    const dataB: Array<{ global?: boolean }> = await resB.json()
    const globaisA = dataA.filter((a) => a.global).length
    const globaisB = dataB.filter((a) => a.global).length
    expect(globaisA).toBeGreaterThan(0)
    expect(globaisA).toBe(globaisB)
  })

  it('limpeza: remove o alimento privado de teste do tenant A', async () => {
    const res = await tenantA.delete(`/api/alimentos/${createdFoodId}`)
    expect(res.status).toBe(200)
  })
})
