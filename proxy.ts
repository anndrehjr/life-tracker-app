import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, validateSession } from '@/lib/auth'
import { checkRateLimit } from '@/lib/rate-limit'

// proxy.ts (substituto do antigo middleware.ts a partir do Next.js 16) roda
// sempre em runtime Node.js — por isso o driver `pg` (TCP) funciona aqui
// normalmente, sem precisar de configuração extra.

const PUBLIC_PATHS = new Set([
  '/login',
  '/esqueci-senha',
  '/redefinir-senha',
  '/termos',
  '/privacidade',
  '/offline',
  '/manifest.webmanifest',
  '/sw.js',
  '/api/auth/login',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
])

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

function isPublic(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true
  if (pathname.startsWith('/_next') || pathname.startsWith('/favicon') || pathname.startsWith('/icon-') || pathname === '/apple-icon.png') return true
  if (pathname.startsWith('/icons/')) return true
  return false
}

// Atrás do proxy reverso (Nginx Proxy Manager + Cloudflare), req.nextUrl.host
// reflete o host interno do container, não o domínio público — comparar
// contra ele fazia a checagem de CSRF rejeitar requisições legítimas.
// Por isso a origem esperada vem de uma variável de ambiente explícita.
function csrfOk(req: NextRequest): boolean {
  if (!MUTATING_METHODS.has(req.method)) return true
  const origin = req.headers.get('origin') || req.headers.get('referer')
  if (!origin) return false
  const allowedOrigin = process.env.APP_PUBLIC_ORIGIN
  try {
    const originHost = new URL(origin).host
    const expectedHost = allowedOrigin ? new URL(allowedOrigin).host : req.nextUrl.host
    return originHost === expectedHost
  } catch {
    return false
  }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  const isApi = pathname.startsWith('/api')

  if (isPublic(pathname)) return NextResponse.next()

  // Proteção CSRF (Origin/Referer) para requisições que alteram estado.
  // Complementa o cookie de sessão com SameSite=Lax.
  if (isApi && !csrfOk(req)) {
    return NextResponse.json({ error: 'Origem da requisição não confere (proteção CSRF)' }, { status: 403 })
  }

  const rawToken = req.cookies.get(SESSION_COOKIE)?.value
  const user = await validateSession(rawToken)

  if (!user) {
    if (isApi) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    const loginUrl = new URL('/login', req.url)
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Rate limit geral para requisições autenticadas que alteram dado — login
  // já tem o seu próprio (mais restrito) em app/api/auth/login. Limite
  // generoso (não deve incomodar uso normal), mas barra abuso automatizado.
  if (isApi && MUTATING_METHODS.has(req.method) && !checkRateLimit(`user:${user.id}`, 60, 60 * 1000)) {
    return NextResponse.json({ error: 'Muitas requisições em pouco tempo. Aguarde um instante.' }, { status: 429 })
  }

  const isMasterArea = pathname.startsWith('/master') || pathname.startsWith('/api/master')
  if (user.role === 'master' && !isMasterArea && pathname !== '/login') {
    if (isApi) return NextResponse.json({ error: 'Área não disponível para o perfil Master' }, { status: 403 })
    return NextResponse.redirect(new URL('/master', req.url))
  }
  if (user.role !== 'master' && isMasterArea) {
    if (isApi) return NextResponse.json({ error: 'Acesso restrito ao perfil Master' }, { status: 403 })
    return NextResponse.redirect(new URL('/', req.url))
  }

  // Remove qualquer header de identidade que o cliente tenha enviado, para
  // que não seja possível forjar tenant/usuário — só o que validamos aqui vale.
  const headers = new Headers(req.headers)
  headers.delete('x-tenant-id')
  headers.delete('x-user-id')
  headers.delete('x-user-role')
  headers.set('x-user-id', user.id)
  headers.set('x-user-role', user.role)
  if (user.tenantId) headers.set('x-tenant-id', user.tenantId)

  return NextResponse.next({ request: { headers } })
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon-.*\\.png|apple-icon.png).*)'],
}
