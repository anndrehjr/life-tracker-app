import { Clock, Dumbbell, Edit3, Plus, Trash2 } from "lucide-react"
import { getModality } from "@/lib/workout-modalities"
import { ModalityIcon } from "@/lib/workout-modalities/icons"
import type { TemplateExercise, WorkoutTemplate } from "./types"

interface MeusTreinosTabProps {
  templates: WorkoutTemplate[]
  onNewTemplate: () => void
  onEditTemplate: (template: WorkoutTemplate) => void
  onDeleteTemplate: (templateId: string) => void
  onAddExercise: (templateId: string) => void
  onEditExercise: (templateId: string, exercise: TemplateExercise) => void
  onRemoveExercise: (templateId: string, exerciseId: string) => void
}

export function MeusTreinosTab({
  templates, onNewTemplate, onEditTemplate, onDeleteTemplate,
  onAddExercise, onEditExercise, onRemoveExercise,
}: MeusTreinosTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          onClick={onNewTemplate}
          className="px-4 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Novo Treino
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="p-8 border border-dashed border-border rounded-xl text-center">
          <Dumbbell className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Nenhum treino configurado ainda.</p>
          <p className="text-sm text-muted-foreground mt-1">Crie treinos de qualquer modalidade — musculação, corrida, yoga e mais.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {templates.map((template) => {
            const modalidade = getModality(template.modalidade)

            return (
              <div key={template.id} className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="p-4 md:p-6 bg-linear-to-r from-cyan-500/10 to-transparent">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <span className="w-12 h-12 bg-cyan-500 text-white rounded-xl flex items-center justify-center font-bold text-xl">
                        {modalidade.temExercicios ? template.letra : <ModalityIcon iconName={modalidade.iconName} className="w-5 h-5" />}
                      </span>
                      <div>
                        <h3 className="text-xl font-bold">{template.nome}</h3>
                        <p className="text-xs text-cyan-500 font-medium">{modalidade.label}</p>
                        {template.descricao && <p className="text-sm text-muted-foreground">{template.descricao}</p>}
                        <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            ~{template.duracao_estimada} min
                          </span>
                          {modalidade.temExercicios && (
                            <span className="flex items-center gap-1">
                              <Dumbbell className="w-4 h-4" />
                              {template.exercicios.length} exercícios
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onEditTemplate(template)}
                        className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteTemplate(template.id)}
                        className="p-2 text-destructive hover:bg-destructive/10 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {modalidade.temExercicios ? (
                  <div className="p-4 md:p-6 pt-0 space-y-3">
                    {template.exercicios.length === 0 ? (
                      <p className="text-muted-foreground text-sm py-4 text-center">Nenhum exercício adicionado ainda</p>
                    ) : (
                      template.exercicios.map((ex, index) => (
                        <div key={ex.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                          <div className="flex items-center gap-3">
                            <span className="w-6 h-6 bg-muted rounded-full flex items-center justify-center text-sm font-medium">
                              {index + 1}
                            </span>
                            <div>
                              <p className="font-medium">{ex.nome}</p>
                              <p className="text-sm text-muted-foreground">{ex.equipamento}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className="font-bold text-cyan-500">
                                {ex.peso_padrao}kg
                                {ex.unidade_peso === "cada_lado" && <span className="text-xs text-muted-foreground ml-1">(cada)</span>}
                              </p>
                              <p className="text-sm text-muted-foreground">{ex.series}x{ex.repeticoes}</p>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => onEditExercise(template.id, ex)}
                                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => onRemoveExercise(template.id, ex.id)}
                                className="p-1.5 text-destructive hover:bg-destructive/10 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}

                    <button
                      onClick={() => onAddExercise(template.id)}
                      className="w-full p-3 border border-dashed border-border rounded-lg hover:border-cyan-500/50 hover:bg-cyan-500/5 transition-colors flex items-center justify-center gap-2 text-muted-foreground hover:text-foreground"
                    >
                      <Plus className="w-4 h-4" />
                      Adicionar Exercício
                    </button>
                  </div>
                ) : (
                  Object.keys(template.dados_modalidade ?? {}).length > 0 && (
                    <div className="px-4 md:px-6 pb-4 md:pb-6 flex flex-wrap gap-2">
                      {modalidade.campos.map((campo) => {
                        const valor = template.dados_modalidade?.[campo.key]
                        if (!valor) return null
                        const label = campo.tipo === "select" ? campo.opcoes?.find((o) => o.value === valor)?.label ?? String(valor) : String(valor)
                        return (
                          <span key={campo.key} className="px-2.5 py-1 bg-muted/50 rounded-md text-xs text-muted-foreground">
                            {campo.label}: <span className="text-foreground font-medium">{label}{campo.unidade ? ` ${campo.unidade}` : ""}</span>
                          </span>
                        )
                      })}
                    </div>
                  )
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
