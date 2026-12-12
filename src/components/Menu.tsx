import { useState } from 'react'
import type { Color } from 'chess.js'
import { MODES, RACE_LIST, TEAM, type GameMode, type RaceId } from '../game/races'

export type GameSettings = {
  mode: GameMode
  races: Record<Color, RaceId>
}

export function Menu({ initial, onStart }: { initial: GameSettings; onStart: (s: GameSettings) => void }) {
  const [mode, setMode] = useState<GameMode>(initial.mode)
  const [races, setRaces] = useState(initial.races)

  return (
    <div className="menu">
      <h1 className="title">Szachy Fantasy</h1>

      <section className="panel">
        <h2>Tryb gry</h2>
        <div className="options">
          {MODES.map((m) => (
            <button
              key={m.id}
              className={`option ${mode === m.id ? 'active' : ''}`}
              disabled={!m.available}
              onClick={() => setMode(m.id)}
            >
              <strong>{m.name}</strong>
              <span>{m.available ? m.description : 'Wkrótce'}</span>
            </button>
          ))}
        </div>
      </section>

      {(['w', 'b'] as Color[]).map((color) => (
        <section className="panel" key={color}>
          <h2>
            <span className="swatch" style={{ background: TEAM[color].main, borderColor: TEAM[color].trim }} />
            {TEAM[color].name}: wybierz rasę
          </h2>
          <div className="options">
            {RACE_LIST.map((r) => (
              <button
                key={r.id}
                className={`option race ${races[color] === r.id ? 'active' : ''}`}
                onClick={() => setRaces((prev) => ({ ...prev, [color]: r.id }))}
              >
                <span className="swatch" style={{ background: r.skin, borderColor: r.accent }} />
                <strong>{r.name}</strong>
              </button>
            ))}
          </div>
        </section>
      ))}

      <button className="btn play" onClick={() => onStart({ mode, races })}>
        Graj
      </button>
    </div>
  )
}
