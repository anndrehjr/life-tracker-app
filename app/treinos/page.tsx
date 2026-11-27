"use client"

import { diaMes } from '@/lib/utils'
import { useState, useEffect, useMemo, useCallback } from "react"
import Link from "next/link"
import { Dumbbell, Flame, PlayCircle, Settings, TrendingUp } from "lucide-react"
import {
  getWorkoutTemplates, createWorkoutTemplate, updateWorkoutTemplate, deleteWorkoutTemplate,
  getDailyWorkout, saveDailyWorkout, getDailyWorkouts,
  getMetabolism, saveMetabolism as apiSaveMetabolism,
} from "@/lib/api-client"
import { calculateTDEE, calculateTMB, type ActivityLevel, type Sexo } from "@/lib/metabolism"
import { getModality } from "@/lib/workout-modalities"
import type {
  DailyExercise, DailyWorkout, DailyWorkoutSession, ExerciseProgression,
  TemplateExercise, UserMetabolismData, WorkoutTemplate,
} from "./components/types"
import { TreinoDoDiaTab } from "./components/TreinoDoDiaTab"
import { MeusTreinosTab } from "./components/MeusTreinosTab"
import { ProgressaoTab } from "./components/ProgressaoTab"
import { MetabolismoTab } from "./components/MetabolismoTab"
import { TemplateModal, type TemplateFormState } from "./components/TemplateModal"
import { ExerciseModal, type ExerciseFormState } from "./components/ExerciseModal"
import { StartWorkoutModal } from "./components/StartWorkoutModal"
import { FinishWorkoutModal } from "./components/FinishWorkoutModal"

export default function TreinosPage() {
  const [activeTab, setActiveTab] = useState<"treino-dia" | "meus-treinos" | "progressao" | "metabolismo">("treino-dia")
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10))
  const [msg, setMsg] = useState("")
  const [saving, setSaving] = useState(false)

  const [templates, setTemplates] = useState<WorkoutTemplate[]>([])
  const [showTemplateModal, setShowTemplateModal] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<WorkoutTemplate | null>(null)
  const [templateForm, setTemplateForm] = useState<TemplateFormState>({
    letra: "A", nome: "", descricao: "", modalidade: "musculacao", dados_modalidade: {}, duracao_estimada: 60, intensidade_padrao: "normal",
  })

  const [showExerciseModal, setShowExerciseModal] = useState(false)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)
  const [exerciseForm, setExerciseForm] = useState<ExerciseFormState>({
    nome: "", equipamento: "", series: 3, repeticoes: 12, peso_padrao: 0, unidade_peso: "cada_lado", observacoes: "",
  })
  const [editingExercise, setEditingExercise] = useState<TemplateExercise | null>(null)

  const [dailyWorkout, setDailyWorkout] = useState<DailyWorkout | null>(null)
  const [showStartWorkoutModal, setShowStartWorkoutModal] = useState(false)
  const [activeSession, setActiveSession] = useState<DailyWorkoutSession | null>(null)
  const [expandedExercises, setExpandedExercises] = useState<Set<string>>(new Set())

  const [progressionData, setProgressionData] = useState<ExerciseProgression[]>([])
  const [selectedExerciseForChart, setSelectedExerciseForChart] = useState<string>("")
  const [progressionPeriod, setProgressionPeriod] = useState<"30" | "90" | "180" | "365">("90")

  const [workoutHistory, setWorkoutHistory] = useState<DailyWorkout[]>([])

  const [metabolismData, setMetabolismData] = useState<UserMetabolismData | null>(null)
  const [metabolismForm, setMetabolismForm] = useState({
    peso: 0, altura: 0, idade: 0, sexo: "masculino" as Sexo, nivel_atividade: "moderado" as ActivityLevel,
  })
  const [showMetabolismForm, setShowMetabolismForm] = useState(false)
  const [savingMetabolism, setSavingMetabolism] = useState(false)

  const [showFinishModal, setShowFinishModal] = useState(false)
  const [finishDuration, setFinishDuration] = useState("")
  const [finishIntensity, setFinishIntensity] = useState("normal")

  // =============================================
  // CARREGAR DADOS
  // =============================================

  useEffect(() => {
    getWorkoutTemplates()
      .then((data) => setTemplates(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    getDailyWorkout(selectedDate)
      .then((data) => setDailyWorkout(data?.treinos ? data : { data: selectedDate, treinos: [], total_calorias: 0, total_duracao: 0 }))
      .catch(() => {})
  }, [selectedDate])

  const processProgressionData = useCallback((history: DailyWorkout[]) => {
    const exerciseMap = new Map<string, ExerciseProgression>()

    history.forEach((day) => {
      day.treinos.forEach((session) => {
        session.exercicios.forEach((ex) => {
          const key = `${ex.nome}-${ex.equipamento}`
          if (!exerciseMap.has(key)) {
            exerciseMap.set(key, { exercicio_id: key, nome: ex.nome, equipamento: ex.equipamento, historico: [] })
          }
          exerciseMap.get(key)!.historico.push({
            data: day.data,
            peso: ex.peso_usado,
            series: ex.series_realizadas,
            repeticoes: ex.repeticoes_realizadas,
            volume_total: ex.peso_usado * ex.series_realizadas * ex.repeticoes_realizadas,
          })
        })
      })
    })

    exerciseMap.forEach((value) => value.historico.sort((a, b) => a.data.localeCompare(b.data)))

    const progressions = Array.from(exerciseMap.values())
    setProgressionData(progressions)
    if (progressions.length > 0) {
      setSelectedExerciseForChart((prev) => prev || progressions[0].exercicio_id)
    }
  }, [])

  useEffect(() => {
    getDailyWorkouts()
      .then((history) => { const h = Array.isArray(history) ? history : []; setWorkoutHistory(h); processProgressionData(h) })
      .catch(() => {})
  }, [processProgressionData])

  useEffect(() => {
    getMetabolism()
      .then((data) => {
        if (data) {
          setMetabolismData(data)
          setMetabolismForm({ peso: data.peso, altura: data.altura, idade: data.idade, sexo: data.sexo, nivel_atividade: data.nivel_atividade })
        }
      })
      .catch(() => {})
  }, [])

  function flashMsg(text: string) {
    setMsg(text)
    setTimeout(() => setMsg(""), 3000)
  }

  // =============================================
  // METABOLISMO
  // =============================================

  async function handleSaveMetabolism() {
    if (metabolismForm.peso <= 0 || metabolismForm.altura <= 0 || metabolismForm.idade <= 0) {
      flashMsg("Preencha todos os campos corretamente")
      return
    }
    setSavingMetabolism(true)
    try {
      const tmb = calculateTMB(metabolismForm.peso, metabolismForm.altura, metabolismForm.idade, metabolismForm.sexo)
      const tdee = calculateTDEE(tmb, metabolismForm.nivel_atividade)
      const saved = await apiSaveMetabolism({ peso: metabolismForm.peso, altura: metabolismForm.altura, idade: metabolismForm.idade, sexo: metabolismForm.sexo, nivel_atividade: metabolismForm.nivel_atividade, tmb, tdee })
      setMetabolismData(saved)
      flashMsg("Dados salvos e sincronizados com Fitness!")
      setShowMetabolismForm(false)
    } catch (err) {
      console.error("Erro ao salvar metabolismo:", err)
      flashMsg("Erro ao salvar dados")
    } finally {
      setSavingMetabolism(false)
    }
  }

  // =============================================
  // TEMPLATES
  // =============================================

  async function saveTemplate() {
    if (!templateForm.nome.trim()) { flashMsg("Informe o nome do treino"); return }
    setSaving(true)
    try {
      const body = {
        letra: templateForm.letra,
        nome: templateForm.nome.trim(),
        descricao: templateForm.descricao.trim(),
        modalidade: templateForm.modalidade,
        dados_modalidade: Object.keys(templateForm.dados_modalidade).length ? templateForm.dados_modalidade : null,
        exercicios: editingTemplate?.exercicios || [],
        duracao_estimada: templateForm.duracao_estimada,
        intensidade_padrao: templateForm.intensidade_padrao,
      }
      if (editingTemplate) {
        const updated = await updateWorkoutTemplate(editingTemplate.id, body)
        setTemplates((prev) => prev.map((t) => (t.id === editingTemplate.id ? updated : t)).sort((a, b) => (a.letra ?? "").localeCompare(b.letra ?? "")))
      } else {
        const created = await createWorkoutTemplate(body)
        setTemplates((prev) => [...prev, created].sort((a, b) => (a.letra ?? "").localeCompare(b.letra ?? "")))
      }
      flashMsg(editingTemplate ? "Template atualizado!" : "Template criado!")
      resetTemplateForm()
    } catch (err) {
      console.error("Erro ao salvar template:", err)
      flashMsg("Erro ao salvar template")
    } finally {
      setSaving(false)
    }
  }

  async function deleteTemplate(templateId: string) {
    if (!confirm("Deseja excluir este template de treino?")) return
    setSaving(true)
    try {
      await deleteWorkoutTemplate(templateId)
      setTemplates((prev) => prev.filter((t) => t.id !== templateId))
      flashMsg("Template excluído!")
    } catch (err) {
      console.error("Erro ao excluir:", err)
      flashMsg("Erro ao excluir template")
    } finally {
      setSaving(false)
    }
  }

  function startEditTemplate(template: WorkoutTemplate) {
    setEditingTemplate(template)
    const dadosModalidadeStr = Object.fromEntries(
      Object.entries(template.dados_modalidade ?? {}).map(([k, v]) => [k, String(v)])
    )
    setTemplateForm({
      letra: template.letra ?? "A", nome: template.nome, descricao: template.descricao || "",
      modalidade: template.modalidade as TemplateFormState["modalidade"], dados_modalidade: dadosModalidadeStr,
      duracao_estimada: template.duracao_estimada, intensidade_padrao: template.intensidade_padrao,
    })
    setShowTemplateModal(true)
  }

  function resetTemplateForm() {
    setShowTemplateModal(false)
    setEditingTemplate(null)
    setTemplateForm({ letra: "A", nome: "", descricao: "", modalidade: "musculacao", dados_modalidade: {}, duracao_estimada: 60, intensidade_padrao: "normal" })
  }

  // =============================================
  // EXERCÍCIOS DO TEMPLATE
  // =============================================

  async function saveExerciseToTemplate() {
    if (!selectedTemplateId || !exerciseForm.nome.trim() || !exerciseForm.equipamento.trim()) {
      flashMsg("Preencha nome e equipamento do exercício")
      return
    }
    setSaving(true)
    try {
      const template = templates.find((t) => t.id === selectedTemplateId)
      if (!template) return

      let updatedExercises: TemplateExercise[]
      if (editingExercise) {
        updatedExercises = template.exercicios.map((ex) =>
          ex.id === editingExercise.id
            ? { ...ex, nome: exerciseForm.nome.trim(), equipamento: exerciseForm.equipamento.trim(), series: exerciseForm.series, repeticoes: exerciseForm.repeticoes, peso_padrao: exerciseForm.peso_padrao, unidade_peso: exerciseForm.unidade_peso, observacoes: exerciseForm.observacoes.trim() || "" }
            : ex
        )
      } else {
        const newExercise: TemplateExercise = {
          id: `ex_${Date.now()}`,
          nome: exerciseForm.nome.trim(),
          equipamento: exerciseForm.equipamento.trim(),
          series: exerciseForm.series,
          repeticoes: exerciseForm.repeticoes,
          peso_padrao: exerciseForm.peso_padrao,
          unidade_peso: exerciseForm.unidade_peso,
          observacoes: exerciseForm.observacoes.trim() || "",
          ordem: template.exercicios.length + 1,
        }
        updatedExercises = [...template.exercicios, newExercise]
      }

      const updated = await updateWorkoutTemplate(selectedTemplateId, { ...template, exercicios: updatedExercises })
      setTemplates((prev) => prev.map((t) => (t.id === selectedTemplateId ? updated : t)))
      flashMsg(editingExercise ? "Exercício atualizado!" : "Exercício adicionado!")
      resetExerciseForm()
    } catch (err) {
      console.error("Erro ao salvar exercício:", err)
      flashMsg("Erro ao salvar exercício")
    } finally {
      setSaving(false)
    }
  }

  async function removeExerciseFromTemplate(templateId: string, exerciseId: string) {
    if (!confirm("Remover este exercício do template?")) return
    setSaving(true)
    try {
      const template = templates.find((t) => t.id === templateId)
      if (!template) return
      const updatedExercises = template.exercicios.filter((ex) => ex.id !== exerciseId).map((ex, index) => ({ ...ex, ordem: index + 1 }))
      const updated = await updateWorkoutTemplate(templateId, { ...template, exercicios: updatedExercises })
      setTemplates((prev) => prev.map((t) => (t.id === templateId ? updated : t)))
      flashMsg("Exercício removido!")
    } catch (err) {
      console.error("Erro ao remover:", err)
      flashMsg("Erro ao remover exercício")
    } finally {
      setSaving(false)
    }
  }

  function startEditExercise(templateId: string, exercise: TemplateExercise) {
    setSelectedTemplateId(templateId)
    setEditingExercise(exercise)
    setExerciseForm({
      nome: exercise.nome, equipamento: exercise.equipamento, series: exercise.series, repeticoes: exercise.repeticoes,
      peso_padrao: exercise.peso_padrao, unidade_peso: exercise.unidade_peso as ExerciseFormState["unidade_peso"], observacoes: exercise.observacoes || "",
    })
    setShowExerciseModal(true)
  }

  function resetExerciseForm() {
    setShowExerciseModal(false)
    setSelectedTemplateId(null)
    setEditingExercise(null)
    setExerciseForm({ nome: "", equipamento: "", series: 3, repeticoes: 12, peso_padrao: 0, unidade_peso: "cada_lado", observacoes: "" })
  }

  // =============================================
  // TREINO DO DIA
  // =============================================

  function calculateCalories(duracao: number, intensidadeId: string, modalidadeId: string, dadosModalidade?: Record<string, unknown> | null): number {
    return getModality(modalidadeId).calcularCalorias({
      duracaoMin: duracao,
      pesoUsuarioKg: metabolismData?.peso ?? 70,
      intensidade: intensidadeId,
      dadosModalidade: dadosModalidade ?? undefined,
    })
  }

  function startWorkoutFromTemplate(template: WorkoutTemplate) {
    const exercisesWithHistory: DailyExercise[] = template.exercicios.map((ex) => {
      let pesoAnterior: number | undefined
      for (const day of workoutHistory) {
        for (const session of day.treinos) {
          const found = session.exercicios.find((e) => e.nome === ex.nome && e.equipamento === ex.equipamento)
          if (found) { pesoAnterior = found.peso_usado; break }
        }
        if (pesoAnterior !== undefined) break
      }
      return {
        template_exercise_id: ex.id, nome: ex.nome, equipamento: ex.equipamento,
        series_realizadas: 0, series_planejadas: ex.series,
        repeticoes_realizadas: ex.repeticoes, repeticoes_planejadas: ex.repeticoes,
        peso_usado: pesoAnterior ?? ex.peso_padrao, peso_anterior: pesoAnterior ?? 0,
        unidade_peso: ex.unidade_peso, concluido: false, observacoes: "",
      }
    })

    setActiveSession({
      id: `session_${Date.now()}`, template_id: template.id, template_letra: template.letra ?? "", template_nome: template.nome,
      modalidade: template.modalidade, dados_modalidade: template.dados_modalidade ?? null,
      exercicios: exercisesWithHistory, duracao: 0, intensidade: template.intensidade_padrao, calorias_gastas: 0,
      horario_inicio: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    })
    setShowStartWorkoutModal(false)
  }

  function toggleExerciseExpanded(exerciseId: string) {
    setExpandedExercises((prev) => {
      const next = new Set(prev)
      if (next.has(exerciseId)) next.delete(exerciseId)
      else next.add(exerciseId)
      return next
    })
  }

  function updateExerciseInSession(exerciseId: string, field: keyof DailyExercise, value: number | boolean | string) {
    if (!activeSession) return
    setActiveSession({
      ...activeSession,
      exercicios: activeSession.exercicios.map((ex) => (ex.template_exercise_id === exerciseId ? { ...ex, [field]: value } : ex)),
    })
  }

  function markExerciseComplete(exerciseId: string) {
    if (!activeSession) return
    setActiveSession({
      ...activeSession,
      exercicios: activeSession.exercicios.map((ex) =>
        ex.template_exercise_id === exerciseId ? { ...ex, concluido: true, series_realizadas: ex.series_planejadas } : ex
      ),
    })
  }

  function updateSessionDadosModalidade(key: string, value: string) {
    if (!activeSession) return
    setActiveSession({
      ...activeSession,
      dados_modalidade: { ...(activeSession.dados_modalidade ?? {}), [key]: value },
    })
  }

  async function finishWorkoutSession(duracaoMinutos: number, intensidade: string) {
    if (!activeSession || !dailyWorkout) return
    setSaving(true)
    try {
      const calorias = calculateCalories(duracaoMinutos, intensidade, activeSession.modalidade, activeSession.dados_modalidade)
      const finishedSession: DailyWorkoutSession = {
        ...activeSession, duracao: duracaoMinutos, intensidade, calorias_gastas: calorias,
        horario_fim: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      }
      const updatedWorkout: DailyWorkout = {
        ...dailyWorkout, treinos: [...dailyWorkout.treinos, finishedSession],
        total_calorias: dailyWorkout.total_calorias + calorias, total_duracao: dailyWorkout.total_duracao + duracaoMinutos,
      }
      const saved = await saveDailyWorkout(selectedDate, updatedWorkout)
      if (saved) setDailyWorkout(saved)
      flashMsg("Treino finalizado e salvo!")
      setActiveSession(null)
    } catch (err) {
      console.error("Erro ao finalizar treino:", err)
      flashMsg("Erro ao salvar treino")
    } finally {
      setSaving(false)
    }
  }

  async function removeWorkoutSession(sessionId: string) {
    if (!dailyWorkout || !confirm("Remover este treino?")) return
    setSaving(true)
    try {
      const sessionToRemove = dailyWorkout.treinos.find((t) => t.id === sessionId)
      if (!sessionToRemove) return
      const updatedWorkout: DailyWorkout = {
        ...dailyWorkout, treinos: dailyWorkout.treinos.filter((t) => t.id !== sessionId),
        total_calorias: dailyWorkout.total_calorias - sessionToRemove.calorias_gastas, total_duracao: dailyWorkout.total_duracao - sessionToRemove.duracao,
      }
      const saved = await saveDailyWorkout(selectedDate, updatedWorkout)
      if (saved) setDailyWorkout(saved)
      flashMsg("Treino removido!")
    } catch (err) {
      console.error("Erro ao remover:", err)
      flashMsg("Erro ao remover treino")
    } finally {
      setSaving(false)
    }
  }

  // =============================================
  // DADOS PARA GRÁFICOS
  // =============================================

  const selectedProgressionData = useMemo(() => {
    const exercise = progressionData.find((p) => p.exercicio_id === selectedExerciseForChart)
    if (!exercise) return []
    const daysAgo = parseInt(progressionPeriod)
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - daysAgo)
    const cutoffStr = cutoffDate.toISOString().slice(0, 10)
    return exercise.historico.filter((h) => h.data >= cutoffStr).map((h) => ({ data: diaMes(h.data), peso: h.peso, volume: h.volume_total }))
  }, [progressionData, selectedExerciseForChart, progressionPeriod])

  const progressionStats = useMemo(() => {
    const exercise = progressionData.find((p) => p.exercicio_id === selectedExerciseForChart)
    if (!exercise || exercise.historico.length < 2) return null
    const historico = exercise.historico
    const primeiro = historico[0]
    const ultimo = historico[historico.length - 1]
    const diferencaPeso = ultimo.peso - primeiro.peso
    const percentualPeso = primeiro.peso > 0 ? ((diferencaPeso / primeiro.peso) * 100).toFixed(1) : "0"
    return { pesoInicial: primeiro.peso, pesoAtual: ultimo.peso, diferencaPeso, percentualPeso, totalRegistros: historico.length }
  }, [progressionData, selectedExerciseForChart])

  // =============================================
  // RENDER
  // =============================================

  if (loading) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500"></div>
      </main>
    )
  }

  const TABS = [
    { id: "treino-dia" as const, label: "Treino do Dia", icon: PlayCircle },
    { id: "meus-treinos" as const, label: "Meus Treinos (ABC)", icon: Settings },
    { id: "progressao" as const, label: "Progressão de Carga", icon: TrendingUp },
    { id: "metabolismo" as const, label: "Metabolismo Basal", icon: Flame },
  ]

  return (
    <main className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <Link href="/" className="text-muted-foreground hover:text-foreground text-sm mb-2 inline-block">
              ← Voltar para Home
            </Link>
            <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
              <Dumbbell className="w-8 h-8 text-cyan-500" />
              Treinos
            </h1>
            <p className="text-muted-foreground">Configure seus treinos ABC e acompanhe sua progressão</p>
          </div>
          {activeTab === "treino-dia" && (
            <div className="flex items-center gap-3">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              />
            </div>
          )}
        </div>

        {msg && (
          <div
            className={`mb-4 p-3 rounded-lg text-sm ${
              /sucesso|salvo|criado|atualizado|removido|adicionado|finalizado|excluído/.test(msg)
                ? "bg-green-500/20 text-green-500"
                : "bg-destructive/20 text-destructive"
            }`}
          >
            {msg}
          </div>
        )}

        <div className="flex gap-2 mb-6 border-b border-border overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeTab === tab.id ? "border-b-2 border-cyan-500 text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "treino-dia" && (
          <TreinoDoDiaTab
            activeSession={activeSession}
            dailyWorkout={dailyWorkout}
            templates={templates}
            expandedExercises={expandedExercises}
            toggleExerciseExpanded={toggleExerciseExpanded}
            updateExerciseInSession={updateExerciseInSession}
            markExerciseComplete={markExerciseComplete}
            updateSessionDadosModalidade={updateSessionDadosModalidade}
            removeWorkoutSession={removeWorkoutSession}
            onFinish={() => { setFinishIntensity(activeSession?.intensidade || getModality(activeSession?.modalidade ?? "musculacao").intensidades[0].value); setShowFinishModal(true) }}
            onStartWorkout={() => setShowStartWorkoutModal(true)}
            onGoToMeusTreinos={() => setActiveTab("meus-treinos")}
          />
        )}

        {activeTab === "meus-treinos" && (
          <MeusTreinosTab
            templates={templates}
            onNewTemplate={() => setShowTemplateModal(true)}
            onEditTemplate={startEditTemplate}
            onDeleteTemplate={deleteTemplate}
            onAddExercise={(templateId) => { setSelectedTemplateId(templateId); setShowExerciseModal(true) }}
            onEditExercise={startEditExercise}
            onRemoveExercise={removeExerciseFromTemplate}
          />
        )}

        {activeTab === "progressao" && (
          <ProgressaoTab
            progressionData={progressionData}
            selectedExerciseForChart={selectedExerciseForChart}
            setSelectedExerciseForChart={setSelectedExerciseForChart}
            progressionPeriod={progressionPeriod}
            setProgressionPeriod={setProgressionPeriod}
            selectedProgressionData={selectedProgressionData}
            progressionStats={progressionStats}
          />
        )}

        {activeTab === "metabolismo" && (
          <MetabolismoTab
            metabolismData={metabolismData}
            showMetabolismForm={showMetabolismForm}
            setShowMetabolismForm={setShowMetabolismForm}
            metabolismForm={metabolismForm}
            setMetabolismForm={setMetabolismForm}
            savingMetabolism={savingMetabolism}
            onSave={handleSaveMetabolism}
          />
        )}

        {showTemplateModal && (
          <TemplateModal
            isEditing={!!editingTemplate}
            form={templateForm}
            setForm={setTemplateForm}
            saving={saving}
            onSave={saveTemplate}
            onClose={resetTemplateForm}
          />
        )}

        {showExerciseModal && (
          <ExerciseModal
            isEditing={!!editingExercise}
            form={exerciseForm}
            setForm={setExerciseForm}
            saving={saving}
            onSave={saveExerciseToTemplate}
            onClose={resetExerciseForm}
          />
        )}

        {showStartWorkoutModal && (
          <StartWorkoutModal
            templates={templates}
            onSelect={startWorkoutFromTemplate}
            onClose={() => setShowStartWorkoutModal(false)}
          />
        )}

        {showFinishModal && activeSession && (
          <FinishWorkoutModal
            duration={finishDuration}
            setDuration={setFinishDuration}
            intensity={finishIntensity}
            setIntensity={setFinishIntensity}
            modalidade={activeSession.modalidade}
            estimatedCalories={finishDuration ? calculateCalories(Number(finishDuration), finishIntensity, activeSession.modalidade, activeSession.dados_modalidade) : 0}
            saving={saving}
            onClose={() => setShowFinishModal(false)}
            onConfirm={() => {
              if (finishDuration) {
                finishWorkoutSession(Number(finishDuration), finishIntensity)
                setShowFinishModal(false)
                setFinishDuration("")
              }
            }}
          />
        )}
      </div>
    </main>
  )
}
