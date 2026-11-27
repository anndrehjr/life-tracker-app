import { NextResponse } from 'next/server'
import pool from '@/lib/db'
import { generateOpaqueToken, hashToken, RESET_TOKEN_TTL_MS } from '@/lib/auth'
import { logAudit } from '@/lib/audit'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { ForgotPasswordSchema, validationError } from '@/lib/schemas'
import { sendEmail } from '@/lib/email'

const GENERIC_RESPONSE = { success: true, message: 'Se este email estiver cadastrado, um link de redefinição foi enviado.' }

export async function POST(req: Request) {
  const ip = getClientIp(req)
  if (!checkRateLimit(`forgot:${ip}`, 5, 15 * 60 * 1000)) {
    return NextResponse.json({ error: 'Muitas tentativas. Aguarde alguns minutos.' }, { status: 429 })
  }

  const parsed = ForgotPasswordSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const { email } = parsed.data

  const { rows } = await pool.query('SELECT id, tenant_id, ativo FROM users WHERE lower(email) = lower($1)', [email])
  const user = rows[0]

  // Resposta idêntica exista ou não o email — evita enumeração de contas.
  if (!user || !user.ativo) return NextResponse.json(GENERIC_RESPONSE)

  const token = generateOpaqueToken()
  const tokenHash = hashToken(token)
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS)
  await pool.query(
    'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1,$2,$3)',
    [user.id, tokenHash, expiresAt]
  )
  await logAudit({ tenantId: user.tenant_id, userId: user.id, acao: 'solicitou_redefinicao_senha', req })

  // Usa APP_PUBLIC_ORIGIN em vez de req.url: atrás do proxy reverso, a origem
  // vista pelo container é interna (ex.: http://0.0.0.0:3000), não o domínio público.
  const origin = process.env.APP_PUBLIC_ORIGIN || new URL(req.url).origin
  const resetLink = `${origin}/redefinir-senha?token=${token}`

  await sendEmail({
    to: email,
    subject: 'Redefinir sua senha — Life Tracker',
    text: `Recebemos um pedido para redefinir sua senha. Acesse o link abaixo (válido por 1 hora):\n\n${resetLink}\n\nSe você não pediu isso, ignore este email — sua senha continua a mesma.`,
    html: `
      <p>Recebemos um pedido para redefinir sua senha no Life Tracker.</p>
      <p><a href="${resetLink}" style="display:inline-block;padding:10px 18px;background:#10b981;color:#fff;text-decoration:none;border-radius:6px;">Redefinir senha</a></p>
      <p>Ou copie e cole este link no navegador (válido por 1 hora):<br><a href="${resetLink}">${resetLink}</a></p>
      <p style="color:#666;font-size:13px;">Se você não pediu isso, ignore este email — sua senha continua a mesma.</p>
    `,
  })

  return NextResponse.json(GENERIC_RESPONSE)
}
