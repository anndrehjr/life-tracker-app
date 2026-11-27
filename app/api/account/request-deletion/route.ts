import { NextResponse } from 'next/server'
import pool from '@/lib/db'
import { verifyPassword, revokeAllUserSessions } from '@/lib/auth'
import { logAudit } from '@/lib/audit'
import { RequestDeletionSchema, validationError } from '@/lib/schemas'

// Exclusão a pedido do titular (LGPD art. 18, VI). Só o cliente_admin pode
// disparar — encerra o acesso imediatamente (mesmo mecanismo de soft-delete
// que o Master usa em /api/master/tenants/[id]), mas os dados só são
// apagados fisicamente depois do prazo de retenção (ver db/maintenance).
export async function POST(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  const role = req.headers.get('x-user-role')
  const userId = req.headers.get('x-user-id')
  if (!tenantId || !userId) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  if (role !== 'cliente_admin') {
    return NextResponse.json({ error: 'Apenas um administrador da conta pode solicitar a exclusão' }, { status: 403 })
  }

  const parsed = RequestDeletionSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })

  const { rows } = await pool.query('SELECT senha_hash FROM users WHERE id = $1', [userId])
  if (!rows.length) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 })

  const ok = await verifyPassword(parsed.data.senhaAtual, rows[0].senha_hash)
  if (!ok) return NextResponse.json({ error: 'Senha incorreta' }, { status: 401 })

  try {
    await pool.query("UPDATE tenants SET status = 'excluido', updated_at = NOW() WHERE id = $1", [tenantId])

    const { rows: users } = await pool.query('SELECT id FROM users WHERE tenant_id = $1', [tenantId])
    for (const u of users) await revokeAllUserSessions(u.id)

    await logAudit({ tenantId, userId, acao: 'solicitou_exclusao_conta', req })
    return NextResponse.json({ success: true })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Erro ao processar a solicitação' }, { status: 500 })
  }
}
