import { MODALITY_LIST, type ModalityId } from "@/lib/workout-modalities"
import { ModalityIcon } from "@/lib/workout-modalities/icons"

interface ModalitySelectorProps {
  value: ModalityId
  onChange: (id: ModalityId) => void
}

export function ModalitySelector({ value, onChange }: ModalitySelectorProps) {
  return (
    <div>
      <label className="text-sm text-muted-foreground block mb-2">Modalidade</label>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {MODALITY_LIST.map((modalidade) => {
          const selecionada = value === modalidade.id
          return (
            <button
              key={modalidade.id}
              type="button"
              onClick={() => onChange(modalidade.id)}
              className={`flex flex-col items-center gap-1.5 p-2.5 rounded-lg border text-xs font-medium transition-colors ${
                selecionada
                  ? "border-cyan-500 bg-cyan-500/10 text-cyan-500"
                  : "border-border hover:border-cyan-500/40 text-muted-foreground hover:text-foreground"
              }`}
            >
              <ModalityIcon iconName={modalidade.iconName} className="w-4 h-4" />
              <span className="text-center leading-tight">{modalidade.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
