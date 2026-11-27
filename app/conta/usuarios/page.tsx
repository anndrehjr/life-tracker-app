"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Users, Plus, Loader2, AlertCircle, X, Home, ShieldCheck, UserX, UserCheck, ArrowUpCircle, ArrowDownCircle,
} from "lucide-react"

interface AccountUser {
  id: string
  nome: string
  email: string
  role: "cliente_admin" | "member"
  ativo: boolean
  ultimo_login_em: string | null
  created_at: string
}

export default function UsuariosDaContaPage() {
  const [users, setUsers] = useState<AccountUser[]>([])
  const [loading, setLoading] = useState(true)
  const [semPermissao, setSemPermissao] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [form, setForm] = useState({ nome: "", email: "", senha: "", role: "member" as "member" | "cliente_admin" })

  const carregar = useCallback(async () => {
    const res = await fetch("/api/account/users")
    if (res.status === 403) { setSemPermissao(true); return }
    if (res.ok) setUsers(await res.json())
  }, [])

  useEffect(() => { carregar().finally(() => setLoading(false)) }, [carregar])

  async function convidar(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    setSaving(true)
    try {
      const res = await fetch("/api/account/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setFormError(data.error || "Erro ao convidar usuário"); return }
      setForm({ nome: "", email: "", senha: "", role: "member" })
      setShowForm(false)
      await carregar()
    } finally {
      setSaving(false)
    }
  }

  async function alterar(id: string, body: Partial<{ ativo: boolean; role: "member" | "cliente_admin" }>) {
    const res = await fetch(`/api/account/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    if (res.ok) await carregar()
    else {
      const data = await res.json().catch(() => ({}))
      alert(data.error || "Não foi possível atualizar o usuário")
    }
  }

  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <Link href="/conta" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <Home className="w-4 h-4" />Voltar para Conta
        </Link>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-cyan-500/20"><Users className="w-5 h-5 text-cyan-500" /></div>
          <div>
            <h1 className="text-xl font-bold">Usuários da conta</h1>
            <p className="text-sm text-muted-foreground">Quem tem acesso aos dados desta conta.</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
        ) : semPermissao ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>Só administradores da conta podem gerenciar usuários.</AlertDescription>
          </Alert>
        ) : (
          <>
            <div className="flex justify-end mb-4">
              <Button size="sm" onClick={() => setShowForm((v) => !v)}>
                {showForm ? <X className="w-4 h-4 mr-1.5" /> : <Plus className="w-4 h-4 mr-1.5" />}
                {showForm ? "Cancelar" : "Convidar usuário"}
              </Button>
            </div>

            {showForm && (
              <Card className="mb-6">
                <CardHeader><CardTitle className="text-base">Convidar novo usuário</CardTitle></CardHeader>
                <CardContent>
                  <form onSubmit={convidar} className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Nome</Label>
                        <Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} required />
                      </div>
                      <div className="space-y-2">
                        <Label>Email</Label>
                        <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                      </div>
                      <div className="space-y-2">
                        <Label>Senha inicial</Label>
                        <Input type="password" value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} required minLength={8} />
                      </div>
                      <div className="space-y-2">
                        <Label>Papel</Label>
                        <select
                          value={form.role}
                          onChange={(e) => setForm({ ...form, role: e.target.value as "member" | "cliente_admin" })}
                          className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                        >
                          <option value="member">Membro</option>
                          <option value="cliente_admin">Administrador</option>
                        </select>
                      </div>
                    </div>
                    {formError && (
                      <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertDescription>{formError}</AlertDescription></Alert>
                    )}
                    <Button type="submit" disabled={saving}>
                      {saving ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : null}
                      Convidar
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}

            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="divide-y divide-border">
                {users.map((u) => (
                  <div key={u.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm truncate">{u.nome}</p>
                        {u.role === "cliente_admin" && (
                          <span title="Administrador"><ShieldCheck className="w-3.5 h-3.5 text-violet-500 shrink-0" /></span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${u.ativo ? "bg-emerald-500/15 text-emerald-500" : "bg-red-500/15 text-red-500"}`}>
                        {u.ativo ? "Ativo" : "Inativo"}
                      </span>
                      <button
                        title={u.role === "cliente_admin" ? "Tornar membro" : "Tornar administrador"}
                        onClick={() => alterar(u.id, { role: u.role === "cliente_admin" ? "member" : "cliente_admin" })}
                        className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-violet-500"
                      >
                        {u.role === "cliente_admin" ? <ArrowDownCircle className="w-4 h-4" /> : <ArrowUpCircle className="w-4 h-4" />}
                      </button>
                      <button
                        title={u.ativo ? "Desativar" : "Reativar"}
                        onClick={() => alterar(u.id, { ativo: !u.ativo })}
                        className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-amber-500"
                      >
                        {u.ativo ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                ))}
                {!users.length && <p className="text-center text-sm text-muted-foreground py-8">Nenhum outro usuário nesta conta.</p>}
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  )
}
