import type { Color } from 'chess.js'
import type { MoveRecord } from './useChessGame'
import type { RaceId } from './races'
import type { Level } from './ai/engine'

/**
 * The unfinished offline game (one phone, or against the computer), remembered on the device
 * (localStorage), so closing the page or the phone killing it in the background doesn't lose it.
 * Online games are kept on the server instead.
 */
export type SavedGame = {
  mode: 'local' | 'computer'
  races: Record<Color, RaceId>
  level: Level
  humanColor: Color
  moves: MoveRecord[]
}

const KEY = 'fc-partia'

export function loadSavedGame(): SavedGame | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const g = JSON.parse(raw) as SavedGame
    return Array.isArray(g.moves) && g.moves.length && g.races ? g : null
  } catch {
    return null
  }
}

export function saveGame(game: SavedGame) {
  try {
    localStorage.setItem(KEY, JSON.stringify(game))
  } catch {
    // Storage full or blocked (private mode): the game simply isn't remembered
  }
}

export function clearSavedGame() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // nothing to do
  }
}
