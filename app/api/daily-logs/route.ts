import { NextResponse } from 'next/server'
import { n, b, withTenant, buildHistoryFilter } from '@/lib/db'
import { HistoryQuerySchema, validationError } from '@/lib/schemas'

function parse(r: Record<string, unknown>) {
  return {
    data: r.data, peso: n(r.peso), peso_manual: b(r.peso_manual),
    calorias_consumidas: n(r.calorias_consumidas), calorias_gastas: n(r.calorias_gastas),
    deficit: n(r.deficit), proteina: n(r.proteina), carbo: n(r.carbo), gordura: n(r.gordura),
    treino: b(r.treino), exercicio: r.exercicio, observacoes: r.observacoes,
    sincronizado_nutricao: b(r.sincronizado_nutricao), calorias_treino: n(r.calorias_treino),
  }
}

export async function GET(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const { searchParams } = new URL(req.url)
  const parsedQuery = HistoryQuerySchema.safeParse(Object.fromEntries(searchParams))
  if (!parsedQuery.success) return NextResponse.json(validationError(parsedQuery.error), { status: 400 })
  const q = parsedQuery.data
  try {
    const rows = await withTenant(tenantId, async (client) => {
      const { where, limitClause, values } = buildHistoryFilter(q)
      // Com limite e sem intervalo explícito, pega os mais recentes (DESC)
      // e devolve em ordem cronológica de novo, para não mudar o contrato
      // de resposta de quem já consome esta rota.
      const useDesc = !!q.limit && !q.from && !q.to
      const { rows } = await client.query(
        `SELECT * FROM registros_diarios ${where ? `WHERE ${where}` : ''} ORDER BY data ${useDesc ? 'DESC' : 'ASC'} ${limitClause}`,
        values
      )
      return useDesc ? rows.reverse() : rows
    })
    return NextResponse.json(rows.map(parse))
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar registros' }, { status: 500 }) }
}
