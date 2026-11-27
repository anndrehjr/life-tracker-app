import { Edit2, Plus, Trash2 } from "lucide-react"
import { highlightMatch } from "./highlight"
import type { FoodItem } from "./types"

interface AlimentosTabProps {
  availableCategories: string[]
  foodSearchTerm: string
  setFoodSearchTerm: (v: string) => void
  foodFilterCategory: string
  setFoodFilterCategory: (v: string) => void
  foodListFiltered: FoodItem[]
  onEditFood: (food: FoodItem) => void
  onDeleteFood: (id: string) => void
  onNewFood: () => void
}

export function AlimentosTab({
  availableCategories, foodSearchTerm, setFoodSearchTerm, foodFilterCategory, setFoodFilterCategory,
  foodListFiltered, onEditFood, onDeleteFood, onNewFood,
}: AlimentosTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex gap-4">
        <input
          type="text"
          value={foodSearchTerm}
          onChange={(e) => setFoodSearchTerm(e.target.value)}
          placeholder="Buscar alimento"
          className="flex-1 px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
        />
        <select
          value={foodFilterCategory}
          onChange={(e) => setFoodFilterCategory(e.target.value)}
          className="px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
        >
          {availableCategories.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
      </div>

      <div className="bg-card border border-border rounded-lg overflow-hidden">
        {foodListFiltered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Nome</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Categoria</th>
                  <th className="text-center px-4 py-3 font-medium text-muted-foreground">Calorias</th>
                  <th className="text-center px-4 py-3 font-medium text-muted-foreground">Proteína</th>
                  <th className="text-center px-4 py-3 font-medium text-muted-foreground">Carbo</th>
                  <th className="text-center px-4 py-3 font-medium text-muted-foreground">Gordura</th>
                  <th className="text-center px-4 py-3 font-medium text-muted-foreground">Porção</th>
                  <th className="text-center px-4 py-3 font-medium text-muted-foreground">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {foodListFiltered.map((food) => (
                  <tr key={food.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-medium">{highlightMatch(food.nome, foodSearchTerm)}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 bg-muted rounded-md text-sm text-muted-foreground">{food.categoria}</span>
                    </td>
                    <td className="px-4 py-3 text-center text-orange-500">{food.calorias} kcal</td>
                    <td className="px-4 py-3 text-center text-green-500">{food.proteinas}g</td>
                    <td className="px-4 py-3 text-center text-blue-500">{food.carboidratos}g</td>
                    <td className="px-4 py-3 text-center text-yellow-500">{food.gorduras}g</td>
                    <td className="px-4 py-3 text-center text-muted-foreground">{food.peso_unidade}g</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => onEditFood(food)}
                          className="p-2 bg-orange-500/20 text-orange-500 rounded-lg hover:bg-orange-500/30 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteFood(food.id)}
                          className="p-2 bg-destructive/20 text-destructive rounded-lg hover:bg-destructive/30 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="h-[200px] flex items-center justify-center text-muted-foreground">Nenhum alimento encontrado</div>
        )}
      </div>

      <button
        onClick={onNewFood}
        className="w-full py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
      >
        <Plus className="w-5 h-5" />
        Adicionar Novo Alimento
      </button>
    </div>
  )
}
