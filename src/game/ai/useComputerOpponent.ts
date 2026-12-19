import { useEffect, useRef, useState } from 'react'
import type { Color, Square } from 'chess.js'
import type { EngineMove, Level } from './engine'
import { LEVELS } from './engine'
import type { PromotionPiece } from '../useChessGame'
import { supabase } from '../../online/supabase'

/**
 * Asks Stockfish on the server (level "Ekstremalny"). One more try after a short pause if the server
 * was busy; null if it still doesn't answer (no internet, server down).
 */
async function askServer(fen: string): Promise<EngineMove | null> {
  if (!supabase) return null
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data, error } = await supabase.functions.invoke('engine', { body: { fen } })
    if (!error && data?.move) return data.move as EngineMove
    await new Promise((r) => setTimeout(r, 400))
  }
  return null
}

type Game = {
  version: number
  status: { turn: Color; checkmate: boolean; stalemate: boolean; draw: boolean }
  fen: () => string
  busyMs: () => number
  makeMove: (from: Square, to: Square, promotion?: PromotionPiece) => boolean
}

/** The computer always "thinks" at least this long, so its moves don't snap in instantly */
const MIN_THINK_MS = 700

/**
 * Plays the computer's side: whenever it is the computer's turn, asks the engine (running in the
 * background) for a move, waits until the previous move's animation has finished, then plays it
 * through the same makeMove as the player's taps.
 *
 * "Ekstremalny" asks Stockfish on the server instead; if the server can't be reached, our own engine
 * plays the move (at "Trudny") and `fallback` becomes true, so the game can say so.
 */
export function useComputerOpponent(game: Game, color: Color | null, level: Level): { thinking: boolean; fallback: boolean } {
  const worker = useRef<Worker | null>(null)
  const [thinking, setThinking] = useState(false)
  const [fallback, setFallback] = useState(false)
  const gameRef = useRef(game)
  gameRef.current = game

  useEffect(() => {
    if (!color) return
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.current = w
    return () => {
      w.terminate()
      worker.current = null
    }
  }, [color])

  const { version } = game
  const { turn, checkmate, stalemate, draw } = game.status
  useEffect(() => {
    const w = worker.current
    if (!color || !w || turn !== color || checkmate || stalemate || draw) return
    let cancelled = false
    let timer = 0
    const id = Math.random()
    const asked = performance.now()
    setThinking(true)

    const play = (move: EngineMove) => {
      if (cancelled) return
      // Wait for the animation of the player's move (or the armies' entrance) to finish
      const wait = Math.max(gameRef.current.busyMs(), MIN_THINK_MS - (performance.now() - asked))
      if (wait > 0) {
        timer = window.setTimeout(() => play(move), Number.isFinite(wait) ? wait + 50 : 300)
        return
      }
      setThinking(false)
      gameRef.current.makeMove(move.from as Square, move.to as Square, move.promotion as PromotionPiece | undefined)
    }

    const onMessage = (e: MessageEvent<{ id: number; move: EngineMove | null }>) => {
      if (e.data.id !== id) return
      w.removeEventListener('message', onMessage)
      if (e.data.move) play(e.data.move)
      else setThinking(false)
    }
    w.addEventListener('message', onMessage)
    const fen = gameRef.current.fen()
    const local = () => w.postMessage({ id, fen, level: level === 'extreme' ? 'hard' : level })
    if (LEVELS[level].remote) {
      askServer(fen).then((move) => {
        if (cancelled) return
        setFallback(!move)
        if (move) {
          w.removeEventListener('message', onMessage)
          play(move)
        } else local()
      })
    } else local()

    return () => {
      cancelled = true
      clearTimeout(timer)
      w.removeEventListener('message', onMessage)
      setThinking(false)
    }
  }, [color, level, version, turn, checkmate, stalemate, draw])

  return { thinking, fallback }
}
