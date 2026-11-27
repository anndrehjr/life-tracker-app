import type { LucideIcon } from "lucide-react"
import { ArrowDown, ArrowUp, Minus } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface StatCardProps {
  label: string
  value: string
  unit?: string
  icon: LucideIcon
  iconClassName?: string
  delta?: { value: number; unit?: string; label?: string }
  /** Direção que representa uma evolução positiva — a maioria das métricas
   * deste app (peso, ao emagrecer) melhora quando o número cai. */
  deltaGoodDirection?: "down" | "up"
}

export function StatCard({ label, value, unit, icon: Icon, iconClassName, delta, deltaGoodDirection = "down" }: StatCardProps) {
  const hasDelta = delta !== undefined && delta.value !== 0
  const isDown = hasDelta && delta.value < 0
  const isGood = hasDelta && (deltaGoodDirection === "down" ? isDown : !isDown)

  return (
    <Card className="border-border/60">
      <CardContent className="px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground truncate">{label}</p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums tracking-tight">
              {value}
              {unit && <span className="ml-1 text-sm font-medium text-muted-foreground">{unit}</span>}
            </p>
          </div>
          <div className={cn("shrink-0 p-2 rounded-lg", iconClassName ?? "bg-emerald-500/15")}>
            <Icon className="w-4 h-4 text-emerald-500" />
          </div>
        </div>
        {delta !== undefined && (
          <div
            className={cn(
              "mt-2 inline-flex items-center gap-1 text-xs font-medium tabular-nums",
              !hasDelta ? "text-muted-foreground" : isGood ? "text-emerald-500" : "text-amber-500"
            )}
          >
            {!hasDelta ? <Minus className="w-3 h-3" /> : isDown ? <ArrowDown className="w-3 h-3" /> : <ArrowUp className="w-3 h-3" />}
            <span>
              {hasDelta ? `${Math.abs(delta.value).toFixed(1)}${delta.unit ?? ""}` : "sem variação"}
              {delta.label ? ` ${delta.label}` : ""}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
