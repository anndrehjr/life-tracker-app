"use client"

import { diaMes } from '@/lib/utils'
import { useState, useEffect } from "react"
import Link from "next/link"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
  AreaChart,
  Area,
} from "recharts"
import { Activity, Utensils, RefreshCw } from "lucide-react"
import {
  type DailyLog, type DailyNutrition,
  getDailyLogs, getFitnessConfig, getDailyNutrition, saveDailyLog, deleteDailyLog,
} from "@/lib/api-client"

const emptyForm: DailyLog = {
  data: new Date().toISOString().slice(0, 10),
  peso: 0,
  peso_manual: false,
  calorias_consumidas: 0,
  calorias_gastas: 0,
  deficit: 0,
  proteina: 0,
  carbo: 0,
  gordura: 0,
  treino: false,
  exercicio: "",
  observacoes: "",
}

const KCAL_PER_KG = 7700

export default function FitnessPage() {
  const [logs, setLogs] = useState<DailyLog[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [form, setForm] = useState<DailyLog>(emptyForm)
  const [pesoInput, setPesoInput] = useState("")
  const [msg, setMsg] = useState("")
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<"dashboard" | "tabela">("dashboard")
  const [nutritionData, setNutritionData] = useState<DailyNutrition | null>(null)
  const [loadingNutrition, setLoadingNutrition] = useState(false)
  const [userTDEE, setUserTDEE] = useState<number | null>(null)

  useEffect(() => {
    getDailyLogs()
      .then(data => { setLogs(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    getFitnessConfig()
      .then(data => { if (data?.tdee) setUserTDEE(data.tdee) })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!showForm) return
    setLoadingNutrition(true)
    getDailyNutrition(form.data)
      .then(data => setNutritionData(data || null))
      .catch(() => setNutritionData(null))
      .finally(() => setLoadingNutrition(false))
  }, [form.data, showForm])

  function calcularPesoAutomatico(dataRegistro: string, deficitDia: number): number {
    const logsOrdenados = [...logs].sort((a, b) => a.data.localeCompare(b.data))
    const logsAnteriores = logsOrdenados.filter((l) => l.data < dataRegistro)

    if (logsAnteriores.length === 0) {
      return 0
    }

    const ultimoLog = logsAnteriores[logsAnteriores.length - 1]
    const pesoOntem = ultimoLog.peso
    const pesoCalculado = pesoOntem + deficitDia / KCAL_PER_KG

    return Math.round(pesoCalculado * 100) / 100
  }

  function sincronizarNutricao() {
    if (!nutritionData) return

    setForm((prev) => ({
      ...prev,
      calorias_consumidas: nutritionData.total_calorias,
      proteina: nutritionData.total_proteina,
      carbo: nutritionData.total_carbo,
      gordura: nutritionData.total_gordura,
    }))
    setMsg("Dados sincronizados da Nutrição!")
    setTimeout(() => setMsg(""), 2000)
  }

  async function salvarRegistro() {
    setSaving(true)
    try {
      const deficit = form.calorias_consumidas - form.calorias_gastas

      const pesoManual = pesoInput.trim() !== ""
      let pesoFinal = pesoManual ? Number.parseFloat(pesoInput) : 0

      if (!pesoManual) {
        pesoFinal = calcularPesoAutomatico(form.data, deficit)
      }

      const sincronizadoNutricao = nutritionData
        ? form.calorias_consumidas === nutritionData.total_calorias && form.proteina === nutritionData.total_proteina
        : false

      const dadosFinal: DailyLog = {
        ...form,
        peso: pesoFinal,
        peso_manual: pesoManual,
        deficit: deficit,
        sincronizado_nutricao: sincronizadoNutricao,
      }

      await saveDailyLog(form.data, dadosFinal)
      setLogs(prev => {
        const rest = prev.filter(l => l.data !== form.data)
        return [...rest, dadosFinal].sort((a, b) => a.data.localeCompare(b.data))
      })
      setMsg("Dados salvos com sucesso!")
      setShowForm(false)
      setForm(emptyForm)
      setPesoInput("")
      setEditMode(false)
      setNutritionData(null)
    } catch (err) {
      console.error(err)
      setMsg("Erro ao salvar dados")
    } finally {
      setSaving(false)
      setTimeout(() => setMsg(""), 3000)
    }
  }

  async function deletarRegistro(data: string) {
    if (!confirm(`Deseja excluir o registro de ${data}?`)) return
    try {
      await deleteDailyLog(data)
      setLogs(prev => prev.filter(l => l.data !== data))
      setMsg("Registro excluído!")
    } catch (err) {
      console.error(err)
      setMsg("Erro ao excluir")
    } finally {
      setTimeout(() => setMsg(""), 3000)
    }
  }

  function abrirEdicao(log: DailyLog) {
    setForm(log)
    setPesoInput(log.peso_manual ? log.peso.toString() : "")
    setEditMode(true)
    setShowForm(true)
  }

  function abrirNovo() {
    setForm({ ...emptyForm, data: new Date().toISOString().slice(0, 10) })
    setPesoInput("")
    setEditMode(false)
    setShowForm(true)
  }

  const previewPesoCalculado =
    pesoInput.trim() === "" ? calcularPesoAutomatico(form.data, form.calorias_consumidas - form.calorias_gastas) : 0

  const chartData = logs.slice(-14).map((log) => ({
    ...log,
    dataFormatada: diaMes(log.data), // a API devolve ISO com horário
  }))

  const ultimoRegistro = logs[logs.length - 1]
  const mediaCaloriasConsumidas = logs.length
    ? Math.round(logs.reduce((acc: number, l: DailyLog) => acc + l.calorias_consumidas, 0) / logs.length)
    : 0
  const mediaDeficit = logs.length
    ? Math.round(logs.reduce((acc: number, l: DailyLog) => acc + l.deficit, 0) / logs.length)
    : 0

  const primeiroRegistro = logs[0]
  const pesoInicial = primeiroRegistro?.peso || 0
  const pesoAtual = ultimoRegistro?.peso || 0
  const variacaoPeso = pesoAtual - pesoInicial
  const deficitTotal = logs.reduce((acc: number, l: DailyLog) => acc + l.deficit, 0)

  return (
    <main className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <Link href="/" className="text-muted-foreground hover:text-foreground text-sm mb-2 inline-block">
              ← Voltar para Home
            </Link>
            <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
              <div className="p-2 bg-emerald-500/20 rounded-xl">
                <Activity className="w-6 h-6 text-emerald-500" />
              </div>
              Fitness Tracker
            </h1>
            <p className="text-muted-foreground">Acompanhe sua dieta, peso e progresso</p>
          </div>
          <button
            onClick={abrirNovo}
            className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-semibold transition-colors"
          >
            + Adicionar Registro
          </button>
        </div>

        {/* Mensagem de feedback */}
        {msg && (
          <div
            className={`mb-4 p-3 rounded-lg text-sm ${msg.includes("sucesso") || msg.includes("excluído") || msg.includes("sincronizados") ? "bg-emerald-500/20 text-emerald-500" : "bg-destructive/20 text-destructive"}`}
          >
            {msg}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-border">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`px-4 py-2 font-medium transition-colors ${activeTab === "dashboard" ? "border-b-2 border-emerald-500 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab("tabela")}
            className={`px-4 py-2 font-medium transition-colors ${activeTab === "tabela" ? "border-b-2 border-emerald-500 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            Tabela de Dados
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
          </div>
        ) : activeTab === "dashboard" ? (
          <>
            {/* Card de TDEE sincronizado */}
            {userTDEE && (
              <div className="bg-card border border-cyan-500/30 rounded-lg p-4 mb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-muted-foreground text-sm">Gasto Diário (TDEE)</p>
                    <p className="text-2xl font-bold text-cyan-500">{userTDEE} kcal</p>
                  </div>
                  <p className="text-xs text-muted-foreground max-w-[180px] text-right">
                    Sincronizado da página de Treinos
                  </p>
                </div>
              </div>
            )}

            {/* Cards de estatísticas */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-card border border-border rounded-lg p-4">
                <p className="text-muted-foreground text-sm">Peso Atual</p>
                <p className="text-2xl font-bold">{pesoAtual} kg</p>
                {variacaoPeso !== 0 && (
                  <p className={`text-xs ${variacaoPeso < 0 ? "text-emerald-500" : "text-destructive"}`}>
                    {variacaoPeso > 0 ? "+" : ""}
                    {variacaoPeso.toFixed(2)} kg desde início
                  </p>
                )}
              </div>
              <div className="bg-card border border-border rounded-lg p-4">
                <p className="text-muted-foreground text-sm">Média Calorias</p>
                <p className="text-2xl font-bold">{mediaCaloriasConsumidas} kcal</p>
              </div>
              <div className="bg-card border border-border rounded-lg p-4">
                <p className="text-muted-foreground text-sm">Média Déficit</p>
                <p className={`text-2xl font-bold ${mediaDeficit < 0 ? "text-emerald-500" : "text-destructive"}`}>
                  {mediaDeficit} kcal
                </p>
              </div>
              <div className="bg-card border border-border rounded-lg p-4">
                <p className="text-muted-foreground text-sm">Déficit Total</p>
                <p className={`text-2xl font-bold ${deficitTotal < 0 ? "text-emerald-500" : "text-destructive"}`}>
                  {deficitTotal.toLocaleString()} kcal
                </p>
                <p className="text-xs text-muted-foreground">≈ {Math.abs(deficitTotal / KCAL_PER_KG).toFixed(2)} kg</p>
              </div>
            </div>

            {/* Gráficos */}
            {logs.length > 0 ? (
              <div className="grid gap-6">
                {/* Gráfico de Peso */}
                <div className="bg-card border border-border rounded-lg p-4">
                  <h3 className="font-semibold mb-4">Evolução do Peso</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis dataKey="dataFormatada" stroke="var(--muted-foreground)" fontSize={12} />
                        <YAxis domain={["dataMin - 1", "dataMax + 1"]} stroke="var(--muted-foreground)" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--card)",
                            border: "1px solid var(--border)",
                            borderRadius: "8px",
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="peso"
                          stroke="#10b981"
                          strokeWidth={2}
                          dot={{ fill: "#10b981" }}
                          name="Peso (kg)"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Gráfico de Calorias */}
                <div className="bg-card border border-border rounded-lg p-4">
                  <h3 className="font-semibold mb-4">Calorias Consumidas vs Gastas</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis dataKey="dataFormatada" stroke="var(--muted-foreground)" fontSize={12} />
                        <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--card)",
                            border: "1px solid var(--border)",
                            borderRadius: "8px",
                          }}
                        />
                        <Legend />
                        <Bar dataKey="calorias_consumidas" fill="#f97316" name="Consumidas" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="calorias_gastas" fill="#10b981" name="Gastas" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Gráfico de Macros */}
                <div className="bg-card border border-border rounded-lg p-4">
                  <h3 className="font-semibold mb-4">Macronutrientes</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis dataKey="dataFormatada" stroke="var(--muted-foreground)" fontSize={12} />
                        <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--card)",
                            border: "1px solid var(--border)",
                            borderRadius: "8px",
                          }}
                        />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="proteina"
                          stackId="1"
                          stroke="#22c55e"
                          fill="#22c55e"
                          name="Proteína (g)"
                        />
                        <Area
                          type="monotone"
                          dataKey="carbo"
                          stackId="1"
                          stroke="#3b82f6"
                          fill="#3b82f6"
                          name="Carboidrato (g)"
                        />
                        <Area
                          type="monotone"
                          dataKey="gordura"
                          stackId="1"
                          stroke="#f59e0b"
                          fill="#f59e0b"
                          name="Gordura (g)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Gráfico de Déficit */}
                <div className="bg-card border border-border rounded-lg p-4">
                  <h3 className="font-semibold mb-4">Déficit Calórico</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                        <XAxis dataKey="dataFormatada" stroke="var(--muted-foreground)" fontSize={12} />
                        <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--card)",
                            border: "1px solid var(--border)",
                            borderRadius: "8px",
                          }}
                        />
                        <Bar dataKey="deficit" fill="#10b981" name="Déficit (kcal)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-20 text-muted-foreground">
                <p>Nenhum registro encontrado.</p>
                <p className="text-sm mt-2">Clique em "Adicionar Registro" para começar!</p>
              </div>
            )}
          </>
        ) : (
          /* Tabela de Dados */
          <div className="bg-card border border-border rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Data</th>
                    <th className="px-4 py-3 text-left font-medium">Peso</th>
                    <th className="px-4 py-3 text-left font-medium">Calorias</th>
                    <th className="px-4 py-3 text-left font-medium">Déficit</th>
                    <th className="px-4 py-3 text-left font-medium">Proteína</th>
                    <th className="px-4 py-3 text-left font-medium">Fonte</th>
                    <th className="px-4 py-3 text-left font-medium">Treino</th>
                    <th className="px-4 py-3 text-left font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {logs
                    .slice()
                    .reverse()
                    .map((log: DailyLog) => (
                      <tr key={log.data} className="border-t border-border hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-medium">{log.data}</td>
                        <td className="px-4 py-3">
                          {log.peso} kg
                          {!log.peso_manual && <span className="text-xs text-muted-foreground ml-1">(auto)</span>}
                        </td>
                        <td className="px-4 py-3">
                          {log.calorias_consumidas} / {log.calorias_gastas}
                        </td>
                        <td className={`px-4 py-3 ${log.deficit < 0 ? "text-emerald-500" : "text-destructive"}`}>
                          {log.deficit} kcal
                        </td>
                        <td className="px-4 py-3">{log.proteina}g</td>
                        <td className="px-4 py-3">
                          {log.sincronizado_nutricao ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-orange-500/20 text-orange-500 rounded text-xs">
                              <Utensils className="w-3 h-3" />
                              Nutrição
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">Manual</span>
                          )}
                        </td>
                        <td className="px-4 py-3">{log.treino ? "Sim" : "Não"}</td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <button
                              onClick={() => abrirEdicao(log)}
                              className="px-2 py-1 text-xs bg-emerald-500/20 text-emerald-500 rounded hover:bg-emerald-500/30 transition-colors"
                            >
                              Editar
                            </button>
                            <button
                              onClick={() => deletarRegistro(log.data)}
                              className="px-2 py-1 text-xs bg-destructive/20 text-destructive rounded hover:bg-destructive/30 transition-colors"
                            >
                              Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            {logs.length === 0 && (
              <div className="text-center py-10 text-muted-foreground">Nenhum registro encontrado.</div>
            )}
          </div>
        )}

        {/* Modal de Formulário */}
        {showForm && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-card border border-border rounded-xl shadow-lg w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold">{editMode ? "Editar Registro" : "Novo Registro"}</h2>
                  <button
                    onClick={() => {
                      setShowForm(false)
                      setEditMode(false)
                      setPesoInput("")
                      setNutritionData(null)
                    }}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-4">
                  {/* Data */}
                  <div>
                    <label className="block text-sm font-medium mb-1">Data</label>
                    <input
                      type="date"
                      value={form.data}
                      onChange={(e) => setForm({ ...form, data: e.target.value })}
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                  </div>

                  {loadingNutrition ? (
                    <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-4 flex items-center gap-3">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-orange-500"></div>
                      <span className="text-sm text-orange-500">Buscando dados de nutrição...</span>
                    </div>
                  ) : nutritionData ? (
                    <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Utensils className="w-5 h-5 text-orange-500" />
                          <span className="font-medium text-orange-500">Dados disponíveis da Nutrição</span>
                        </div>
                        <button
                          onClick={sincronizarNutricao}
                          className="flex items-center gap-1 px-3 py-1.5 bg-orange-500 text-white rounded-lg text-sm hover:bg-orange-600 transition-colors"
                        >
                          <RefreshCw className="w-4 h-4" />
                          Sincronizar
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-sm">
                        <div className="bg-background/50 rounded p-2 text-center">
                          <p className="text-muted-foreground text-xs">Calorias</p>
                          <p className="font-semibold">{nutritionData.total_calorias}</p>
                        </div>
                        <div className="bg-background/50 rounded p-2 text-center">
                          <p className="text-muted-foreground text-xs">Proteína</p>
                          <p className="font-semibold text-green-500">{nutritionData.total_proteina}g</p>
                        </div>
                        <div className="bg-background/50 rounded p-2 text-center">
                          <p className="text-muted-foreground text-xs">Carbo</p>
                          <p className="font-semibold text-blue-500">{nutritionData.total_carbo}g</p>
                        </div>
                        <div className="bg-background/50 rounded p-2 text-center">
                          <p className="text-muted-foreground text-xs">Gordura</p>
                          <p className="font-semibold text-amber-500">{nutritionData.total_gordura}g</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-muted/50 border border-border rounded-lg p-4 flex items-center gap-3">
                      <Utensils className="w-5 h-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Nenhum dado de nutrição para esta data.</p>
                        <Link href="/nutrition" className="text-xs text-orange-500 hover:underline">
                          Ir para Nutrição →
                        </Link>
                      </div>
                    </div>
                  )}

                  {/* Peso */}
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Peso (kg) <span className="text-muted-foreground text-xs">- opcional, auto-calculado</span>
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={pesoInput}
                      onChange={(e) => setPesoInput(e.target.value)}
                      placeholder={previewPesoCalculado ? `Auto: ${previewPesoCalculado} kg` : "Digite ou deixe vazio"}
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                    {pesoInput.trim() === "" && previewPesoCalculado > 0 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Será calculado automaticamente: {previewPesoCalculado} kg
                      </p>
                    )}
                  </div>

                  {/* Calorias */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Calorias Consumidas</label>
                      <input
                        type="number"
                        value={form.calorias_consumidas || ""}
                        onChange={(e) => setForm({ ...form, calorias_consumidas: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Calorias Gastas</label>
                      <input
                        type="number"
                        value={form.calorias_gastas || ""}
                        onChange={(e) => setForm({ ...form, calorias_gastas: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  {/* Preview do déficit */}
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-sm">
                      Déficit do dia:{" "}
                      <span
                        className={`font-bold ${form.calorias_consumidas - form.calorias_gastas < 0 ? "text-emerald-500" : "text-destructive"}`}
                      >
                        {form.calorias_consumidas - form.calorias_gastas} kcal
                      </span>
                    </p>
                  </div>

                  {/* Macros */}
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Proteína (g)</label>
                      <input
                        type="number"
                        value={form.proteina || ""}
                        onChange={(e) => setForm({ ...form, proteina: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Carboidrato (g)</label>
                      <input
                        type="number"
                        value={form.carbo || ""}
                        onChange={(e) => setForm({ ...form, carbo: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Gordura (g)</label>
                      <input
                        type="number"
                        value={form.gordura || ""}
                        onChange={(e) => setForm({ ...form, gordura: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  {/* Treino */}
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="treino"
                      checked={form.treino}
                      onChange={(e) => setForm({ ...form, treino: e.target.checked })}
                      className="w-4 h-4 rounded border-border"
                    />
                    <label htmlFor="treino" className="text-sm font-medium">
                      Treinou hoje?
                    </label>
                  </div>

                  {form.treino && (
                    <div>
                      <label className="block text-sm font-medium mb-1">Exercício</label>
                      <input
                        type="text"
                        value={form.exercicio}
                        onChange={(e) => setForm({ ...form, exercicio: e.target.value })}
                        placeholder="Ex: Peito e Tríceps"
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                      />
                    </div>
                  )}

                  {/* Observações */}
                  <div>
                    <label className="block text-sm font-medium mb-1">Observações</label>
                    <textarea
                      value={form.observacoes}
                      onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
                      rows={2}
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
                    />
                  </div>

                  {/* Botão Salvar */}
                  <button
                    onClick={salvarRegistro}
                    disabled={saving}
                    className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
                  >
                    {saving ? "Salvando..." : "Salvar Registro"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
