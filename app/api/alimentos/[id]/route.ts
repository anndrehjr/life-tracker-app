import { NextResponse } from 'next/server'
import { n, withTenant } from '@/lib/db'
import { AlimentoSchema, validationError } from '@/lib/schemas'
import { logAudit } from '@/lib/audit'

function parse(r: Record<string, unknown>) {
  return {
    id: r.id, nome: r.nome,
    calorias: n(r.calorias), proteinas: n(r.proteinas),
    carboidratos: n(r.carboidratos), gorduras: n(r.gorduras),
    unidade: r.unidade, peso_unidade: n(r.peso_unidade), categoria: r.categoria,
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const parsed = AlimentoSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const b = parsed.data
  try {
    const { id } = await params
    const row = await withTenant(tenantId, async (client) => {
      // A policy de UPDATE (WITH CHECK) só permite alterar linhas do próprio
      // tenant — itens globais do catálogo (tenant_id NULL) não são afetados.
      const { rows } = await client.query(
        `UPDATE alimentos SET nome=$1,calorias=$2,proteinas=$3,carboidratos=$4,gorduras=$5,unidade=$6,peso_unidade=$7,categoria=$8
         WHERE id=$9 RETURNING *`,
        [b.nome, b.calorias, b.proteinas, b.carboidratos, b.gorduras, b.unidade, b.peso_unidade, b.categoria, id]
      )
      return rows[0]
    })
    if (!row) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'atualizou_alimento', detalhes: { id }, req })
    return NextResponse.json(parse(row))
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao atualizar' }, { status: 500 }) }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  try {
    const { id } = await params
    const rowCount = await withTenant(tenantId, async (client) => {
      const result = await client.query('DELETE FROM alimentos WHERE id=$1', [id])
      return result.rowCount
    })
    if (!rowCount) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'excluiu_alimento', detalhes: { id }, req })
    return NextResponse.json({ success: true })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao deletar' }, { status: 500 }) }
}
