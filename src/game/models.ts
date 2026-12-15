import type { PieceSymbol } from 'chess.js'
import type { RaceId } from './races'

/**
 * Real 3D character models (GLB files in public/models/).
 * A piece without an entry here uses the placeholder shapes.
 */
export const CHARACTER_MODELS: Partial<Record<RaceId, Partial<Record<PieceSymbol, { url: string; height: number }>>>> = {
  dwarves: {
    p: { url: '/models/Meshy_AI_dwarf_warrior_rigged_20261212_animate.glb', height: 0.85 },
  },
}

export function characterModel(race: RaceId, type: PieceSymbol) {
  return CHARACTER_MODELS[race]?.[type]
}
