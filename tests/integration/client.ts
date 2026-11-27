// Cliente HTTP simples com cookie jar — o fetch nativo do Node não guarda
// cookies automaticamente entre chamadas como um navegador faz, então cada
// instância desta classe simula uma "sessão de navegador" isolada.

export class TestClient {
  private cookies = new Map<string, string>()

  constructor(private baseUrl: string) {}

  private cookieHeader(): string {
    return Array.from(this.cookies.entries()).map(([k, v]) => `${k}=${v}`).join('; ')
  }

  private captureCookies(res: Response) {
    const setCookie = res.headers.getSetCookie?.() ?? []
    for (const raw of setCookie) {
      const [pair] = raw.split(';')
      const eq = pair.indexOf('=')
      const name = pair.slice(0, eq)
      const value = pair.slice(eq + 1)
      this.cookies.set(name, value)
    }
  }

  async request(path: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers)
    headers.set('Content-Type', 'application/json')
    if (this.cookies.size) headers.set('Cookie', this.cookieHeader())
    // Origin precisa bater com APP_PUBLIC_ORIGIN no servidor (proteção CSRF).
    headers.set('Origin', this.baseUrl)

    const res = await fetch(`${this.baseUrl}${path}`, { ...init, headers, redirect: 'manual' })
    this.captureCookies(res)
    return res
  }

  async get(path: string) { return this.request(path) }
  async post(path: string, body?: unknown) {
    return this.request(path, { method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined })
  }
  async put(path: string, body?: unknown) {
    return this.request(path, { method: 'PUT', body: body !== undefined ? JSON.stringify(body) : undefined })
  }
  async patch(path: string, body?: unknown) {
    return this.request(path, { method: 'PATCH', body: body !== undefined ? JSON.stringify(body) : undefined })
  }
  async delete(path: string) { return this.request(path, { method: 'DELETE' }) }

  hasCookie(name: string) { return this.cookies.has(name) }
  clearCookies() { this.cookies.clear() }

  /** Header "Cookie:" cru — só para testes que precisam montar a requisição
   * manualmente (ex.: forçar um Origin diferente para testar CSRF). */
  rawCookieHeader() { return this.cookieHeader() }
}
