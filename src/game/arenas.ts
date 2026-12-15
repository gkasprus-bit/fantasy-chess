import type { RaceId } from './races'

/**
 * Arenas: the place where the battle happens. Each race will get its own.
 * The battle takes place in the arena of the race that moves first (White).
 */
export type ArenaId = 'default' | 'mine'

export type ArenaInfo = {
  id: ArenaId
  name: string
  /** Look of the board squares */
  board: 'wood' | 'stone'
  /** How far the player may zoom the camera out (keeps the camera inside a cave) */
  maxCameraDistance: number
}

export const ARENAS: Record<ArenaId, ArenaInfo> = {
  default: { id: 'default', name: 'Sala treningowa', board: 'wood', maxCameraDistance: 28 },
  mine: { id: 'mine', name: 'Kopalnia krasnoludów', board: 'stone', maxCameraDistance: 17 },
}

const ARENA_FOR_RACE: Partial<Record<RaceId, ArenaId>> = {
  dwarves: 'mine',
}

/** Arena for a game: the home of the race playing White; races without an arena yet use the default one. */
export function arenaFor(whiteRace: RaceId): ArenaInfo {
  return ARENAS[ARENA_FOR_RACE[whiteRace] ?? 'default']
}
