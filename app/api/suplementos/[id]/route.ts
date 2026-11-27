import { NextResponse } from 'next/server'
import { withTenant } from '@/lib/db'
import { SuplementoSchema, validationError } from '@/lib/schemas'
import { logAudit } from '@/lib/audit'

function parse(r: Record<string, unknown>) {
  return { id: r.id, nome: r.nome, dosagem: r.dosagem, unidade: r.unidade, categoria: r.categoria, horario: r.horario, beneficios: r.beneficios, instrucoes: r.instrucoes }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const parsed = SuplementoSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const d = parsed.data
  try {
    const { id } = await params
    const row = await withTenant(tenantId, async (client) => {
      const { rows } = await client.query(
        `UPDATE suplementos SET nome=$1,dosagem=$2,unidade=$3,categoria=$4,horario=$5,beneficios=$6,instrucoes=$7,updated_at=NOW()
         WHERE id=$8 RETURNING *`,
        [d.nome, d.dosagem, d.unidade, d.categoria, d.horario, d.beneficios, d.instrucoes, id]
      )
      return rows[0]
    })
    if (!row) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'atualizou_suplemento', detalhes: { id }, req })
    return NextResponse.json(parse(row))
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao atualizar' }, { status: 500 }) }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  try {
    const { id } = await params
    const rowCount = await withTenant(tenantId, async (client) => {
      const result = await client.query('UPDATE suplementos SET ativo=false WHERE id=$1', [id])
      return result.rowCount
    })
    if (!rowCount) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'excluiu_suplemento', detalhes: { id }, req })
    return NextResponse.json({ success: true })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao deletar' }, { status: 500 }) }
}
