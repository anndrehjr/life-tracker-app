import { Award } from "lucide-react"
import { cn } from "@/lib/utils"
import type { DashboardSummary } from "@/lib/api-client"

interface AchievementsListProps {
  conquistas: DashboardSummary["conquistas"]
}

export function AchievementsList({ conquistas }: AchievementsListProps) {
  const atingidas = conquistas.filter((c) => c.atingida).length
  if (!atingidas) return null

  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground mb-2">Conquistas ({atingidas}/{conquistas.length})</p>
      <div className="flex flex-wrap gap-2">
        {conquistas.map((c) => (
          <div
            key={c.id}
            title={c.descricao}
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium",
              c.atingida
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                : "border-border/60 bg-muted/30 text-muted-foreground/50"
            )}
          >
            <Award className="w-3.5 h-3.5" />
            {c.titulo}
          </div>
        ))}
      </div>
    </div>
  )
}
