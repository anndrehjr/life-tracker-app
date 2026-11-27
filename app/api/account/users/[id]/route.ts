import { NextResponse } from 'next/server'
import pool from '@/lib/db'
import { hasPermission } from '@/lib/permissions'
import { revokeAllUserSessions } from '@/lib/auth'
import { logAudit } from '@/lib/audit'
import { UpdateAccountUserSchema, validationError } from '@/lib/schemas'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  const role = req.headers.get('x-user-role')
  const requesterId = req.headers.get('x-user-id')
  if (!tenantId || !role) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  if (!(await hasPermission(role, 'usuarios_do_tenant', 'atualizar'))) {
    return NextResponse.json({ error: 'Sem permissão para alterar usuários da conta' }, { status: 403 })
  }

  const { id } = await params
  if (id === requesterId) {
    return NextResponse.json({ error: 'Use a página "Conta" para alterar sua própria conta' }, { status: 400 })
  }

  const parsed = UpdateAccountUserSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const { ativo, role: novoRole } = parsed.data

  try {
    // Nunca deixar um tenant sem nenhum cliente_admin ativo — trava de segurança.
    const desativandoOuRebaixando = ativo === false || (novoRole && novoRole !== 'cliente_admin')
    if (desativandoOuRebaixando) {
      const { rows: admins } = await pool.query(
        `SELECT id FROM users WHERE tenant_id = $1 AND role = 'cliente_admin' AND ativo = true AND id <> $2`,
        [tenantId, id]
      )
      const { rows: alvo } = await pool.query('SELECT role FROM users WHERE id = $1 AND tenant_id = $2', [id, tenantId])
      if (alvo[0]?.role === 'cliente_admin' && admins.length === 0) {
        return NextResponse.json({ error: 'A conta precisa ter ao menos um administrador ativo' }, { status: 400 })
      }
    }

    const sets: string[] = []
    const vals: unknown[] = []
    if (ativo !== undefined) { sets.push(`ativo=$${sets.length + 1}`); vals.push(ativo) }
    if (novoRole !== undefined) { sets.push(`role=$${sets.length + 1}`); vals.push(novoRole) }
    if (!sets.length) return NextResponse.json({ error: 'Nada para atualizar' }, { status: 400 })
    vals.push(id, tenantId)

    const { rows } = await pool.query(
      `UPDATE users SET ${sets.join(',')}, updated_at=NOW()
       WHERE id=$${vals.length - 1} AND tenant_id=$${vals.length}
       RETURNING id, nome, email, role, ativo`,
      vals
    )
    if (!rows.length) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 })

    if (ativo === false) await revokeAllUserSessions(id)

    await logAudit({ tenantId, userId: requesterId, acao: 'atualizou_usuario_da_conta', detalhes: { alvo: id, ativo, role: novoRole }, req })
    return NextResponse.json(rows[0])
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao atualizar usuário' }, { status: 500 }) }
}
