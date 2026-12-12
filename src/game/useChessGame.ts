import { useCallback, useMemo, useRef, useState } from 'react'
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js'

/** One piece on the board. The id stays the same for the whole game, so the 3D figure can glide between squares. */
export type PieceState = {
  id: string
  type: PieceSymbol
  color: Color
  square: Square
}

export type GameStatus = {
  turn: Color
  inCheck: boolean
  checkmate: boolean
  stalemate: boolean
  draw: boolean
}

function initialPieces(chess: Chess): PieceState[] {
  const pieces: PieceState[] = []
  for (const row of chess.board()) {
    for (const p of row) {
      if (p) pieces.push({ id: `${p.color}${p.type}-${p.square}`, type: p.type, color: p.color, square: p.square })
    }
  }
  return pieces
}

/** Updates the list of pieces after a move: captures, en passant, castling and promotion. */
function applyMove(pieces: PieceState[], move: Move): PieceState[] {
  const capturedSquare: Square | null = move.flags.includes('e')
    ? ((move.to[0] + move.from[1]) as Square)
    : move.captured
      ? move.to
      : null

  const rank = move.from[1]
  const rookMove: [Square, Square] | null = move.flags.includes('k')
    ? [`h${rank}` as Square, `f${rank}` as Square]
    : move.flags.includes('q')
      ? [`a${rank}` as Square, `d${rank}` as Square]
      : null

  return pieces
    .filter((p) => p.square !== capturedSquare)
    .map((p) => {
      if (p.square === move.from) return { ...p, square: move.to, type: move.promotion ?? p.type }
      if (rookMove && p.square === rookMove[0]) return { ...p, square: rookMove[1] }
      return p
    })
}

export function useChessGame() {
  const chessRef = useRef(new Chess())
  const [pieces, setPieces] = useState(() => initialPieces(chessRef.current))
  const [selected, setSelected] = useState<Square | null>(null)
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null)
  const [version, setVersion] = useState(0)

  const chess = chessRef.current

  const legalTargets = useMemo<Square[]>(
    () => (selected ? chess.moves({ square: selected, verbose: true }).map((m) => m.to) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selected, version],
  )

  /**
   * The ONE place where every move goes through: the player's tap, and later
   * the computer opponent and the online opponent too.
   */
  const makeMove = useCallback((from: Square, to: Square): boolean => {
    try {
      // For now a pawn reaching the last rank always becomes a queen.
      const move = chessRef.current.move({ from, to, promotion: 'q' })
      setPieces((prev) => applyMove(prev, move))
      setLastMove({ from: move.from, to: move.to })
      setVersion((v) => v + 1)
      return true
    } catch {
      return false
    }
  }, [])

  const onSquareClick = useCallback(
    (square: Square) => {
      if (selected && legalTargets.includes(square)) {
        makeMove(selected, square)
        setSelected(null)
        return
      }
      const piece = chess.get(square)
      if (piece && piece.color === chess.turn() && square !== selected) {
        setSelected(square)
      } else {
        setSelected(null)
      }
    },
    [selected, legalTargets, makeMove, chess],
  )

  const clearSelection = useCallback(() => setSelected(null), [])

  const newGame = useCallback(() => {
    chessRef.current = new Chess()
    setPieces(initialPieces(chessRef.current))
    setSelected(null)
    setLastMove(null)
    setVersion((v) => v + 1)
  }, [])

  const status: GameStatus = {
    turn: chess.turn(),
    inCheck: chess.inCheck(),
    checkmate: chess.isCheckmate(),
    stalemate: chess.isStalemate(),
    draw: chess.isDraw(),
  }

  const checkedKingSquare = status.inCheck
    ? (pieces.find((p) => p.type === 'k' && p.color === status.turn)?.square ?? null)
    : null

  return { pieces, selected, legalTargets, lastMove, status, checkedKingSquare, onSquareClick, clearSelection, makeMove, newGame }
}
