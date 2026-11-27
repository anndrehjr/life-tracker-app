import { Search, X } from "lucide-react"
import { highlightMatch } from "./highlight"
import type { FoodItem } from "./types"

interface FoodPickerModalProps {
  availableCategories: string[]
  searchTerm: string
  setSearchTerm: (v: string) => void
  selectedCategory: string
  setSelectedCategory: (v: string) => void
  filteredFoods: FoodItem[]
  selectedFood: FoodItem | null
  setSelectedFood: (f: FoodItem | null) => void
  foodQuantity: string
  setFoodQuantity: (v: string) => void
  quantityType: "gramas" | "unidade"
  setQuantityType: (v: "gramas" | "unidade") => void
  saving: boolean
  onClose: () => void
  onAdd: () => void
}

export function FoodPickerModal({
  availableCategories, searchTerm, setSearchTerm, selectedCategory, setSelectedCategory,
  filteredFoods, selectedFood, setSelectedFood, foodQuantity, setFoodQuantity,
  quantityType, setQuantityType, saving, onClose, onAdd,
}: FoodPickerModalProps) {
  const qty = Number(foodQuantity)
  const multiplier = selectedFood ? (quantityType === "unidade" ? qty : qty / selectedFood.peso_unidade) : 0

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-card border border-border rounded-lg w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-semibold">Adicionar Alimento</h2>
          <button onClick={onClose} className="p-2 hover:bg-muted rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 flex-1 overflow-y-auto">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar alimento..."
                className="w-full pl-9 pr-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                autoFocus
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            >
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {!selectedFood ? (
            <div className="max-h-[300px] overflow-y-auto border border-border rounded-lg divide-y divide-border">
              {filteredFoods.length > 0 ? (
                filteredFoods.slice(0, 50).map((food) => (
                  <button
                    key={food.id}
                    onClick={() => setSelectedFood(food)}
                    className="w-full p-3 text-left hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium">{highlightMatch(food.nome, searchTerm)}</p>
                        <p className="text-xs text-muted-foreground">{food.categoria}</p>
                      </div>
                      <div className="text-right text-sm">
                        <p className="text-orange-500">{food.calorias} kcal</p>
                        <p className="text-xs text-muted-foreground">por {food.peso_unidade}g</p>
                      </div>
                    </div>
                  </button>
                ))
              ) : (
                <div className="p-8 text-center text-muted-foreground">Nenhum alimento encontrado</div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-muted/30 rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-semibold text-lg">{selectedFood.nome}</p>
                    <p className="text-sm text-muted-foreground">{selectedFood.categoria}</p>
                  </div>
                  <button onClick={() => setSelectedFood(null)} className="text-sm text-orange-500 hover:underline">
                    Trocar
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center text-sm mt-3">
                  <div>
                    <p className="text-orange-500 font-semibold">{selectedFood.calorias}</p>
                    <p className="text-xs text-muted-foreground">kcal</p>
                  </div>
                  <div>
                    <p className="text-green-500 font-semibold">{selectedFood.proteinas}g</p>
                    <p className="text-xs text-muted-foreground">Prot</p>
                  </div>
                  <div>
                    <p className="text-blue-500 font-semibold">{selectedFood.carboidratos}g</p>
                    <p className="text-xs text-muted-foreground">Carbo</p>
                  </div>
                  <div>
                    <p className="text-amber-500 font-semibold">{selectedFood.gorduras}g</p>
                    <p className="text-xs text-muted-foreground">Gord</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2 text-center">Valores por {selectedFood.peso_unidade}g</p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Quantidade</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={foodQuantity}
                    onChange={(e) => setFoodQuantity(e.target.value)}
                    placeholder="Ex: 100"
                    className="flex-1 px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                  <select
                    value={quantityType}
                    onChange={(e) => setQuantityType(e.target.value as "gramas" | "unidade")}
                    className="px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  >
                    <option value="gramas">Gramas (g)</option>
                    <option value="unidade">Unidade(s)</option>
                  </select>
                </div>
              </div>

              {foodQuantity && qty > 0 && (
                <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-3">
                  <p className="text-sm font-medium mb-2 text-orange-500">Valores calculados:</p>
                  <div className="grid grid-cols-4 gap-2 text-center text-sm">
                    <div>
                      <p className="font-semibold">{Math.round(selectedFood.calorias * multiplier)}</p>
                      <p className="text-xs text-muted-foreground">kcal</p>
                    </div>
                    <div>
                      <p className="font-semibold">{Math.round(selectedFood.proteinas * multiplier * 10) / 10}g</p>
                      <p className="text-xs text-muted-foreground">Prot</p>
                    </div>
                    <div>
                      <p className="font-semibold">{Math.round(selectedFood.carboidratos * multiplier * 10) / 10}g</p>
                      <p className="text-xs text-muted-foreground">Carbo</p>
                    </div>
                    <div>
                      <p className="font-semibold">{Math.round(selectedFood.gorduras * multiplier * 10) / 10}g</p>
                      <p className="text-xs text-muted-foreground">Gord</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-border flex gap-3">
          <button onClick={onClose} className="flex-1 py-2 bg-muted hover:bg-muted/80 rounded-lg font-medium transition-colors">
            Cancelar
          </button>
          <button
            onClick={onAdd}
            disabled={saving || !selectedFood || !foodQuantity || qty <= 0}
            className="flex-1 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-500/50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
          >
            {saving ? "Adicionando..." : "Adicionar"}
          </button>
        </div>
      </div>
    </div>
  )
}
