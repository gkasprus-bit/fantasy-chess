import { useState } from 'react'
import { Scene } from './components/Scene'
import { Menu, type GameSettings } from './components/Menu'
import { useChessGame, type GameStatus } from './game/useChessGame'
import { RACES } from './game/races'

function statusText(s: GameStatus): string {
  const side = s.turn === 'w' ? 'Białe' : 'Czarne'
  if (s.checkmate) return `Szach-mat! Wygrywają ${s.turn === 'w' ? 'Czarne' : 'Białe'}`
  if (s.stalemate) return 'Pat, czyli remis'
  if (s.draw) return 'Remis'
  if (s.inCheck) return `Szach! Ruch: ${side}`
  return `Ruch: ${side}`
}

export default function App() {
  const game = useChessGame()
  const [screen, setScreen] = useState<'menu' | 'game'>('menu')
  const [settings, setSettings] = useState<GameSettings>({
    mode: 'local',
    races: { w: 'dwarves', b: 'orcs' },
  })

  if (screen === 'menu') {
    return (
      <Menu
        initial={settings}
        onStart={(s) => {
          setSettings(s)
          game.newGame()
          setScreen('game')
        }}
      />
    )
  }

  return (
    <div className="app">
      <Scene game={game} races={settings.races} />
      <div className="hud">
        <button className="btn" onClick={() => setScreen('menu')}>
          Menu
        </button>
        <div className="status">{statusText(game.status)}</div>
        <button className="btn" onClick={game.newGame}>
          Nowa gra
        </button>
      </div>
      <div className="matchup">
        {RACES[settings.races.w].name} (białe) vs {RACES[settings.races.b].name} (czarne)
      </div>
    </div>
  )
}
