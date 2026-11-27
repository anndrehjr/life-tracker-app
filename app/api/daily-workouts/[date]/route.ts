import { NextResponse } from 'next/server'
import type { PoolClient } from 'pg'
import { n, b, withTenant } from '@/lib/db'
import { TreinoDiarioSchema, validationError } from '@/lib/schemas'
import { logAudit } from '@/lib/audit'

async function fetchWorkout(client: PoolClient, date: string) {
  const { rows } = await client.query(`
    SELECT td.id as td_id, td.data, td.total_calorias, td.total_duracao,
           st.id as st_id, st.firebase_id as session_firebase_id, st.template_id,
           st.template_letra, st.template_nome, st.duracao, st.intensidade,
           st.modalidade, st.dados_modalidade,
           st.calorias_gastas, st.horario_inicio, st.horario_fim, st.observacoes as s_obs,
           se.id as se_id, se.template_exercicio_id, se.nome as ex_nome, se.equipamento,
           se.series_realizadas, se.series_planejadas, se.repeticoes_realizadas, se.repeticoes_planejadas,
           se.peso_usado, se.peso_anterior, se.unidade_peso, se.concluido, se.observacoes as ex_obs
    FROM treinos_diarios td
    LEFT JOIN sessoes_treino st ON st.treino_diario_id = td.id
    LEFT JOIN sessao_exercicios se ON se.sessao_id = st.id
    WHERE td.data = $1
    ORDER BY st.created_at, se.id
  `, [date])

  if (!rows.length || !rows[0].td_id) return null

  const result = {
    data: date,
    total_calorias: n(rows[0].total_calorias),
    total_duracao: n(rows[0].total_duracao),
    treinos: [] as unknown[],
  }
  const sessMap = new Map<string, Record<string, unknown>>()
  for (const row of rows) {
    if (!row.st_id) continue
    if (!sessMap.has(row.st_id)) {
      sessMap.set(row.st_id, {
        id: row.session_firebase_id || row.st_id,
        template_id: row.template_id,
        template_letra: row.template_letra, template_nome: row.template_nome,
        modalidade: row.modalidade, dados_modalidade: row.dados_modalidade,
        duracao: n(row.duracao), intensidade: row.intensidade,
        calorias_gastas: n(row.calorias_gastas),
        horario_inicio: row.horario_inicio, horario_fim: row.horario_fim,
        observacoes: row.s_obs, exercicios: [],
      })
    }
    if (row.se_id) {
      (sessMap.get(row.st_id)!.exercicios as unknown[]).push({
        template_exercise_id: row.template_exercicio_id || row.se_id,
        nome: row.ex_nome, equipamento: row.equipamento,
        series_realizadas: n(row.series_realizadas), series_planejadas: n(row.series_planejadas),
        repeticoes_realizadas: n(row.repeticoes_realizadas), repeticoes_planejadas: n(row.repeticoes_planejadas),
        peso_usado: n(row.peso_usado), peso_anterior: row.peso_anterior ? n(row.peso_anterior) : undefined,
        unidade_peso: row.unidade_peso, concluido: b(row.concluido), observacoes: row.ex_obs,
      })
    }
  }
  result.treinos = Array.from(sessMap.values())
  return result
}

export async function GET(req: Request, { params }: { params: Promise<{ date: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  try {
    const { date } = await params
    const result = await withTenant(tenantId, (client) => fetchWorkout(client, date))
    return NextResponse.json(result)
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar treino' }, { status: 500 }) }
}

export async function PUT(req: Request, { params }: { params: Promise<{ date: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const { date } = await params
  const parsed = TreinoDiarioSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const body = parsed.data

  try {
    const result = await withTenant(tenantId, async (client) => {
      const { rows: [td] } = await client.query(
        `INSERT INTO treinos_diarios (tenant_id,data,total_calorias,total_duracao)
         VALUES ($1,$2,$3,$4)
         ON CONFLICT (tenant_id, data) DO UPDATE SET total_calorias=$3,total_duracao=$4,updated_at=NOW()
         RETURNING id`,
        [tenantId, date, body.total_calorias, body.total_duracao]
      )

      await client.query('DELETE FROM sessoes_treino WHERE treino_diario_id=$1', [td.id])

      for (const sess of body.treinos) {
        const { rows: [st] } = await client.query(
          `INSERT INTO sessoes_treino
             (tenant_id,treino_diario_id,firebase_id,template_id,template_letra,template_nome,modalidade,dados_modalidade,duracao,intensidade,calorias_gastas,horario_inicio,horario_fim,observacoes)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id`,
          [tenantId, td.id, sess.id, sess.template_id, sess.template_letra, sess.template_nome,
           sess.modalidade, sess.dados_modalidade ? JSON.stringify(sess.dados_modalidade) : null,
           sess.duracao, sess.intensidade, sess.calorias_gastas,
           sess.horario_inicio, sess.horario_fim, sess.observacoes]
        )
        for (const ex of sess.exercicios) {
          await client.query(
            `INSERT INTO sessao_exercicios
               (tenant_id,sessao_id,template_exercicio_id,nome,equipamento,series_realizadas,series_planejadas,
                repeticoes_realizadas,repeticoes_planejadas,peso_usado,peso_anterior,unidade_peso,concluido,observacoes)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
            [tenantId, st.id, ex.template_exercise_id, ex.nome, ex.equipamento,
             ex.series_realizadas, ex.series_planejadas,
             ex.repeticoes_realizadas, ex.repeticoes_planejadas,
             ex.peso_usado, ex.peso_anterior ?? null, ex.unidade_peso,
             ex.concluido, ex.observacoes]
          )
        }
      }

      // Sync workout totals → registros_diarios
      const exercicioDesc = body.treinos
        .map((t) => `Treino ${t.template_letra} - ${t.template_nome}`)
        .join(', ')
      await client.query(
        `INSERT INTO registros_diarios
           (tenant_id,data,calorias_gastas,treino,exercicio,calorias_treino,deficit,peso,peso_manual,calorias_consumidas,proteina,carbo,gordura,observacoes)
         VALUES ($1,$2,$3,$4,$5,$3,-$3::numeric,0,false,0,0,0,0,'')
         ON CONFLICT (tenant_id, data) DO UPDATE SET
           calorias_gastas=$3,treino=$4,exercicio=$5,calorias_treino=$3,
           deficit=registros_diarios.calorias_consumidas-$3::numeric,updated_at=NOW()`,
        [tenantId, date, body.total_calorias, body.treinos.length > 0, exercicioDesc]
      )

      return fetchWorkout(client, date)
    })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'salvou_treino_diario', detalhes: { data: date }, req })
    return NextResponse.json(result)
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Erro ao salvar treino' }, { status: 500 })
  }
}
