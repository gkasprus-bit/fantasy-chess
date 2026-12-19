import { useEffect, useState } from 'react'
import { unlockAudio } from './game/sound'
import { Scene } from './components/Scene'
import { MainMenu, RaceSelect, type GameSettings } from './components/Menu'
import { useChessGame, type AnimSpeed, type GameStatus } from './game/useChessGame'
import { RACES } from './game/races'
import { arenaFor } from './game/arenas'
import { useComputerOpponent } from './game/ai/useComputerOpponent'
import { LEVELS } from './game/ai/engine'
import { AccountScreen } from './components/online/AccountScreen'
import { RankingScreen } from './components/online/RankingScreen'
import { FpsCounter } from './components/FpsCounter'
import { Welcome } from './components/Welcome'
import { defaultQuality, type Quality } from './game/quality'

function statusText(s: GameStatus, vsComputer: boolean): string {
  if (vsComputer) {
    // The player is always White against the computer
    if (s.checkmate) return s.turn === 'w' ? 'Szach-mat! Wygrywa komputer' : 'Szach-mat! Wygrywasz!'
    if (s.stalemate) return 'Pat, czyli remis'
    if (s.draw) return 'Remis'
    const whose = s.turn === 'w' ? 'Twój ruch' : 'Komputer myśli…'
    return s.inCheck ? `Szach! ${whose}` : whose
  }
  const side = s.turn === 'w' ? 'Białe' : 'Czarne'
  if (s.checkmate) return `Szach-mat! Wygrywają ${s.turn === 'w' ? 'Czarne' : 'Białe'}`
  if (s.stalemate) return 'Pat, czyli remis'
  if (s.draw) return 'Remis'
  if (s.inCheck) return `Szach! Ruch: ${side}`
  return `Ruch: ${side}`
}

const SPEED_LABEL: Record<AnimSpeed, string> = { normal: 'Animacje: normalne', fast: 'Animacje: szybkie', off: 'Animacje: wyłączone' }
const NEXT_SPEED: Record<AnimSpeed, AnimSpeed> = { normal: 'fast', fast: 'off', off: 'normal' }

export default function App() {
  const [animSpeed, setAnimSpeed] = useState<AnimSpeed>('normal')
  const [sound, setSound] = useState(true)
  const [quality, setQuality] = useState<Quality>(defaultQuality)
  // Browsers allow sound only after the first tap on the page.
  useEffect(() => {
    window.addEventListener('pointerdown', unlockAudio, { once: true })
    return () => window.removeEventListener('pointerdown', unlockAudio)
  }, [])
  const [settings, setSettings] = useState<GameSettings>({
    mode: 'local',
    races: { w: 'dwarves', b: 'orcs' },
    level: 'medium',
  })
  const [screen, setScreen] = useState<'menu' | 'races' | 'game' | 'profile' | 'ranking'>('menu')
  const vsComputer = settings.mode === 'computer'
  // Against the computer the player is White and the computer plays Black
  const game = useChessGame(animSpeed, settings.races, vsComputer ? 'w' : null)
  useComputerOpponent(game, vsComputer && screen === 'game' ? 'b' : null, settings.level)
  // Lets Claude's test scripts make moves without clicking on the 3D board (development only).
  if (import.meta.env.DEV) (window as unknown as { __game: typeof game }).__game = game
  // Every new match gets a fresh welcome message (the key restarts it)
  const [match, setMatch] = useState(0)

  if (screen === 'profile') return <AccountScreen onBack={() => setScreen('menu')} />
  if (screen === 'ranking') return <RankingScreen onBack={() => setScreen('menu')} />

  if (screen === 'menu') {
    return (
      <MainMenu
        onPlay={(mode) => {
          setSettings((prev) => ({ ...prev, mode }))
          setScreen('races')
        }}
        onProfile={() => setScreen('profile')}
        onRanking={() => setScreen('ranking')}
      />
    )
  }

  if (screen === 'races') {
    return (
      <RaceSelect
        initial={settings.races}
        vsComputer={vsComputer}
        initialLevel={settings.level}
        onBack={() => setScreen('menu')}
        onStart={(races, level) => {
          setSettings((prev) => ({ ...prev, races, level }))
          game.newGame(arenaFor(races.w).entrance)
          setMatch((m) => m + 1)
          setScreen('game')
        }}
      />
    )
  }

  return (
    <div className="app">
      <Scene game={game} races={settings.races} sound={sound} quality={quality} />
      <Welcome key={match} onDone={game.beginEntrance} />
      <FpsCounter />
      <div className="hud">
        <button className="btn" onClick={() => setScreen('menu')}>
          Menu
        </button>
        <div className="status">{statusText(game.status, vsComputer)}</div>
        <button
          className="btn"
          onClick={() => {
            game.newGame(arenaFor(settings.races.w).entrance)
            setMatch((m) => m + 1)
          }}
        >
          Nowa gra
        </button>
      </div>
      <div className="corner">
        <button className="btn small" onClick={() => setSound(!sound)}>
          {sound ? 'Dźwięk: wł.' : 'Dźwięk: wył.'}
        </button>
        <button className="btn small" onClick={() => setAnimSpeed(NEXT_SPEED[animSpeed])}>
          {SPEED_LABEL[animSpeed]}
        </button>
        <button className="btn small" onClick={() => setQuality(quality === 'high' ? 'low' : 'high')}>
          {quality === 'high' ? 'Grafika: wysoka' : 'Grafika: niska'}
        </button>
      </div>
      <div className="matchup">
        {vsComputer
          ? `${RACES[settings.races.w].name} (Ty) vs ${RACES[settings.races.b].name} (komputer, ${LEVELS[settings.level].name.toLowerCase()})`
          : `${RACES[settings.races.w].name} (białe) vs ${RACES[settings.races.b].name} (czarne)`}
      </div>
    </div>
  )
}
