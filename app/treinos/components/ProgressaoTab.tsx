import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { BarChart3, ChevronRight, TrendingUp, Weight } from "lucide-react"
import type { ExerciseProgression } from "./types"

type Periodo = "30" | "90" | "180" | "365"

interface ProgressionStats {
  pesoInicial: number
  pesoAtual: number
  diferencaPeso: number
  percentualPeso: string
  totalRegistros: number
}

interface ProgressaoTabProps {
  progressionData: ExerciseProgression[]
  selectedExerciseForChart: string
  setSelectedExerciseForChart: (id: string) => void
  progressionPeriod: Periodo
  setProgressionPeriod: (p: Periodo) => void
  selectedProgressionData: { data: string; peso: number; volume: number }[]
  progressionStats: ProgressionStats | null
}

export function ProgressaoTab({
  progressionData, selectedExerciseForChart, setSelectedExerciseForChart,
  progressionPeriod, setProgressionPeriod, selectedProgressionData, progressionStats,
}: ProgressaoTabProps) {
  if (progressionData.length === 0) {
    return (
      <div className="p-8 border border-dashed border-border rounded-xl text-center">
        <TrendingUp className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">Nenhum histórico de treino ainda.</p>
        <p className="text-sm text-muted-foreground mt-1">Faça treinos para começar a acompanhar sua progressão.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <label className="text-sm text-muted-foreground block mb-2">Exercício</label>
          <select
            value={selectedExerciseForChart}
            onChange={(e) => setSelectedExerciseForChart(e.target.value)}
            className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
          >
            {progressionData.map((p) => (
              <option key={p.exercicio_id} value={p.exercicio_id}>{p.nome} ({p.equipamento})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-sm text-muted-foreground block mb-2">Período</label>
          <select
            value={progressionPeriod}
            onChange={(e) => setProgressionPeriod(e.target.value as Periodo)}
            className="px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
          >
            <option value="30">Últimos 30 dias</option>
            <option value="90">Últimos 90 dias</option>
            <option value="180">Últimos 6 meses</option>
            <option value="365">Último ano</option>
          </select>
        </div>
      </div>

      {progressionStats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-card border border-border rounded-lg p-4">
            <p className="text-muted-foreground text-sm">Peso Inicial</p>
            <p className="text-2xl font-bold">{progressionStats.pesoInicial}kg</p>
          </div>
          <div className="bg-card border border-border rounded-lg p-4">
            <p className="text-muted-foreground text-sm">Peso Atual</p>
            <p className="text-2xl font-bold text-cyan-500">{progressionStats.pesoAtual}kg</p>
          </div>
          <div className="bg-card border border-border rounded-lg p-4">
            <p className="text-muted-foreground text-sm">Evolução</p>
            <p className={`text-2xl font-bold ${progressionStats.diferencaPeso >= 0 ? "text-green-500" : "text-destructive"}`}>
              {progressionStats.diferencaPeso >= 0 ? "+" : ""}{progressionStats.diferencaPeso}kg
            </p>
            <p className="text-xs text-muted-foreground">({progressionStats.percentualPeso}%)</p>
          </div>
          <div className="bg-card border border-border rounded-lg p-4">
            <p className="text-muted-foreground text-sm">Registros</p>
            <p className="text-2xl font-bold">{progressionStats.totalRegistros}</p>
          </div>
        </div>
      )}

      <div className="bg-card border border-border rounded-xl p-4 md:p-6">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Weight className="w-5 h-5 text-cyan-500" />
          Evolução de Peso
        </h3>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={selectedProgressionData}>
              <defs>
                <linearGradient id="colorPeso" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="data" stroke="var(--muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--muted-foreground)" fontSize={12} />
              <Tooltip contentStyle={{ backgroundColor: "var(--card)", border: "1px solid var(--border)", borderRadius: "8px" }} />
              <Area type="monotone" dataKey="peso" stroke="#06b6d4" strokeWidth={2} fill="url(#colorPeso)" name="Peso (kg)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-4 md:p-6">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-emerald-500" />
          Volume Total (Peso x Séries x Reps)
        </h3>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={selectedProgressionData}>
              <defs>
                <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="data" stroke="var(--muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--muted-foreground)" fontSize={12} />
              <Tooltip contentStyle={{ backgroundColor: "var(--card)", border: "1px solid var(--border)", borderRadius: "8px" }} />
              <Area type="monotone" dataKey="volume" stroke="#10b981" strokeWidth={2} fill="url(#colorVolume)" name="Volume Total" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-4 md:p-6">
        <h3 className="font-semibold mb-4">Resumo por Exercício</h3>
        <div className="space-y-3">
          {progressionData.map((p) => {
            const primeiro = p.historico[0]
            const ultimo = p.historico[p.historico.length - 1]
            const diff = ultimo.peso - primeiro.peso

            return (
              <div
                key={p.exercicio_id}
                onClick={() => setSelectedExerciseForChart(p.exercicio_id)}
                className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                  selectedExerciseForChart === p.exercicio_id ? "bg-cyan-500/10 border border-cyan-500/30" : "bg-muted/30 hover:bg-muted/50"
                }`}
              >
                <div>
                  <p className="font-medium">{p.nome}</p>
                  <p className="text-sm text-muted-foreground">{p.equipamento}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-bold">{ultimo.peso}kg</p>
                    <p className={`text-sm flex items-center gap-1 ${diff >= 0 ? "text-green-500" : "text-destructive"}`}>
                      {diff >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingUp className="w-3 h-3 rotate-180" />}
                      {diff >= 0 ? "+" : ""}{diff}kg
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
