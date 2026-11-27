import { NextResponse } from 'next/server'
import pool from '@/lib/db'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const limit = Math.min(Number(searchParams.get('limit')) || 100, 500)
    const { rows } = await pool.query(
      `SELECT a.id, a.acao, a.detalhes, a.ip_address, a.created_at,
              t.nome as tenant_nome, u.email as user_email
       FROM audit_logs a
       LEFT JOIN tenants t ON t.id = a.tenant_id
       LEFT JOIN users u ON u.id = a.user_id
       ORDER BY a.created_at DESC
       LIMIT $1`,
      [limit]
    )
    return NextResponse.json(rows)
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar logs de auditoria' }, { status: 500 }) }
}
