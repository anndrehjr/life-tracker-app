// Reaproveita os tipos de lib/api-client.ts em vez de duplicar — antes desta
// decomposição, treinos/page.tsx tinha sua própria definição divergente
// (sem criado_em/atualizado_em) que nunca batia 100% com o que a API
// realmente retorna. Mesmo motivo pra DailyExercise/DailyWorkoutSession/
// DailyWorkout: duplicar esses tipos localmente foi exatamente o que causou
// o gap de "modalidade"/"dados_modalidade" ficar de fora até o build quebrar.
export type {
  WorkoutTemplate, TemplateExercicio as TemplateExercise,
  DailyExercise, DailyWorkoutSession, DailyWorkout,
} from "@/lib/api-client"

export interface ProgressionEntry {
  data: string
  peso: number
  series: number
  repeticoes: number
  volume_total: number
}

export interface ExerciseProgression {
  exercicio_id: string
  nome: string
  equipamento: string
  historico: ProgressionEntry[]
}

export interface UserMetabolismData {
  peso: number
  altura: number
  idade: number
  sexo: "masculino" | "feminino"
  nivel_atividade: "sedentario" | "leve" | "moderado" | "ativo" | "muito_ativo"
  tmb: number
  tdee: number
  atualizado_em: string
}
