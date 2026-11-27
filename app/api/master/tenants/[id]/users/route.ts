import { NextResponse } from 'next/server'
import pool from '@/lib/db'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { rows } = await pool.query(
      `SELECT id, nome, email, role, ativo, ultimo_login_em, created_at
       FROM users WHERE tenant_id = $1 ORDER BY created_at ASC`,
      [id]
    )
    return NextResponse.json(rows)
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar usuários' }, { status: 500 }) }
}
