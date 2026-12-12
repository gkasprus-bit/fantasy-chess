import { Scene } from './components/Scene'
import { useChessGame, type GameStatus } from './game/useChessGame'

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

  return (
    <div className="app">
      <Scene game={game} />
      <div className="hud">
        <div className="status">{statusText(game.status)}</div>
        <button className="btn" onClick={game.newGame}>
          Nowa gra
        </button>
      </div>
    </div>
  )
}
