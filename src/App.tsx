import { useEffect, useRef, useState } from 'react'
import type { Color, Square } from 'chess.js'
import { unlockAudio } from './game/sound'
import { Scene } from './components/Scene'
import { MainMenu, RaceSelect, type GameSettings } from './components/Menu'
import { useChessGame, type AnimSpeed, type GameStatus } from './game/useChessGame'
import { RACES, type RaceId } from './game/races'
import { arenaFor } from './game/arenas'
import { useComputerOpponent } from './game/ai/useComputerOpponent'
import { LEVELS } from './game/ai/engine'
import { AccountScreen } from './components/online/AccountScreen'
import { RankingScreen } from './components/online/RankingScreen'
import { OnlineLobby } from './components/online/OnlineLobby'
import { OnlineHud, useNickname } from './components/online/OnlineHud'
import { useOnlineMatch, type Match } from './online/match'
import { FpsCounter } from './components/FpsCounter'
import { Welcome } from './components/Welcome'
import { defaultQuality, type Quality } from './game/quality'

function statusText(s: GameStatus, vsComputer: boolean, online: Color | null): string {
  if (online) {
    if (s.checkmate) return s.turn === online ? 'Szach-mat! Przegrywasz' : 'Szach-mat! Wygrywasz!'
    if (s.stalemate) return 'Pat, czyli remis'
    if (s.draw) return 'Remis'
    const whose = s.turn === online ? 'Twój ruch' : 'Ruch przeciwnika'
    return s.inCheck ? `Szach! ${whose}` : whose
  }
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
  const [screen, setScreen] = useState<'menu' | 'races' | 'game' | 'profile' | 'ranking' | 'lobby'>('menu')
  const vsComputer = settings.mode === 'computer'
  // Online: which match, who I am and which colour I play (known when the match starts)
  const [online, setOnline] = useState<{ id: string; me: string; color: Color; chosenRace: RaceId } | null>(null)
  const isOnline = settings.mode === 'online' && !!online
  // The player's taps are sent to the server through this (set below, once the online hook exists)
  const sendMove = useRef<(from: Square, to: Square) => void>(undefined)
  // Against the computer the player is White and the computer plays Black; online, my colour
  const game = useChessGame(animSpeed, settings.races, vsComputer ? 'w' : isOnline ? online.color : null, (from, to) => sendMove.current?.(from, to))
  useComputerOpponent(game, vsComputer && screen === 'game' ? 'b' : null, settings.level)
  const onlineMatch = useOnlineMatch(isOnline && screen === 'game' ? online.id : null, online?.me ?? null, game)
  sendMove.current = isOnline ? onlineMatch.sendMove : undefined
  const opponentId = !onlineMatch.match || !online ? null : online.color === 'w' ? onlineMatch.match.black : onlineMatch.match.white
  const opponentName = useNickname(opponentId)
  const onlineActive = isOnline && onlineMatch.match?.status === 'active'
  // Lets Claude's test scripts make moves without clicking on the 3D board (development only).
  if (import.meta.env.DEV) (window as unknown as { __game: typeof game }).__game = game
  // Every new match gets a fresh welcome message (the key restarts it)
  const [match, setMatch] = useState(0)

  /** An online match begins (or I come back to one): set up the board and the armies */
  const startOnline = (m: Match, me: string, chosenRace: RaceId) => {
    const color: Color = m.white === me ? 'w' : 'b'
    const races = { w: m.white_race!, b: m.black_race! }
    setSettings((prev) => ({ ...prev, mode: 'online', races }))
    setOnline({ id: m.id, me, color, chosenRace })
    if (m.moves.length) game.loadMoves(m.moves)
    else game.newGame(arenaFor(races.w).entrance)
    setMatch((n) => n + 1)
    setScreen('game')
  }

  if (screen === 'lobby') return <OnlineLobby onBack={() => setScreen('menu')} onLogin={() => setScreen('profile')} onStart={startOnline} />
  if (screen === 'profile') return <AccountScreen onBack={() => setScreen('menu')} />
  if (screen === 'ranking') return <RankingScreen onBack={() => setScreen('menu')} />

  if (screen === 'menu') {
    return (
      <MainMenu
        onPlay={(mode) => {
          setSettings((prev) => ({ ...prev, mode }))
          setOnline(null)
          setScreen(mode === 'online' ? 'lobby' : 'races')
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
        <button
          className="btn"
          onClick={async () => {
            // Walking out of a running online game is a loss (abandonment)
            if (onlineActive) {
              if (!window.confirm('Wyjście z trwającej partii online liczy się jako porażka (opuszczenie gry). Wyjść?')) return
              await onlineMatch.leave()
            }
            setScreen('menu')
          }}
        >
          Menu
        </button>
        <div className="status">
          {isOnline && onlineMatch.match?.status === 'finished' ? 'Koniec partii' : statusText(game.status, vsComputer, isOnline ? online.color : null)}
        </div>
        {isOnline ? (
          <button
            className="btn"
            disabled={!onlineActive}
            onClick={() => window.confirm('Na pewno się poddajesz?') && onlineMatch.resign()}
          >
            Poddaj się
          </button>
        ) : (
          <button
            className="btn"
            onClick={() => {
              game.newGame(arenaFor(settings.races.w).entrance)
              setMatch((m) => m + 1)
            }}
          >
            Nowa gra
          </button>
        )}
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
      {isOnline && (
        <OnlineHud
          match={onlineMatch.match}
          myColor={online.color}
          error={onlineMatch.error}
          opponentSilentMs={onlineMatch.opponentSilentMs}
          raceNote={
            settings.races[online.color] !== online.chosenRace
              ? `Przeciwnik też wybrał rasę ${RACES[online.chosenRace].name}, więc grasz rasą ${RACES[settings.races[online.color]].name}.`
              : null
          }
          onClaim={onlineMatch.claim}
          onMenu={() => setScreen('menu')}
          onAgain={() => setScreen('lobby')}
        />
      )}
      <div className="matchup">
        {isOnline
          ? `${RACES[settings.races[online.color]].name} (Ty) vs ${RACES[settings.races[online.color === 'w' ? 'b' : 'w']].name} (${opponentName ?? 'przeciwnik'})`
          : vsComputer
          ? `${RACES[settings.races.w].name} (Ty) vs ${RACES[settings.races.b].name} (komputer, ${LEVELS[settings.level].name.toLowerCase()})`
          : `${RACES[settings.races.w].name} (białe) vs ${RACES[settings.races.b].name} (czarne)`}
      </div>
    </div>
  )
}
