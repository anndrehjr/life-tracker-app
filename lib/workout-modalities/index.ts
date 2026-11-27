import type { ModalityConfig, ModalityId } from "./types"
import { musculacaoConfig } from "./musculacao"
import { corridaConfig } from "./corrida"
import { caminhadaConfig } from "./caminhada"
import { ciclismoConfig } from "./ciclismo"
import { natacaoConfig } from "./natacao"
import { funcionalConfig } from "./funcional"
import { crossfitConfig } from "./crossfit"
import { pilatesConfig } from "./pilates"
import { yogaConfig } from "./yoga"
import { alongamentoConfig } from "./alongamento"
import { hiitConfig } from "./hiit"
import { esportesConfig } from "./esportes"
import { outroConfig } from "./outro"

export const MODALITIES: Record<ModalityId, ModalityConfig> = {
  musculacao: musculacaoConfig,
  corrida: corridaConfig,
  caminhada: caminhadaConfig,
  ciclismo: ciclismoConfig,
  natacao: natacaoConfig,
  funcional: funcionalConfig,
  crossfit: crossfitConfig,
  pilates: pilatesConfig,
  yoga: yogaConfig,
  alongamento: alongamentoConfig,
  hiit: hiitConfig,
  esportes: esportesConfig,
  outro: outroConfig,
}

export const MODALITY_LIST: ModalityConfig[] = Object.values(MODALITIES)

export function getModality(id: string): ModalityConfig {
  return MODALITIES[id as ModalityId] ?? MODALITIES.musculacao
}

export type { ModalityConfig, ModalityId, ModalityFieldDef, CalcularCaloriasParams, IntensidadeGeral } from "./types"
export { INTENSIDADES_GERAIS } from "./types"
