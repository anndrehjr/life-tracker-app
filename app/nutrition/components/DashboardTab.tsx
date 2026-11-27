import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

interface MacroSlice { name: string; value: number; color: string }
interface TopFood { nome: string; count: number; calorias: number }
interface HistoryPoint { data: string; calorias: number; proteina: number; carbo: number; gordura: number }

interface DashboardTabProps {
  mediaCaloriasConsumidas: number
  diasRegistrados: number
  refeicoesHoje: number
  alimentosCadastrados: number
  macroData: MacroSlice[]
  topFoods: TopFood[]
  historyChartData: HistoryPoint[]
}

export function DashboardTab({
  mediaCaloriasConsumidas, diasRegistrados, refeicoesHoje, alimentosCadastrados,
  macroData, topFoods, historyChartData,
}: DashboardTabProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-muted-foreground text-sm">Média Calorias</p>
          <p className="text-2xl font-bold text-orange-500">{mediaCaloriasConsumidas} kcal</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-muted-foreground text-sm">Dias Registrados</p>
          <p className="text-2xl font-bold">{diasRegistrados}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-muted-foreground text-sm">Refeições Hoje</p>
          <p className="text-2xl font-bold">{refeicoesHoje}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-muted-foreground text-sm">Alimentos Cadastrados</p>
          <p className="text-2xl font-bold text-green-500">{alimentosCadastrados}</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-lg p-4">
          <h3 className="font-semibold mb-4">Distribuição de Macros (Hoje)</h3>
          {macroData.some((d) => d.value > 0) ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={macroData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value}g`}>
                  {macroData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-muted-foreground">Sem dados para exibir</div>
          )}
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <h3 className="font-semibold mb-4">Top 5 Alimentos Consumidos</h3>
          {topFoods.length > 0 ? (
            <div className="space-y-3">
              {topFoods.map((food, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 bg-orange-500/20 text-orange-500 rounded-full flex items-center justify-center text-sm font-medium">
                      {idx + 1}
                    </span>
                    <span>{food.nome}</span>
                  </div>
                  <span className="text-muted-foreground text-sm">{food.count}x</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-muted-foreground">Sem dados para exibir</div>
          )}
        </div>
      </div>

      <div className="bg-card border border-border rounded-lg p-4">
        <h3 className="font-semibold mb-4">Histórico de Calorias (14 dias)</h3>
        {historyChartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={historyChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="data" stroke="var(--muted-foreground)" />
              <YAxis stroke="var(--muted-foreground)" />
              <Tooltip contentStyle={{ backgroundColor: "var(--card)", border: "1px solid var(--border)", borderRadius: "8px" }} />
              <Bar dataKey="calorias" fill="#f97316" name="Calorias" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">Sem dados para exibir</div>
        )}
      </div>

      <div className="bg-card border border-border rounded-lg p-4">
        <h3 className="font-semibold mb-4">Histórico de Macros (14 dias)</h3>
        {historyChartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={historyChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="data" stroke="var(--muted-foreground)" />
              <YAxis stroke="var(--muted-foreground)" />
              <Tooltip contentStyle={{ backgroundColor: "var(--card)", border: "1px solid var(--border)", borderRadius: "8px" }} />
              <Legend />
              <Bar dataKey="proteina" fill="#22c55e" name="Proteína (g)" />
              <Bar dataKey="carbo" fill="#3b82f6" name="Carboidrato (g)" />
              <Bar dataKey="gordura" fill="#f59e0b" name="Gordura (g)" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">Sem dados para exibir</div>
        )}
      </div>
    </div>
  )
}
