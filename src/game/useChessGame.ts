import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js'
import { DURATION, type Dying, type Motion } from './choreography'
import { now as gameNow, TIME_SCALE } from './time'
import { effectsForMotion, instantCaptureEffects, type EffectEvent } from './effects'

/** One piece on the board. The id stays the same for the whole game, so the 3D figure can walk between squares. */
export type PieceState = {
  id: string
  type: PieceSymbol
  color: Color
  square: Square
  /** The move this piece is currently performing (walking, attacking) */
  motion?: Motion
  /** Set when the piece was captured and is playing its death */
  dying?: Dying
}

export type AnimSpeed = 'normal' | 'fast' | 'off'
const SPEED_FACTOR: Record<AnimSpeed, number> = { normal: 1, fast: 0.45, off: 0 }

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

/**
 * Updates the list of pieces after a move: captures, en passant, castling and promotion.
 * With animations on, the moving pieces get a motion and the captured piece stays
 * on the board (marked as dying) until its death is over.
 */
function applyMove(pieces: PieceState[], move: Move, now: number, factor: number): { pieces: PieceState[]; victimId: string | null; duration: number } {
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

  const animate = factor > 0
  const moveMs = DURATION.move * factor * 1000
  const captureMs = DURATION.capture * factor * 1000
  const victimId = capturedSquare ? (pieces.find((p) => p.square === capturedSquare && !p.dying)?.id ?? null) : null

  const next = pieces
    .filter((p) => animate || p.id !== victimId)
    .map((p): PieceState => {
      if (p.id === victimId) return { ...p, dying: { start: now, duration: captureMs, attackerFrom: move.from } }
      if (p.square === move.from && !p.dying) {
        const motion: Motion | undefined = !animate
          ? undefined
          : capturedSquare
            ? { kind: 'capture', from: move.from, to: move.to, victim: capturedSquare, start: now, duration: captureMs }
            : { kind: 'move', from: move.from, to: move.to, start: now, duration: moveMs, hop: p.type === 'n' }
        return { ...p, square: move.to, type: move.promotion ?? p.type, motion }
      }
      if (rookMove && p.square === rookMove[0]) {
        const motion: Motion | undefined = animate
          ? { kind: 'move', from: rookMove[0], to: rookMove[1], start: now, duration: moveMs, hop: false }
          : undefined
        return { ...p, square: rookMove[1], motion }
      }
      return p
    })

  return { pieces: next, victimId: animate ? victimId : null, duration: animate ? (capturedSquare ? captureMs : moveMs) : 0 }
}

export function useChessGame(animSpeed: AnimSpeed = 'normal') {
  const chessRef = useRef(new Chess())
  const speedRef = useRef(animSpeed)
  speedRef.current = animSpeed
  /** Until this moment (ms) a move is still being animated and taps are ignored. */
  const busyUntil = useRef(0)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const [pieces, setPieces] = useState(() => initialPieces(chessRef.current))
  const piecesRef = useRef(pieces)
  piecesRef.current = pieces
  /** Particles and sounds waiting for their moment (see game/effects.ts) */
  const [effects, setEffects] = useState<EffectEvent[]>([])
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
      const now = gameNow()
      const result = applyMove(piecesRef.current, move, now, SPEED_FACTOR[speedRef.current])
      piecesRef.current = result.pieces
      setPieces(result.pieces)
      busyUntil.current = now + result.duration
      if (result.victimId) {
        const id = result.victimId
        timers.current.push(window.setTimeout(() => setPieces((cur) => cur.filter((p) => p.id !== id)), result.duration / TIME_SCALE))
      }
      const newEffects =
        result.duration > 0
          ? result.pieces.flatMap((p) => (p.motion && p.motion.start === now ? effectsForMotion(p.motion) : []))
          : move.captured
            ? instantCaptureEffects(move.to, now)
            : []
      setEffects((prev) => [...prev.filter((e) => e.at > now - 3000), ...newEffects])
      setLastMove({ from: move.from, to: move.to })
      setVersion((v) => v + 1)
      return true
    } catch {
      return false
    }
  }, [])

  const onSquareClick = useCallback(
    (square: Square) => {
      if (gameNow() < busyUntil.current) return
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
    timers.current.forEach(clearTimeout)
    timers.current = []
    busyUntil.current = 0
    chessRef.current = new Chess()
    setPieces(initialPieces(chessRef.current))
    setEffects([])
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
    ? (pieces.find((p) => p.type === 'k' && p.color === status.turn && !p.dying)?.square ?? null)
    : null

  return { pieces, effects, selected, legalTargets, lastMove, status, checkedKingSquare, onSquareClick, clearSelection, makeMove, newGame }
}
