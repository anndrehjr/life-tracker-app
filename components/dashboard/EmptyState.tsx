import Link from "next/link"
import { Scale } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export function DashboardEmptyState() {
  return (
    <Card className="border-border/60 border-dashed">
      <CardContent className="flex flex-col items-center text-center gap-3 py-10 px-6">
        <div className="p-3 rounded-xl bg-emerald-500/15">
          <Scale className="w-6 h-6 text-emerald-500" />
        </div>
        <div>
          <p className="font-semibold">Comece registrando seu peso hoje</p>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Assim que o primeiro registro existir, este espaço vira seu painel de evolução —
            variação diária, sequência de dias, IMC e progresso até sua meta.
          </p>
        </div>
        <Button asChild size="sm" className="mt-1">
          <Link href="/fitness">Registrar peso</Link>
        </Button>
      </CardContent>
    </Card>
  )
}
