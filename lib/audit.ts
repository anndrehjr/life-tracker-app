import pool from '@/lib/db'

function getClientIp(req: Request): string | null {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0].trim()
  return req.headers.get('x-real-ip')
}

export async function logAudit(params: {
  tenantId: string | null
  userId: string | null
  acao: string
  detalhes?: Record<string, unknown>
  req?: Request
}): Promise<void> {
  try {
    await pool.query(
      'INSERT INTO audit_logs (tenant_id, user_id, acao, detalhes, ip_address) VALUES ($1,$2,$3,$4,$5)',
      [
        params.tenantId,
        params.userId,
        params.acao,
        params.detalhes ? JSON.stringify(params.detalhes) : null,
        params.req ? getClientIp(params.req) : null,
      ]
    )
  } catch (e) {
    // Auditoria não pode derrubar a operação principal — só loga o erro.
    console.error('[audit] falha ao registrar log:', e)
  }
}
