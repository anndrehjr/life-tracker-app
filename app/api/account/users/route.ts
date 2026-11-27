import { NextResponse } from 'next/server'
import pool from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { hasPermission } from '@/lib/permissions'
import { logAudit } from '@/lib/audit'
import { InviteUserSchema, validationError } from '@/lib/schemas'
import { sendEmail } from '@/lib/email'

export async function GET(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  const role = req.headers.get('x-user-role')
  if (!tenantId || !role) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  if (!(await hasPermission(role, 'usuarios_do_tenant', 'ler'))) {
    return NextResponse.json({ error: 'Sem permissão para ver usuários da conta' }, { status: 403 })
  }
  try {
    const { rows } = await pool.query(
      `SELECT id, nome, email, role, ativo, ultimo_login_em, created_at
       FROM users WHERE tenant_id = $1 ORDER BY created_at ASC`,
      [tenantId]
    )
    return NextResponse.json(rows)
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar usuários' }, { status: 500 }) }
}

export async function POST(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  const role = req.headers.get('x-user-role')
  const requesterId = req.headers.get('x-user-id')
  if (!tenantId || !role) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  if (!(await hasPermission(role, 'usuarios_do_tenant', 'criar'))) {
    return NextResponse.json({ error: 'Sem permissão para convidar usuários' }, { status: 403 })
  }

  const parsed = InviteUserSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const { nome, email, senha, role: novoRole } = parsed.data

  try {
    const senhaHash = await hashPassword(senha)
    const { rows } = await pool.query(
      `INSERT INTO users (tenant_id, nome, email, senha_hash, role, ativo)
       VALUES ($1,$2,$3,$4,$5,true) RETURNING id, nome, email, role, ativo, created_at`,
      [tenantId, nome, email, senhaHash, novoRole]
    )
    await logAudit({ tenantId, userId: requesterId, acao: 'convidou_usuario', detalhes: { email, role: novoRole }, req })

    const origin = process.env.APP_PUBLIC_ORIGIN
    const loginLink = origin ? `${origin}/login` : '/login'
    await sendEmail({
      to: email,
      subject: 'Você foi convidado para o Life Tracker',
      text: `Uma conta foi criada para você no Life Tracker.\n\nEmail: ${email}\nSenha: ${senha}\n\nAcesse: ${loginLink}\n\nRecomendamos trocar a senha assim que entrar (menu Conta).`,
      html: `
        <p>Uma conta foi criada para você no Life Tracker.</p>
        <p><b>Email:</b> ${email}<br><b>Senha:</b> ${senha}</p>
        <p><a href="${loginLink}" style="display:inline-block;padding:10px 18px;background:#10b981;color:#fff;text-decoration:none;border-radius:6px;">Entrar</a></p>
        <p style="color:#666;font-size:13px;">Recomendamos trocar a senha assim que entrar, em "Conta".</p>
      `,
    })

    return NextResponse.json(rows[0], { status: 201 })
  } catch (e) {
    if (e instanceof Error && 'code' in e && (e as { code: string }).code === '23505') {
      return NextResponse.json({ error: 'Já existe um usuário com este email' }, { status: 409 })
    }
    console.error(e)
    return NextResponse.json({ error: 'Erro ao convidar usuário' }, { status: 500 })
  }
}
