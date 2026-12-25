import type { Color } from 'chess.js'

export type RaceId = 'dwarves' | 'orcs' | 'undead' | 'elves'

/** What a figure bleeds when it is hit. `glow` > 0 = it shines (magic, molten stone). */
export type Blood = { color: string; glow: number }

export type Race = {
  id: RaceId
  name: string
  /** Main colour of placeholder bodies */
  body: string
  /** Metal / decoration colour */
  accent: string
  /** Skin colour, for character models */
  skin: string
  blood: Blood
}

/** Playable races. Both players may pick the same one. */
export const RACES: Record<RaceId, Race> = {
  dwarves: { id: 'dwarves', name: 'Krasnoludy', body: '#8a8f99', accent: '#c48a2c', skin: '#e0a882', blood: { color: '#6e0505', glow: 0 } },
  orcs: { id: 'orcs', name: 'Orkowie', body: '#4f3a2a', accent: '#7a1f1a', skin: '#5f8f3a', blood: { color: '#5c0606', glow: 0 } },
  undead: { id: 'undead', name: 'Nieumarli', body: '#d8d0b8', accent: '#3fbf6a', skin: '#c9c2a8', blood: { color: '#2f8a14', glow: 0.25 } },
  elves: { id: 'elves', name: 'Mroczne elfy', body: '#3b2a55', accent: '#b9b9d6', skin: '#9a86c4', blood: { color: '#6a0420', glow: 0 } },
}

export const RACE_LIST = Object.values(RACES)

/**
 * Team colours tell the two armies apart, which matters when both play the same race.
 * Black's characters get a darker tint; later shields and banners show the team colour too.
 */
export const TEAM: Record<Color, { name: string; main: string; trim: string; tint: string | null }> = {
  w: { name: 'Białe', main: '#e9e0c8', trim: '#d4a63a', tint: null },
  // No darkening: both sides always play different races, so the armies differ anyway.
  b: { name: 'Czarne', main: '#2a2028', trim: '#a3262e', tint: null },
}

export type GameMode = 'local' | 'computer' | 'online'

export const MODES: { id: GameMode; name: string; description: string; available: boolean }[] = [
  { id: 'local', name: 'Na jednym telefonie', description: 'Dwie osoby, jeden ekran', available: true },
  { id: 'computer', name: 'Z komputerem', description: 'Graj przeciwko telefonowi', available: true },
  { id: 'online', name: 'Online', description: 'Graj z kimś przez internet', available: true },
]
