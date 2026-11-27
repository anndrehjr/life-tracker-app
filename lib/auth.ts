import { randomBytes, createHash, timingSafeEqual } from 'crypto'
import bcrypt from 'bcryptjs'
import pool from '@/lib/db'

export const SESSION_COOKIE = 'lt_session'
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 dias
export const LOGIN_MAX_ATTEMPTS = 5
export const LOGIN_LOCKOUT_MS = 15 * 60 * 1000 // 15 minutos
export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000 // 1 hora

export type AuthUser = {
  id: string
  tenantId: string | null
  nome: string
  email: string
  role: string
  tenantStatus: string | null
}

// ---------------------------------------------------------------------------
// Senhas
// ---------------------------------------------------------------------------

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

// ---------------------------------------------------------------------------
// Tokens opacos (sessão e recuperação de senha) — o valor cru só existe no
// cookie/link enviado ao usuário; o banco guarda apenas o hash SHA-256.
// ---------------------------------------------------------------------------

export function generateOpaqueToken(): string {
  return randomBytes(32).toString('base64url')
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

// ---------------------------------------------------------------------------
// Sessões
// ---------------------------------------------------------------------------

export async function createSession(userId: string, ip: string | null, userAgent: string | null) {
  const token = generateOpaqueToken()
  const tokenHash = hashToken(token)
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS)
  await pool.query(
    'INSERT INTO sessions (user_id, token_hash, ip_address, user_agent, expires_at) VALUES ($1,$2,$3,$4,$5)',
    [userId, tokenHash, ip, userAgent, expiresAt]
  )
  return { token, expiresAt }
}

export async function validateSession(rawToken: string | undefined): Promise<AuthUser | null> {
  if (!rawToken) return null
  const tokenHash = hashToken(rawToken)
  const { rows } = await pool.query(
    `SELECT u.id, u.tenant_id, u.nome, u.email, u.role, u.ativo, t.status as tenant_status
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     LEFT JOIN tenants t ON t.id = u.tenant_id
     WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > NOW()`,
    [tokenHash]
  )
  if (!rows.length) return null
  const row = rows[0]
  if (!row.ativo) return null
  if (row.tenant_status && row.tenant_status !== 'ativo') return null
  return {
    id: row.id,
    tenantId: row.tenant_id,
    nome: row.nome,
    email: row.email,
    role: row.role,
    tenantStatus: row.tenant_status,
  }
}

export async function revokeSession(rawToken: string): Promise<void> {
  const tokenHash = hashToken(rawToken)
  await pool.query('UPDATE sessions SET revoked_at = NOW() WHERE token_hash = $1', [tokenHash])
}

export async function revokeAllUserSessions(userId: string, exceptTokenHash?: string): Promise<void> {
  if (exceptTokenHash) {
    await pool.query(
      'UPDATE sessions SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL AND token_hash <> $2',
      [userId, exceptTokenHash]
    )
  } else {
    await pool.query('UPDATE sessions SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL', [userId])
  }
}

// ---------------------------------------------------------------------------
// Bloqueio por tentativas de login incorretas
// ---------------------------------------------------------------------------

export function isLockedOut(user: { bloqueado_ate: string | Date | null }): boolean {
  if (!user.bloqueado_ate) return false
  return new Date(user.bloqueado_ate).getTime() > Date.now()
}

export async function registerFailedLogin(userId: string): Promise<void> {
  const { rows } = await pool.query(
    'UPDATE users SET tentativas_login_falhas = tentativas_login_falhas + 1 WHERE id = $1 RETURNING tentativas_login_falhas',
    [userId]
  )
  const attempts = rows[0]?.tentativas_login_falhas ?? 0
  if (attempts >= LOGIN_MAX_ATTEMPTS) {
    await pool.query('UPDATE users SET bloqueado_ate = $2 WHERE id = $1', [
      userId,
      new Date(Date.now() + LOGIN_LOCKOUT_MS),
    ])
  }
}

export async function registerSuccessfulLogin(userId: string): Promise<void> {
  await pool.query(
    'UPDATE users SET tentativas_login_falhas = 0, bloqueado_ate = NULL, ultimo_login_em = NOW() WHERE id = $1',
    [userId]
  )
}
