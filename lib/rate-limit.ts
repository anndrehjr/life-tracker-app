// Rate limit em memória, por processo. Suficiente para o deploy atual (um
// único container). Se a aplicação escalar para múltiplas instâncias, trocar
// por um armazenamento compartilhado (ex.: Redis).
//
// O Map precisa viver em `globalThis`, não em escopo de módulo: o bundle do
// proxy.ts (Proxy/Middleware) é reempacotado separadamente pelo Next.js e,
// na prática, uma variável de módulo comum não sobrevive entre chamadas —
// o contador voltava a zero a cada requisição e o limite nunca disparava
// (achado durante o QA em produção: 65 requisições seguidas, nenhuma
// bloqueada). Mesmo padrão de singleton já usado em lib/db.ts para o Pool.
const g = global as unknown as { _rateLimitBuckets?: Map<string, { count: number; resetAt: number }> }
if (!g._rateLimitBuckets) g._rateLimitBuckets = new Map()
const buckets = g._rateLimitBuckets

export function checkRateLimit(key: string, maxAttempts: number, windowMs: number): boolean {
  const now = Date.now()
  for (const [k, v] of buckets) {
    if (v.resetAt < now) buckets.delete(k)
  }
  const bucket = buckets.get(key)
  if (!bucket) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  if (bucket.count >= maxAttempts) return false
  bucket.count++
  return true
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0].trim()
  return req.headers.get('x-real-ip') || 'unknown'
}
