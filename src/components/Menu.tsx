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
  /** Against the computer: which side the player plays (White moves first) */
  humanColor: Color
}

const NEXT_LEVEL: Record<Level, Level> = { easy: 'medium', medium: 'hard', hard: 'extreme', extreme: 'easy' }

/** Main menu: the painted picture of the four rulers around the board, with the game modes. */
export function MainMenu({
  onPlay,
  onProfile,
  onRanking,
  music,
  onToggleMusic,
  onSettings,
  resume = null,
}: {
  onPlay: (mode: GameMode) => void
  onProfile: () => void
  onRanking: () => void
  music: boolean
  onToggleMusic: () => void
  onSettings: () => void
  /** An unfinished offline game remembered on the device */
  resume?: { text: string; onClick: () => void } | null
}) {
  return (
    <div className="main-menu">
      <button className="menu-music" onClick={onToggleMusic} aria-label={music ? 'Wyłącz muzykę' : 'Włącz muzykę'}>
        ♪ {music ? 'Muzyka: wł.' : 'Muzyka: wył.'}
      </button>
      <LoginBadge onClick={onProfile} />
      <header className="title-wrap">
        <h1 className="game-title">Fantasy Chess</h1>
        <div className="title-flourish" />
      </header>
      <div className="menu-buttons">
        {resume && (
          <button className="menu-btn resume" onClick={resume.onClick}>
            <strong>Dokończ partię</strong>
            <span>{resume.text}</span>
          </button>
        )}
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
          <button className="menu-btn small" onClick={onSettings}>
            Ustawienia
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
 * Against the computer the player first picks their own race, then the computer's, and also
 * chooses the computer's strength and whether they play White or Black.
 */
export function RaceSelect({
  initial,
  vsComputer,
  initialLevel,
  initialColor,
  onBack,
  onStart,
}: {
  initial: Record<Color, RaceId>
  vsComputer: boolean
  initialLevel: Level
  initialColor: Color
  onBack: () => void
  onStart: (races: Record<Color, RaceId>, level: Level, humanColor: Color) => void
}) {
  const [level, setLevel] = useState<Level>(initialLevel)
  const [humanColor, setHumanColor] = useState<Color>(initialColor)
  // Against the computer "white" and "black" below mean the player's race and the computer's race;
  // only when the game starts do they go to the right side of the board.
  const flipped = vsComputer && initialColor === 'b'
  const [white, setWhite] = useState<RaceId | null>(flipped ? initial.b : initial.w)
  const [black, setBlack] = useState<RaceId | null>(flipped ? initial.w : initial.b)
  const races = (): Record<Color, RaceId> => (vsComputer && humanColor === 'b' ? { w: black!, b: white! } : { w: white!, b: black! })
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
        : `Walka na arenie: ${arenaFor(races().w).name}`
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
              {LEVELS[level].name} · ok. {LEVELS[level].elo} Elo
            </button>
          )}
          {vsComputer && (
            <button className="menu-btn small" onClick={() => setHumanColor(humanColor === 'w' ? 'b' : 'w')} title="Białe zaczynają">
              Grasz: {humanColor === 'w' ? 'białymi' : 'czarnymi'}
            </button>
          )}
          <button className="menu-btn small primary" disabled={step !== 'done' || !white || !black} onClick={() => onStart(races(), level, humanColor)}>
            Graj
          </button>
        </div>
      </div>
    </div>
  )
}
