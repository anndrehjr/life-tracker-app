"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Activity, Utensils, Brain, Pill, Dumbbell, LogOut, KeyRound } from "lucide-react"
import { DashboardSection } from "@/components/dashboard/DashboardSection"

const modules = [
  {
    id: "fitness",
    title: "Condicionamento Físico",
    description: "Acompanhe sua progressão de peso, déficit calórico, treinos e macros",
    icon: Activity,
    href: "/fitness",
    available: true,
    gradient: "from-emerald-500 to-teal-600",
    iconBg: "bg-emerald-500/20",
  },
  {
    id: "treinos",
    title: "Treinos",
    description: "Registre exercícios, calcule gasto calórico e acompanhe sua evolução",
    icon: Dumbbell,
    href: "/treinos",
    available: true,
    gradient: "from-cyan-500 to-blue-600",
    iconBg: "bg-cyan-500/20",
  },
  {
    id: "nutrition",
    title: "Nutrição Avançada",
    description: "Planejamento de refeições e análise nutricional detalhada",
    icon: Utensils,
    href: "/nutrition",
    available: true,
    gradient: "from-orange-500 to-amber-600",
    iconBg: "bg-orange-500/20",
  },
  {
    id: "supplements",
    title: "Suplementação",
    description: "Controle de vitaminas e suplementos diários",
    icon: Pill,
    href: "/supplements",
    available: true,
    gradient: "from-rose-500 to-pink-600",
    iconBg: "bg-rose-500/20",
  },
  {
    id: "mental",
    title: "Saúde Mental",
    description: "Meditação, humor e bem-estar emocional",
    icon: Brain,
    href: "#",
    available: false,
    gradient: "from-violet-500 to-purple-600",
    iconBg: "bg-violet-500/20",
  },
]

export default function Home() {
  const router = useRouter()
  const availableModules = modules.filter((m) => m.available)
  const comingSoonModules = modules.filter((m) => !m.available)

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" })
    router.replace("/login")
    router.refresh()
  }

  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 md:mb-12 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">Life Tracker</h1>
            <p className="text-muted-foreground text-lg">Sua central de monitoramento de saúde e bem-estar</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Link
              href="/conta"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground px-3 py-2 rounded-lg hover:bg-card transition-colors"
            >
              <KeyRound className="w-4 h-4" />
              <span className="hidden sm:inline">Conta</span>
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground px-3 py-2 rounded-lg hover:bg-card transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>

        <DashboardSection />

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {/* Available Modules */}
          {availableModules.map((module, index) => (
            <Link
              key={module.id}
              href={module.href}
              className={`group ${index === 0 ? "col-span-1 md:col-span-2 lg:col-span-2 lg:row-span-2" : "col-span-1 md:col-span-1"}`}
            >
              <div
                className={`relative h-full ${index === 0 ? "min-h-[280px] md:min-h-[400px]" : "min-h-[180px] md:min-h-[190px]"} rounded-2xl bg-gradient-to-br ${module.gradient} p-6 md:p-8 overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl`}
              >
                {/* Background Pattern */}
                <div className="absolute inset-0 opacity-10">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2" />
                  <div className="absolute bottom-0 left-0 w-48 h-48 bg-white rounded-full blur-3xl transform -translate-x-1/2 translate-y-1/2" />
                </div>

                {/* Content */}
                <div className="relative z-10 h-full flex flex-col justify-between">
                  <div>
                    <div className={`inline-flex p-3 rounded-xl ${module.iconBg} mb-4`}>
                      <module.icon className="w-8 h-8 text-white" />
                    </div>
                    <span className="inline-block px-3 py-1 text-xs font-medium bg-white/20 text-white rounded-full mb-4 ml-3">
                      Disponível
                    </span>
                    <h2 className={`${index === 0 ? "text-2xl md:text-3xl" : "text-xl"} font-bold text-white mb-3`}>
                      {module.title}
                    </h2>
                    <p className="text-white/80 text-base max-w-md">{module.description}</p>
                  </div>

                  <div className="flex items-center gap-2 text-white font-medium mt-6">
                    <span>Acessar</span>
                    <svg
                      className="w-5 h-5 transform transition-transform group-hover:translate-x-1"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </div>
                </div>
              </div>
            </Link>
          ))}

          {/* Coming Soon Modules */}
          {comingSoonModules.map((module) => (
            <div
              key={module.id}
              className="group relative h-[180px] md:h-[190px] rounded-2xl bg-card border border-border p-5 overflow-hidden transition-all duration-300 hover:border-muted-foreground/30"
            >
              {/* Gradient overlay on hover */}
              <div
                className={`absolute inset-0 bg-gradient-to-br ${module.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}
              />

              <div className="relative z-10 h-full flex flex-col">
                <div className="flex items-start justify-between mb-3">
                  <div className={`p-2.5 rounded-xl bg-muted`}>
                    <module.icon className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <span className="px-2 py-1 text-xs font-medium bg-muted text-muted-foreground rounded-full">
                    Em breve
                  </span>
                </div>

                <h3 className="text-base font-semibold text-foreground mb-1.5">{module.title}</h3>
                <p className="text-sm text-muted-foreground line-clamp-2">{module.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Integration Info */}
        <div className="mt-8 p-4 bg-card border border-border rounded-xl">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex -space-x-2">
              <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center">
                <Activity className="w-4 h-4 text-white" />
              </div>
              <div className="w-8 h-8 rounded-full bg-cyan-500 flex items-center justify-center">
                <Dumbbell className="w-4 h-4 text-white" />
              </div>
              <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center">
                <Utensils className="w-4 h-4 text-white" />
              </div>
            </div>
            <span className="font-medium">Módulos Integrados</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Treinos, Nutrição e Fitness estão integrados. Os treinos calculam automaticamente o gasto calórico (TMB + exercício) 
            e sincronizam com o Fitness. A Nutrição também envia dados de calorias consumidas para calcular o déficit.
          </p>
        </div>

        {/* Footer Info */}
        <div className="mt-8 md:mt-12 text-center">
          <p className="text-sm text-muted-foreground">
            Novos módulos serão liberados em breve. Fique atento às atualizações.
          </p>
        </div>
      </div>
    </main>
  )
}
