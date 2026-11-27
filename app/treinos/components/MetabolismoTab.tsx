import { Edit3, FileText, Flame, Save, Target, Zap } from "lucide-react"
import { ACTIVITY_LEVELS, calculateTDEE, calculateTMB, type ActivityLevel, type Sexo } from "@/lib/metabolism"
import type { UserMetabolismData } from "./types"

interface MetabolismoFormState {
  peso: number
  altura: number
  idade: number
  sexo: Sexo
  nivel_atividade: ActivityLevel
}

interface MetabolismoTabProps {
  metabolismData: UserMetabolismData | null
  showMetabolismForm: boolean
  setShowMetabolismForm: (b: boolean) => void
  metabolismForm: MetabolismoFormState
  setMetabolismForm: (f: MetabolismoFormState) => void
  savingMetabolism: boolean
  onSave: () => void
}

export function MetabolismoTab({
  metabolismData, showMetabolismForm, setShowMetabolismForm,
  metabolismForm, setMetabolismForm, savingMetabolism, onSave,
}: MetabolismoTabProps) {
  if (metabolismData && !showMetabolismForm) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="bg-card border border-border rounded-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-orange-500/20 rounded-xl">
                <Flame className="w-6 h-6 text-orange-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Taxa Metabólica Basal (TMB)</p>
                <p className="text-3xl font-bold text-orange-500">{metabolismData.tmb} kcal</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Calorias que seu corpo queima em repouso absoluto (respiração, circulação, etc.)
            </p>
          </div>

          <div className="bg-card border border-cyan-500/30 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-cyan-500/20 rounded-xl">
                <Zap className="w-6 h-6 text-cyan-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Gasto Total Diário (TDEE)</p>
                <p className="text-3xl font-bold text-cyan-500">{metabolismData.tdee} kcal</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Calorias totais que você gasta por dia incluindo atividades. Este valor é sincronizado com o Fitness.
            </p>
          </div>

          <div className="bg-card border border-border rounded-xl p-6 md:col-span-2">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Seus Dados
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Peso</p>
                <p className="font-bold text-lg">{metabolismData.peso} kg</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Altura</p>
                <p className="font-bold text-lg">{metabolismData.altura} cm</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Idade</p>
                <p className="font-bold text-lg">{metabolismData.idade} anos</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Sexo</p>
                <p className="font-bold text-lg capitalize">{metabolismData.sexo}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Nível de Atividade</p>
                <p className="font-bold text-lg">{ACTIVITY_LEVELS[metabolismData.nivel_atividade].label}</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Atualizado em: {new Date(metabolismData.atualizado_em).toLocaleDateString("pt-BR")}
            </p>
          </div>

          <div className="bg-card border border-border rounded-xl p-6 md:col-span-2">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-emerald-500" />
              Metas Sugeridas
            </h3>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4">
                <p className="text-sm font-medium text-destructive">Perder Peso</p>
                <p className="text-2xl font-bold">{metabolismData.tdee - 500} kcal</p>
                <p className="text-xs text-muted-foreground">Déficit de 500 kcal/dia (~0.5kg/semana)</p>
              </div>
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-4">
                <p className="text-sm font-medium text-emerald-500">Manter Peso</p>
                <p className="text-2xl font-bold">{metabolismData.tdee} kcal</p>
                <p className="text-xs text-muted-foreground">Consumir igual ao gasto</p>
              </div>
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                <p className="text-sm font-medium text-blue-500">Ganhar Massa</p>
                <p className="text-2xl font-bold">{metabolismData.tdee + 300} kcal</p>
                <p className="text-xs text-muted-foreground">Superávit de 300 kcal/dia</p>
              </div>
            </div>
          </div>

          <div className="md:col-span-2">
            <button
              onClick={() => setShowMetabolismForm(true)}
              className="w-full px-4 py-3 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <Edit3 className="w-4 h-4" />
              Atualizar Dados
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="bg-card border border-border rounded-xl p-6 max-w-md mx-auto">
        <h3 className="font-semibold mb-6 flex items-center gap-2">
          <Flame className="w-5 h-5 text-orange-500" />
          {metabolismData ? "Atualizar Dados" : "Calcular Metabolismo Basal"}
        </h3>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Peso (kg)</label>
              <input
                type="number"
                value={metabolismForm.peso || ""}
                onChange={(e) => setMetabolismForm({ ...metabolismForm, peso: Number(e.target.value) })}
                className="w-full px-3 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                placeholder="75"
                step="0.1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Altura (cm)</label>
              <input
                type="number"
                value={metabolismForm.altura || ""}
                onChange={(e) => setMetabolismForm({ ...metabolismForm, altura: Number(e.target.value) })}
                className="w-full px-3 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                placeholder="175"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Idade (anos)</label>
              <input
                type="number"
                value={metabolismForm.idade || ""}
                onChange={(e) => setMetabolismForm({ ...metabolismForm, idade: Number(e.target.value) })}
                className="w-full px-3 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                placeholder="25"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Sexo</label>
              <select
                value={metabolismForm.sexo}
                onChange={(e) => setMetabolismForm({ ...metabolismForm, sexo: e.target.value as Sexo })}
                className="w-full px-3 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
              >
                <option value="masculino">Masculino</option>
                <option value="feminino">Feminino</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5">Nível de Atividade</label>
            <select
              value={metabolismForm.nivel_atividade}
              onChange={(e) => setMetabolismForm({ ...metabolismForm, nivel_atividade: e.target.value as ActivityLevel })}
              className="w-full px-3 py-2.5 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
            >
              {Object.entries(ACTIVITY_LEVELS).map(([key, value]) => (
                <option key={key} value={key}>{value.label} - {value.description}</option>
              ))}
            </select>
          </div>

          {metabolismForm.peso > 0 && metabolismForm.altura > 0 && metabolismForm.idade > 0 && (
            <div className="bg-muted/30 rounded-lg p-4 mt-4">
              <p className="text-sm text-muted-foreground mb-2">Preview do cálculo:</p>
              <div className="flex justify-between items-center">
                <span>TMB:</span>
                <span className="font-bold text-orange-500">
                  {calculateTMB(metabolismForm.peso, metabolismForm.altura, metabolismForm.idade, metabolismForm.sexo)} kcal
                </span>
              </div>
              <div className="flex justify-between items-center mt-1">
                <span>TDEE:</span>
                <span className="font-bold text-cyan-500">
                  {calculateTDEE(
                    calculateTMB(metabolismForm.peso, metabolismForm.altura, metabolismForm.idade, metabolismForm.sexo),
                    metabolismForm.nivel_atividade
                  )} kcal
                </span>
              </div>
            </div>
          )}

          <div className="flex gap-3 mt-6">
            {metabolismData && (
              <button
                onClick={() => setShowMetabolismForm(false)}
                className="flex-1 px-4 py-2.5 bg-transparent border border-border rounded-lg font-medium hover:bg-muted/50 transition-colors"
              >
                Cancelar
              </button>
            )}
            <button
              onClick={onSave}
              disabled={savingMetabolism}
              className="flex-1 px-4 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {savingMetabolism ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Salvar e Sincronizar
            </button>
          </div>
        </div>

        <div className="mt-6 p-4 bg-muted/20 rounded-lg">
          <p className="text-xs text-muted-foreground">
            <strong>Fórmula utilizada:</strong> Mifflin-St Jeor (mais precisa para a maioria das pessoas)
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            TMB = (10 x peso) + (6,25 x altura) - (5 x idade) + s
            <br />
            onde s = +5 para homens, -161 para mulheres
          </p>
        </div>
      </div>
    </div>
  )
}
