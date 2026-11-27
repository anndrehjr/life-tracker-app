import { NextResponse } from 'next/server'
import pool from '@/lib/db'
import {
  SESSION_COOKIE, verifyPassword, createSession, isLockedOut,
  registerFailedLogin, registerSuccessfulLogin,
} from '@/lib/auth'
import { logAudit } from '@/lib/audit'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { LoginSchema, validationError } from '@/lib/schemas'

export async function POST(req: Request) {
  const ip = getClientIp(req)
  if (!checkRateLimit(`login:${ip}`, 15, 5 * 60 * 1000)) {
    return NextResponse.json({ error: 'Muitas tentativas de login. Aguarde alguns minutos.' }, { status: 429 })
  }

  const parsed = LoginSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const { email, password } = parsed.data

  const { rows } = await pool.query(
    `SELECT id, tenant_id, nome, email, senha_hash, role, ativo, tentativas_login_falhas, bloqueado_ate
     FROM users WHERE lower(email) = lower($1)`,
    [email]
  )
  const user = rows[0]

  const genericError = () => NextResponse.json({ error: 'Email ou senha inválidos' }, { status: 401 })

  if (!user || !user.ativo) {
    // Não revela se o email existe — mesma resposta genérica em qualquer caso de falha.
    return genericError()
  }

  if (isLockedOut(user)) {
    return NextResponse.json(
      { error: 'Conta temporariamente bloqueada por excesso de tentativas. Tente novamente em alguns minutos.' },
      { status: 429 }
    )
  }

  const senhaValida = await verifyPassword(password, user.senha_hash)
  if (!senhaValida) {
    await registerFailedLogin(user.id)
    await logAudit({ tenantId: user.tenant_id, userId: user.id, acao: 'login_falhou', req })
    return genericError()
  }

  if (user.tenant_id) {
    const { rows: tenantRows } = await pool.query('SELECT status FROM tenants WHERE id = $1', [user.tenant_id])
    if (!tenantRows.length || tenantRows[0].status !== 'ativo') {
      await logAudit({ tenantId: user.tenant_id, userId: user.id, acao: 'login_bloqueado_tenant_suspenso', req })
      return NextResponse.json({ error: 'Esta conta está suspensa. Entre em contato com o suporte.' }, { status: 403 })
    }
  }

  await registerSuccessfulLogin(user.id)
  const userAgent = req.headers.get('user-agent')
  const { token, expiresAt } = await createSession(user.id, ip, userAgent)
  await logAudit({ tenantId: user.tenant_id, userId: user.id, acao: 'login', req })

  const res = NextResponse.json({
    success: true,
    role: user.role,
    redirectTo: user.role === 'master' ? '/master' : '/',
  })
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  })
  return res
}
