import { useState, type CSSProperties } from 'react'
import type { Color } from 'chess.js'
import { MODES, RACES, type GameMode, type RaceId } from '../game/races'
import { arenaFor } from '../game/arenas'
import { LEVELS, type Level } from '../game/ai/engine'
import { LoginBadge } from './online/LoginBadge'

export type GameSettings = {
  mode: GameMode
  races: Record<Color, RaceId>
  /** Strength of the computer opponent */
  level: Level
}

const NEXT_LEVEL: Record<Level, Level> = { easy: 'medium', medium: 'hard', hard: 'easy' }

/** Main menu: the painted picture of the four rulers around the board, with the game modes. */
export function MainMenu({ onPlay, onProfile, onRanking }: { onPlay: (mode: GameMode) => void; onProfile: () => void; onRanking: () => void }) {
  return (
    <div className="main-menu">
      <LoginBadge onClick={onProfile} />
      <header className="title-wrap">
        <h1 className="game-title">Fantasy Chess</h1>
        <div className="title-flourish" />
      </header>
      <div className="menu-buttons">
        {MODES.map((m) => (
          <button key={m.id} className="menu-btn" disabled={!m.available} onClick={() => onPlay(m.id)}>
            <strong>{m.name}</strong>
            <span>{m.available ? m.description : 'Wkrótce'}</span>
          </button>
        ))}
        <div className="menu-row">
          <button className="menu-btn small" onClick={onProfile}>
            Profil
          </button>
          <button className="menu-btn small" onClick={onRanking}>
            Ranking
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * The four portals of the race picture, left to right, and where they are on it
 * (as % of the picture's width and height, so they stay in place at any screen size).
 */
const PORTALS: { race: RaceId; left: number }[] = [
  { race: 'orcs', left: 6.0 },
  { race: 'elves', left: 28.1 },
  { race: 'undead', left: 51.1 },
  { race: 'dwarves', left: 74.2 },
]
const PORTAL = { top: 7.4, width: 20.6, height: 82.4 }
/** The empty name plate under each portal, relative to the portal */
const PLATE = { top: 87.2, height: 10 }

/**
 * Position of a portal on the wide picture, plus (for upright phones, where the portals are
 * shown as separate cards) which part of the picture each card shows as its background.
 */
function portalStyle(left: number): CSSProperties {
  const kx = 100 / PORTAL.width
  const ky = 100 / PORTAL.height
  return {
    left: `${left}%`,
    top: `${PORTAL.top}%`,
    width: `${PORTAL.width}%`,
    height: `${PORTAL.height}%`,
    ['--bg-size' as string]: `${kx * 100}% ${ky * 100}%`,
    ['--bg-pos' as string]: `${(left * kx) / (kx - 1)}% ${(PORTAL.top * ky) / (ky - 1)}%`,
  }
}

type Step = 'w' | 'b' | 'done'

/**
 * Picking the races: first White taps a portal, then Black taps another one.
 * Against the computer the player is White (moves first) and also picks the computer's race and strength.
 */
export function RaceSelect({
  initial,
  vsComputer,
  initialLevel,
  onBack,
  onStart,
}: {
  initial: Record<Color, RaceId>
  vsComputer: boolean
  initialLevel: Level
  onBack: () => void
  onStart: (races: Record<Color, RaceId>, level: Level) => void
}) {
  const [level, setLevel] = useState<Level>(initialLevel)
  const [white, setWhite] = useState<RaceId | null>(initial.w)
  const [black, setBlack] = useState<RaceId | null>(initial.b)
  const [step, setStep] = useState<Step>('done')

  const pick = (race: RaceId) => {
    if (step === 'b') {
      if (race === white) return // a race can't fight itself
      setBlack(race)
      setStep('done')
    } else {
      // Choosing (again) from the start: this race plays White, Black chooses next.
      setWhite(race)
      setBlack(null)
      setStep('b')
    }
  }

  const heading =
    step === 'b'
      ? vsComputer
        ? 'Wybierz rasę komputera'
        : 'Czarne: wybierz rasę'
      : step === 'w'
        ? vsComputer
          ? 'Wybierz swoją rasę'
          : 'Białe: wybierz rasę'
        : `Walka na arenie: ${arenaFor(white!).name}`
  const badge = (side: Color) => (vsComputer ? (side === 'w' ? 'Ty' : 'Komputer') : side === 'w' ? 'Białe' : 'Czarne')

  return (
    <div className="race-select">
      <div className="race-stage">
        <div className="race-heading">{heading}</div>
        {PORTALS.map(({ race, left }) => {
          const side = race === white ? 'w' : race === black ? 'b' : null
          const blocked = step === 'b' && race === white
          return (
            <button
              key={race}
              className={`portal ${side ? `chosen-${side}` : ''} ${blocked ? 'blocked' : ''}`}
              style={portalStyle(left)}
              onClick={() => pick(race)}
              aria-label={RACES[race].name}
            >
              {side && <span className={`side-badge ${side}`}>{badge(side)}</span>}
              <span className="plate" style={{ top: `${PLATE.top}%`, height: `${PLATE.height}%` }}>
                <strong>{RACES[race].name}</strong>
              </span>
            </button>
          )
        })}
        <div className="race-actions">
          <button className="menu-btn small" onClick={onBack}>
            Wstecz
          </button>
          {step !== 'done' && white && (
            <button className="menu-btn small" onClick={() => setStep('w')}>
              Od nowa
            </button>
          )}
          {vsComputer && (
            <button className="menu-btn small" onClick={() => setLevel(NEXT_LEVEL[level])} title="Siła komputera">
              Poziom: {LEVELS[level].name}
            </button>
          )}
          <button className="menu-btn small primary" disabled={step !== 'done' || !white || !black} onClick={() => onStart({ w: white!, b: black! }, level)}>
            Graj
          </button>
        </div>
      </div>
    </div>
  )
}
