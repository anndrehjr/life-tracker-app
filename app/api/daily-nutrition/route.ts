import { NextResponse } from 'next/server'
import { n, withTenant, buildHistoryFilter } from '@/lib/db'
import { HistoryQuerySchema, validationError } from '@/lib/schemas'

export async function GET(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const { searchParams } = new URL(req.url)
  const parsedQuery = HistoryQuerySchema.safeParse(Object.fromEntries(searchParams))
  if (!parsedQuery.success) return NextResponse.json(validationError(parsedQuery.error), { status: 400 })
  const q = parsedQuery.data
  try {
    const rows = await withTenant(tenantId, async (client) => {
      // CTE limita por DIA (nd.data), não por linha — o JOIN com
      // refeições/itens gera várias linhas por dia (fan-out).
      const { where, limitClause, values } = buildHistoryFilter(q)
      const { rows } = await client.query(`
        WITH dias AS (
          SELECT id, data, total_calorias, total_proteina, total_carbo, total_gordura
          FROM nutricao_diaria
          ${where ? `WHERE ${where}` : ''}
          ORDER BY data DESC
          ${limitClause}
        )
        SELECT dias.id as nd_id, dias.data, dias.total_calorias, dias.total_proteina, dias.total_carbo, dias.total_gordura,
               r.id as r_id, r.firebase_meal_id, r.nome as r_nome, r.ordem,
               ri.id as ri_id, ri.alimento_id as food_id, ri.nome as ri_nome,
               ri.quantidade, ri.tipo_quantidade, ri.calorias, ri.proteina, ri.carbo, ri.gordura
        FROM dias
        LEFT JOIN refeicoes r ON r.nutricao_diaria_id = dias.id
        LEFT JOIN refeicao_itens ri ON ri.refeicao_id = r.id
        ORDER BY dias.data DESC, r.ordem, ri.created_at
      `, values)
      return rows
    })

    // Chave precisa ser string — row.data vem do driver do pg como objeto
    // Date, e cada linha do JOIN cria uma instância nova mesmo para o
    // mesmo dia. Usar o objeto Date direto como chave de Map nunca
    // agrupa nada (bug real encontrado nesta rodada: sem filtro, a rota
    // devolvia 668 linhas soltas em vez de 51 dias agrupados).
    const docMap = new Map<string, Record<string, unknown>>()
    for (const row of rows) {
      const key = String(row.data)
      if (!docMap.has(key)) {
        docMap.set(key, {
          data: row.data,
          total_calorias: n(row.total_calorias), total_proteina: n(row.total_proteina),
          total_carbo: n(row.total_carbo), total_gordura: n(row.total_gordura),
          refeicoes: [],
          _refMap: new Map(),
        })
      }
      const doc = docMap.get(key)!
      const refMap = doc._refMap as Map<string, { id: string; nome: string; itens: unknown[] }>
      if (row.r_id && !refMap.has(row.r_id)) {
        refMap.set(row.r_id, { id: row.firebase_meal_id || row.r_id, nome: row.r_nome, itens: [] })
      }
      if (row.r_id && row.ri_id) {
        refMap.get(row.r_id)!.itens.push({
          food_id: row.food_id, nome: row.ri_nome,
          quantidade: n(row.quantidade), tipo_quantidade: row.tipo_quantidade,
          calorias: n(row.calorias), proteina: n(row.proteina),
          carbo: n(row.carbo), gordura: n(row.gordura),
        })
      }
    }

    const result = Array.from(docMap.values()).map(doc => {
      const { _refMap, ...rest } = doc
      return { ...rest, refeicoes: Array.from((_refMap as Map<string, unknown>).values()) }
    })
    return NextResponse.json(result)
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar histórico' }, { status: 500 }) }
}
