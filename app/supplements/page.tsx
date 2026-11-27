"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
  Pill,
  Plus,
  Trash2,
  Check,
  Clock,
  Sun,
  Moon,
  Dumbbell,
  AlertCircle,
  Edit2,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react"
import {
  type Supplement, type DailySupplementLog,
  getSupplements, getDailySupplementLog, saveDailySupplementLog,
  createSupplement, updateSupplement, deleteSupplement,
} from "@/lib/api-client"

const DEFAULT_SUPPLEMENTS: Omit<Supplement, "id">[] = [
  {
    nome: "Multivitamínico Growth",
    dosagem: "2",
    unidade: "cápsulas",
    categoria: "Multivitamínico",
    horario: "manha",
    beneficios: "Completo com 23 vitaminas e minerais, imunidade, energia, metabolismo, saúde geral",
    instrucoes: "Tomar 2 cápsulas ao dia com uma refeição",
  },
  {
    nome: "Whey Protein",
    dosagem: "30",
    unidade: "g",
    categoria: "Proteína",
    horario: "pos_treino",
    beneficios: "Recuperação muscular, síntese proteica, ganho de massa magra",
    instrucoes: "Misturar com 200-300ml de água ou leite",
  },
  {
    nome: "Creatina Monohidratada",
    dosagem: "5",
    unidade: "g",
    categoria: "Performance",
    horario: "qualquer",
    beneficios: "Força, potência, volume muscular, recuperação",
    instrucoes: "Tomar diariamente, não precisa de fase de carga",
  },
  {
    nome: "BCAA",
    dosagem: "5",
    unidade: "g",
    categoria: "Aminoácido",
    horario: "pre_treino",
    beneficios: "Reduz fadiga, preserva massa muscular, recuperação",
    instrucoes: "Pode ser tomado antes, durante ou após treino",
  },
  {
    nome: "Glutamina",
    dosagem: "5",
    unidade: "g",
    categoria: "Aminoácido",
    horario: "noite",
    beneficios: "Recuperação, imunidade, saúde intestinal",
    instrucoes: "Melhor absorção em jejum ou antes de dormir",
  },
  {
    nome: "Vitamina D3",
    dosagem: "2000",
    unidade: "UI",
    categoria: "Vitamina",
    horario: "manha",
    beneficios: "Saúde óssea, imunidade, humor, absorção de cálcio",
    instrucoes: "Tomar com refeição gordurosa para melhor absorção",
  },
  {
    nome: "Ômega 3",
    dosagem: "2",
    unidade: "g",
    categoria: "Ácido Graxo",
    horario: "manha",
    beneficios: "Saúde cardiovascular, anti-inflamatório, cérebro",
    instrucoes: "Tomar com refeição para evitar refluxo",
  },
  {
    nome: "Zinco",
    dosagem: "30",
    unidade: "mg",
    categoria: "Mineral",
    horario: "noite",
    beneficios: "Testosterona, imunidade, recuperação, sono",
    instrucoes: "Não tomar junto com cálcio ou ferro",
  },
  {
    nome: "Magnésio",
    dosagem: "400",
    unidade: "mg",
    categoria: "Mineral",
    horario: "noite",
    beneficios: "Relaxamento muscular, sono, recuperação, cãibras",
    instrucoes: "Tomar antes de dormir para melhor sono",
  },
  {
    nome: "Cafeína",
    dosagem: "200",
    unidade: "mg",
    categoria: "Estimulante",
    horario: "pre_treino",
    beneficios: "Energia, foco, performance, queima de gordura",
    instrucoes: "Não tomar após 16h para não afetar o sono",
  },
]

const HORARIO_LABELS: Record<string, { label: string; icon: typeof Sun }> = {
  manha: { label: "Manhã", icon: Sun },
  tarde: { label: "Tarde", icon: Clock },
  noite: { label: "Noite", icon: Moon },
  pre_treino: { label: "Pré-Treino", icon: Dumbbell },
  pos_treino: { label: "Pós-Treino", icon: Dumbbell },
  qualquer: { label: "Qualquer Horário", icon: Clock },
}

const CATEGORIAS = [
  "Todos",
  "Multivitamínico",
  "Proteína",
  "Aminoácido",
  "Performance",
  "Vitamina",
  "Mineral",
  "Ácido Graxo",
  "Estimulante",
  "Adaptógeno",
  "Sono",
]

export default function SupplementsPage() {
  const [supplements, setSupplements] = useState<Supplement[]>([])
  const [loading, setLoading] = useState(true)
  const [dailyLog, setDailyLog] = useState<DailySupplementLog | null>(null)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10))
  const [activeTab, setActiveTab] = useState<"diario" | "catalogo" | "meus">("diario")
  const [msg, setMsg] = useState("")
  const [saving, setSaving] = useState(false)

  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingSupplement, setEditingSupplement] = useState<Supplement | null>(null)
  const [selectedCategory, setSelectedCategory] = useState("Todos")
  const [searchTerm, setSearchTerm] = useState("")
  const [expandedSupplement, setExpandedSupplement] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    nome: "",
    dosagem: "",
    unidade: "mg",
    categoria: "Vitamina",
    horario: "manha",
    beneficios: "",
    instrucoes: "",
  })

  useEffect(() => {
    getSupplements()
      .then(data => { setSupplements(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!supplements.length) return
    getDailySupplementLog(selectedDate)
      .then(data => {
        if (data?.suplementos) {
          setDailyLog(data)
        } else {
          setDailyLog({
            data: selectedDate,
            suplementos: supplements.map((s) => ({
              supplement_id: s.id,
              nome: s.nome,
              dosagem: `${s.dosagem}${s.unidade}`,
              tomado: false,
            })),
            total_tomados: 0,
            total_pendentes: supplements.length,
          })
        }
      })
      .catch(() => {})
  }, [selectedDate, supplements])

  async function saveDailyLog(updatedLog: DailySupplementLog) {
    setSaving(true)
    try {
      const total_tomados = updatedLog.suplementos.filter((s) => s.tomado).length
      const finalLog: DailySupplementLog = {
        ...updatedLog,
        total_tomados,
        total_pendentes: updatedLog.suplementos.length - total_tomados,
      }
      await saveDailySupplementLog(selectedDate, finalLog)
      setMsg("Salvo!")
    } catch (err) {
      console.error(err)
      setMsg("Erro ao salvar")
    } finally {
      setSaving(false)
      setTimeout(() => setMsg(""), 2000)
    }
  }

  async function toggleSupplement(supplementId: string) {
    if (!dailyLog) return

    const now = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    const updatedSupplements = dailyLog.suplementos.map((s) =>
      s.supplement_id === supplementId ? { ...s, tomado: !s.tomado, horario_tomado: !s.tomado ? now : undefined } : s,
    )

    const updatedLog: DailySupplementLog = {
      ...dailyLog,
      suplementos: updatedSupplements,
    }

    await saveDailyLog(updatedLog)
  }

  async function addFromCatalog(supplement: Omit<Supplement, "id">) {
    setSaving(true)
    try {
      const newSupp = await createSupplement(supplement)
      setSupplements(prev => [...prev, newSupp].sort((a, b) => a.nome.localeCompare(b.nome)))
      setMsg("Suplemento adicionado!")
    } catch (err) {
      console.error(err)
      setMsg("Erro ao adicionar")
    } finally {
      setSaving(false)
      setTimeout(() => setMsg(""), 2000)
    }
  }

  async function addCustomSupplement() {
    if (!formData.nome.trim()) return

    setSaving(true)
    try {
      const supplementData: Omit<Supplement, "id"> = {
        nome: formData.nome.trim(), dosagem: formData.dosagem, unidade: formData.unidade,
        categoria: formData.categoria, horario: formData.horario,
        beneficios: formData.beneficios, instrucoes: formData.instrucoes,
      }

      if (editingSupplement) {
        const updated = await updateSupplement(editingSupplement.id, supplementData)
        setSupplements(prev => prev.map(s => s.id === editingSupplement.id ? updated : s))
      } else {
        const newSupp = await createSupplement(supplementData)
        setSupplements(prev => [...prev, newSupp].sort((a, b) => a.nome.localeCompare(b.nome)))
      }
      setMsg(editingSupplement ? "Suplemento atualizado!" : "Suplemento adicionado!")
      resetForm()
    } catch (err) {
      console.error(err)
      setMsg("Erro ao salvar")
    } finally {
      setSaving(false)
      setTimeout(() => setMsg(""), 2000)
    }
  }

  async function removeSupplement(id: string) {
    if (!confirm("Deseja remover este suplemento?")) return

    setSaving(true)
    try {
      await deleteSupplement(id)
      setSupplements(prev => prev.filter(s => s.id !== id))
      setMsg("Suplemento removido!")
    } catch (err) {
      console.error(err)
      setMsg("Erro ao remover")
    } finally {
      setSaving(false)
      setTimeout(() => setMsg(""), 2000)
    }
  }

  function resetForm() {
    setFormData({
      nome: "",
      dosagem: "",
      unidade: "mg",
      categoria: "Vitamina",
      horario: "manha",
      beneficios: "",
      instrucoes: "",
    })
    setEditingSupplement(null)
    setShowAddModal(false)
    setShowEditModal(false)
  }

  function startEdit(supplement: Supplement) {
    setEditingSupplement(supplement)
    setFormData({
      nome: supplement.nome,
      dosagem: supplement.dosagem,
      unidade: supplement.unidade,
      categoria: supplement.categoria,
      horario: supplement.horario,
      beneficios: supplement.beneficios,
      instrucoes: supplement.instrucoes || "",
    })
    setShowEditModal(true)
  }

  const filteredCatalog = DEFAULT_SUPPLEMENTS.filter((s) => {
    const matchesSearch = s.nome.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "Todos" || s.categoria === selectedCategory
    const notAdded = !supplements.some((existing) => existing.nome.toLowerCase() === s.nome.toLowerCase())
    return matchesSearch && matchesCategory && notAdded
  })

  const progress = dailyLog ? Math.round((dailyLog.total_tomados / (dailyLog.suplementos.length || 1)) * 100) : 0

  return (
    <main className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <Link href="/" className="text-muted-foreground hover:text-foreground text-sm mb-2 inline-block">
              ← Voltar para Home
            </Link>
            <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
              <div className="p-2 bg-rose-500/20 rounded-xl">
                <Pill className="w-6 h-6 text-rose-500" />
              </div>
              Suplementação
            </h1>
            <p className="text-muted-foreground">Controle de vitaminas e suplementos diários</p>
          </div>
          {activeTab === "diario" && (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent"
            />
          )}
        </div>

        {/* Mensagem de feedback */}
        {msg && (
          <div
            className={`mb-4 p-3 rounded-lg text-sm ${
              msg.includes("Erro") ? "bg-destructive/20 text-destructive" : "bg-green-500/20 text-green-500"
            }`}
          >
            {msg}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-border overflow-x-auto">
          <button
            onClick={() => setActiveTab("diario")}
            className={`px-4 py-2 font-medium transition-colors whitespace-nowrap ${
              activeTab === "diario"
                ? "border-b-2 border-rose-500 text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Diário
          </button>
          <button
            onClick={() => setActiveTab("meus")}
            className={`px-4 py-2 font-medium transition-colors whitespace-nowrap ${
              activeTab === "meus"
                ? "border-b-2 border-rose-500 text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Meus Suplementos ({supplements.length})
          </button>
          <button
            onClick={() => setActiveTab("catalogo")}
            className={`px-4 py-2 font-medium transition-colors whitespace-nowrap ${
              activeTab === "catalogo"
                ? "border-b-2 border-rose-500 text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Catálogo
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-500"></div>
          </div>
        ) : activeTab === "diario" ? (
          <>
            {/* Progresso do dia */}
            <div className="bg-card border border-border rounded-xl p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-muted-foreground text-sm">Progresso de Hoje</p>
                  <p className="text-3xl font-bold">
                    {dailyLog?.total_tomados || 0}/{dailyLog?.suplementos.length || 0}
                  </p>
                </div>
                <div
                  className={`text-4xl font-bold ${
                    progress === 100 ? "text-green-500" : progress > 50 ? "text-amber-500" : "text-rose-500"
                  }`}
                >
                  {progress}%
                </div>
              </div>
              <div className="w-full bg-muted rounded-full h-3">
                <div
                  className={`h-3 rounded-full transition-all duration-500 ${
                    progress === 100 ? "bg-green-500" : progress > 50 ? "bg-amber-500" : "bg-rose-500"
                  }`}
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {supplements.length === 0 ? (
              <div className="bg-card border border-border rounded-xl p-8 text-center">
                <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum suplemento cadastrado</h3>
                <p className="text-muted-foreground mb-4">Adicione suplementos do catálogo ou crie os seus próprios.</p>
                <button
                  onClick={() => setActiveTab("catalogo")}
                  className="px-4 py-2 bg-rose-500 text-white rounded-lg hover:bg-rose-600 transition-colors"
                >
                  Explorar Catálogo
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {Object.entries(HORARIO_LABELS).map(([key, { label, icon: Icon }]) => {
                  const supplementsForTime = dailyLog?.suplementos.filter((s) => {
                    const original = supplements.find((sup) => sup.id === s.supplement_id)
                    return original?.horario === key
                  })

                  if (!supplementsForTime?.length) return null

                  return (
                    <div key={key} className="bg-card border border-border rounded-xl overflow-hidden">
                      <div className="flex items-center gap-3 p-4 bg-muted/30">
                        <Icon className="w-5 h-5 text-rose-500" />
                        <h3 className="font-semibold">{label}</h3>
                        <span className="text-sm text-muted-foreground">
                          ({supplementsForTime.filter((s) => s.tomado).length}/{supplementsForTime.length})
                        </span>
                      </div>
                      <div className="divide-y divide-border">
                        {supplementsForTime.map((s) => {
                          const original = supplements.find((sup) => sup.id === s.supplement_id)
                          return (
                            <div
                              key={s.supplement_id}
                              className={`flex items-center justify-between p-4 transition-colors ${
                                s.tomado ? "bg-green-500/5" : ""
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <button
                                  onClick={() => toggleSupplement(s.supplement_id)}
                                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                                    s.tomado
                                      ? "bg-green-500 border-green-500"
                                      : "border-muted-foreground hover:border-rose-500"
                                  }`}
                                >
                                  {s.tomado && <Check className="w-4 h-4 text-white" />}
                                </button>
                                <div>
                                  <p className={`font-medium ${s.tomado ? "line-through text-muted-foreground" : ""}`}>
                                    {s.nome}
                                  </p>
                                  <p className="text-sm text-muted-foreground">{s.dosagem}</p>
                                </div>
                              </div>
                              {s.tomado && s.horario_tomado && (
                                <span className="text-xs text-green-500">✓ {s.horario_tomado}</span>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        ) : activeTab === "meus" ? (
          <>
            <div className="flex justify-end mb-4">
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-rose-500 text-white rounded-lg hover:bg-rose-600 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Adicionar Personalizado
              </button>
            </div>

            {supplements.length === 0 ? (
              <div className="bg-card border border-border rounded-xl p-8 text-center">
                <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum suplemento cadastrado</h3>
                <p className="text-muted-foreground">Adicione suplementos do catálogo ou crie os seus próprios.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {supplements.map((supp) => (
                  <div key={supp.id} className="bg-card border border-border rounded-xl p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-rose-500/20 rounded-lg">
                          <Pill className="w-4 h-4 text-rose-500" />
                        </div>
                        <div>
                          <p className="font-medium">{supp.nome}</p>
                          <p className="text-sm text-muted-foreground">
                            {supp.dosagem}
                            {supp.unidade} • {HORARIO_LABELS[supp.horario]?.label}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setExpandedSupplement(expandedSupplement === supp.id ? null : supp.id)}
                          className="p-2 hover:bg-muted rounded-lg transition-colors"
                        >
                          {expandedSupplement === supp.id ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() => startEdit(supp)}
                          className="p-2 hover:bg-muted rounded-lg transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => removeSupplement(supp.id)}
                          className="p-2 hover:bg-destructive/20 text-destructive rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {expandedSupplement === supp.id && (
                      <div className="mt-4 pt-4 border-t border-border">
                        <p className="text-sm text-muted-foreground mb-2">
                          <strong>Benefícios:</strong> {supp.beneficios}
                        </p>
                        {supp.instrucoes && (
                          <p className="text-sm text-muted-foreground">
                            <strong>Instruções:</strong> {supp.instrucoes}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            {/* Catálogo */}
            <div className="mb-4 flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Buscar suplemento..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1 px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent"
              />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent"
              >
                {CATEGORIAS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {filteredCatalog.length === 0 ? (
              <div className="bg-card border border-border rounded-xl p-8 text-center">
                <p className="text-muted-foreground">
                  {supplements.length === DEFAULT_SUPPLEMENTS.length
                    ? "Você já adicionou todos os suplementos do catálogo!"
                    : "Nenhum suplemento encontrado."}
                </p>
              </div>
            ) : (
              <div className="grid gap-3">
                {filteredCatalog.map((supp, index) => (
                  <div
                    key={index}
                    className="bg-card border border-border rounded-xl p-4 flex items-center justify-between"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium">{supp.nome}</p>
                        <span className="px-2 py-0.5 text-xs bg-muted rounded-full">{supp.categoria}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {supp.dosagem}
                        {supp.unidade} • {HORARIO_LABELS[supp.horario]?.label}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">{supp.beneficios}</p>
                    </div>
                    <button
                      onClick={() => addFromCatalog(supp)}
                      disabled={saving}
                      className="ml-4 px-3 py-1.5 bg-rose-500 text-white rounded-lg hover:bg-rose-600 transition-colors disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Modal Adicionar/Editar */}
        {(showAddModal || showEditModal) && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-card border border-border rounded-xl shadow-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold">{editingSupplement ? "Editar Suplemento" : "Novo Suplemento"}</h2>
                  <button onClick={resetForm} className="text-muted-foreground hover:text-foreground">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Nome</label>
                    <input
                      type="text"
                      value={formData.nome}
                      onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Dosagem</label>
                      <input
                        type="text"
                        value={formData.dosagem}
                        onChange={(e) => setFormData({ ...formData, dosagem: e.target.value })}
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Unidade</label>
                      <select
                        value={formData.unidade}
                        onChange={(e) => setFormData({ ...formData, unidade: e.target.value })}
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent"
                      >
                        <option value="mg">mg</option>
                        <option value="g">g</option>
                        <option value="UI">UI</option>
                        <option value="mcg">mcg</option>
                        <option value="ml">ml</option>
                        <option value="cápsulas">cápsulas</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Categoria</label>
                      <select
                        value={formData.categoria}
                        onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent"
                      >
                        {CATEGORIAS.filter((c) => c !== "Todos").map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Horário</label>
                      <select
                        value={formData.horario}
                        onChange={(e) => setFormData({ ...formData, horario: e.target.value })}
                        className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent"
                      >
                        {Object.entries(HORARIO_LABELS).map(([key, { label }]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Benefícios</label>
                    <textarea
                      value={formData.beneficios}
                      onChange={(e) => setFormData({ ...formData, beneficios: e.target.value })}
                      rows={2}
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Instruções (opcional)</label>
                    <textarea
                      value={formData.instrucoes}
                      onChange={(e) => setFormData({ ...formData, instrucoes: e.target.value })}
                      rows={2}
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-transparent resize-none"
                    />
                  </div>

                  <button
                    onClick={addCustomSupplement}
                    disabled={saving || !formData.nome.trim()}
                    className="w-full py-3 bg-rose-500 text-white rounded-lg font-semibold hover:bg-rose-600 transition-colors disabled:opacity-50"
                  >
                    {saving ? "Salvando..." : editingSupplement ? "Atualizar" : "Adicionar"}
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
