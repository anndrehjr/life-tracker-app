import { config as loadEnv } from 'dotenv'
import { TestClient } from './client'

loadEnv({ path: '.env.test' })

export const config = {
  baseUrl: process.env.TEST_BASE_URL || 'http://localhost:3000',
  masterEmail: process.env.TEST_MASTER_EMAIL || '',
  masterPassword: process.env.TEST_MASTER_PASSWORD || '',
}

// Nome bem marcado de propósito — aparece no painel Master pra deixar claro
// que essa conta é da suíte automatizada, não um cliente de verdade.
export const TEST_TENANT_NOME = 'TESTE AUTOMATIZADO — não apagar manualmente'
export const TEST_TENANT_EMAIL = 'teste-automatizado@lifetracker.local'
export const TEST_TENANT_SENHA = 'senha-teste-automatizado-2026'

export function requireTestEnv() {
  if (!config.masterEmail || !config.masterPassword) {
    throw new Error(
      'Testes de integração precisam de TEST_MASTER_EMAIL e TEST_MASTER_PASSWORD. ' +
      'Copie .env.test.example para .env.test e preencha a senha do Master.'
    )
  }
}

// O login em si tem rate limit por IP (15 tentativas/5min — ver Fase 4). Uma
// suíte de integração inteira logando do zero em cada describe facilmente
// bate nesse limite sozinha. Por isso a maioria dos testes reaproveita uma
// sessão já autenticada (cache abaixo); só os testes que testam o próprio
// fluxo de login chamam loginAsMaster()/loginAsTestTenant() diretamente.
let cachedMaster: Promise<TestClient> | null = null
const cachedTenants = new Map<string, Promise<TestClient>>()
const ensuredTenants = new Set<string>()

export async function loginAsMaster(): Promise<TestClient> {
  requireTestEnv()
  const client = new TestClient(config.baseUrl)
  const res = await client.post('/api/auth/login', { email: config.masterEmail, password: config.masterPassword })
  if (!res.ok) throw new Error(`Login como Master falhou: HTTP ${res.status}`)
  return client
}

export function getSharedMaster(): Promise<TestClient> {
  if (!cachedMaster) cachedMaster = loginAsMaster()
  return cachedMaster
}

interface TenantSummary { id: string; nome: string; status: string }

/**
 * Garante que um tenant com o nome dado existe e está ativo — cria na
 * primeira vez, reaproveita nas próximas execuções (idempotente). Nunca
 * mexe em nenhum outro tenant além do procurado por nome.
 */
export async function ensureTenant(
  master: TestClient,
  nome: string,
  adminNome: string,
  adminEmail: string,
  adminSenha: string
): Promise<void> {
  const res = await master.get('/api/master/tenants')
  const tenants: TenantSummary[] = await res.json()
  const existing = tenants.find((t) => t.nome === nome)

  if (existing && existing.status !== 'ativo') {
    await master.patch(`/api/master/tenants/${existing.id}`, { status: 'ativo' })
    return
  }
  if (existing) return

  const createRes = await master.post('/api/master/tenants', { nome, adminNome, adminEmail, adminSenha })
  if (!createRes.ok && createRes.status !== 409) {
    throw new Error(`Não foi possível criar o tenant "${nome}": HTTP ${createRes.status}`)
  }
}

async function ensureTenantOnce(master: TestClient, nome: string, adminNome: string, adminEmail: string, adminSenha: string) {
  if (ensuredTenants.has(nome)) return
  await ensureTenant(master, nome, adminNome, adminEmail, adminSenha)
  ensuredTenants.add(nome)
}

export async function ensureTestTenant(master: TestClient): Promise<void> {
  return ensureTenantOnce(master, TEST_TENANT_NOME, 'Suíte de Testes', TEST_TENANT_EMAIL, TEST_TENANT_SENHA)
}

export async function loginAsTestTenant(): Promise<TestClient> {
  // Usa o Master já em cache para a checagem "o tenant existe?" — não
  // precisa logar como Master de novo só para isso.
  const master = await getSharedMaster()
  await ensureTestTenant(master)
  const client = new TestClient(config.baseUrl)
  const res = await client.post('/api/auth/login', { email: TEST_TENANT_EMAIL, password: TEST_TENANT_SENHA })
  if (!res.ok) throw new Error(`Login no tenant de teste falhou: HTTP ${res.status} — se a senha foi trocada por outro teste e não restaurada, atualize TEST_TENANT_SENHA ou redefina via /esqueci-senha`)
  return client
}

export async function loginAs(email: string, senha: string): Promise<TestClient> {
  const client = new TestClient(config.baseUrl)
  const res = await client.post('/api/auth/login', { email, password: senha })
  if (!res.ok) throw new Error(`Login de ${email} falhou: HTTP ${res.status}`)
  return client
}

/** Sessão compartilhada do tenant principal de testes — use em vez de
 * loginAsTestTenant() sempre que o teste não for especificamente sobre o
 * fluxo de login, para não gastar tentativas do rate limit de login. */
export function getSharedTestTenant(): Promise<TestClient> {
  if (!cachedTenants.has(TEST_TENANT_EMAIL)) {
    cachedTenants.set(TEST_TENANT_EMAIL, loginAsTestTenant())
  }
  return cachedTenants.get(TEST_TENANT_EMAIL)!
}

/** Chame depois de qualquer teste que troque senha ou faça logout do tenant
 * principal — essas ações revogam outras sessões do mesmo usuário (por
 * design, ver Fase 3), o que invalidaria a sessão em cache silenciosamente. */
export function invalidateSharedTenant(email: string) {
  cachedTenants.delete(email)
}

/** Versão com cache de loginAs — mesma ideia, para tenants adicionais
 * (ex.: o segundo tenant do teste de isolamento). */
export function getSharedLogin(email: string, senha: string): Promise<TestClient> {
  if (!cachedTenants.has(email)) {
    cachedTenants.set(email, loginAs(email, senha))
  }
  return cachedTenants.get(email)!
}
