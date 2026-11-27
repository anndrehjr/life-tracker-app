"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Shield, LogOut, Plus, Loader2, Ban, CheckCircle2, Trash2, Users, Building2,
  ScrollText, AlertCircle, X, ChevronDown, ChevronRight, ShieldCheck,
} from "lucide-react"

interface Tenant {
  id: string
  nome: string
  status: "ativo" | "bloqueado" | "excluido"
  created_at: string
  total_usuarios: number
}

interface TenantUser {
  id: string
  nome: string
  email: string
  role: "cliente_admin" | "member"
  ativo: boolean
  ultimo_login_em: string | null
}

interface AuditLog {
  id: string
  acao: string
  detalhes: Record<string, unknown> | null
  ip_address: string | null
  created_at: string
  tenant_nome: string | null
  user_email: string | null
}

const STATUS_LABEL: Record<string, string> = { ativo: "Ativo", bloqueado: "Bloqueado", excluido: "Excluído" }
const STATUS_COLOR: Record<string, string> = {
  ativo: "bg-emerald-500/15 text-emerald-500",
  bloqueado: "bg-amber-500/15 text-amber-500",
  excluido: "bg-red-500/15 text-red-500",
}

export default function MasterDashboard() {
  const router = useRouter()
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState<"clientes" | "auditoria">("clientes")
  const [form, setForm] = useState({ nome: "", adminNome: "", adminEmail: "", adminSenha: "" })
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [usersByTenant, setUsersByTenant] = useState<Record<string, TenantUser[]>>({})
  const [loadingUsers, setLoadingUsers] = useState(false)

  const carregarTenants = useCallback(async () => {
    const res = await fetch("/api/master/tenants")
    if (res.ok) setTenants(await res.json())
  }, [])

  const carregarLogs = useCallback(async () => {
    const res = await fetch("/api/master/audit-logs")
    if (res.ok) setLogs(await res.json())
  }, [])

  useEffect(() => {
    Promise.all([carregarTenants(), carregarLogs()]).finally(() => setLoading(false))
  }, [carregarTenants, carregarLogs])

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" })
    router.replace("/login")
    router.refresh()
  }

  async function criarCliente(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    setSaving(true)
    try {
      const res = await fetch("/api/master/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setFormError(data.error || "Erro ao criar cliente")
        return
      }
      setForm({ nome: "", adminNome: "", adminEmail: "", adminSenha: "" })
      setShowForm(false)
      await carregarTenants()
    } finally {
      setSaving(false)
    }
  }

  async function alterarStatus(id: string, status: "ativo" | "bloqueado") {
    await fetch(`/api/master/tenants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    })
    await carregarTenants()
  }

  async function excluirCliente(id: string, nome: string) {
    if (!confirm(`Excluir o cliente "${nome}"? Os dados não são apagados, ficam inacessíveis (reversível).`)) return
    await fetch(`/api/master/tenants/${id}`, { method: "DELETE" })
    await carregarTenants()
  }

  async function toggleExpand(id: string) {
    if (expandedId === id) { setExpandedId(null); return }
    setExpandedId(id)
    if (!usersByTenant[id]) {
      setLoadingUsers(true)
      try {
        const res = await fetch(`/api/master/tenants/${id}/users`)
        if (res.ok) {
          const data = await res.json()
          setUsersByTenant((prev) => ({ ...prev, [id]: data }))
        }
      } finally {
        setLoadingUsers(false)
      }
    }
  }

  const ativos = tenants.filter((t) => t.status === "ativo").length
  const bloqueados = tenants.filter((t) => t.status === "bloqueado").length

  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-start justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-violet-500/20">
              <Shield className="w-6 h-6 text-violet-500" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Painel Master</h1>
              <p className="text-sm text-muted-foreground">Gestão de clientes da plataforma</p>
            </div>
          </div>
          <button onClick={handleLogout} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground px-3 py-2 rounded-lg hover:bg-card transition-colors">
            <LogOut className="w-4 h-4" /><span className="hidden sm:inline">Sair</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <Card><CardContent className="p-4"><div className="flex items-center gap-2 text-muted-foreground text-sm mb-1"><Building2 className="w-4 h-4" />Clientes</div><p className="text-2xl font-bold">{tenants.length}</p></CardContent></Card>
          <Card><CardContent className="p-4"><div className="flex items-center gap-2 text-muted-foreground text-sm mb-1"><CheckCircle2 className="w-4 h-4" />Ativos</div><p className="text-2xl font-bold text-emerald-500">{ativos}</p></CardContent></Card>
          <Card><CardContent className="p-4"><div className="flex items-center gap-2 text-muted-foreground text-sm mb-1"><Ban className="w-4 h-4" />Bloqueados</div><p className="text-2xl font-bold text-amber-500">{bloqueados}</p></CardContent></Card>
        </div>

        <div className="flex gap-2 mb-6 border-b border-border">
          <button onClick={() => setTab("clientes")} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === "clientes" ? "border-violet-500 text-foreground" : "border-transparent text-muted-foreground"}`}>
            <Users className="w-4 h-4 inline mr-1.5" />Clientes
          </button>
          <button onClick={() => setTab("auditoria")} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === "auditoria" ? "border-violet-500 text-foreground" : "border-transparent text-muted-foreground"}`}>
            <ScrollText className="w-4 h-4 inline mr-1.5" />Auditoria
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
        ) : tab === "clientes" ? (
          <div>
            <div className="flex justify-end mb-4">
              <Button onClick={() => setShowForm((v) => !v)} size="sm">
                {showForm ? <X className="w-4 h-4 mr-1.5" /> : <Plus className="w-4 h-4 mr-1.5" />}
                {showForm ? "Cancelar" : "Novo cliente"}
              </Button>
            </div>

            {showForm && (
              <Card className="mb-6">
                <CardHeader><CardTitle className="text-base">Criar novo cliente</CardTitle></CardHeader>
                <CardContent>
                  <form onSubmit={criarCliente} className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Nome do cliente</Label>
                      <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required />
                    </div>
                    <div className="space-y-2">
                      <Label>Nome do administrador</Label>
                      <Input value={form.adminNome} onChange={(e) => setForm({ ...form, adminNome: e.target.value })} required />
                    </div>
                    <div className="space-y-2">
                      <Label>Email do administrador</Label>
                      <Input type="email" value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} required />
                    </div>
                    <div className="space-y-2">
                      <Label>Senha inicial</Label>
                      <Input type="password" value={form.adminSenha} onChange={(e) => setForm({ ...form, adminSenha: e.target.value })} required minLength={8} />
                    </div>
                    {formError && (
                      <div className="sm:col-span-2">
                        <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertDescription>{formError}</AlertDescription></Alert>
                      </div>
                    )}
                    <div className="sm:col-span-2">
                      <Button type="submit" disabled={saving}>
                        {saving ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : null}
                        Criar cliente
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="divide-y divide-border">
                {tenants.map((t) => (
                  <div key={t.id}>
                    <div className="flex items-center justify-between px-4 py-3 gap-3">
                      <button onClick={() => toggleExpand(t.id)} className="flex items-center gap-2 min-w-0 text-left flex-1">
                        {expandedId === t.id ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{t.nome}</p>
                          <p className="text-xs text-muted-foreground">{t.total_usuarios} usuário(s) · desde {new Date(t.created_at).toLocaleDateString("pt-BR")}</p>
                        </div>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${STATUS_COLOR[t.status]}`}>{STATUS_LABEL[t.status]}</span>
                        {t.status !== "excluido" && (
                          <>
                            {t.status === "ativo" ? (
                              <button onClick={() => alterarStatus(t.id, "bloqueado")} title="Bloquear" className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-amber-500"><Ban className="w-4 h-4" /></button>
                            ) : (
                              <button onClick={() => alterarStatus(t.id, "ativo")} title="Reativar" className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-emerald-500"><CheckCircle2 className="w-4 h-4" /></button>
                            )}
                            <button onClick={() => excluirCliente(t.id, t.nome)} title="Excluir" className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                          </>
                        )}
                      </div>
                    </div>
                    {expandedId === t.id && (
                      <div className="bg-muted/30 px-4 py-3 border-t border-border">
                        {loadingUsers && !usersByTenant[t.id] ? (
                          <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                        ) : (
                          <div className="space-y-2">
                            {(usersByTenant[t.id] || []).map((u) => (
                              <div key={u.id} className="flex items-center justify-between text-xs">
                                <span className="flex items-center gap-1.5">
                                  {u.role === "cliente_admin" && <ShieldCheck className="w-3 h-3 text-violet-500" />}
                                  {u.nome} <span className="text-muted-foreground">· {u.email}</span>
                                </span>
                                <span className={u.ativo ? "text-emerald-500" : "text-red-500"}>{u.ativo ? "Ativo" : "Inativo"}</span>
                              </div>
                            ))}
                            {!(usersByTenant[t.id] || []).length && <p className="text-xs text-muted-foreground">Nenhum usuário.</p>}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                {!tenants.length && <p className="text-center text-sm text-muted-foreground py-8">Nenhum cliente cadastrado ainda.</p>}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="divide-y divide-border max-h-[600px] overflow-y-auto">
              {logs.map((log) => (
                <div key={log.id} className="px-4 py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{log.acao}</span>
                    <span className="text-xs text-muted-foreground">{new Date(log.created_at).toLocaleString("pt-BR")}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {log.user_email || "—"}{log.tenant_nome ? ` · ${log.tenant_nome}` : ""}{log.ip_address ? ` · ${log.ip_address}` : ""}
                  </p>
                </div>
              ))}
              {!logs.length && <p className="text-center text-sm text-muted-foreground py-8">Nenhum registro de auditoria ainda.</p>}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
