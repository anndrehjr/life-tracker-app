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
    global: r.tenant_id === null,
  }
}

export async function GET(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  try {
    const rows = await withTenant(tenantId, async (client) => {
      const { rows } = await client.query(
        'SELECT id,nome,calorias,proteinas,carboidratos,gorduras,unidade,peso_unidade,categoria,tenant_id FROM alimentos ORDER BY nome'
      )
      return rows
    })
    // Cache só no navegador de quem pediu (private) — nunca em cache
    // compartilhado/CDN, que vazaria dado de um tenant pra outro.
    return NextResponse.json(rows.map(parse), { headers: { 'Cache-Control': 'private, max-age=60' } })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar alimentos' }, { status: 500 }) }
}

export async function POST(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const parsed = AlimentoSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const b = parsed.data
  try {
    const row = await withTenant(tenantId, async (client) => {
      const { rows } = await client.query(
        `INSERT INTO alimentos (nome,calorias,proteinas,carboidratos,gorduras,unidade,peso_unidade,categoria,tenant_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [b.nome, b.calorias, b.proteinas, b.carboidratos, b.gorduras, b.unidade, b.peso_unidade, b.categoria, tenantId]
      )
      return rows[0]
    })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'criou_alimento', detalhes: { nome: b.nome }, req })
    return NextResponse.json(parse(row), { status: 201 })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao criar alimento' }, { status: 500 }) }
}
