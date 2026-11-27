import { NextResponse } from 'next/server'
import { n, b, withTenant } from '@/lib/db'
import { RegistroDiarioSchema, RegistroDiarioPatchSchema, validationError } from '@/lib/schemas'
import { logAudit } from '@/lib/audit'

function parse(r: Record<string, unknown>) {
  return {
    data: r.data, peso: n(r.peso), peso_manual: b(r.peso_manual),
    calorias_consumidas: n(r.calorias_consumidas), calorias_gastas: n(r.calorias_gastas),
    deficit: n(r.deficit), proteina: n(r.proteina), carbo: n(r.carbo), gordura: n(r.gordura),
    treino: b(r.treino), exercicio: r.exercicio, observacoes: r.observacoes,
    sincronizado_nutricao: b(r.sincronizado_nutricao), calorias_treino: n(r.calorias_treino),
  }
}

export async function GET(req: Request, { params }: { params: Promise<{ date: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  try {
    const { date } = await params
    const row = await withTenant(tenantId, async (client) => {
      const { rows } = await client.query('SELECT * FROM registros_diarios WHERE data=$1', [date])
      return rows[0]
    })
    return NextResponse.json(row ? parse(row) : null)
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao buscar registro' }, { status: 500 }) }
}

export async function PUT(req: Request, { params }: { params: Promise<{ date: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const parsed = RegistroDiarioSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  const d = parsed.data
  try {
    const { date } = await params
    const row = await withTenant(tenantId, async (client) => {
      const { rows } = await client.query(
        `INSERT INTO registros_diarios
           (tenant_id,data,peso,peso_manual,calorias_consumidas,calorias_gastas,deficit,proteina,carbo,gordura,treino,exercicio,observacoes,sincronizado_nutricao,calorias_treino)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
         ON CONFLICT (tenant_id, data) DO UPDATE SET
           peso=$3,peso_manual=$4,calorias_consumidas=$5,calorias_gastas=$6,deficit=$7,
           proteina=$8,carbo=$9,gordura=$10,treino=$11,exercicio=$12,observacoes=$13,
           sincronizado_nutricao=$14,calorias_treino=$15,updated_at=NOW()
         RETURNING *`,
        [tenantId, date, d.peso, d.peso_manual, d.calorias_consumidas, d.calorias_gastas,
         d.deficit, d.proteina, d.carbo, d.gordura, d.treino,
         d.exercicio, d.observacoes, d.sincronizado_nutricao, d.calorias_treino]
      )
      return rows[0]
    })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'salvou_registro_diario', detalhes: { data: date }, req })
    return NextResponse.json(parse(row))
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao salvar registro' }, { status: 500 }) }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ date: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  const raw = await req.json().catch(() => null)
  if (!raw || typeof raw !== 'object') return NextResponse.json({ error: 'Corpo inválido' }, { status: 400 })
  const parsed = RegistroDiarioPatchSchema.safeParse(raw)
  if (!parsed.success) return NextResponse.json(validationError(parsed.error), { status: 400 })
  try {
    const { date } = await params
    const allowed = ['peso','peso_manual','calorias_consumidas','calorias_gastas','deficit',
      'proteina','carbo','gordura','treino','exercicio','observacoes','sincronizado_nutricao','calorias_treino'] as const
    const fields = Object.keys(raw).filter(
      (k): k is typeof allowed[number] => (allowed as readonly string[]).includes(k) && parsed.data[k as typeof allowed[number]] !== undefined
    )
    if (!fields.length) return NextResponse.json({ error: 'Sem campos válidos' }, { status: 400 })
    const sets = fields.map((f, i) => `${f}=$${i + 2}`).join(',')
    const vals = [date, ...fields.map(f => parsed.data[f])]
    const row = await withTenant(tenantId, async (client) => {
      const { rows } = await client.query(
        `UPDATE registros_diarios SET ${sets},updated_at=NOW() WHERE data=$1 RETURNING *`, vals
      )
      return rows[0]
    })
    if (!row) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'atualizou_registro_diario', detalhes: { data: date }, req })
    return NextResponse.json(parse(row))
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao atualizar' }, { status: 500 }) }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ date: string }> }) {
  const tenantId = req.headers.get('x-tenant-id')
  if (!tenantId) return NextResponse.json({ error: 'Tenant não identificado' }, { status: 400 })
  try {
    const { date } = await params
    const rowCount = await withTenant(tenantId, async (client) => {
      const result = await client.query('DELETE FROM registros_diarios WHERE data=$1', [date])
      return result.rowCount
    })
    if (!rowCount) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 })
    await logAudit({ tenantId, userId: req.headers.get('x-user-id'), acao: 'excluiu_registro_diario', detalhes: { data: date }, req })
    return NextResponse.json({ success: true })
  } catch (e) { console.error(e); return NextResponse.json({ error: 'Erro ao deletar' }, { status: 500 }) }
}
