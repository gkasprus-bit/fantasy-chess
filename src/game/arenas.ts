import type { RaceId } from './races'

/**
 * Arenas: the place where the battle happens. Each race will get its own.
 * The battle takes place in the arena of the race that moves first (White).
 */
export type ArenaId = 'default' | 'mine' | 'graveyard'

export type ArenaInfo = {
  id: ArenaId
  name: string
  /** Look of the board squares */
  board: 'wood' | 'stone'
  /** Has bridges: the armies march in over them before the match */
  entrance: boolean
}

export const ARENAS: Record<ArenaId, ArenaInfo> = {
  default: { id: 'default', name: 'Sala treningowa', board: 'wood', entrance: false },
  mine: { id: 'mine', name: 'Kopalnia krasnoludów', board: 'stone', entrance: true },
  graveyard: { id: 'graveyard', name: 'Cmentarz nieumarłych', board: 'stone', entrance: true },
}

const ARENA_FOR_RACE: Partial<Record<RaceId, ArenaId>> = {
  dwarves: 'mine',
  undead: 'graveyard',
}

/** Arena for a game: the home of the race playing White; races without an arena yet use the default one. */
export function arenaFor(whiteRace: RaceId): ArenaInfo {
  return ARENAS[ARENA_FOR_RACE[whiteRace] ?? 'default']
}
