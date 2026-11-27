"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useRouter } from "next/navigation"
import { Loader2, KeyRound, AlertCircle, CheckCircle, Home, Users, Trash2 } from "lucide-react"

export default function ContaPage() {
  const router = useRouter()
  const [senhaAtual, setSenhaAtual] = useState("")
  const [novaSenha, setNovaSenha] = useState("")
  const [confirmar, setConfirmar] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState(false)

  const [mostrarExclusao, setMostrarExclusao] = useState(false)
  const [senhaExclusao, setSenhaExclusao] = useState("")
  const [textoConfirmacao, setTextoConfirmacao] = useState("")
  const [excluindo, setExcluindo] = useState(false)
  const [erroExclusao, setErroExclusao] = useState<string | null>(null)

  async function handleExcluirConta(e: React.FormEvent) {
    e.preventDefault()
    setErroExclusao(null)
    setExcluindo(true)
    try {
      const res = await fetch("/api/account/request-deletion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senhaAtual: senhaExclusao, confirmacao: textoConfirmacao }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErroExclusao(data.error || "Não foi possível processar a solicitação")
        return
      }
      router.replace("/login")
    } finally {
      setExcluindo(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSucesso(false)
    if (novaSenha !== confirmar) {
      setError("As senhas não coincidem")
      return
    }
    setLoading(true)
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senhaAtual, novaSenha }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Não foi possível trocar a senha")
        return
      }
      setSucesso(true)
      setSenhaAtual("")
      setNovaSenha("")
      setConfirmar("")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-md mx-auto">
        <Link href="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <Home className="w-4 h-4" />Voltar
        </Link>
        <Card>
          <CardHeader>
            <div className="mb-2 inline-flex p-2.5 rounded-xl bg-emerald-500/20 w-fit">
              <KeyRound className="w-5 h-5 text-emerald-500" />
            </div>
            <CardTitle>Trocar senha</CardTitle>
            <CardDescription>Sua sessão atual continua ativa; as demais serão encerradas.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="senhaAtual">Senha atual</Label>
                <Input id="senhaAtual" type="password" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} disabled={loading} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="novaSenha">Nova senha</Label>
                <Input id="novaSenha" type="password" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} disabled={loading} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmar">Confirmar nova senha</Label>
                <Input id="confirmar" type="password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} disabled={loading} />
              </div>
              {error && (
                <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription></Alert>
              )}
              {sucesso && (
                <Alert><CheckCircle className="h-4 w-4" /><AlertDescription>Senha alterada com sucesso.</AlertDescription></Alert>
              )}
              <Button type="submit" className="w-full" disabled={loading || !senhaAtual || novaSenha.length < 8 || !confirmar}>
                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Salvar nova senha
              </Button>
            </form>
          </CardContent>
        </Card>

        <Link
          href="/conta/usuarios"
          className="flex items-center gap-3 mt-4 p-4 bg-card border border-border rounded-xl hover:border-cyan-500/40 transition-colors"
        >
          <div className="p-2 rounded-lg bg-cyan-500/20"><Users className="w-4 h-4 text-cyan-500" /></div>
          <div>
            <p className="text-sm font-medium">Usuários da conta</p>
            <p className="text-xs text-muted-foreground">Convide e gerencie quem acessa esta conta</p>
          </div>
        </Link>

        <Card className="mt-4 border-destructive/40">
          <CardHeader>
            <div className="mb-2 inline-flex p-2.5 rounded-xl bg-destructive/20 w-fit">
              <Trash2 className="w-5 h-5 text-destructive" />
            </div>
            <CardTitle className="text-destructive">Excluir conta</CardTitle>
            <CardDescription>
              Bloqueia o acesso imediatamente. Os dados são apagados definitivamente em até 30 dias.
              Apenas um administrador da conta pode fazer isso.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!mostrarExclusao ? (
              <Button variant="destructive" className="w-full" onClick={() => setMostrarExclusao(true)}>
                Solicitar exclusão da conta
              </Button>
            ) : (
              <form onSubmit={handleExcluirConta} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="senhaExclusao">Confirme sua senha</Label>
                  <Input
                    id="senhaExclusao"
                    type="password"
                    value={senhaExclusao}
                    onChange={(e) => setSenhaExclusao(e.target.value)}
                    disabled={excluindo}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="textoConfirmacao">
                    Digite <span className="font-mono font-semibold">EXCLUIR</span> para confirmar
                  </Label>
                  <Input
                    id="textoConfirmacao"
                    value={textoConfirmacao}
                    onChange={(e) => setTextoConfirmacao(e.target.value)}
                    disabled={excluindo}
                  />
                </div>
                {erroExclusao && (
                  <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertDescription>{erroExclusao}</AlertDescription></Alert>
                )}
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => { setMostrarExclusao(false); setSenhaExclusao(""); setTextoConfirmacao(""); setErroExclusao(null) }}
                    disabled={excluindo}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    variant="destructive"
                    className="flex-1"
                    disabled={excluindo || !senhaExclusao || textoConfirmacao !== "EXCLUIR"}
                  >
                    {excluindo ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                    Excluir definitivamente
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link href="/termos" className="underline hover:text-foreground">Termos de Uso</Link>
          {" · "}
          <Link href="/privacidade" className="underline hover:text-foreground">Política de Privacidade</Link>
        </p>
      </div>
    </main>
  )
}
