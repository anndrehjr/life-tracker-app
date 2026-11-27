import { AlertCircle, Check, ChevronDown, ChevronUp, History, PlayCircle, Trash2, TrendingUp } from "lucide-react"
import { getModality } from "@/lib/workout-modalities"
import { ModalityIcon } from "@/lib/workout-modalities/icons"
import { ModalityFieldsForm } from "./ModalityFieldsForm"
import type { DailyExercise, DailyWorkout, DailyWorkoutSession, WorkoutTemplate } from "./types"

interface TreinoDoDiaTabProps {
  activeSession: DailyWorkoutSession | null
  dailyWorkout: DailyWorkout | null
  templates: WorkoutTemplate[]
  expandedExercises: Set<string>
  toggleExerciseExpanded: (exerciseId: string) => void
  updateExerciseInSession: (exerciseId: string, field: keyof DailyExercise, value: number | boolean | string) => void
  markExerciseComplete: (exerciseId: string) => void
  updateSessionDadosModalidade: (key: string, value: string) => void
  removeWorkoutSession: (sessionId: string) => void
  onFinish: () => void
  onStartWorkout: () => void
  onGoToMeusTreinos: () => void
}

export function TreinoDoDiaTab({
  activeSession, dailyWorkout, templates, expandedExercises,
  toggleExerciseExpanded, updateExerciseInSession, markExerciseComplete, updateSessionDadosModalidade,
  removeWorkoutSession, onFinish, onStartWorkout, onGoToMeusTreinos,
}: TreinoDoDiaTabProps) {
  if (activeSession) {
    const modalidade = getModality(activeSession.modalidade)
    const dadosModalidade: Record<string, string> = Object.fromEntries(
      Object.entries(activeSession.dados_modalidade ?? {}).map(([k, v]) => [k, String(v)])
    )

    return (
      <div className="space-y-6">
        <div className="bg-card border border-cyan-500/30 rounded-xl p-4 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2">
                <span className="w-8 h-8 bg-cyan-500 text-white rounded-lg flex items-center justify-center font-bold">
                  {modalidade.temExercicios ? activeSession.template_letra : <ModalityIcon iconName={modalidade.iconName} className="w-4 h-4" />}
                </span>
                {activeSession.template_nome}
              </h2>
              <p className="text-sm text-muted-foreground">{modalidade.label} · Iniciado às {activeSession.horario_inicio}</p>
            </div>
            <button
              onClick={onFinish}
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              Finalizar
            </button>
          </div>

          {!modalidade.temExercicios && (
            <ModalityFieldsForm
              campos={modalidade.campos}
              values={dadosModalidade}
              onChange={updateSessionDadosModalidade}
            />
          )}

          {modalidade.temExercicios && (
          <div className="space-y-3">
            {activeSession.exercicios.map((ex, index) => (
              <div
                key={ex.template_exercise_id}
                className={`border rounded-lg overflow-hidden ${ex.concluido ? "border-green-500/30 bg-green-500/5" : "border-border"}`}
              >
                <div
                  className="p-4 flex items-center justify-between cursor-pointer"
                  onClick={() => toggleExerciseExpanded(ex.template_exercise_id)}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 bg-muted rounded-full flex items-center justify-center text-sm font-medium">
                      {index + 1}
                    </span>
                    <div>
                      <h4 className="font-medium">{ex.nome}</h4>
                      <p className="text-sm text-muted-foreground">{ex.equipamento}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {ex.concluido && <Check className="w-5 h-5 text-green-500" />}
                    <div className="text-right">
                      <p className="font-bold text-cyan-500">{ex.peso_usado}kg</p>
                      <p className="text-xs text-muted-foreground">
                        {ex.series_realizadas}/{ex.series_planejadas} x {ex.repeticoes_planejadas}
                      </p>
                    </div>
                    {expandedExercises.has(ex.template_exercise_id) ? (
                      <ChevronUp className="w-5 h-5 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                </div>

                {expandedExercises.has(ex.template_exercise_id) && (
                  <div className="p-4 pt-0 border-t border-border mt-2 space-y-4">
                    {ex.peso_anterior !== undefined && (
                      <div className="flex items-center gap-2 text-sm">
                        <History className="w-4 h-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Último peso:</span>
                        <span className="font-medium">{ex.peso_anterior}kg</span>
                        {ex.peso_usado > ex.peso_anterior && (
                          <span className="text-green-500 flex items-center gap-1">
                            <TrendingUp className="w-3 h-3" />+{ex.peso_usado - ex.peso_anterior}kg
                          </span>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div>
                        <label className="text-xs text-muted-foreground block mb-1">Peso (kg)</label>
                        <input
                          type="number"
                          value={ex.peso_usado}
                          onChange={(e) => updateExerciseInSession(ex.template_exercise_id, "peso_usado", Number(e.target.value))}
                          className="w-full px-3 py-2 bg-background border border-border rounded-lg text-center font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground block mb-1">Séries</label>
                        <input
                          type="number"
                          value={ex.series_realizadas}
                          onChange={(e) => updateExerciseInSession(ex.template_exercise_id, "series_realizadas", Number(e.target.value))}
                          className="w-full px-3 py-2 bg-background border border-border rounded-lg text-center"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground block mb-1">Repetições</label>
                        <input
                          type="number"
                          value={ex.repeticoes_realizadas}
                          onChange={(e) => updateExerciseInSession(ex.template_exercise_id, "repeticoes_realizadas", Number(e.target.value))}
                          className="w-full px-3 py-2 bg-background border border-border rounded-lg text-center"
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          onClick={() => markExerciseComplete(ex.template_exercise_id)}
                          disabled={ex.concluido}
                          className={`w-full px-3 py-2 rounded-lg flex items-center justify-center gap-2 ${
                            ex.concluido ? "bg-green-500/20 text-green-500 cursor-default" : "bg-cyan-500 text-white hover:bg-cyan-600"
                          }`}
                        >
                          <Check className="w-4 h-4" />
                          {ex.concluido ? "Feito" : "Concluir"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-muted-foreground text-sm">Treinos Hoje</p>
          <p className="text-2xl font-bold text-cyan-500">{dailyWorkout?.treinos?.length || 0}</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-muted-foreground text-sm">Calorias Gastas</p>
          <p className="text-2xl font-bold text-orange-500">{dailyWorkout?.total_calorias || 0} kcal</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-muted-foreground text-sm">Tempo Total</p>
          <p className="text-2xl font-bold text-emerald-500">{dailyWorkout?.total_duracao || 0} min</p>
        </div>
      </div>

      {templates.length > 0 ? (
        <button
          onClick={onStartWorkout}
          className="w-full p-6 border-2 border-dashed border-cyan-500/30 rounded-xl hover:border-cyan-500/50 hover:bg-cyan-500/5 transition-colors"
        >
          <div className="flex flex-col items-center gap-3">
            <div className="w-16 h-16 bg-cyan-500/20 rounded-full flex items-center justify-center">
              <PlayCircle className="w-8 h-8 text-cyan-500" />
            </div>
            <div>
              <p className="font-semibold text-lg">Iniciar Treino</p>
              <p className="text-sm text-muted-foreground">Escolha um dos seus treinos configurados</p>
            </div>
          </div>
        </button>
      ) : (
        <div className="p-6 border border-amber-500/30 bg-amber-500/5 rounded-xl">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-amber-500">Nenhum treino configurado</p>
              <p className="text-sm text-muted-foreground mt-1">
                Configure seus treinos na aba &quot;Meus Treinos (ABC)&quot; primeiro.
              </p>
              <button
                onClick={onGoToMeusTreinos}
                className="mt-3 px-4 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 text-sm"
              >
                Configurar Treinos
              </button>
            </div>
          </div>
        </div>
      )}

      {dailyWorkout && dailyWorkout.treinos.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-semibold text-lg">Treinos Realizados Hoje</h3>
          {dailyWorkout.treinos.map((session) => (
            <div key={session.id} className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 bg-cyan-500 text-white rounded-lg flex items-center justify-center font-bold text-lg">
                    {session.template_letra}
                  </span>
                  <div>
                    <h4 className="font-semibold">{session.template_nome}</h4>
                    <p className="text-sm text-muted-foreground">
                      {session.horario_inicio} - {session.horario_fim} | {session.exercicios.length} exercícios
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-bold text-orange-500">{session.calorias_gastas} kcal</p>
                    <p className="text-sm text-muted-foreground">{session.duracao} min</p>
                  </div>
                  <button
                    onClick={() => removeWorkoutSession(session.id)}
                    className="p-2 text-destructive hover:bg-destructive/10 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-3 pt-3 border-t border-border">
                {session.exercicios.map((ex) => (
                  <div key={ex.template_exercise_id} className="text-sm">
                    <p className="font-medium truncate">{ex.nome}</p>
                    <p className="text-muted-foreground">{ex.peso_usado}kg - {ex.series_realizadas}x{ex.repeticoes_realizadas}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
