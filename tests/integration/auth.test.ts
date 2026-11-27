import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { TestClient } from './client'
import { config, loginAsTestTenant, getSharedTestTenant, invalidateSharedTenant, TEST_TENANT_EMAIL, TEST_TENANT_SENHA } from './setup'

describe('Autenticação (contra o app implantado, tenant de teste dedicado)', () => {
  let client: TestClient

  beforeAll(async () => {
    client = await getSharedTestTenant()
  })

  it('login com credenciais corretas retorna sessão válida', async () => {
    const res = await client.get('/api/alimentos')
    expect(res.status).toBe(200)
  })

  it('login com senha errada é rejeitado com mensagem genérica (sem revelar se o email existe)', async () => {
    const fresh = new TestClient(config.baseUrl)
    const res = await fresh.post('/api/auth/login', { email: TEST_TENANT_EMAIL, password: 'senha-completamente-errada' })
    expect(res.status).toBe(401)
    const data = await res.json()
    expect(data.error).toBe('Email ou senha inválidos')
  })

  it('email inexistente recebe a MESMA mensagem genérica (anti-enumeração)', async () => {
    const fresh = new TestClient(config.baseUrl)
    const res = await fresh.post('/api/auth/login', { email: 'ninguem-com-esse-email@example.com', password: 'qualquer' })
    expect(res.status).toBe(401)
    const data = await res.json()
    expect(data.error).toBe('Email ou senha inválidos')
  })

  it('sem sessão, API retorna 401 e página redireciona (307)', async () => {
    const anon = new TestClient(config.baseUrl)
    const apiRes = await anon.get('/api/alimentos')
    expect(apiRes.status).toBe(401)

    const pageRes = await anon.get('/fitness')
    expect(pageRes.status).toBe(307)
  })

  it('logout revoga a sessão de verdade — chamada seguinte com o mesmo cookie dá 401', async () => {
    const temp = await loginAsTestTenant()
    const before = await temp.get('/api/alimentos')
    expect(before.status).toBe(200)

    await temp.post('/api/auth/logout')
    const after = await temp.get('/api/alimentos')
    expect(after.status).toBe(401)
  })

  it('CSRF: requisição mutante com sessão válida mas Origin de terceiros é bloqueada (403)', async () => {
    const temp = await loginAsTestTenant()
    const res = await fetch(`${config.baseUrl}/api/alimentos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://site-malicioso-qualquer.com',
        Cookie: temp.rawCookieHeader(),
      },
      body: JSON.stringify({ nome: 'nao deveria ser criado' }),
    })
    expect(res.status).toBe(403)
  })

  describe('trocar senha (restaura a senha original ao final, para não quebrar outros testes)', () => {
    afterAll(async () => {
      // Garante idempotência entre execuções da suíte.
      const c = new TestClient(config.baseUrl)
      await c.post('/api/auth/login', { email: TEST_TENANT_EMAIL, password: 'senha-temporaria-teste-999' })
      await c.post('/api/auth/change-password', { senhaAtual: 'senha-temporaria-teste-999', novaSenha: TEST_TENANT_SENHA })
      // Trocar senha revoga as outras sessões do mesmo usuário (Fase 3) —
      // a sessão compartilhada em cache não serve mais, força um novo login.
      invalidateSharedTenant(TEST_TENANT_EMAIL)
    })

    it('troca a senha e confirma que a antiga para de funcionar e a nova passa a funcionar', async () => {
      const c = await loginAsTestTenant()
      const changeRes = await c.post('/api/auth/change-password', {
        senhaAtual: TEST_TENANT_SENHA,
        novaSenha: 'senha-temporaria-teste-999',
      })
      expect(changeRes.status).toBe(200)

      const oldLogin = await new TestClient(config.baseUrl).post('/api/auth/login', {
        email: TEST_TENANT_EMAIL, password: TEST_TENANT_SENHA,
      })
      expect(oldLogin.status).toBe(401)

      const newLogin = await new TestClient(config.baseUrl).post('/api/auth/login', {
        email: TEST_TENANT_EMAIL, password: 'senha-temporaria-teste-999',
      })
      expect(newLogin.status).toBe(200)
    })
  })
})
