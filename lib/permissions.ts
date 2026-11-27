import pool from '@/lib/db'

/**
 * Consulta real contra a tabela `permissions` (via `user_roles`), não um
 * mapa hardcoded — é isso que torna o RBAC extensível: um papel novo com
 * permissões diferentes não exige alterar código, só dados.
 */
export async function hasPermission(role: string, recurso: string, acao: string): Promise<boolean> {
  const { rows } = await pool.query(
    `SELECT 1 FROM permissions p
     JOIN user_roles r ON r.id = p.role_id
     WHERE r.nome = $1 AND p.recurso = $2 AND p.acao = $3
     LIMIT 1`,
    [role, recurso, acao]
  )
  return rows.length > 0
}
