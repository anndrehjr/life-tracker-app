"use client"

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"

const chartConfig = {
  peso: { label: "Peso", color: "var(--chart-1)" },
} satisfies ChartConfig

interface WeightTrendChartProps {
  historico: { data: string; peso: number }[]
}

function formatDiaMes(iso: string) {
  const [, mes, dia] = iso.split("-")
  return `${dia}/${mes}`
}

export function WeightTrendChart({ historico }: WeightTrendChartProps) {
  if (historico.length < 2) return null

  const dados = historico.map((p) => ({ ...p, label: formatDiaMes(p.data) }))
  const pesos = dados.map((d) => d.peso)
  const min = Math.min(...pesos)
  const max = Math.max(...pesos)
  const folga = Math.max((max - min) * 0.15, 0.5)

  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">Evolução do peso</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="aspect-auto h-[180px] w-full">
          <AreaChart data={dados} margin={{ left: -20, right: 8, top: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="fillPeso" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-peso)" stopOpacity={0.35} />
                <stop offset="95%" stopColor="var(--color-peso)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
            <YAxis domain={[min - folga, max + folga]} tickLine={false} axisLine={false} tickMargin={4} width={40} />
            <ChartTooltip content={<ChartTooltipContent labelKey="label" indicator="line" />} />
            <Area dataKey="peso" type="monotone" fill="url(#fillPeso)" stroke="var(--color-peso)" strokeWidth={2} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
