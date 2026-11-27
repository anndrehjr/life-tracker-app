import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import pool from '@/lib/db'
import { SESSION_COOKIE, hashPassword, verifyPassword, hashToken, revokeAllUserSessions } from '@/lib/auth'
import { logAudit } from '@/lib/audit'
import { ChangePasswordSchema, validationError } from '@/lib/schemas'

export async function POST(req: Request) {
  const userId = req.headers.get('x-user-id')
  const tenantId = req.headers.get('x-tenant-id')
  if (!userId) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const parsed = ChangePasswordSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const { senhaAtual, novaSenha } = parsed.data

  const { rows } = await pool.query('SELECT senha_hash FROM users WHERE id = $1', [userId])
  if (!rows.length) return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 })

  const ok = await verifyPassword(senhaAtual, rows[0].senha_hash)
  if (!ok) return NextResponse.json({ error: 'Senha atual incorreta' }, { status: 401 })

  const novoHash = await hashPassword(novaSenha)
  await pool.query('UPDATE users SET senha_hash = $1 WHERE id = $2', [novoHash, userId])

  const currentToken = (await cookies()).get(SESSION_COOKIE)?.value
  await revokeAllUserSessions(userId, currentToken ? hashToken(currentToken) : undefined)

  await logAudit({ tenantId, userId, acao: 'trocar_senha', req })

  return NextResponse.json({ success: true })
}
