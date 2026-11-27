import { NextResponse } from 'next/server'
import pool from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { logAudit } from '@/lib/audit'
import { CriarTenantSchema, validationError } from '@/lib/schemas'

export async function GET(req: Request) {
  try {
    const { rows } = await pool.query(`
      SELECT t.id, t.nome, t.status, t.created_at,
             (SELECT COUNT(*) FROM users u WHERE u.tenant_id = t.id) as total_usuarios
      FROM tenants t ORDER BY t.created_at DESC
    `)
    return NextResponse.json(rows)
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar clientes' }, { status: 500 }) }
}

export async function POST(req: Request) {
  const masterId = req.headers.get('x-user-id')
  const parsed = CriarTenantSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const { nome, adminNome, adminEmail, adminSenha } = parsed.data

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const { rows: [tenant] } = await client.query(
      'INSERT INTO tenants (nome, status) VALUES ($1, $2) RETURNING *',
      [nome, 'ativo']
    )
    const senhaHash = await hashPassword(adminSenha)
    await client.query(
      'INSERT INTO users (tenant_id, nome, email, senha_hash, role, ativo) VALUES ($1,$2,$3,$4,$5,true)',
      [tenant.id, adminNome, adminEmail, senhaHash, 'cliente_admin']
    )
    await client.query('COMMIT')
    await logAudit({ tenantId: tenant.id, userId: masterId, acao: 'criar_cliente', detalhes: { nome, adminEmail }, req })
    return NextResponse.json(tenant, { status: 201 })
  } catch (e) {
    await client.query('ROLLBACK')
    if (e instanceof Error && 'code' in e && (e as { code: string }).code === '23505') {
      return NextResponse.json({ error: 'Já existe um usuário com este email' }, { status: 409 })
    }
    console.error(e)
    return NextResponse.json({ error: 'Erro ao criar cliente' }, { status: 500 })
  } finally {
    client.release()
  }
}
