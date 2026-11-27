import { NextResponse } from 'next/server'
import type { PoolClient } from 'pg'
import { n, withTenant } from '@/lib/db'
import { WorkoutTemplateSchema, validationError } from '@/lib/schemas'
import { logAudit } from '@/lib/audit'

async function fetchOne(client: PoolClient, id: string) {
  const { rows } = await client.query(`
    SELECT wt.id, wt.letra, wt.nome, wt.descricao, wt.duracao_estimada, wt.intensidade_padrao,
           wt.modalidade, wt.dados_modalidade, wt.created_at, wt.updated_at,
           te.id as ex_id, te.nome as ex_nome, te.equipamento, te.series, te.repeticoes,
           te.peso_padrao, te.unidade_peso, te.observacoes, te.ordem
    FROM workout_templates wt
    LEFT JOIN template_exercicios te ON te.template_id = wt.id
    WHERE wt.id = $1 ORDER BY te.ordem
  `, [id])
  if (!rows.length) return null
  const t = {
    id: rows[0].id, letra: rows[0].letra, nome: rows[0].nome, descricao: rows[0].descricao || '',
    modalidade: rows[0].modalidade, dados_modalidade: rows[0].dados_modalidade,
    duracao_estimada: n(rows[0].duracao_estimada), intensidade_padrao: rows[0].intensidade_padrao,
    criado_em: rows[0].created_at, atualizado_em: rows[0].updated_at, exercicios: [] as unknown[],
  }
  for (const row of rows) {
    if (row.ex_id) t.exercicios.push({
      id: row.ex_id, nome: row.ex_nome, equipamento: row.equipamento,
      series: n(row.series), repeticoes: n(row.repeticoes),
      peso_padrao: n(row.peso_padrao), unidade_peso: row.unidade_peso,
      observacoes: row.observacoes || '', ordem: n(row.ordem),
    })
  }
  return t
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const { id } = await params
  const parsed = WorkoutTemplateSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const body = parsed.data

  try {
    const result = await withTenant(tenantId, async (client) => {
      await client.query(
        `UPDATE workout_templates SET letra=$1,nome=$2,descricao=$3,duracao_estimada=$4,intensidade_padrao=$5,
           modalidade=$6,dados_modalidade=$7,updated_at=NOW()
         WHERE id=$8`,
        [body.letra, body.nome, body.descricao, body.duracao_estimada, body.intensidade_padrao,
         body.modalidade, body.dados_modalidade ? JSON.stringify(body.dados_modalidade) : null, id]
      )
      await client.query('DELETE FROM template_exercicios WHERE template_id=$1', [id])
      for (let i = 0; i < body.exercicios.length; i++) {
        const ex = body.exercicios[i]
        await client.query(
          `INSERT INTO template_exercicios (tenant_id,template_id,nome,equipamento,series,repeticoes,peso_padrao,unidade_peso,observacoes,ordem)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [tenantId, id, ex.nome, ex.equipamento, ex.series, ex.repeticoes, ex.peso_padrao, ex.unidade_peso, ex.observacoes, i + 1]
        )
      }
      return fetchOne(client, id)
    })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'atualizou_template_treino', detalhes: { id }, req })
    return NextResponse.json(result)
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Erro ao atualizar template' }, { status: 500 })
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  try {
    const { id } = await params
    const rowCount = await withTenant(tenantId, async (client) => {
      const result = await client.query('DELETE FROM workout_templates WHERE id=$1', [id])
      return result.rowCount
    })
    if (!rowCount) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'excluiu_template_treino', detalhes: { id }, req })
    return NextResponse.json({ success: true })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao deletar' }, { status: 500 }) }
}
