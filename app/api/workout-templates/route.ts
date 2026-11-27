import { NextResponse } from 'next/server'
import type { PoolClient } from 'pg'
import { n, withTenant } from '@/lib/db'
import { WorkoutTemplateSchema, validationError } from '@/lib/schemas'
import { logAudit } from '@/lib/audit'

async function fetchTemplates(client: PoolClient) {
  const { rows } = await client.query(`
    SELECT wt.id, wt.letra, wt.nome, wt.descricao, wt.duracao_estimada, wt.intensidade_padrao,
           wt.modalidade, wt.dados_modalidade, wt.created_at, wt.updated_at,
           te.id as ex_id, te.nome as ex_nome, te.equipamento, te.series, te.repeticoes,
           te.peso_padrao, te.unidade_peso, te.observacoes, te.ordem
    FROM workout_templates wt
    LEFT JOIN template_exercicios te ON te.template_id = wt.id
    ORDER BY wt.modalidade, wt.letra, te.ordem
  `)
  const tMap = new Map<string, Record<string, unknown>>()
  for (const row of rows) {
    if (!tMap.has(row.id)) {
      tMap.set(row.id, {
        id: row.id, letra: row.letra, nome: row.nome, descricao: row.descricao || '',
        modalidade: row.modalidade, dados_modalidade: row.dados_modalidade,
        duracao_estimada: n(row.duracao_estimada), intensidade_padrao: row.intensidade_padrao,
        criado_em: row.created_at, atualizado_em: row.updated_at, exercicios: [],
      })
    }
    if (row.ex_id) {
      (tMap.get(row.id)!.exercicios as unknown[]).push({
        id: row.ex_id, nome: row.ex_nome, equipamento: row.equipamento,
        series: n(row.series), repeticoes: n(row.repeticoes),
        peso_padrao: n(row.peso_padrao), unidade_peso: row.unidade_peso,
        observacoes: row.observacoes || '', ordem: n(row.ordem),
      })
    }
  }
  return Array.from(tMap.values())
}

export async function GET(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  try {
    const result = await withTenant(tenantId, (client) => fetchTemplates(client))
    return NextResponse.json(result, { headers: { 'Cache-Control': 'private, max-age=60' } })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar templates' }, { status: 500 }) }
}

export async function POST(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const parsed = WorkoutTemplateSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const body = parsed.data

  try {
    const created = await withTenant(tenantId, async (client) => {
      const { rows: [t] } = await client.query(
        `INSERT INTO workout_templates (tenant_id,letra,nome,descricao,duracao_estimada,intensidade_padrao,modalidade,dados_modalidade)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
        [tenantId, body.letra, body.nome, body.descricao, body.duracao_estimada, body.intensidade_padrao,
         body.modalidade, body.dados_modalidade ? JSON.stringify(body.dados_modalidade) : null]
      )
      for (let i = 0; i < body.exercicios.length; i++) {
        const ex = body.exercicios[i]
        await client.query(
          `INSERT INTO template_exercicios (tenant_id,template_id,nome,equipamento,series,repeticoes,peso_padrao,unidade_peso,observacoes,ordem)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [tenantId, t.id, ex.nome, ex.equipamento, ex.series, ex.repeticoes, ex.peso_padrao, ex.unidade_peso, ex.observacoes, i + 1]
        )
      }
      const all = await fetchTemplates(client)
      return all.find(x => x.id === t.id)
    })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'criou_template_treino', detalhes: { nome: body.nome }, req })
    return NextResponse.json(created, { status: 201 })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Erro ao criar template' }, { status: 500 })
  }
}
