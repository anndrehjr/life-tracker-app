"use client"

import { useState } from "react"
import Link from "next/link"
import { Download, CheckCircle, Loader2, AlertCircle, Database } from "lucide-react"

const TABLES = [
  { id: "alimentos", label: "Alimentos", api: "/api/alimentos" },
  { id: "daily_logs", label: "Logs Diários (Fitness)", api: "/api/daily-logs" },
  { id: "daily_nutrition", label: "Nutrição Diária", api: "/api/daily-nutrition" },
  { id: "workout_templates", label: "Templates de Treino", api: "/api/workout-templates" },
  { id: "daily_workouts", label: "Treinos Diários", api: "/api/daily-workouts" },
  { id: "user_metabolism", label: "Metabolismo do Usuário", api: "/api/user-data/metabolism" },
  { id: "suplementos", label: "Catálogo de Suplementos", api: "/api/suplementos" },
]

type Status = "idle" | "loading" | "done" | "error"

interface TableResult {
  id: string
  label: string
  count: number
  status: "pending" | "loading" | "done" | "error"
  error?: string
}

export default function ExportPage() {
  const [status, setStatus] = useState<Status>("idle")
  const [results, setResults] = useState<TableResult[]>([])
  const [exportedData, setExportedData] = useState<Record<string, unknown[]> | null>(null)
  const [totalDocs, setTotalDocs] = useState(0)

  async function runExport() {
    setStatus("loading")
    setExportedData(null)
    const initial: TableResult[] = TABLES.map((t) => ({ ...t, count: 0, status: "pending" }))
    setResults(initial)

    const allData: Record<string, unknown[]> = {}
    let total = 0
    let hasError = false

    setResults((prev) => prev.map((r) => ({ ...r, status: "loading" })))

    // As 7 tabelas são independentes entre si — buscar em paralelo em vez de
    // uma de cada vez reduz o tempo total de ~7x a chamada mais lenta para
    // ~1x a mais lenta.
    await Promise.all(
      TABLES.map(async (tbl, i) => {
        try {
          const res = await fetch(tbl.api)
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          const data = await res.json()
          const arr = Array.isArray(data) ? data : data ? [data] : []
          allData[tbl.id] = arr
          total += arr.length
          setResults((prev) => prev.map((r, idx) => (idx === i ? { ...r, status: "done", count: arr.length } : r)))
        } catch (err) {
          hasError = true
          setResults((prev) =>
            prev.map((r, idx) =>
              idx === i ? { ...r, status: "error", error: err instanceof Error ? err.message : "Erro" } : r
            )
          )
        }
      })
    )

    setTotalDocs(total)
    setExportedData(allData)
    setStatus(hasError ? "error" : "done")

    fetch("/api/account/export-log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ total }),
    }).catch(() => {})
  }

  function downloadJSON() {
    if (!exportedData) return
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, "-")
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), source: "PostgreSQL", data: exportedData }, null, 2)],
      { type: "application/json" }
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `life-tracker-pg-backup-${timestamp}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <Link href="/" className="text-muted-foreground hover:text-foreground text-sm mb-4 inline-block">
            ← Voltar para Home
          </Link>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
            <div className="p-2 bg-blue-500/20 rounded-xl">
              <Database className="w-6 h-6 text-blue-500" />
            </div>
            Exportar Dados do PostgreSQL
          </h1>
          <p className="text-muted-foreground mt-1">Baixa todos os dados em um único arquivo JSON.</p>
        </div>

        <div className="bg-card border border-border rounded-xl overflow-hidden mb-6">
          <div className="p-4 bg-muted/30 border-b border-border">
            <p className="font-medium text-sm">Tabelas que serão exportadas</p>
          </div>
          <div className="divide-y divide-border">
            {(status === "idle"
              ? TABLES.map((t) => ({ ...t, count: 0, status: "pending" as const }))
              : results
            ).map((t) => (
              <div key={t.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="font-medium text-sm">{t.label}</p>
                  <p className="text-xs text-muted-foreground font-mono">{t.id}</p>
                </div>
                <div className="flex items-center gap-2">
                  {t.status === "pending" && <span className="text-xs text-muted-foreground">Aguardando</span>}
                  {t.status === "loading" && <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />}
                  {t.status === "done" && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{t.count} registros</span>
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                    </div>
                  )}
                  {t.status === "error" && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-destructive">{t.error}</span>
                      <AlertCircle className="w-4 h-4 text-destructive" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {status === "done" && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 mb-6">
            <p className="font-semibold text-emerald-500 mb-1">Exportação concluída!</p>
            <p className="text-sm text-muted-foreground">{totalDocs} registros exportados de {TABLES.length} tabelas.</p>
          </div>
        )}

        {status === "error" && exportedData && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 mb-6">
            <p className="font-semibold text-amber-500 mb-1">Exportação parcial</p>
            <p className="text-sm text-muted-foreground">Algumas tabelas falharam, mas os dados disponíveis foram coletados.</p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={runExport}
            disabled={status === "loading"}
            className="flex-1 py-3 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
          >
            {status === "loading" ? (
              <><Loader2 className="w-5 h-5 animate-spin" />Exportando...</>
            ) : (
              <><Database className="w-5 h-5" />{status === "idle" ? "Iniciar Exportação" : "Exportar Novamente"}</>
            )}
          </button>
          {exportedData && (
            <button
              onClick={downloadJSON}
              className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <Download className="w-5 h-5" />Baixar JSON
            </button>
          )}
        </div>
      </div>
    </main>
  )
}
