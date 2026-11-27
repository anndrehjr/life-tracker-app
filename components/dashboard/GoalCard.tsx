"use client"

import { useState } from "react"
import Link from "next/link"
import { Target, Pencil } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { GoalSettingDialog } from "./GoalSettingDialog"
import type { DashboardSummary } from "@/lib/api-client"

interface GoalCardProps {
  temPerfilMetabolismo: boolean
  pesoAtual: number | null
  meta: DashboardSummary["meta"]
  onChanged: () => void
}

function formatProjecao(dias: number | null): string | null {
  if (dias === null) return null
  if (dias <= 0) return "Meta atingida"
  if (dias < 14) return `~${dias} dias`
  const semanas = Math.round(dias / 7)
  if (semanas < 8) return `~${semanas} semanas`
  return `~${Math.round(dias / 30)} meses`
}

export function GoalCard({ temPerfilMetabolismo, pesoAtual, meta, onChanged }: GoalCardProps) {
  const [dialogOpen, setDialogOpen] = useState(false)

  if (!temPerfilMetabolismo) {
    return (
      <Card className="border-border/60">
        <CardContent className="flex items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-muted"><Target className="w-4 h-4 text-muted-foreground" /></div>
            <div>
              <p className="text-sm font-medium">Defina sua meta de peso</p>
              <p className="text-xs text-muted-foreground">Complete seu perfil de metabolismo primeiro</p>
            </div>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href="/treinos">Completar perfil</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (meta.pesoMeta === null) {
    return (
      <Card className="border-border/60">
        <CardContent className="flex items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/15"><Target className="w-4 h-4 text-emerald-500" /></div>
            <div>
              <p className="text-sm font-medium">Defina sua meta de peso</p>
              <p className="text-xs text-muted-foreground">Acompanhe seu progresso até lá</p>
            </div>
          </div>
          <Button size="sm" onClick={() => setDialogOpen(true)}>Definir meta</Button>
        </CardContent>
        <GoalSettingDialog open={dialogOpen} onOpenChange={setDialogOpen} pesoMetaAtual={null} onSaved={onChanged} />
      </Card>
    )
  }

  const projecao = formatProjecao(meta.projecaoDias)

  return (
    <Card className="border-border/60">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-muted-foreground">Meta: {meta.pesoMeta} kg</CardTitle>
          <button onClick={() => setDialogOpen(true)} className="text-muted-foreground hover:text-foreground">
            <Pencil className="w-3.5 h-3.5" />
          </button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline justify-between mb-2">
          <span className="text-2xl font-bold tabular-nums">{meta.percentualProgresso ?? 0}%</span>
          {projecao && <span className="text-xs text-muted-foreground">{projecao}</span>}
        </div>
        <Progress value={meta.percentualProgresso ?? 0} className="h-2" />
        {pesoAtual !== null && (
          <p className="mt-2 text-xs text-muted-foreground">
            {pesoAtual} kg → {meta.pesoMeta} kg
          </p>
        )}
      </CardContent>
      <GoalSettingDialog open={dialogOpen} onOpenChange={setDialogOpen} pesoMetaAtual={meta.pesoMeta} onSaved={onChanged} />
    </Card>
  )
}
