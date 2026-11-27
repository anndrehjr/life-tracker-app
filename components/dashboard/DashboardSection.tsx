"use client"

import { useCallback, useEffect, useState } from "react"
import { Flame, Ruler, Scale, TrendingDown } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { StatCard } from "./StatCard"
import { WeightTrendChart } from "./WeightTrendChart"
import { GoalCard } from "./GoalCard"
import { AchievementsList } from "./AchievementsList"
import { DashboardEmptyState } from "./EmptyState"
import { getDashboard, type DashboardSummary } from "@/lib/api-client"

const IMC_LABEL: Record<string, string> = {
  abaixo_do_peso: "Abaixo do peso",
  normal: "Peso normal",
  sobrepeso: "Sobrepeso",
  obesidade: "Obesidade",
}

export function DashboardSection() {
  const [data, setData] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Recarrega sem passar pelo estado de "loading" de tela cheia — usado
  // depois de salvar/remover a meta, pra atualizar só os números.
  const reload = useCallback(() => {
    getDashboard()
      .then((d) => { setData(d); setError(null) })
      .catch((e) => setError(e instanceof Error ? e.message : "Erro ao carregar o dashboard"))
  }, [])

  useEffect(() => {
    getDashboard()
      .then((d) => { setData(d); setError(null) })
      .catch((e) => setError(e instanceof Error ? e.message : "Erro ao carregar o dashboard"))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="mb-8 p-4 rounded-xl border border-destructive/30 bg-destructive/5 text-sm text-destructive">
        Não foi possível carregar o dashboard{error ? `: ${error}` : ""}.
      </div>
    )
  }

  if (!data.temRegistros) {
    return <div className="mb-8"><DashboardEmptyState /></div>
  }

  return (
    <div className="mb-8 space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Peso atual"
          value={data.pesoAtual !== null ? String(data.pesoAtual) : "—"}
          unit="kg"
          icon={Scale}
          delta={data.variacaoAnterior !== null ? { value: data.variacaoAnterior, unit: "kg", label: "desde o último registro" } : undefined}
        />
        <StatCard
          label="Sequência atual"
          value={String(data.streak)}
          unit={data.streak === 1 ? "dia" : "dias"}
          icon={Flame}
          iconClassName="bg-orange-500/15"
        />
        <StatCard
          label="IMC"
          value={data.imc ? String(data.imc.imc) : "—"}
          icon={Ruler}
          iconClassName="bg-cyan-500/15"
          delta={data.imc ? undefined : { value: 0, label: "complete seu perfil" }}
        />
        <StatCard
          label="Perdido desde o início"
          value={data.pesoPerdidoDesdeInicio !== null ? String(Math.abs(data.pesoPerdidoDesdeInicio)) : "—"}
          unit="kg"
          icon={TrendingDown}
          iconClassName="bg-violet-500/15"
        />
      </div>

      {data.imc && (
        <p className="text-xs text-muted-foreground -mt-2 px-1">{IMC_LABEL[data.imc.classificacao]}</p>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        <WeightTrendChart historico={data.historico} />
        <GoalCard temPerfilMetabolismo={data.temPerfilMetabolismo} pesoAtual={data.pesoAtual} meta={data.meta} onChanged={reload} />
      </div>

      <AchievementsList conquistas={data.conquistas} />
    </div>
  )
}
