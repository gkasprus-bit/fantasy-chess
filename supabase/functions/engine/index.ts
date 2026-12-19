// SPDX-License-Identifier: GPL-3.0-or-later (this folder runs together with Stockfish, see COPYING.txt)
// Fantasy Chess: the "Ekstremalny" computer opponent (a Supabase Edge Function, runs on the server).
//
// The game sends the position, the server answers with Stockfish's move. Stockfish stays on the server
// (GPLv3, see COPYING.txt and engine.ts), so the game itself contains only our own engine.
import { Chess } from 'npm:chess.js@1.4.0'
import { bestMove } from './engine.ts'

/**
 * Strength of the "Ekstremalny" level in Stockfish's rating (Elo): about the level of the world's very best
 * players, so only a handful of people could beat it. Thinking time per move: about one second.
 */
const ELO = 2850
const MOVETIME_MS = 1000

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const reply = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply({ error: 'POST only' }, 405)
  let fen: string
  try {
    fen = String((await req.json()).fen ?? '')
  } catch {
    return reply({ error: 'Bad request' }, 400)
  }
  // Only real, legal positions with a move to make
  let chess: Chess
  try {
    if (fen.length > 100) throw new Error()
    chess = new Chess(fen)
  } catch {
    return reply({ error: 'Zła pozycja.' }, 422)
  }
  if (chess.isGameOver()) return reply({ move: null })
  try {
    const uci = await bestMove(chess.fen(), ELO, MOVETIME_MS)
    const move = { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }
    chess.move(move) // throws if Stockfish ever answered nonsense
    return reply({ move })
  } catch (e) {
    console.error('engine failed', e)
    return reply({ error: 'Silnik nie odpowiedział.' }, 503)
  }
})
