import { X } from "lucide-react"
import { MEAL_TEMPLATES } from "./constants"

interface MealModalProps {
  newMealName: string
  setNewMealName: (v: string) => void
  saving: boolean
  onSave: () => void
  onClose: () => void
}

export function MealModal({ newMealName, setNewMealName, saving, onSave, onClose }: MealModalProps) {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-card border border-border rounded-lg w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-semibold">Nova Refeição</h2>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Sugestões</label>
            <div className="flex flex-wrap gap-2">
              {MEAL_TEMPLATES.map((template) => (
                <button
                  key={template}
                  onClick={() => setNewMealName(template)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    newMealName === template ? "bg-orange-500 text-white" : "bg-muted hover:bg-muted/80 text-foreground"
                  }`}
                >
                  {template}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Nome da Refeição</label>
            <input
              type="text"
              value={newMealName}
              onChange={(e) => setNewMealName(e.target.value)}
              placeholder="Ex: Lanche Noturno"
              className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              autoFocus
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-2 bg-muted hover:bg-muted/80 rounded-lg font-medium transition-colors">
              Cancelar
            </button>
            <button
              onClick={onSave}
              disabled={saving || !newMealName.trim()}
              className="flex-1 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-500/50 text-white rounded-lg font-medium transition-colors"
            >
              {saving ? "Salvando..." : "Adicionar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
