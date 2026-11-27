import {
  Dumbbell, Zap, Footprints, Bike, Waves, Activity, Flame,
  PersonStanding, Flower2, StretchHorizontal, Timer, Trophy, Sparkles,
  type LucideIcon,
} from "lucide-react"

// Cada ModalityConfig guarda só o nome do ícone (string), não o componente —
// mantém lib/workout-modalities utilizável em contexto sem React (rotas de
// API, testes). A resolução pro componente real acontece só aqui, na
// camada de UI.
const ICONS: Record<string, LucideIcon> = {
  Dumbbell, Zap, Footprints, Bike, Waves, Activity, Flame,
  PersonStanding, Flower2, StretchHorizontal, Timer, Trophy, Sparkles,
}

export function resolveModalityIcon(iconName: string): LucideIcon {
  return ICONS[iconName] ?? Activity
}

// Componente estável (em vez de resolver o ícone e usar a variável como tag
// JSX na hora) — evita o aviso do eslint-plugin-react-hooks sobre "criar
// componente durante o render" nos lugares onde isso apareceu.
export function ModalityIcon({ iconName, className }: { iconName: string; className?: string }) {
  const Icon = ICONS[iconName] ?? Activity
  return <Icon className={className} />
}
