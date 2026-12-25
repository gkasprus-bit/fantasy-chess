import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js'
import { planCapture, planEntrance, planMove, type Dying, type EntranceStyle, type Motion } from './choreography'
import { now as gameNow, TIME_SCALE } from './time'
import { effectsForMotion, instantCaptureEffects, type EffectEvent, type Victim } from './effects'
import { bloodOf, characterModel } from './models'
import { strikeOf, type Strike } from './weapons'
import type { RaceId } from './races'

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

/** What a pawn reaching the last rank may become */
export type PromotionPiece = 'q' | 'r' | 'b' | 'n'

/** One move as it is stored (online on the server too). No promotion = queen. */
export type MoveRecord = { from: string; to: string; promotion?: PromotionPiece }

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
function applyMove(pieces: PieceState[], move: Move, now: number, factor: number, ranged: boolean, strike?: Strike): { pieces: PieceState[]; victimId: string | null; duration: number } {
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
  const victimId = capturedSquare ? (pieces.find((p) => p.square === capturedSquare && !p.dying)?.id ?? null) : null
  const mover = pieces.find((p) => p.square === move.from && !p.dying)
  const capture = animate && capturedSquare ? planCapture(move.from, move.to, capturedSquare, now, factor, ranged, strike) : null
  const moverMotion: Motion | undefined = !animate ? undefined : capture ? capture.motion : planMove(move.from, move.to, mover?.type === 'n', now, factor)
  const rookMotion: Motion | undefined = animate && rookMove ? planMove(rookMove[0], rookMove[1], false, now, factor) : undefined

  const next = pieces
    .filter((p) => animate || p.id !== victimId)
    .map((p): PieceState => {
      if (p.id === victimId && capture) return { ...p, dying: capture.dying }
      if (p === mover) return { ...p, square: move.to, type: move.promotion ?? p.type, motion: moverMotion }
      if (rookMove && p.square === rookMove[0]) return { ...p, square: rookMove[1], motion: rookMotion }
      return p
    })

  const end = Math.max(moverMotion?.end ?? now, rookMotion?.end ?? now)
  return { pieces: next, victimId: animate ? victimId : null, duration: end - now }
}

/**
 * @param humanColor In a game against the computer: the only side the player may move by tapping.
 *                   null = both sides (two people on one phone).
 */
export function useChessGame(
  animSpeed: AnimSpeed = 'normal',
  races?: Record<Color, RaceId>,
  humanColor: Color | null = null,
  /** Called after every move the player makes by tapping (online: sends it to the server) */
  onPlayerMove?: (from: Square, to: Square, promotion?: PromotionPiece) => void,
) {
  const racesRef = useRef(races)
  racesRef.current = races
  const humanRef = useRef(humanColor)
  humanRef.current = humanColor
  const playerMoveRef = useRef(onPlayerMove)
  playerMoveRef.current = onPlayerMove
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
  /** A pawn has reached the last rank and the player is choosing what it becomes */
  const [promotion, setPromotion] = useState<{ from: Square; to: Square; color: Color } | null>(null)

  const chess = chessRef.current

  /**
   * Squares the selected piece may go to. For castling also the rook's own square: tapping the king and then
   * the rook castles too (as in most chess apps), not only tapping the king's target square.
   */
  const castleRooks = useMemo<Map<Square, Square>>(() => {
    const out = new Map<Square, Square>()
    if (!selected) return out
    for (const m of chess.moves({ square: selected, verbose: true })) {
      if (m.flags.includes('k')) out.set(`h${m.from[1]}` as Square, m.to)
      if (m.flags.includes('q')) out.set(`a${m.from[1]}` as Square, m.to)
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, version])
  const legalTargets = useMemo<Square[]>(
    () => (selected ? [...chess.moves({ square: selected, verbose: true }).map((m) => m.to), ...castleRooks.keys()] : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selected, version, castleRooks],
  )

  /**
   * The ONE place where every move goes through: the player's tap, and later
   * the computer opponent and the online opponent too.
   */
  const makeMove = useCallback((from: Square, to: Square, promotion: PromotionPiece = 'q'): boolean => {
    try {
      // A pawn reaching the last rank becomes the chosen piece (queen if nobody chose).
      const move = chessRef.current.move({ from, to, promotion })
      const now = gameNow()
      const race = racesRef.current?.[move.color]
      // A pawn that gets promoted already fights as what it becomes (that's the figure on the screen)
      const fighter = move.promotion ?? move.piece
      const strike = race && strikeOf(race, fighter)
      // Archers shoot and mages throw spells from where they stand
      const ranged = !!race && (!!characterModel(race, fighter)?.ranged || strike?.damage === 'magic')
      const result = applyMove(piecesRef.current, move, now, SPEED_FACTOR[speedRef.current], ranged, strike)
      piecesRef.current = result.pieces
      setPieces(result.pieces)
      busyUntil.current = now + result.duration
      if (result.victimId) {
        const id = result.victimId
        timers.current.push(window.setTimeout(() => setPieces((cur) => cur.filter((p) => p.id !== id)), result.duration / TIME_SCALE))
      }
      const foe = racesRef.current?.[move.color === 'w' ? 'b' : 'w']
      const victim: Victim | undefined = move.captured && foe ? { height: characterModel(foe, move.captured)?.height ?? 1, blood: bloodOf(foe, move.captured) } : undefined
      const newEffects =
        result.duration > 0
          ? result.pieces.flatMap((p) => (p.motion && p.motion.start === now ? effectsForMotion(p.motion, victim, strike) : []))
          : move.captured
            ? instantCaptureEffects(move.to, now, victim, strike)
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
      if (gameNow() < busyUntil.current || promotion) return
      // Against the computer the player can't touch the board while the computer is to move.
      if (humanRef.current && chess.turn() !== humanRef.current) return
      if (selected && legalTargets.includes(square)) {
        // King, then its own rook = castling (the king goes to its castling square)
        const castleTo = castleRooks.get(square)
        if (castleTo) {
          if (makeMove(selected, castleTo)) playerMoveRef.current?.(selected, castleTo)
          setSelected(null)
          return
        }
        const promotes = chess.moves({ square: selected, verbose: true }).some((m) => m.to === square && m.promotion)
        if (promotes) {
          // First the player chooses the new piece (see choosePromotion)
          setPromotion({ from: selected, to: square, color: chess.turn() })
        } else if (makeMove(selected, square)) playerMoveRef.current?.(selected, square)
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
    [selected, legalTargets, castleRooks, makeMove, chess, promotion],
  )

  /** The player picked what the pawn becomes (null = changed their mind, the pawn stays where it was) */
  const choosePromotion = useCallback(
    (piece: PromotionPiece | null) => {
      const p = promotion
      setPromotion(null)
      if (!p || !piece) return
      if (makeMove(p.from, p.to, piece)) playerMoveRef.current?.(p.from, p.to, piece)
    },
    [promotion, makeMove],
  )

  const clearSelection = useCallback(() => setSelected(null), [])

  /** May the player pick up the piece on this square now (their own piece, their turn, nothing animating)? */
  const canPick = useCallback(
    (square: Square) => {
      if (gameNow() < busyUntil.current || promotion) return false
      if (humanRef.current && chessRef.current.turn() !== humanRef.current) return false
      const piece = chessRef.current.get(square)
      return !!piece && piece.color === chessRef.current.turn()
    },
    [promotion],
  )

  /** Selects a piece without toggling (dragging it with a finger starts with this) */
  const pick = useCallback((square: Square) => setSelected(square), [])

  /** How many half-moves have been played */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const plies = useMemo(() => chess.history().length, [version, chess])

  /** How the armies of the current game come onto the board (remembered for beginEntrance) */
  const entranceRef = useRef<EntranceStyle>('bridges')

  /** Starts a new game. With `entrance`, the armies first march onto the board (over bridges or out of crypts). */
  const newGame = useCallback((entrance: EntranceStyle | null = null) => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    busyUntil.current = 0
    chessRef.current = new Chess()
    let fresh = initialPieces(chessRef.current)
    const factor = SPEED_FACTOR[speedRef.current]
    if (entrance && factor > 0) {
      // The armies wait on the bridges or in the crypts (start = never) until beginEntrance() is called.
      entranceRef.current = entrance
      const motions = planEntrance(fresh, Infinity, factor, entrance)
      fresh = fresh.map((p) => ({ ...p, motion: motions.get(p.id) }))
      busyUntil.current = Infinity
    }
    piecesRef.current = fresh
    setPieces(fresh)
    setEffects([])
    setSelected(null)
    setPromotion(null)
    setLastMove(null)
    setVersion((v) => v + 1)
  }, [])

  /**
   * Sends the waiting armies marching onto the board (after the welcome message).
   * Returns in how many milliseconds (real time) everyone will be standing on their squares.
   */
  const beginEntrance = useCallback((): number => {
    const waiting = piecesRef.current.filter((p) => p.motion?.kind === 'enter' && !Number.isFinite(p.motion.start))
    if (!waiting.length) {
      if (!Number.isFinite(busyUntil.current)) busyUntil.current = 0
      return 0
    }
    const factor = SPEED_FACTOR[speedRef.current] || 1
    const motions = planEntrance(piecesRef.current, gameNow(), factor, entranceRef.current)
    const next = piecesRef.current.map((p) => (motions.has(p.id) ? { ...p, motion: motions.get(p.id) } : p))
    busyUntil.current = Math.max(...[...motions.values()].map((m) => m.end))
    piecesRef.current = next
    setPieces(next)
    return (busyUntil.current - gameNow()) / TIME_SCALE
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

  /** All moves so far (online: compared with the server's list) */
  const history = useCallback(
    (): MoveRecord[] =>
      chessRef.current
        .history({ verbose: true })
        .map((m) => (m.promotion && m.promotion !== 'q' ? { from: m.from, to: m.to, promotion: m.promotion as PromotionPiece } : { from: m.from, to: m.to })),
    [],
  )

  /**
   * Sets up the position after the given moves at once, without animations (online: joining a
   * running game again, or when the server's position differs from ours).
   */
  const loadMoves = useCallback((moves: MoveRecord[]) => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    const chess = new Chess()
    for (const m of moves) chess.move({ from: m.from, to: m.to, promotion: m.promotion ?? 'q' })
    chessRef.current = chess
    const fresh = initialPieces(chess)
    piecesRef.current = fresh
    busyUntil.current = 0
    setPieces(fresh)
    setEffects([])
    setSelected(null)
    setPromotion(null)
    const last = moves[moves.length - 1]
    setLastMove(last ? { from: last.from as Square, to: last.to as Square } : null)
    setVersion((v) => v + 1)
  }, [])

  /** Takes back the last `count` half-moves (no animation). Against the computer: the player's move and its reply. */
  const undo = useCallback(
    (count: number) => {
      const moves = history()
      if (count < 1 || moves.length < count) return
      loadMoves(moves.slice(0, moves.length - count))
    },
    [history, loadMoves],
  )

  /** The position as text (FEN), for the computer opponent */
  const fen = useCallback(() => chessRef.current.fen(), [])
  /** How many real milliseconds until the current animation ends (Infinity while the armies wait to enter) */
  const busyMs = useCallback(() => Math.max(0, (busyUntil.current - gameNow()) / TIME_SCALE), [])

  return {
    pieces,
    effects,
    selected,
    legalTargets,
    lastMove,
    status,
    checkedKingSquare,
    onSquareClick,
    clearSelection,
    canPick,
    pick,
    plies,
    undo,
    makeMove,
    /** Waiting for the player to choose what the pawn becomes */
    promotion,
    choosePromotion,
    newGame,
    beginEntrance,
    /** Goes up by one after every move and every new game */
    version,
    fen,
    busyMs,
    history,
    loadMoves,
  }
}
