import { X } from "lucide-react"
import { getModality } from "@/lib/workout-modalities"

interface FinishWorkoutModalProps {
  duration: string
  setDuration: (v: string) => void
  intensity: string
  setIntensity: (v: string) => void
  modalidade: string
  estimatedCalories: number
  saving: boolean
  onClose: () => void
  onConfirm: () => void
}

export function FinishWorkoutModal({
  duration, setDuration, intensity, setIntensity, modalidade, estimatedCalories, saving, onClose, onConfirm,
}: FinishWorkoutModalProps) {
  const intensidades = getModality(modalidade).intensidades
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-card border border-border rounded-xl w-full max-w-md">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h3 className="font-semibold">Finalizar Treino</h3>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="text-sm text-muted-foreground block mb-2">Duração Total (minutos)</label>
            <input
              type="number"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="Ex: 60"
              className="w-full px-3 py-2 bg-background border border-border rounded-lg"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground block mb-2">Intensidade</label>
            <select
              value={intensity}
              onChange={(e) => setIntensity(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg"
            >
              {intensidades.map((int) => (
                <option key={int.value} value={int.value}>{int.label}</option>
              ))}
            </select>
          </div>
          <div className="p-3 bg-muted/30 rounded-lg">
            <p className="text-sm text-muted-foreground">Calorias estimadas:</p>
            <p className="text-xl font-bold text-orange-500">{estimatedCalories} kcal</p>
          </div>
        </div>
        <div className="p-4 border-t border-border flex gap-3">
          <button onClick={onClose} className="flex-1 px-4 py-2 border border-border rounded-lg hover:bg-muted">
            Voltar
          </button>
          <button
            onClick={onConfirm}
            disabled={!duration || saving}
            className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50"
          >
            {saving ? "Salvando..." : "Finalizar"}
          </button>
        </div>
      </div>
    </div>
  )
}
