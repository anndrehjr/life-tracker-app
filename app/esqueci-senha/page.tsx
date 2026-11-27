"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, KeyRound, CheckCircle } from "lucide-react"

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [enviado, setEnviado] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      setEnviado(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <div className="mb-2 inline-flex p-2.5 rounded-xl bg-blue-500/20 w-fit">
            <KeyRound className="w-5 h-5 text-blue-500" />
          </div>
          <CardTitle>Recuperar senha</CardTitle>
          <CardDescription>Informe seu email para receber um link de redefinição.</CardDescription>
        </CardHeader>
        <CardContent>
          {enviado ? (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Se este email estiver cadastrado, um link de redefinição foi enviado. Verifique sua caixa de entrada.
              </AlertDescription>
            </Alert>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading || !email}>
                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Enviar link
              </Button>
            </form>
          )}
          <Link href="/login" className="block text-center text-sm text-muted-foreground hover:text-foreground mt-4">
            Voltar para o login
          </Link>
        </CardContent>
      </Card>
    </main>
  )
}
