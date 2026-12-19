import { Chess, type Color, type PieceSymbol } from 'chess.js'

/**
 * The computer opponent's "brain": our own small chess engine (no Stockfish, so no licence trouble).
 *
 * How it thinks: it tries its moves, the opponent's answers, its own answers to those and so on,
 * a few moves deep (alpha-beta search), and scores the positions it reaches: material
 * (a queen is worth 9 pawns...) plus where each piece stands (a knight in the centre is better
 * than one in the corner). After the last move it still follows all captures to the end
 * ("quiescence"), so it does not stop thinking in the middle of an exchange.
 *
 * For speed it uses chess.js's internal move functions (_moves, _makeMove, _undoMove). They are not
 * part of the official API, which is why package.json pins chess.js to exactly 1.4.0.
 */

export type Level = 'easy' | 'medium' | 'hard' | 'extreme'

/** `elo`: rough strength in chess rating points (tests in docs/19-poziomy-komputera.md; Ekstremalny = Stockfish's setting) */
export const LEVELS: Record<Level, { name: string; elo: number; depth: number; quiescence: boolean; noise: number; timeMs: number; remote?: boolean }> = {
  // Looks one move ahead and doesn't follow exchanges: it sometimes leaves pieces hanging.
  easy: { name: 'Łatwy', elo: 500, depth: 1, quiescence: false, noise: 120, timeMs: 400 },
  // Two moves ahead plus exchanges: a careful beginner.
  medium: { name: 'Średni', elo: 1100, depth: 2, quiescence: true, noise: 25, timeMs: 1200 },
  // As deep as it gets in about two seconds (usually 4 moves): a decent club player.
  hard: { name: 'Trudny', elo: 1600, depth: 6, quiescence: true, noise: 6, timeMs: 2000 },
  // Not our engine: Stockfish on the server (supabase/functions/engine), at the level of the world's best.
  // Needs the internet; without it the computer plays these settings (= Trudny) instead.
  extreme: { name: 'Ekstremalny', elo: 2850, depth: 6, quiescence: true, noise: 6, timeMs: 2000, remote: true },
}

/** chess.js's internal move: squares as 0x88 numbers */
type InternalMove = { color: Color; from: number; to: number; piece: PieceSymbol; captured?: PieceSymbol; promotion?: PieceSymbol; flags: number }
type Internal = {
  _moves(o?: { legal?: boolean }): InternalMove[]
  _makeMove(m: InternalMove): void
  _undoMove(): unknown
  _isKingAttacked(c: Color): boolean
  _board: ({ type: PieceSymbol; color: Color } | undefined)[]
  _turn: Color
}

const VALUE: Record<PieceSymbol, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }

// Where each piece likes to stand, seen from White's side (first row = 8th rank). In pawn units x100.
// The well-known "simplified evaluation function" tables.
const PST: Record<PieceSymbol, number[]> = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  // King in the middlegame: hide behind the pawns, castled
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20,
  ],
}
// King in the endgame: come to the centre and help
const KING_END = [
  -50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50,
]

const MATE = 100000
const CAPTURE = 2
const PROMOTION = 16

/** Score of the position for the side to move (positive = good for it). */
function evaluate(g: Internal): number {
  let score = 0
  let heavy = 0 // queens, rooks and minor pieces on the board: few of them = endgame
  const kings: number[] = []
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) {
      sq += 7
      continue
    }
    const p = g._board[sq]
    if (!p) continue
    const row = sq >> 4
    const file = sq & 7
    const idx = p.color === 'w' ? row * 8 + file : (7 - row) * 8 + file
    if (p.type === 'k') {
      kings.push(p.color === 'w' ? idx : -idx - 1)
      continue
    }
    if (p.type !== 'p') heavy += VALUE[p.type]
    const s = VALUE[p.type] + PST[p.type][idx]
    score += p.color === 'w' ? s : -s
  }
  const endgame = heavy <= 2600
  for (const k of kings) {
    const white = k >= 0
    const idx = white ? k : -k - 1
    const s = endgame ? KING_END[idx] : PST.k[idx]
    score += white ? s : -s
  }
  return g._turn === 'w' ? score : -score
}

/** Captures first, the most valuable victim taken by the cheapest attacker first; then the best move from before. */
function order(moves: InternalMove[], first?: InternalMove): InternalMove[] {
  const key = (m: InternalMove) => {
    if (first && m.from === first.from && m.to === first.to && m.promotion === first.promotion) return 1e6
    let k = 0
    if (m.captured) k += 10 * VALUE[m.captured] - VALUE[m.piece] + 1000
    if (m.promotion) k += VALUE[m.promotion]
    return k
  }
  return moves.map((m) => [key(m), m] as const).sort((a, b) => b[0] - a[0]).map((x) => x[1])
}

/** Our game always promotes to a queen, so the engine only considers that. */
const legalMoves = (g: Internal) => g._moves({ legal: true }).filter((m) => !(m.flags & PROMOTION) || m.promotion === 'q')

class OutOfTime extends Error {}

class Search {
  nodes = 0
  /** Moves made and not yet taken back (to tidy up when the time runs out mid-search) */
  stack = 0
  private g: Internal
  private deadline: number
  private quiescence: boolean
  constructor(g: Internal, deadline: number, quiescence: boolean) {
    this.g = g
    this.deadline = deadline
    this.quiescence = quiescence
  }

  private make(m: InternalMove) {
    this.g._makeMove(m)
    this.stack++
  }

  private undo() {
    this.g._undoMove()
    this.stack--
  }

  /** Takes back everything left half-done by an interrupted search */
  unwind() {
    while (this.stack > 0) this.undo()
  }

  private tick() {
    if ((++this.nodes & 1023) === 0 && performance.now() > this.deadline) throw new OutOfTime()
  }

  /** Follow captures until the position is quiet */
  private quiet(alpha: number, beta: number): number {
    this.tick()
    const stand = evaluate(this.g)
    if (stand >= beta) return beta
    if (stand > alpha) alpha = stand
    const captures = order(legalMoves(this.g).filter((m) => m.flags & CAPTURE || m.promotion))
    for (const m of captures) {
      this.make(m)
      const score = -this.quiet(-beta, -alpha)
      this.undo()
      if (score >= beta) return beta
      if (score > alpha) alpha = score
    }
    return alpha
  }

  alphaBeta(depth: number, alpha: number, beta: number, ply: number): number {
    this.tick()
    const moves = legalMoves(this.g)
    if (moves.length === 0) return this.g._isKingAttacked(this.g._turn) ? -MATE + ply : 0
    if (depth <= 0) return this.quiescence ? this.quiet(alpha, beta) : evaluate(this.g)
    for (const m of order(moves)) {
      this.make(m)
      const score = -this.alphaBeta(depth - 1, -beta, -alpha, ply + 1)
      this.undo()
      if (score >= beta) return beta
      if (score > alpha) alpha = score
    }
    return alpha
  }

  /**
   * Scores of every move at the root, best first. Moves within `margin` of the best get exact
   * scores (so the computer can choose among nearly equal moves); worse ones are only known to be
   * worse, which is much faster to find out.
   */
  root(moves: InternalMove[], depth: number, margin: number): { move: InternalMove; score: number }[] {
    const out: { move: InternalMove; score: number }[] = []
    let alpha = -MATE - 1
    for (const m of moves) {
      this.make(m)
      const score = -this.alphaBeta(depth - 1, -MATE - 1, -(alpha - margin), 1)
      this.undo()
      out.push({ move: m, score })
      if (score > alpha) alpha = score
    }
    return out.sort((a, b) => b.score - a.score)
  }
}

const SQUARE = (sq: number) => 'abcdefgh'[sq & 7] + (8 - (sq >> 4))

export type EngineMove = { from: string; to: string; promotion?: PieceSymbol }

/** Picks the computer's move in the position given as FEN. Returns null if there is no legal move. */
export function chooseMove(fen: string, level: Level): EngineMove | null {
  const cfg = LEVELS[level]
  const g = new Chess(fen) as unknown as Internal
  let moves = order(legalMoves(g))
  if (moves.length === 0) return null
  const deadline = performance.now() + cfg.timeMs
  const search = new Search(g, deadline, cfg.quiescence)
  let ranked = moves.map((move) => ({ move, score: 0 }))
  // Iterative deepening: 1 move deep, then 2, ... until the depth limit or the time runs out.
  // Each round starts with the best moves of the previous one, which makes it much faster.
  for (let depth = 1; depth <= cfg.depth; depth++) {
    try {
      ranked = search.root(moves, depth, cfg.noise * 2 + 1)
      moves = ranked.map((r) => r.move)
    } catch (e) {
      if (!(e instanceof OutOfTime)) throw e
      // The unfinished round is thrown away: the last finished one counts.
      search.unwind()
      break
    }
    if (Math.abs(ranked[0].score) > MATE - 100) break // found a mate, no need to look further
  }
  // A little randomness, so the computer doesn't always play the same game (more on easy levels).
  const best = ranked[0].score
  const candidates = ranked.filter((r) => r.score >= best - cfg.noise * 2)
  const noisy = candidates.map((r) => ({ ...r, score: r.score + (Math.random() - 0.5) * 2 * cfg.noise }))
  noisy.sort((a, b) => b.score - a.score)
  const m = Math.abs(best) > MATE - 100 ? ranked[0].move : noisy[0].move
  return { from: SQUARE(m.from), to: SQUARE(m.to), promotion: m.promotion }
}
