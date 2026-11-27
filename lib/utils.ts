import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** "2026-11-14" ou "2026-11-14T03:00:00.000Z" -> "14/11" (rótulo de eixo dos gráficos). */
export function diaMes(data: string): string {
  return String(data).slice(5, 10).split('-').reverse().join('/')
}
