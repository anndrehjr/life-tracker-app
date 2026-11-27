"use client"

import { useState, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, ShieldCheck, AlertCircle, CheckCircle } from "lucide-react"

function ResetForm() {
  const params = useSearchParams()
  const router = useRouter()
  const token = params.get("token") || ""
  const [novaSenha, setNovaSenha] = useState("")
  const [confirmar, setConfirmar] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (novaSenha !== confirmar) {
      setError("As senhas não coincidem")
      return
    }
    setLoading(true)
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, novaSenha }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Não foi possível redefinir a senha")
        return
      }
      setSucesso(true)
      setTimeout(() => router.replace("/login"), 2500)
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>Link inválido. Solicite uma nova redefinição de senha.</AlertDescription>
      </Alert>
    )
  }

  if (sucesso) {
    return (
      <Alert>
        <CheckCircle className="h-4 w-4" />
        <AlertDescription>Senha redefinida com sucesso. Redirecionando para o login...</AlertDescription>
      </Alert>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="novaSenha">Nova senha</Label>
        <Input id="novaSenha" type="password" autoFocus value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} disabled={loading} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirmar">Confirmar nova senha</Label>
        <Input id="confirmar" type="password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} disabled={loading} />
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <Button type="submit" className="w-full" disabled={loading || novaSenha.length < 8 || !confirmar}>
        {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
        Redefinir senha
      </Button>
    </form>
  )
}

export default function RedefinirSenhaPage() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <div className="mb-2 inline-flex p-2.5 rounded-xl bg-emerald-500/20 w-fit">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
          </div>
          <CardTitle>Redefinir senha</CardTitle>
          <CardDescription>Escolha uma nova senha com pelo menos 8 caracteres.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={null}>
            <ResetForm />
          </Suspense>
          <Link href="/login" className="block text-center text-sm text-muted-foreground hover:text-foreground mt-4">
            Voltar para o login
          </Link>
        </CardContent>
      </Card>
    </main>
  )
}
