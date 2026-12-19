import { useEffect, useRef, useState } from 'react'
import type { Color, Square } from 'chess.js'
import { playCheck, setSoundVolume, unlockAudio } from './game/sound'
import { playMusic, setMusicVolume } from './game/music'
import { useSettings } from './game/settings'
import { SettingsPanel } from './components/SettingsPanel'
import { Scene } from './components/Scene'
import { MainMenu, RaceSelect, type GameSettings } from './components/Menu'
import { useChessGame, type GameStatus, type PromotionPiece } from './game/useChessGame'
import { PromotionPicker } from './components/PromotionPicker'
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
import { clearSavedGame, loadSavedGame, saveGame } from './game/savedGame'

function statusText(s: GameStatus, computer: Color | null, online: Color | null): string {
  if (online) {
    if (s.checkmate) return s.turn === online ? 'Szach-mat! Przegrywasz' : 'Szach-mat! Wygrywasz!'
    if (s.stalemate) return 'Pat, czyli remis'
    if (s.draw) return 'Remis'
    const whose = s.turn === online ? 'Twój ruch' : 'Ruch przeciwnika'
    return s.inCheck ? `Szach! ${whose}` : whose
  }
  if (computer) {
    // `computer` = the side the computer plays
    if (s.checkmate) return s.turn === computer ? 'Szach-mat! Wygrywasz!' : 'Szach-mat! Wygrywa komputer'
    if (s.stalemate) return 'Pat, czyli remis'
    if (s.draw) return 'Remis'
    const whose = s.turn === computer ? 'Komputer myśli…' : 'Twój ruch'
    return s.inCheck ? `Szach! ${whose}` : whose
  }
  const side = s.turn === 'w' ? 'Białe' : 'Czarne'
  if (s.checkmate) return `Szach-mat! Wygrywają ${s.turn === 'w' ? 'Czarne' : 'Białe'}`
  if (s.stalemate) return 'Pat, czyli remis'
  if (s.draw) return 'Remis'
  if (s.inCheck) return `Szach! Ruch: ${side}`
  return `Ruch: ${side}`
}


/** Who gave up and who wins */
function resignText(side: Color, vsComputer: boolean): string {
  if (vsComputer) return 'Poddajesz się. Wygrywa komputer'
  return side === 'w' ? 'Białe się poddają. Wygrywają Czarne' : 'Czarne się poddają. Wygrywają Białe'
}

export default function App() {
  // The player's settings (sound, music, animations, graphics...), remembered on the device
  const [prefs, setPrefs] = useSettings()
  const { sound, music, quality, anim: animSpeed } = prefs
  useEffect(() => setSoundVolume(prefs.soundVolume), [prefs.soundVolume])
  useEffect(() => setMusicVolume(prefs.musicVolume), [prefs.musicVolume])
  // The settings window during a game
  const [showPrefs, setShowPrefs] = useState(false)
  // Browsers allow sound only after the first tap on the page.
  useEffect(() => {
    window.addEventListener('pointerdown', unlockAudio, { once: true })
    return () => window.removeEventListener('pointerdown', unlockAudio)
  }, [])
  // Opened from an invitation link (…/?gra=CODE): go straight to the online lobby with the code filled in
  const [invite, setInvite] = useState<string | null>(() => new URLSearchParams(window.location.search).get('gra')?.toUpperCase() ?? null)
  useEffect(() => {
    // Take the code out of the address, so refreshing the page later doesn't join again
    if (invite) window.history.replaceState(null, '', window.location.pathname)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [settings, setSettings] = useState<GameSettings>({
    mode: invite ? 'online' : 'local',
    races: { w: 'dwarves', b: 'orcs' },
    level: 'medium',
    humanColor: 'w',
  })
  const [screen, setScreen] = useState<'menu' | 'races' | 'game' | 'profile' | 'ranking' | 'lobby' | 'settings'>(invite ? 'lobby' : 'menu')
  const vsComputer = settings.mode === 'computer'
  // Online: which match, who I am and which colour I play (known when the match starts)
  const [online, setOnline] = useState<{ id: string; me: string; color: Color; chosenRace: RaceId } | null>(null)
  const isOnline = settings.mode === 'online' && !!online
  // The player's taps are sent to the server through this (set below, once the online hook exists)
  const sendMove = useRef<(from: Square, to: Square, promotion?: PromotionPiece) => void>(undefined)
  // The side the player plays: against the computer the chosen one, online the one the server gave
  const humanColor: Color | null = vsComputer ? settings.humanColor : isOnline ? online.color : null
  const computerColor: Color = settings.humanColor === 'w' ? 'b' : 'w'
  const game = useChessGame(animSpeed, settings.races, humanColor, (from, to, promotion) => sendMove.current?.(from, to, promotion))
  // Offline: the side that gave up (the game is over then)
  const [resigned, setResigned] = useState<Color | null>(null)
  const computer = useComputerOpponent(game, vsComputer && screen === 'game' && !resigned ? computerColor : null, settings.level)
  const onlineMatch = useOnlineMatch(isOnline && screen === 'game' ? online.id : null, online?.me ?? null, game)
  sendMove.current = isOnline ? onlineMatch.sendMove : undefined
  const opponentId = !onlineMatch.match || !online ? null : online.color === 'w' ? onlineMatch.match.black : onlineMatch.match.white
  const opponentName = useNickname(opponentId)
  const onlineActive = isOnline && onlineMatch.match?.status === 'active'

  // Music: the menu theme, and in a game the theme of the arena
  const musicTheme = screen === 'game' ? arenaFor(settings.races.w).id : 'menu'
  useEffect(() => playMusic(music ? musicTheme : null), [music, musicTheme])

  // Check and checkmate: a war horn (and a gong for mate) once the move's animation is over
  const { inCheck, checkmate } = game.status
  useEffect(() => {
    if (!sound || !inCheck || screen !== 'game') return
    const wait = game.busyMs()
    const t = window.setTimeout(() => playCheck(checkmate), Number.isFinite(wait) ? wait : 0)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.version, inCheck, checkmate])
  // Lets Claude's test scripts make moves without clicking on the 3D board (development only).
  if (import.meta.env.DEV) (window as unknown as { __game: typeof game }).__game = game
  // Every new match gets a fresh welcome message (the key restarts it)
  const [match, setMatch] = useState(0)

  // The unfinished offline game is remembered on the device after every move (and forgotten when it ends)
  const { plies } = game
  const over = checkmate || game.status.stalemate || game.status.draw || !!resigned
  useEffect(() => {
    if (screen !== 'game' || settings.mode === 'online') return
    if (over || plies === 0) clearSavedGame()
    else
      saveGame({ mode: settings.mode, races: settings.races, level: settings.level, humanColor: settings.humanColor, moves: game.history() })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.version, over, screen])

  /** Starts a fresh offline game with the current settings */
  const restart = () => {
    setResigned(null)
    game.newGame(arenaFor(settings.races.w).entrance)
    setMatch((m) => m + 1)
  }

  // "Cofnij": against the computer the player's last move together with the computer's reply
  // (only the player's move while the computer is still thinking); on one phone the last move.
  const undoCount = vsComputer && game.status.turn === settings.humanColor ? 2 : 1
  const canUndo =
    !isOnline && !resigned && !game.promotion && plies - undoCount >= (vsComputer && settings.humanColor === 'b' ? 1 : 0) && plies > 0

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

  if (screen === 'lobby')
    return (
      <OnlineLobby
        invite={invite}
        onBack={() => {
          setInvite(null)
          setScreen('menu')
        }}
        onLogin={() => setScreen('profile')}
        onStart={(m, me, race) => {
          setInvite(null)
          startOnline(m, me, race)
        }}
      />
    )
  // With an invitation waiting, "Wstecz" after logging in goes back to the lobby
  if (screen === 'profile') return <AccountScreen onBack={() => setScreen(invite ? 'lobby' : 'menu')} />
  if (screen === 'ranking') return <RankingScreen onBack={() => setScreen('menu')} />
  if (screen === 'settings')
    return (
      <div className="online-screen">
        <div className="panel">
          <h2 className="panel-title">Ustawienia</h2>
          <SettingsPanel settings={prefs} onChange={setPrefs} />
          <div className="panel-actions">
            <button className="menu-btn small" onClick={() => setScreen('menu')}>
              Wstecz
            </button>
          </div>
        </div>
      </div>
    )

  if (screen === 'menu') {
    const saved = loadSavedGame()
    return (
      <MainMenu
        resume={
          saved
            ? {
                text: `${saved.mode === 'computer' ? `Z komputerem (${LEVELS[saved.level].name.toLowerCase()})` : 'Na jednym telefonie'} · ${RACES[saved.races.w].name} vs ${RACES[saved.races.b].name} · ruch ${Math.floor(saved.moves.length / 2) + 1}`,
                onClick: () => {
                  setSettings((prev) => ({ ...prev, mode: saved.mode, races: saved.races, level: saved.level, humanColor: saved.humanColor }))
                  setOnline(null)
                  setResigned(null)
                  game.loadMoves(saved.moves)
                  setMatch((m) => m + 1)
                  setScreen('game')
                },
              }
            : null
        }
        onPlay={(mode) => {
          setSettings((prev) => ({ ...prev, mode }))
          setOnline(null)
          setScreen(mode === 'online' ? 'lobby' : 'races')
        }}
        onProfile={() => setScreen('profile')}
        onRanking={() => setScreen('ranking')}
        music={music}
        onToggleMusic={() => setPrefs({ music: !music })}
        onSettings={() => setScreen('settings')}
      />
    )
  }

  if (screen === 'races') {
    return (
      <RaceSelect
        initial={settings.races}
        vsComputer={vsComputer}
        initialLevel={settings.level}
        initialColor={settings.humanColor}
        onBack={() => setScreen('menu')}
        onStart={(races, level, humanColor) => {
          setSettings((prev) => ({ ...prev, races, level, humanColor }))
          setResigned(null)
          game.newGame(arenaFor(races.w).entrance)
          setMatch((m) => m + 1)
          setScreen('game')
        }}
      />
    )
  }

  return (
    <div className="app">
      <Scene game={game} races={settings.races} sound={sound} quality={quality} viewSide={humanColor ?? 'w'} />
      {game.promotion && <PromotionPicker race={settings.races[game.promotion.color]} onChoose={game.choosePromotion} />}
      <Welcome key={match} onDone={game.beginEntrance} />
      {prefs.showFps && <FpsCounter />}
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
          {isOnline && onlineMatch.match?.status === 'finished'
            ? 'Koniec partii'
            : resigned
              ? resignText(resigned, vsComputer)
              : statusText(game.status, vsComputer ? computerColor : null, isOnline ? online.color : null)}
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
          <button className="btn" onClick={restart}>
            Nowa gra
          </button>
        )}
      </div>
      {!isOnline && (
        <div className="corner corner-left">
          <button className="btn small" disabled={!canUndo} onClick={() => game.undo(undoCount)}>
            Cofnij
          </button>
          <button
            className="btn small"
            disabled={over || plies === 0}
            onClick={() => {
              const side = vsComputer ? settings.humanColor : game.status.turn
              const who = vsComputer ? 'Na pewno się poddajesz?' : `${side === 'w' ? 'Białe' : 'Czarne'} poddają partię?`
              if (window.confirm(who)) setResigned(side)
            }}
          >
            Poddaj się
          </button>
        </div>
      )}
      {resigned && (
        <div className="game-over">
          <div className="panel">
            <h2 className="panel-title">Koniec partii</h2>
            <p className="resign-text">{resignText(resigned, vsComputer)}</p>
            <div className="panel-actions">
              <button className="menu-btn small" onClick={() => setScreen('menu')}>
                Menu
              </button>
              <button className="menu-btn small primary" onClick={restart}>
                Nowa gra
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="corner">
        <button className="btn small" onClick={() => setShowPrefs(true)}>
          ⚙ Ustawienia
        </button>
      </div>
      {showPrefs && (
        <div className="game-over" onClick={() => setShowPrefs(false)}>
          <div className="panel" onClick={(e) => e.stopPropagation()}>
            <h2 className="panel-title">Ustawienia</h2>
            <SettingsPanel settings={prefs} onChange={setPrefs} />
            <div className="panel-actions">
              <button className="menu-btn small primary" onClick={() => setShowPrefs(false)}>
                Gotowe
              </button>
            </div>
          </div>
        </div>
      )}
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
          opponentName={opponentName ?? 'Przeciwnik'}
          onClaim={onlineMatch.claim}
          onFlag={onlineMatch.flag}
          onOfferDraw={onlineMatch.offerDraw}
          onAcceptDraw={onlineMatch.acceptDraw}
          onDeclineDraw={onlineMatch.declineDraw}
          onMenu={() => setScreen('menu')}
          onAgain={() => setScreen('lobby')}
        />
      )}
      {vsComputer && computer.fallback && (
        <div className="online-bar">
          <div className="warn">Brak połączenia z serwerem: komputer gra teraz na poziomie Trudny.</div>
        </div>
      )}
      <div className="matchup">
        {isOnline
          ? `${RACES[settings.races[online.color]].name} (Ty) vs ${RACES[settings.races[online.color === 'w' ? 'b' : 'w']].name} (${opponentName ?? 'przeciwnik'})`
          : vsComputer
          ? `${RACES[settings.races[settings.humanColor]].name} (Ty, ${settings.humanColor === 'w' ? 'białe' : 'czarne'}) vs ${RACES[settings.races[computerColor]].name} (komputer, ${LEVELS[settings.level].name.toLowerCase()}, ok. ${LEVELS[settings.level].elo} Elo)`
          : `${RACES[settings.races.w].name} (białe) vs ${RACES[settings.races.b].name} (czarne)`}
      </div>
    </div>
  )
}
