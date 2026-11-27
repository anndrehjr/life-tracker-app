import { NextResponse } from 'next/server'
import type { PoolClient } from 'pg'
import { n, b, withTenant } from '@/lib/db'
import { SuplementosDiarioSchema, validationError } from '@/lib/schemas'
import { logAudit } from '@/lib/audit'

async function fetchLog(client: PoolClient, date: string) {
  const { rows } = await client.query(`
    SELECT r.id as r_id, r.data, r.total_tomados, r.total_pendentes,
           i.id as i_id, i.suplemento_id as supplement_id, i.nome, i.dosagem, i.tomado, i.horario_tomado
    FROM registro_suplementos_diario r
    LEFT JOIN suplemento_diario_itens i ON i.registro_id = r.id
    WHERE r.data = $1
  `, [date])
  if (!rows.length || !rows[0].r_id) return null
  const suplementos = rows.filter(r => r.i_id).map(r => ({
    supplement_id: r.supplement_id, nome: r.nome, dosagem: r.dosagem,
    tomado: b(r.tomado), horario_tomado: r.horario_tomado,
  }))
  return {
    data: date, suplementos,
    total_tomados: n(rows[0].total_tomados), total_pendentes: n(rows[0].total_pendentes),
  }
}

export async function GET(req: Request, { params }: { params: Promise<{ date: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  try {
    const { date } = await params
    const result = await withTenant(tenantId, (client) => fetchLog(client, date))
    return NextResponse.json(result)
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar suplementos do dia' }, { status: 500 }) }
}

export async function PUT(req: Request, { params }: { params: Promise<{ date: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const { date } = await params
  const parsed = SuplementosDiarioSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const body = parsed.data

  try {
    const result = await withTenant(tenantId, async (client) => {
      const tomados = body.suplementos.filter((s) => s.tomado).length
      const pendentes = body.suplementos.length - tomados

      const { rows: [r] } = await client.query(
        `INSERT INTO registro_suplementos_diario (tenant_id,data,total_tomados,total_pendentes)
         VALUES ($1,$2,$3,$4)
         ON CONFLICT (tenant_id, data) DO UPDATE SET total_tomados=$3,total_pendentes=$4,updated_at=NOW()
         RETURNING id`,
        [tenantId, date, tomados, pendentes]
      )
      await client.query('DELETE FROM suplemento_diario_itens WHERE registro_id=$1', [r.id])
      for (const s of body.suplementos) {
        await client.query(
          `INSERT INTO suplemento_diario_itens (tenant_id,registro_id,suplemento_id,nome,dosagem,tomado,horario_tomado)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [tenantId, r.id, s.supplement_id, s.nome, s.dosagem, s.tomado, s.horario_tomado]
        )
      }
      return fetchLog(client, date)
    })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'salvou_suplementos_diario', detalhes: { data: date }, req })
    return NextResponse.json(result)
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Erro ao salvar suplementos' }, { status: 500 })
  }
}
