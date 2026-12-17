/// <reference lib="webworker" />
import { chooseMove, type Level } from './engine'

/**
 * Runs the engine in the background (a "Web Worker"), so the game keeps animating
 * smoothly while the computer thinks.
 */
self.onmessage = (e: MessageEvent<{ id: number; fen: string; level: Level }>) => {
  const { id, fen, level } = e.data
  const move = chooseMove(fen, level)
  self.postMessage({ id, move })
}
