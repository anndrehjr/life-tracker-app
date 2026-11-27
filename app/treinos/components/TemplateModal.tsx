import { X } from "lucide-react"
import { getModality, type ModalityId } from "@/lib/workout-modalities"
import { ModalitySelector } from "./ModalitySelector"
import { ModalityFieldsForm } from "./ModalityFieldsForm"

export interface TemplateFormState {
  letra: string
  nome: string
  descricao: string
  modalidade: ModalityId
  dados_modalidade: Record<string, string>
  duracao_estimada: number
  intensidade_padrao: string
}

interface TemplateModalProps {
  isEditing: boolean
  form: TemplateFormState
  setForm: (f: TemplateFormState) => void
  saving: boolean
  onSave: () => void
  onClose: () => void
}

export function TemplateModal({ isEditing, form, setForm, saving, onSave, onClose }: TemplateModalProps) {
  const modalidade = getModality(form.modalidade)

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-card border border-border rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h3 className="font-semibold">{isEditing ? "Editar Treino" : "Novo Treino"}</h3>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 space-y-4">
          {isEditing ? (
            <p className="text-xs text-muted-foreground -mb-2">
              Modalidade: <span className="font-medium text-foreground">{modalidade.label}</span> (não pode ser alterada depois de criado)
            </p>
          ) : (
            <ModalitySelector value={form.modalidade} onChange={(id) => setForm({ ...form, modalidade: id, dados_modalidade: {} })} />
          )}

          {modalidade.temExercicios && (
            <div>
              <label className="text-sm text-muted-foreground block mb-2">Letra do Treino</label>
              <select
                value={form.letra}
                onChange={(e) => setForm({ ...form, letra: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg"
              >
                {["A", "B", "C", "D", "E", "F"].map((letra) => (
                  <option key={letra} value={letra}>Treino {letra}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="text-sm text-muted-foreground block mb-2">Nome do Treino</label>
            <input
              type="text"
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              placeholder={modalidade.temExercicios ? "Ex: Peito e Tríceps" : `Ex: ${modalidade.label} matinal`}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground block mb-2">Descrição (opcional)</label>
            <input
              type="text"
              value={form.descricao}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })}
              placeholder="Ex: Foco em hipertrofia"
              className="w-full px-3 py-2 bg-background border border-border rounded-lg"
            />
          </div>

          <ModalityFieldsForm
            campos={modalidade.campos}
            values={form.dados_modalidade}
            onChange={(key, value) => setForm({ ...form, dados_modalidade: { ...form.dados_modalidade, [key]: value } })}
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-foreground block mb-2">Duração Estimada</label>
              <div className="relative">
                <input
                  type="number"
                  value={form.duracao_estimada}
                  onChange={(e) => setForm({ ...form, duracao_estimada: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">min</span>
              </div>
            </div>
            <div>
              <label className="text-sm text-muted-foreground block mb-2">Intensidade Padrão</label>
              <select
                value={form.intensidade_padrao}
                onChange={(e) => setForm({ ...form, intensidade_padrao: e.target.value })}
                className="w-full px-3 py-2 bg-background border border-border rounded-lg"
              >
                {modalidade.intensidades.map((int) => (
                  <option key={int.value} value={int.value}>{int.label}</option>
                ))}
              </select>
            </div>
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
            {saving ? "Salvando..." : isEditing ? "Salvar" : "Criar Treino"}
          </button>
        </div>
      </div>
    </div>
  )
}
