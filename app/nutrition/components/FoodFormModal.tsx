import { X } from "lucide-react"
import { FOOD_CATEGORIES } from "./constants"

export interface FoodFormState {
  nome: string
  calorias: string
  proteinas: string
  carboidratos: string
  gorduras: string
  unidade: string
  peso_unidade: string
  categoria: string
}

interface FoodFormModalProps {
  isEditing: boolean
  form: FoodFormState
  setForm: (f: FoodFormState) => void
  saving: boolean
  onSave: () => void
  onClose: () => void
}

export function FoodFormModal({ isEditing, form, setForm, saving, onSave, onClose }: FoodFormModalProps) {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-card border border-border rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-semibold">{isEditing ? "Editar Alimento" : "Novo Alimento"}</h2>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nome do Alimento *</label>
            <input
              type="text"
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              placeholder="Ex: Frango Grelhado"
              className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Categoria</label>
            <select
              value={form.categoria}
              onChange={(e) => setForm({ ...form, categoria: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent appearance-none"
            >
              {FOOD_CATEGORIES.filter((c) => c !== "Todos").map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Porção Base</label>
              <input
                type="number"
                value={form.peso_unidade}
                onChange={(e) => setForm({ ...form, peso_unidade: e.target.value })}
                placeholder="100"
                className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Unidade</label>
              <select
                value={form.unidade}
                onChange={(e) => setForm({ ...form, unidade: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent appearance-none"
              >
                <option value="g">Gramas (g)</option>
                <option value="ml">Mililitros (ml)</option>
                <option value="un">Unidade (un)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Valores nutricionais (por {form.peso_unidade || 100}g)</label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Calorias (kcal)</label>
                <input
                  type="number"
                  value={form.calorias}
                  onChange={(e) => setForm({ ...form, calorias: e.target.value })}
                  placeholder="0"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Proteína (g)</label>
                <input
                  type="number"
                  value={form.proteinas}
                  onChange={(e) => setForm({ ...form, proteinas: e.target.value })}
                  placeholder="0"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Carboidrato (g)</label>
                <input
                  type="number"
                  value={form.carboidratos}
                  onChange={(e) => setForm({ ...form, carboidratos: e.target.value })}
                  placeholder="0"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">Gordura (g)</label>
                <input
                  type="number"
                  value={form.gorduras}
                  onChange={(e) => setForm({ ...form, gorduras: e.target.value })}
                  placeholder="0"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-2 bg-muted hover:bg-muted/80 rounded-lg font-medium transition-colors">
              Cancelar
            </button>
            <button
              onClick={onSave}
              disabled={saving || !form.nome.trim()}
              className="flex-1 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-500/50 text-white rounded-lg font-medium transition-colors"
            >
              {saving ? "Salvando..." : isEditing ? "Atualizar" : "Adicionar"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
