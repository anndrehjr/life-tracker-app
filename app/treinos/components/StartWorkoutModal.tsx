import { X } from "lucide-react"
import type { WorkoutTemplate } from "./types"

interface StartWorkoutModalProps {
  templates: WorkoutTemplate[]
  onSelect: (template: WorkoutTemplate) => void
  onClose: () => void
}

export function StartWorkoutModal({ templates, onSelect, onClose }: StartWorkoutModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-card border border-border rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h3 className="font-semibold">Escolher Treino</h3>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 space-y-3">
          {templates.map((template) => (
            <button
              key={template.id}
              onClick={() => onSelect(template)}
              className="w-full p-4 border border-border rounded-lg hover:border-cyan-500/50 hover:bg-cyan-500/5 transition-colors text-left"
            >
              <div className="flex items-center gap-4">
                <span className="w-12 h-12 bg-cyan-500 text-white rounded-xl flex items-center justify-center font-bold text-xl">
                  {template.letra}
                </span>
                <div>
                  <p className="font-semibold">{template.nome}</p>
                  <p className="text-sm text-muted-foreground">
                    {template.exercicios.length} exercícios | ~{template.duracao_estimada} min
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
