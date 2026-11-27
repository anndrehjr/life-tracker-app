import { NextResponse } from 'next/server'
import { n, withTenant } from '@/lib/db'
import { MetabolismoSchema, MetaPesoSchema, validationError } from '@/lib/schemas'
import { logAudit } from '@/lib/audit'

function parse(r: Record<string, unknown>) {
  return {
    peso: n(r.peso), altura: n(r.altura), idade: n(r.idade),
    sexo: r.sexo, nivel_atividade: r.nivel_atividade,
    tmb: n(r.tmb), tdee: n(r.tdee),
    peso_meta: r.peso_meta === null || r.peso_meta === undefined ? null : n(r.peso_meta),
    atualizado_em: r.updated_at,
  }
}

export async function GET(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  try {
    const row = await withTenant(tenantId, async (client) => {
      const { rows } = await client.query('SELECT * FROM metabolismo_usuario WHERE tenant_id = $1', [tenantId])
      return rows[0]
    })
    return NextResponse.json(row ? parse(row) : null)
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar metabolismo' }, { status: 500 }) }
}

export async function PUT(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const parsed = MetabolismoSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const d = parsed.data
  try {
    const row = await withTenant(tenantId, async (client) => {
      // Singleton por tenant (UNIQUE(tenant_id) — ver migração 002).
      const { rows } = await client.query(
        `INSERT INTO metabolismo_usuario (tenant_id,peso,altura,idade,sexo,nivel_atividade,tmb,tdee)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (tenant_id) DO UPDATE SET
           peso=$2,altura=$3,idade=$4,sexo=$5,nivel_atividade=$6,tmb=$7,tdee=$8,updated_at=NOW()
         RETURNING *`,
        [tenantId, d.peso, d.altura, d.idade, d.sexo, d.nivel_atividade, d.tmb, d.tdee]
      )
      return rows[0]
    })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'atualizou_metabolismo', req })
    return NextResponse.json(parse(row))
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao salvar metabolismo' }, { status: 500 }) }
}

// Só a meta de peso — usado pelo dashboard, não exige reenviar peso/altura/
// idade/etc. Exige que o perfil de metabolismo já exista (precisa de altura
// pro IMC e de um TDEE calculado antes de fazer sentido ter uma meta).
export async function PATCH(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const parsed = MetaPesoSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  try {
    const row = await withTenant(tenantId, async (client) => {
      const { rows } = await client.query(
        'UPDATE metabolismo_usuario SET peso_meta = $1, updated_at = NOW() WHERE tenant_id = $2 RETURNING *',
        [parsed.data.peso_meta, tenantId]
      )
      return rows[0]
    })
    if (!row) {
      return NextResponse.json(
        { error: 'Complete seu perfil de metabolismo (peso, altura, idade) antes de definir uma meta' },
        { status: 400 }
      )
    }
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'atualizou_meta_peso', detalhes: { peso_meta: parsed.data.peso_meta }, req })
    return NextResponse.json(parse(row))
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao salvar meta' }, { status: 500 }) }
}
