import { X } from "lucide-react"

export interface ExerciseFormState {
  nome: string
  equipamento: string
  series: number
  repeticoes: number
  peso_padrao: number
  unidade_peso: "cada_lado" | "total" | "corpo"
  observacoes: string
}

interface ExerciseModalProps {
  isEditing: boolean
  form: ExerciseFormState
  setForm: (f: ExerciseFormState) => void
  saving: boolean
  onSave: () => void
  onClose: () => void
}

export function ExerciseModal({ isEditing, form, setForm, saving, onSave, onClose }: ExerciseModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-card border border-border rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h3 className="font-semibold">{isEditing ? "Editar Exercício" : "Adicionar Exercício"}</h3>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="text-sm text-muted-foreground block mb-2">Nome do Exercício</label>
            <input
              type="text"
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              placeholder="Ex: Supino Reto"
              className="w-full px-3 py-2 bg-background border border-border rounded-lg"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground block mb-2">Equipamento</label>
            <input
              type="text"
              value={form.equipamento}
              onChange={(e) => setForm({ ...form, equipamento: e.target.value })}
              placeholder="Ex: Barra, Halter, Máquina"
              className="w-full px-3 py-2 bg-background border border-border rounded-lg"
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-sm text-muted-foreground block mb-2">Séries</label>
              <input
                type="number"
                value={form.series}
                onChange={(e) => setForm({ ...form, series: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-center"
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-2">Repetições</label>
              <input
                type="number"
                value={form.repeticoes}
                onChange={(e) => setForm({ ...form, repeticoes: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-center"
              />
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-2">Peso (kg)</label>
              <input
                type="number"
                value={form.peso_padrao}
                onChange={(e) => setForm({ ...form, peso_padrao: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-center"
              />
            </div>
          </div>
          <div>
            <label className="text-sm text-muted-foreground block mb-2">Tipo de Peso</label>
            <select
              value={form.unidade_peso}
              onChange={(e) => setForm({ ...form, unidade_peso: e.target.value as ExerciseFormState["unidade_peso"] })}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg"
            >
              <option value="cada_lado">Cada lado (halter, anilha)</option>
              <option value="total">Total (máquina, barra carregada)</option>
              <option value="corpo">Peso corporal</option>
            </select>
          </div>
          <div>
            <label className="text-sm text-muted-foreground block mb-2">Observações (opcional)</label>
            <input
              type="text"
              value={form.observacoes}
              onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
              placeholder="Ex: Pegada fechada, pausa no fundo"
              className="w-full px-3 py-2 bg-background border border-border rounded-lg"
            />
          </div>
        </div>
        <div className="p-4 border-t border-border flex gap-3">
          <button onClick={onClose} className="flex-1 px-4 py-2 border border-border rounded-lg hover:bg-muted">
            Cancelar
          </button>
          <button
            onClick={onSave}
            disabled={saving}
            className="flex-1 px-4 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 disabled:opacity-50"
          >
            {saving ? "Salvando..." : isEditing ? "Salvar" : "Adicionar"}
          </button>
        </div>
      </div>
    </div>
  )
}
