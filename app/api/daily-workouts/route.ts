import { NextResponse } from 'next/server'
import { n, b, withTenant, buildHistoryFilter } from '@/lib/db'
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
      // CTE limita por DIA (td.data), não por linha — o JOIN com
      // sessões/exercícios gera várias linhas por dia (fan-out).
      const { where, limitClause, values } = buildHistoryFilter(q)
      const { rows } = await client.query(`
        WITH dias AS (
          SELECT id, data, total_calorias, total_duracao
          FROM treinos_diarios
          ${where ? `WHERE ${where}` : ''}
          ORDER BY data DESC
          ${limitClause}
        )
        SELECT td.data, td.total_calorias, td.total_duracao,
               st.id as st_id, st.firebase_id as session_id, st.template_id,
               st.template_letra, st.template_nome, st.duracao, st.intensidade,
               st.calorias_gastas, st.horario_inicio, st.horario_fim,
               se.id as se_id, se.template_exercicio_id, se.nome as ex_nome, se.equipamento,
               se.series_realizadas, se.repeticoes_realizadas, se.peso_usado, se.unidade_peso, se.concluido
        FROM dias td
        LEFT JOIN sessoes_treino st ON st.treino_diario_id = td.id
        LEFT JOIN sessao_exercicios se ON se.sessao_id = st.id
        ORDER BY td.data DESC, st.created_at, se.id
      `, values)
      return rows
    })

    // Ver nota equivalente em app/api/daily-nutrition/route.ts: row.data é um
    // objeto Date do driver do pg, cada linha cria uma instância nova — usar
    // o objeto direto como chave de Map nunca agrupa por dia.
    const docMap = new Map<string, Record<string, unknown>>()
    for (const row of rows) {
      const key = String(row.data)
      if (!docMap.has(key)) {
        docMap.set(key, {
          data: row.data, total_calorias: n(row.total_calorias), total_duracao: n(row.total_duracao),
          treinos: [], _sessMap: new Map(),
        })
      }
      const doc = docMap.get(key)!
      const sessMap = doc._sessMap as Map<string, Record<string, unknown>>
      if (row.st_id && !sessMap.has(row.st_id)) {
        sessMap.set(row.st_id, {
          id: row.session_id || row.st_id, template_id: row.template_id,
          template_letra: row.template_letra, template_nome: row.template_nome,
          duracao: n(row.duracao), intensidade: row.intensidade,
          calorias_gastas: n(row.calorias_gastas),
          horario_inicio: row.horario_inicio, horario_fim: row.horario_fim,
          exercicios: [],
        })
      }
      if (row.st_id && row.se_id) {
        (sessMap.get(row.st_id)!.exercicios as unknown[]).push({
          template_exercise_id: row.template_exercicio_id || row.se_id,
          nome: row.ex_nome, equipamento: row.equipamento,
          series_realizadas: n(row.series_realizadas), repeticoes_realizadas: n(row.repeticoes_realizadas),
          peso_usado: n(row.peso_usado), unidade_peso: row.unidade_peso, concluido: b(row.concluido),
        })
      }
    }

    const result = Array.from(docMap.values()).map(doc => {
      const { _sessMap, ...rest } = doc
      return { ...rest, treinos: Array.from((_sessMap as Map<string, unknown>).values()) }
    })
    return NextResponse.json(result)
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar histórico de treinos' }, { status: 500 }) }
}
