import { NextResponse } from 'next/server'
import { z } from 'zod'
import pool from '@/lib/db'
import { logAudit } from '@/lib/audit'
import { revokeAllUserSessions } from '@/lib/auth'

const StatusSchema = z.object({ status: z.enum(['ativo', 'bloqueado']) })

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const masterId = req.headers.get('x-user-id')
  const { id } = await params
  const parsed = StatusSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Dados inválidos' }, { status: 400 })

  try {
    const { rows } = await pool.query(
      'UPDATE tenants SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [parsed.data.status, id]
    )
    if (!rows.length) return NextResponse.json({ error: 'Cliente não encontrado' }, { status: 404 })

    if (parsed.data.status === 'bloqueado') {
      // Encerra imediatamente qualquer sessão ativa dos usuários desse tenant.
      const { rows: users } = await pool.query('SELECT id FROM users WHERE tenant_id = $1', [id])
      for (const u of users) await revokeAllUserSessions(u.id)
    }

    await logAudit({ tenantId: id, userId: masterId, acao: `cliente_${parsed.data.status}`, req })
    return NextResponse.json(rows[0])
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao atualizar cliente' }, { status: 500 }) }
}

// Exclusão lógica — nunca remove os dados na hora. Um tenant "excluido" fica
// invisível/inacessível (login bloqueado, RLS continua isolando os dados),
// mas nada é apagado fisicamente: reversível e auditável.
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const masterId = req.headers.get('x-user-id')
  const { id } = await params
  try {
    const { rows } = await pool.query(
      "UPDATE tenants SET status = 'excluido', updated_at = NOW() WHERE id = $1 RETURNING *",
      [id]
    )
    if (!rows.length) return NextResponse.json({ error: 'Cliente não encontrado' }, { status: 404 })

    const { rows: users } = await pool.query('SELECT id FROM users WHERE tenant_id = $1', [id])
    for (const u of users) await revokeAllUserSessions(u.id)

    await logAudit({ tenantId: id, userId: masterId, acao: 'cliente_excluido', req })
    return NextResponse.json({ success: true })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao excluir cliente' }, { status: 500 }) }
}
