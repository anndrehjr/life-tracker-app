import { NextResponse } from 'next/server'
import pool from '@/lib/db'
import { hashPassword, hashToken, revokeAllUserSessions } from '@/lib/auth'
import { logAudit } from '@/lib/audit'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { ResetPasswordSchema, validationError } from '@/lib/schemas'

export async function POST(req: Request) {
  const ip = getClientIp(req)
  if (!checkRateLimit(`reset:${ip}`, 10, 15 * 60 * 1000)) {
    return NextResponse.json({ error: 'Muitas tentativas. Aguarde alguns minutos.' }, { status: 429 })
  }

  const parsed = ResetPasswordSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const { token, novaSenha } = parsed.data

  const tokenHash = hashToken(token)
  const { rows } = await pool.query(
    `SELECT prt.id as token_id, u.id as user_id, u.tenant_id
     FROM password_reset_tokens prt
     JOIN users u ON u.id = prt.user_id
     WHERE prt.token_hash = $1 AND prt.used_at IS NULL AND prt.expires_at > NOW()`,
    [tokenHash]
  )
  if (!rows.length) {
    return NextResponse.json({ error: 'Link inválido ou expirado. Solicite uma nova redefinição.' }, { status: 400 })
  }
  const { token_id, user_id, tenant_id } = rows[0]

  const novoHash = await hashPassword(novaSenha)
  await pool.query('UPDATE users SET senha_hash = $1, tentativas_login_falhas = 0, bloqueado_ate = NULL WHERE id = $2', [novoHash, user_id])
  await pool.query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1', [token_id])
  await revokeAllUserSessions(user_id)
  await logAudit({ tenantId: tenant_id, userId: user_id, acao: 'redefiniu_senha', req })

  return NextResponse.json({ success: true })
}
