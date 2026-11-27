"use client"

import { diaMes } from '@/lib/utils'
import { useState, useEffect } from "react"
import Link from "next/link"
import { AlertCircle, UtensilsCrossed } from "lucide-react"
import {
  getAlimentos, createAlimento, updateAlimento, deleteAlimento,
  getDailyNutrition, saveDailyNutrition, getDailyNutritionHistory, getDailyLogs,
} from "@/lib/api-client"
import type { DailyLog, DailyNutrition, FoodItem, Meal, MealItem } from "./components/types"
import { RefeicoesTab } from "./components/RefeicoesTab"
import { DashboardTab } from "./components/DashboardTab"
import { AlimentosTab } from "./components/AlimentosTab"
import { MealModal } from "./components/MealModal"
import { FoodPickerModal } from "./components/FoodPickerModal"
import { FoodFormModal, type FoodFormState } from "./components/FoodFormModal"

export default function NutritionContent() {
  const [foods, setFoods] = useState<FoodItem[]>([])
  const [foodsLoading, setFoodsLoading] = useState(true)
  const [dailyNutrition, setDailyNutrition] = useState<DailyNutrition | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10))
  const [activeTab, setActiveTab] = useState<"refeicoes" | "dashboard" | "alimentos">("refeicoes")
  const [msg, setMsg] = useState("")
  const [saving, setSaving] = useState(false)

  const [showMealModal, setShowMealModal] = useState(false)
  const [newMealName, setNewMealName] = useState("")

  const [showFoodModal, setShowFoodModal] = useState(false)
  const [selectedMealId, setSelectedMealId] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("Todos")
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null)
  const [foodQuantity, setFoodQuantity] = useState("")
  const [quantityType, setQuantityType] = useState<"gramas" | "unidade">("gramas")

  const [nutritionHistory, setNutritionHistory] = useState<DailyNutrition[]>([])
  const [logs, setLogs] = useState<DailyLog[]>([])

  const [showNewFoodModal, setShowNewFoodModal] = useState(false)
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null)
  const [foodFormData, setFoodFormData] = useState<FoodFormState>({
    nome: "", calorias: "", proteinas: "", carboidratos: "", gorduras: "", unidade: "g", peso_unidade: "100", categoria: "Outros",
  })
  const [foodSearchTerm, setFoodSearchTerm] = useState("")
  const [foodFilterCategory, setFoodFilterCategory] = useState("Todos")

  useEffect(() => {
    getAlimentos()
      .then((data) => setFoods(Array.isArray(data) ? data : []))
      .finally(() => setFoodsLoading(false))
  }, [])

  useEffect(() => {
    getDailyNutrition(selectedDate)
      .then((data) => setDailyNutrition(data?.refeicoes ? data : { data: selectedDate, refeicoes: [], total_calorias: 0, total_proteina: 0, total_carbo: 0, total_gordura: 0 }))
      .finally(() => setLoading(false))
  }, [selectedDate])

  useEffect(() => {
    getDailyNutritionHistory()
      .then((data) => setNutritionHistory(Array.isArray(data) ? data : []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    getDailyLogs()
      .then((data) => setLogs(Array.isArray(data) ? data : []))
      .catch(() => {})
  }, [])

  function flashMsg(text: string) {
    setMsg(text)
    setTimeout(() => setMsg(""), 3000)
  }

  function calculateTotals(refeicoes: Meal[]) {
    let totalCalorias = 0, totalProteina = 0, totalCarbo = 0, totalGordura = 0
    refeicoes.forEach((meal) => {
      meal.itens.forEach((item) => {
        totalCalorias += item.calorias
        totalProteina += item.proteina
        totalCarbo += item.carbo
        totalGordura += item.gordura
      })
    })
    return {
      total_calorias: Math.round(totalCalorias),
      total_proteina: Math.round(totalProteina * 10) / 10,
      total_carbo: Math.round(totalCarbo * 10) / 10,
      total_gordura: Math.round(totalGordura * 10) / 10,
    }
  }

  async function saveNutrition(updatedNutrition: DailyNutrition) {
    setSaving(true)
    try {
      const totals = calculateTotals(updatedNutrition.refeicoes)
      const finalData: DailyNutrition = { ...updatedNutrition, ...totals }
      const saved = await saveDailyNutrition(selectedDate, finalData)
      if (saved) setDailyNutrition(saved)
      flashMsg("Salvo com sucesso!")
    } catch (err) {
      console.error("Erro ao salvar:", err)
      flashMsg("Erro ao salvar")
    } finally {
      setSaving(false)
    }
  }

  async function addMeal() {
    if (!newMealName.trim() || !dailyNutrition) return
    const newMeal: Meal = { id: Date.now().toString(), nome: newMealName.trim(), itens: [] }
    await saveNutrition({ ...dailyNutrition, refeicoes: [...dailyNutrition.refeicoes, newMeal] })
    setNewMealName("")
    setShowMealModal(false)
  }

  async function removeMeal(mealId: string) {
    if (!dailyNutrition || !confirm("Deseja remover esta refeição?")) return
    await saveNutrition({ ...dailyNutrition, refeicoes: dailyNutrition.refeicoes.filter((m) => m.id !== mealId) })
  }

  async function addFoodToMeal() {
    if (!selectedFood || !foodQuantity || !selectedMealId || !dailyNutrition) return
    const qty = Number.parseFloat(foodQuantity)
    if (qty <= 0) return

    const multiplier = quantityType === "unidade" ? qty : qty / selectedFood.peso_unidade
    const newItem: MealItem = {
      food_id: selectedFood.id, nome: selectedFood.nome, quantidade: qty, tipo_quantidade: quantityType,
      calorias: Math.round(selectedFood.calorias * multiplier),
      proteina: Math.round(selectedFood.proteinas * multiplier * 10) / 10,
      carbo: Math.round(selectedFood.carboidratos * multiplier * 10) / 10,
      gordura: Math.round(selectedFood.gorduras * multiplier * 10) / 10,
    }

    await saveNutrition({
      ...dailyNutrition,
      refeicoes: dailyNutrition.refeicoes.map((meal) => (meal.id === selectedMealId ? { ...meal, itens: [...meal.itens, newItem] } : meal)),
    })
    setShowFoodModal(false)
    setSelectedFood(null)
    setFoodQuantity("")
    setSearchTerm("")
    setSelectedCategory("Todos")
    setSelectedMealId(null)
  }

  async function removeFoodFromMeal(mealId: string, itemIndex: number) {
    if (!dailyNutrition) return
    await saveNutrition({
      ...dailyNutrition,
      refeicoes: dailyNutrition.refeicoes.map((meal) => (meal.id === mealId ? { ...meal, itens: meal.itens.filter((_, i) => i !== itemIndex) } : meal)),
    })
  }

  async function addNewFood() {
    if (!foodFormData.nome.trim()) return
    setSaving(true)
    try {
      const newFood = {
        nome: foodFormData.nome.trim(),
        calorias: Number(foodFormData.calorias) || 0,
        proteinas: Number(foodFormData.proteinas) || 0,
        carboidratos: Number(foodFormData.carboidratos) || 0,
        gorduras: Number(foodFormData.gorduras) || 0,
        unidade: foodFormData.unidade,
        peso_unidade: Number(foodFormData.peso_unidade) || 100,
        categoria: foodFormData.categoria,
      }

      const savedFood = editingFood ? await updateAlimento(editingFood.id, newFood) : await createAlimento(newFood)

      if (editingFood) {
        setFoods((prev) => prev.map((f) => (f.id === editingFood.id ? savedFood : f)))
      } else {
        setFoods((prev) => [...prev, savedFood].sort((a, b) => a.nome.localeCompare(b.nome)))
      }

      flashMsg(editingFood ? "Alimento atualizado!" : "Alimento adicionado!")
      resetFoodForm()
    } catch (err) {
      console.error("Erro ao salvar alimento:", err)
      flashMsg("Erro ao salvar alimento")
    } finally {
      setSaving(false)
    }
  }

  async function deleteFood(foodId: string) {
    if (!confirm("Deseja realmente excluir este alimento?")) return
    setSaving(true)
    try {
      await deleteAlimento(foodId)
      setFoods((prev) => prev.filter((f) => f.id !== foodId))
      flashMsg("Alimento excluído!")
    } catch (err) {
      console.error("Erro ao excluir:", err)
      flashMsg("Erro ao excluir alimento")
    } finally {
      setSaving(false)
    }
  }

  function resetFoodForm() {
    setFoodFormData({ nome: "", calorias: "", proteinas: "", carboidratos: "", gorduras: "", unidade: "g", peso_unidade: "100", categoria: "Outros" })
    setEditingFood(null)
    setShowNewFoodModal(false)
  }

  function startEditFood(food: FoodItem) {
    setEditingFood(food)
    setFoodFormData({
      nome: food.nome, calorias: food.calorias.toString(), proteinas: food.proteinas.toString(),
      carboidratos: food.carboidratos.toString(), gorduras: food.gorduras.toString(),
      unidade: food.unidade, peso_unidade: food.peso_unidade.toString(), categoria: food.categoria || "Outros",
    })
    setShowNewFoodModal(true)
  }

  const availableCategories = ["Todos", ...Array.from(new Set(foods.map((f) => f.categoria || "Outros").filter(Boolean)))]

  const filteredFoods = foods.filter((food) => {
    const matchesSearch = food.nome.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "Todos" || food.categoria === selectedCategory
    return matchesSearch && matchesCategory
  })

  const foodListFiltered = foods.filter((food) => {
    const matchesSearch = food.nome.toLowerCase().includes(foodSearchTerm.toLowerCase())
    const matchesCategory = foodFilterCategory === "Todos" || food.categoria === foodFilterCategory
    return matchesSearch && matchesCategory
  })

  const macroData = dailyNutrition
    ? [
        { name: "Proteína", value: dailyNutrition.total_proteina, color: "#22c55e" },
        { name: "Carboidrato", value: dailyNutrition.total_carbo, color: "#3b82f6" },
        { name: "Gordura", value: dailyNutrition.total_gordura, color: "#f59e0b" },
      ]
    : []

  const historyChartData = nutritionHistory
    .slice(0, 14)
    .reverse()
    .map((day) => ({ data: diaMes(day.data), calorias: day.total_calorias, proteina: day.total_proteina, carbo: day.total_carbo, gordura: day.total_gordura }))

  const foodFrequency: Record<string, { nome: string; count: number; calorias: number }> = {}
  nutritionHistory.forEach((day) => {
    day.refeicoes.forEach((meal) => {
      meal.itens.forEach((item) => {
        if (!foodFrequency[item.food_id]) foodFrequency[item.food_id] = { nome: item.nome, count: 0, calorias: 0 }
        foodFrequency[item.food_id].count++
        foodFrequency[item.food_id].calorias += item.calorias
      })
    })
  })
  const topFoods = Object.values(foodFrequency).sort((a, b) => b.count - a.count).slice(0, 5)

  const mediaCaloriasConsumidas = logs.length
    ? Math.round(logs.reduce((acc, l) => acc + l.calorias_consumidas, 0) / logs.length)
    : 0

  return (
    <main className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <Link href="/" className="text-muted-foreground hover:text-foreground text-sm mb-2 inline-block">
              ← Voltar para Home
            </Link>
            <h1 className="text-2xl md:text-3xl font-bold">Nutrição Avançada</h1>
            <p className="text-muted-foreground">Planeje suas refeições e acompanhe sua nutrição</p>
          </div>
          {activeTab === "refeicoes" && (
            <div className="flex items-center gap-3">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-2 bg-background border border-border rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
              />
            </div>
          )}
        </div>

        {!foodsLoading && foods.length === 0 && (
          <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-amber-500">Nenhum alimento cadastrado</p>
              <p className="text-sm text-muted-foreground mt-1">
                Execute o seed de alimentos ou adicione alimentos manualmente na aba &quot;Alimentos&quot;.
              </p>
            </div>
          </div>
        )}

        {msg && (
          <div className={`mb-4 p-3 rounded-lg text-sm ${/sucesso|adicionado|atualizado|excluído/.test(msg) ? "bg-green-500/20 text-green-500" : "bg-destructive/20 text-destructive"}`}>
            {msg}
          </div>
        )}

        <div className="flex gap-2 mb-6 border-b border-border">
          <button
            onClick={() => setActiveTab("refeicoes")}
            className={`px-4 py-2 font-medium transition-colors ${activeTab === "refeicoes" ? "border-b-2 border-orange-500 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            Refeições
          </button>
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`px-4 py-2 font-medium transition-colors ${activeTab === "dashboard" ? "border-b-2 border-orange-500 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab("alimentos")}
            className={`px-4 py-2 font-medium transition-colors flex items-center gap-2 ${activeTab === "alimentos" ? "border-b-2 border-orange-500 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            Alimentos
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
          </div>
        ) : activeTab === "refeicoes" ? (
          <RefeicoesTab
            dailyNutrition={dailyNutrition}
            foods={foods}
            onAddMeal={() => setShowMealModal(true)}
            onOpenFoodPicker={(mealId) => { setSelectedMealId(mealId); setShowFoodModal(true) }}
            onRemoveMeal={removeMeal}
            onRemoveFoodFromMeal={removeFoodFromMeal}
          />
        ) : activeTab === "dashboard" ? (
          <DashboardTab
            mediaCaloriasConsumidas={mediaCaloriasConsumidas}
            diasRegistrados={nutritionHistory.length}
            refeicoesHoje={dailyNutrition?.refeicoes.length || 0}
            alimentosCadastrados={foods.length}
            macroData={macroData}
            topFoods={topFoods}
            historyChartData={historyChartData}
          />
        ) : (
          <AlimentosTab
            availableCategories={availableCategories}
            foodSearchTerm={foodSearchTerm}
            setFoodSearchTerm={setFoodSearchTerm}
            foodFilterCategory={foodFilterCategory}
            setFoodFilterCategory={setFoodFilterCategory}
            foodListFiltered={foodListFiltered}
            onEditFood={startEditFood}
            onDeleteFood={deleteFood}
            onNewFood={() => setShowNewFoodModal(true)}
          />
        )}

        {showMealModal && (
          <MealModal
            newMealName={newMealName}
            setNewMealName={setNewMealName}
            saving={saving}
            onSave={addMeal}
            onClose={() => { setShowMealModal(false); setNewMealName("") }}
          />
        )}

        {showFoodModal && (
          <FoodPickerModal
            availableCategories={availableCategories}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            filteredFoods={filteredFoods}
            selectedFood={selectedFood}
            setSelectedFood={setSelectedFood}
            foodQuantity={foodQuantity}
            setFoodQuantity={setFoodQuantity}
            quantityType={quantityType}
            setQuantityType={setQuantityType}
            saving={saving}
            onClose={() => { setShowFoodModal(false); setSelectedFood(null); setFoodQuantity(""); setSearchTerm(""); setSelectedCategory("Todos") }}
            onAdd={addFoodToMeal}
          />
        )}

        {showNewFoodModal && (
          <FoodFormModal
            isEditing={!!editingFood}
            form={foodFormData}
            setForm={setFoodFormData}
            saving={saving}
            onSave={addNewFood}
            onClose={resetFoodForm}
          />
        )}
      </div>
    </main>
  )
}
