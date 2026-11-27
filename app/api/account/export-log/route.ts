import { NextResponse } from 'next/server'
import { logAudit } from '@/lib/audit'

// Endpoint só de auditoria — chamado pela página /admin/export ao concluir
// uma exportação. Não expõe nem retorna nenhum dado.
export async function POST(req: Request) {
  const tenantId = req.headers.get('x-tenant-id')
  const userId = req.headers.get('x-user-id')
  const body = await req.json().catch(() => ({}))
  await logAudit({ tenantId, userId, acao: 'exportou_dados', detalhes: { totalRegistros: body.total }, req })
  return NextResponse.json({ success: true })
}
