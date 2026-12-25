import type { RaceId } from './races'
import type { EntranceStyle } from './choreography'
import type { BoardStyle } from '../components/Board'

/**
 * Arenas: the place where the battle happens. Each race will get its own.
 * The battle takes place in the arena of the race that moves first (White).
 */
export type ArenaId = 'default' | 'mine' | 'graveyard' | 'camp' | 'castle'

export type ArenaInfo = {
  id: ArenaId
  name: string
  /** Look of the board squares */
  board: BoardStyle
  /** How the armies come onto the board before the match: over bridges, out of crypts, or not at all (null) */
  entrance: EntranceStyle | null
}

export const ARENAS: Record<ArenaId, ArenaInfo> = {
  default: { id: 'default', name: 'Sala treningowa', board: 'wood', entrance: null },
  mine: { id: 'mine', name: 'Kopalnia krasnoludów', board: 'stone', entrance: 'bridges' },
  graveyard: { id: 'graveyard', name: 'Cmentarz nieumarłych', board: 'grave', entrance: 'crypts' },
  camp: { id: 'camp', name: 'Obóz wojenny orków', board: 'plank', entrance: 'gates' },
  castle: { id: 'castle', name: 'Zamek mrocznych elfów', board: 'marble', entrance: 'portals' },
}

const ARENA_FOR_RACE: Partial<Record<RaceId, ArenaId>> = {
  dwarves: 'mine',
  undead: 'graveyard',
  orcs: 'camp',
  elves: 'castle',
}

/** Arena for a game: the home of the race playing White; races without an arena yet use the default one. */
export function arenaFor(whiteRace: RaceId): ArenaInfo {
  return ARENAS[ARENA_FOR_RACE[whiteRace] ?? 'default']
}
