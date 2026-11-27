import { Suspense } from "react"
import NutritionContent from "./nutrition-content"

function LoadingFallback() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
    </div>
  )
}

export default function NutritionPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <NutritionContent />
    </Suspense>
  )
}
