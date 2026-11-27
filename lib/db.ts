import { Pool, type PoolClient } from 'pg'

const g = global as unknown as { _pgPool: Pool }

if (!g._pgPool) {
  g._pgPool = new Pool({ connectionString: process.env.DATABASE_URL })
}

const pool = g._pgPool
export default pool

export function n(v: unknown): number { return parseFloat(String(v ?? 0)) || 0 }
export function b(v: unknown): boolean { return Boolean(v) }

/**
 * Toda leitura/escrita nas tabelas de domínio deve passar por aqui.
 * Define app.current_tenant na transação antes de rodar as queries — é isso
 * que ativa o isolamento de Row-Level Security no banco (ver
 * db/migrations/002_multi_tenant_auth.sql). Sem isso, as policies falham
 * fechadas e nenhuma linha é retornada.
 */
/**
 * Monta a cláusula WHERE/ORDER/LIMIT para as rotas de histórico a partir de
 * ?from=&to=&limit= (todos opcionais). paramOffset é o índice do próximo
 * placeholder livre (ex.: 2 se $1 já foi usado para outra coisa).
 */
export function buildHistoryFilter(
  query: { from?: string; to?: string; limit?: number },
  dateColumn = 'data',
  paramOffset = 1
): { where: string; limitClause: string; values: unknown[] } {
  const conditions: string[] = []
  const values: unknown[] = []
  let i = paramOffset
  if (query.from) { conditions.push(`${dateColumn} >= $${i++}`); values.push(query.from) }
  if (query.to) { conditions.push(`${dateColumn} <= $${i++}`); values.push(query.to) }
  const where = conditions.length ? conditions.join(' AND ') : ''
  const limitClause = query.limit ? `LIMIT $${i++}` : ''
  if (query.limit) values.push(query.limit)
  return { where, limitClause, values }
}

export async function withTenant<T>(
  tenantId: string,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('SELECT set_config($1, $2, true)', ['app.current_tenant', tenantId])
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (e) {
    await client.query('ROLLBACK')
    throw e
  } finally {
    client.release()
  }
}
