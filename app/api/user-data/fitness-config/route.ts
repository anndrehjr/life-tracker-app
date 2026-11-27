import { NextResponse } from 'next/server'
import { n, withTenant } from '@/lib/db'

export async function GET(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  try {
    const row = await withTenant(tenantId, async (client) => {
      const { rows } = await client.query('SELECT tdee, updated_at FROM metabolismo_usuario WHERE tenant_id = $1', [tenantId])
      return rows[0]
    })
    if (!row) return NextResponse.json(null)
    return NextResponse.json({ tdee: n(row.tdee), atualizado_em: row.updated_at })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar config' }, { status: 500 }) }
}
