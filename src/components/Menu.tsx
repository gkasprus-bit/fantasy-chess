import { useState, type CSSProperties } from 'react'
import type { Color } from 'chess.js'
import { MODES, RACES, type GameMode, type RaceId } from '../game/races'
import { arenaFor } from '../game/arenas'

export type GameSettings = {
  mode: GameMode
  races: Record<Color, RaceId>
}

/** Main menu: the painted picture of the four rulers around the board, with the game modes. */
export function MainMenu({ onPlay }: { onPlay: (mode: GameMode) => void }) {
  return (
    <div className="main-menu">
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

/** Picking the races: first White taps a portal, then Black taps another one. */
export function RaceSelect({ initial, onBack, onStart }: { initial: Record<Color, RaceId>; onBack: () => void; onStart: (races: Record<Color, RaceId>) => void }) {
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
      ? 'Czarne: wybierz rasę'
      : step === 'w'
        ? 'Białe: wybierz rasę'
        : `Walka na arenie: ${arenaFor(white!).name}`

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
              {side && <span className={`side-badge ${side}`}>{side === 'w' ? 'Białe' : 'Czarne'}</span>}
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
          <button className="menu-btn small primary" disabled={step !== 'done' || !white || !black} onClick={() => onStart({ w: white!, b: black! })}>
            Graj
          </button>
        </div>
      </div>
    </div>
  )
}
