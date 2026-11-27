import { NextResponse } from 'next/server'
import type { PoolClient } from 'pg'
import { n, withTenant } from '@/lib/db'
import { NutricaoDiariaSchema, validationError } from '@/lib/schemas'
import { logAudit } from '@/lib/audit'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function fetchNutrition(client: PoolClient, date: string) {
  const { rows } = await client.query(`
    SELECT nd.id as nd_id, nd.data, nd.total_calorias, nd.total_proteina, nd.total_carbo, nd.total_gordura,
           r.id as r_id, r.firebase_meal_id, r.nome as r_nome, r.ordem,
           ri.id as ri_id, ri.alimento_id as food_id, ri.nome as ri_nome,
           ri.quantidade, ri.tipo_quantidade, ri.calorias, ri.proteina, ri.carbo, ri.gordura
    FROM nutricao_diaria nd
    LEFT JOIN refeicoes r ON r.nutricao_diaria_id = nd.id
    LEFT JOIN refeicao_itens ri ON ri.refeicao_id = r.id
    WHERE nd.data = $1
    ORDER BY r.ordem, ri.created_at
  `, [date])

  if (!rows.length || !rows[0].nd_id) return null

  const result = {
    data: date,
    total_calorias: n(rows[0].total_calorias),
    total_proteina: n(rows[0].total_proteina),
    total_carbo: n(rows[0].total_carbo),
    total_gordura: n(rows[0].total_gordura),
    refeicoes: [] as Array<{ id: string; nome: string; itens: unknown[] }>,
  }

  const refMap = new Map<string, { id: string; nome: string; itens: unknown[] }>()
  for (const row of rows) {
    if (!row.r_id) continue
    if (!refMap.has(row.r_id)) {
      refMap.set(row.r_id, { id: row.firebase_meal_id || row.r_id, nome: row.r_nome, itens: [] })
    }
    if (row.ri_id) {
      refMap.get(row.r_id)!.itens.push({
        food_id: row.food_id, nome: row.ri_nome,
        quantidade: n(row.quantidade), tipo_quantidade: row.tipo_quantidade,
        calorias: n(row.calorias), proteina: n(row.proteina),
        carbo: n(row.carbo), gordura: n(row.gordura),
      })
    }
  }
  result.refeicoes = Array.from(refMap.values())
  return result
}

export async function GET(req: Request, { params }: { params: Promise<{ date: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  try {
    const { date } = await params
    const result = await withTenant(tenantId, (client) => fetchNutrition(client, date))
    return NextResponse.json(result)
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar nutrição' }, { status: 500 }) }
}

export async function PUT(req: Request, { params }: { params: Promise<{ date: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const { date } = await params
  const parsed = NutricaoDiariaSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const body = parsed.data

  try {
    const result = await withTenant(tenantId, async (client) => {
      const { rows: [nd] } = await client.query(
        `INSERT INTO nutricao_diaria (tenant_id,data,total_calorias,total_proteina,total_carbo,total_gordura)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (tenant_id, data) DO UPDATE SET
           total_calorias=$3,total_proteina=$4,total_carbo=$5,total_gordura=$6,updated_at=NOW()
         RETURNING id`,
        [tenantId, date, body.total_calorias, body.total_proteina, body.total_carbo, body.total_gordura]
      )

      await client.query('DELETE FROM refeicoes WHERE nutricao_diaria_id=$1', [nd.id])

      for (let i = 0; i < body.refeicoes.length; i++) {
        const ref = body.refeicoes[i]
        const { rows: [r] } = await client.query(
          'INSERT INTO refeicoes (tenant_id,nutricao_diaria_id,firebase_meal_id,nome,ordem) VALUES ($1,$2,$3,$4,$5) RETURNING id',
          [tenantId, nd.id, ref.id, ref.nome, i]
        )
        for (const item of ref.itens) {
          const isUUID = UUID_RE.test(item.food_id || '')
          await client.query(
            `INSERT INTO refeicao_itens
               (tenant_id,refeicao_id,alimento_id,food_firebase_id,nome,quantidade,tipo_quantidade,calorias,proteina,carbo,gordura)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
            [tenantId, r.id, isUUID ? item.food_id : null, item.food_id || null,
             item.nome, item.quantidade, item.tipo_quantidade, item.calorias, item.proteina, item.carbo, item.gordura]
          )
        }
      }

      // Sync nutrition totals → registros_diarios
      await client.query(
        `INSERT INTO registros_diarios
           (tenant_id,data,calorias_consumidas,proteina,carbo,gordura,deficit,peso,peso_manual,calorias_gastas,treino,exercicio,observacoes,sincronizado_nutricao)
         VALUES ($1,$2,$3,$4,$5,$6,$3,0,false,0,false,'','',true)
         ON CONFLICT (tenant_id, data) DO UPDATE SET
           calorias_consumidas=$3,proteina=$4,carbo=$5,gordura=$6,
           deficit=EXCLUDED.calorias_consumidas - registros_diarios.calorias_gastas,
           sincronizado_nutricao=true,updated_at=NOW()`,
        [tenantId, date, body.total_calorias, body.total_proteina, body.total_carbo, body.total_gordura]
      )

      return fetchNutrition(client, date)
    })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'salvou_nutricao_diaria', detalhes: { data: date }, req })
    return NextResponse.json(result)
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Erro ao salvar nutrição' }, { status: 500 })
  }
}
