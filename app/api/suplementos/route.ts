import { NextResponse } from 'next/server'
import { withTenant } from '@/lib/db'
import { SuplementoSchema, validationError } from '@/lib/schemas'
import { logAudit } from '@/lib/audit'

function parse(r: Record<string, unknown>) {
  return { id: r.id, nome: r.nome, dosagem: r.dosagem, unidade: r.unidade, categoria: r.categoria, horario: r.horario, beneficios: r.beneficios, instrucoes: r.instrucoes }
}

export async function GET(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  try {
    const rows = await withTenant(tenantId, async (client) => {
      const { rows } = await client.query('SELECT * FROM suplementos WHERE ativo=true ORDER BY nome')
      return rows
    })
    return NextResponse.json(rows.map(parse), { headers: { 'Cache-Control': 'private, max-age=60' } })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar suplementos' }, { status: 500 }) }
}

export async function POST(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const parsed = SuplementoSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const d = parsed.data
  try {
    const row = await withTenant(tenantId, async (client) => {
      const { rows } = await client.query(
        `INSERT INTO suplementos (nome,dosagem,unidade,categoria,horario,beneficios,instrucoes,ativo,tenant_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,true,$8) RETURNING *`,
        [d.nome, d.dosagem, d.unidade, d.categoria, d.horario, d.beneficios, d.instrucoes, tenantId]
      )
      return rows[0]
    })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'criou_suplemento', detalhes: { nome: d.nome }, req })
    return NextResponse.json(parse(row), { status: 201 })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao criar suplemento' }, { status: 500 }) }
}
