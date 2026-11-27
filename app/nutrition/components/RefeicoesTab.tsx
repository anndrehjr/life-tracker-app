import { Plus, Trash2, X } from "lucide-react"
import type { DailyNutrition, FoodItem, Meal, MealItem } from "./types"

interface RefeicoesTabProps {
  dailyNutrition: DailyNutrition | null
  foods: FoodItem[]
  onAddMeal: () => void
  onOpenFoodPicker: (mealId: string) => void
  onRemoveMeal: (mealId: string) => void
  onRemoveFoodFromMeal: (mealId: string, itemIndex: number) => void
}

export function RefeicoesTab({ dailyNutrition, foods, onAddMeal, onOpenFoodPicker, onRemoveMeal, onRemoveFoodFromMeal }: RefeicoesTabProps) {
  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-muted-foreground text-sm">Calorias</p>
          <p className="text-2xl font-bold text-orange-500">{dailyNutrition?.total_calorias || 0} kcal</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-muted-foreground text-sm">Proteína</p>
          <p className="text-2xl font-bold text-green-500">{dailyNutrition?.total_proteina || 0}g</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-muted-foreground text-sm">Carboidrato</p>
          <p className="text-2xl font-bold text-blue-500">{dailyNutrition?.total_carbo || 0}g</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-muted-foreground text-sm">Gordura</p>
          <p className="text-2xl font-bold text-amber-500">{dailyNutrition?.total_gordura || 0}g</p>
        </div>
      </div>

      <div className="space-y-4 mb-6">
        {dailyNutrition?.refeicoes.map((meal: Meal) => (
          <div key={meal.id} className="bg-card border border-border rounded-lg overflow-hidden">
            <div className="flex items-center justify-between p-4 bg-muted/30">
              <h3 className="font-semibold text-lg">{meal.nome}</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenFoodPicker(meal.id)}
                  disabled={foods.length === 0}
                  className="p-2 bg-orange-500/20 text-orange-500 rounded-lg hover:bg-orange-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onRemoveMeal(meal.id)}
                  className="p-2 bg-destructive/20 text-destructive rounded-lg hover:bg-destructive/30 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {meal.itens.length > 0 ? (
              <div className="divide-y divide-border">
                {meal.itens.map((item: MealItem, idx: number) => (
                  <div key={idx} className="p-3 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{item.nome}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.quantidade} {item.tipo_quantidade === "gramas" ? "g" : item.tipo_quantidade}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right text-sm">
                        <p className="font-medium text-orange-500">{item.calorias} kcal</p>
                        <p className="text-muted-foreground">
                          P: {item.proteina}g | C: {item.carbo}g | G: {item.gordura}g
                        </p>
                      </div>
                      <button
                        onClick={() => onRemoveFoodFromMeal(meal.id, idx)}
                        className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="p-4 text-muted-foreground text-sm">Nenhum alimento adicionado</p>
            )}
          </div>
        ))}

        {dailyNutrition?.refeicoes.length === 0 && (
          <div className="text-center py-10 text-muted-foreground">
            <p>Nenhuma refeição cadastrada para este dia</p>
            <p className="text-sm mt-1">Clique no botão abaixo para adicionar uma refeição</p>
          </div>
        )}
      </div>

      <button
        onClick={onAddMeal}
        className="w-full py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
      >
        <Plus className="w-5 h-5" />
        Adicionar Refeição
      </button>
    </>
  )
}
