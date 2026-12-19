import { useCallback, useEffect, useRef, useState } from 'react'
import type { Color, Square } from 'chess.js'
import type { RaceId } from '../game/races'
import type { MoveRecord, PromotionPiece } from '../game/useChessGame'
import { supabase } from './supabase'

/** An online match as the server keeps it (table "matches") */
export type Match = {
  id: string
  code: string | null
  quick: boolean
  white: string | null
  black: string | null
  white_race: RaceId | null
  black_race: RaceId | null
  host: string
  host_race: RaceId
  status: 'waiting' | 'active' | 'finished' | 'cancelled'
  moves: (MoveRecord & { san: string })[]
  ply: number
  white_seen: string | null
  black_seen: string | null
  winner: 'white' | 'black' | 'draw' | null
  reason: string | null
  /** Thinking time per player at the start (ms) */
  time_ms: number
  /** Time each player had left after their last move (ms) */
  white_ms: number | null
  black_ms: number | null
  /** When the player to move started thinking (server time) */
  turn_started: string | null
  /** Who is offering a draw right now (a move cancels it) */
  draw_offer: 'white' | 'black' | null
  /** At which move the last draw offer was made (one offer per move) */
  draw_offer_ply: number | null
  /** Who made that last offer */
  draw_offer_by: 'white' | 'black' | null
}

/**
 * Each player's first move doesn't use their clock but must come within this time (same as on the server):
 * White 90 s (the welcome and the armies' march come first), Black 60 s.
 */
export const FIRST_MOVE_MS = [90_000, 60_000]

/** How far the server's clock is ahead of this device's clock (ms), measured with every answer */
let serverOffset = 0
/** The current time on the server's clock */
export const serverNow = () => Date.now() + serverOffset

/**
 * What each clock shows right now (ms). `first` = that side hasn't made its first move yet and
 * the number is what is left of the first-move window.
 */
export function clockState(m: Match, at = serverNow()): Record<Color, { ms: number; running: boolean; first: boolean }> {
  const toMove: Color = m.ply % 2 === 0 ? 'w' : 'b'
  const running = m.status === 'active'
  const elapsed = running && m.turn_started ? Math.max(0, at - new Date(m.turn_started).getTime()) : 0
  const side = (c: Color) => {
    const first = m.ply < 2 && c === toMove
    const stored = (c === 'w' ? m.white_ms : m.black_ms) ?? m.time_ms
    if (c !== toMove) return { ms: stored, running: false, first: false }
    return { ms: (first ? FIRST_MOVE_MS[m.ply] : stored) - elapsed, running, first }
  }
  return { w: side('w'), b: side('b') }
}

/** Opponent silent this long = probably disconnected: the player may claim the win (the server checks too) */
export const DISCONNECT_MS = 60_000
const HEARTBEAT_MS = 15_000

/** Sends one action to the referee on the server (supabase/functions/match) */
export async function matchAction(body: Record<string, unknown>): Promise<{ match?: Match; error?: string }> {
  if (!supabase) return { error: 'Serwer nie jest podłączony.' }
  const sent = Date.now()
  const { data, error } = await supabase.functions.invoke('match', { body })
  // The answer left the server about halfway between sending and receiving
  if (data?.now) serverOffset = data.now - (sent + Date.now()) / 2
  if (error) {
    // The referee's own message (e.g. "Niedozwolony ruch.") is inside the response
    try {
      const text = await (error as { context?: Response }).context?.json()
      if (text?.error) return { error: text.error }
    } catch {
      /* not JSON */
    }
    return { error: 'Brak połączenia z serwerem.' }
  }
  return data as { match?: Match; error?: string }
}

/** Fetches a match (only my own are visible) */
export async function fetchMatch(id: string): Promise<Match | null> {
  if (!supabase) return null
  const { data } = await supabase.from('matches').select('*').eq('id', id).maybeSingle()
  return data as Match | null
}

/** My match that is still running, if any (to come back to it after closing the page) */
export async function findActiveMatch(me: string): Promise<Match | null> {
  if (!supabase) return null
  const { data } = await supabase
    .from('matches')
    .select('*')
    .eq('status', 'active')
    .or(`white.eq.${me},black.eq.${me}`)
    .order('updated_at', { ascending: false })
    .limit(1)
  return (data?.[0] as Match | undefined) ?? null
}

/** Keeps a match up to date live: every change on the server arrives at once */
export function useMatchUpdates(id: string | null, onChange: (m: Match) => void) {
  const handler = useRef(onChange)
  handler.current = onChange
  useEffect(() => {
    if (!supabase || !id) return
    const client = supabase
    let alive = true
    fetchMatch(id).then((m) => alive && m && handler.current(m))
    const channel = client
      .channel(`match-${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'matches', filter: `id=eq.${id}` }, (payload) =>
        handler.current(payload.new as Match),
      )
      .subscribe((status) => {
        // After a reconnection, fetch once more in case something was missed meanwhile
        if (status === 'SUBSCRIBED') fetchMatch(id).then((m) => alive && m && handler.current(m))
      })
    return () => {
      alive = false
      client.removeChannel(channel)
    }
  }, [id])
}

type Game = {
  history: () => MoveRecord[]
  loadMoves: (moves: MoveRecord[]) => void
  makeMove: (from: Square, to: Square, promotion?: PromotionPiece) => boolean
  busyMs: () => number
}

/**
 * Plays an online match in the 3D game: the opponent's moves are animated as they arrive, the
 * player's moves are sent to the referee, a heartbeat tells the server we are still here, and
 * a silent opponent can be reported (claim the win after a disconnection).
 */
export function useOnlineMatch(matchId: string | null, me: string | null, game: Game) {
  const [match, setMatch] = useState<Match | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const gameRef = useRef(game)
  gameRef.current = game
  const latest = useRef<Match | null>(null)
  const timer = useRef(0)

  const myColor: Color | null = !match || !me ? null : match.white === me ? 'w' : match.black === me ? 'b' : null

  /** Brings the 3D board to the server's position: animates new moves one by one, or reloads if they differ */
  const sync = useCallback(() => {
    clearTimeout(timer.current)
    const m = latest.current
    if (!m) return
    const g = gameRef.current
    const local = g.history()
    const server = m.moves
    const same = local.every((mv, i) => server[i] && server[i].from === mv.from && server[i].to === mv.to && (server[i].promotion ?? 'q') === (mv.promotion ?? 'q'))
    if (!same || local.length > server.length) {
      // Our board went its own way (e.g. a move the server refused): take the server's position
      if (local.length > server.length && same) return // our own move is on its way to the server
      g.loadMoves(server)
      return
    }
    if (local.length === server.length) return
    // One new move from the opponent: wait for the previous animation, then play it
    const wait = g.busyMs()
    if (wait > 0) {
      timer.current = window.setTimeout(sync, Number.isFinite(wait) ? wait + 50 : 300)
      return
    }
    const next = server[local.length]
    if (!g.makeMove(next.from as Square, next.to as Square, next.promotion)) g.loadMoves(server)
    timer.current = window.setTimeout(sync, 50)
  }, [])

  useMatchUpdates(matchId, (m) => {
    latest.current = m
    setMatch(m)
    sync()
  })
  useEffect(() => () => clearTimeout(timer.current), [])

  // "I'm still here", and a clock for noticing a silent opponent
  useEffect(() => {
    if (!matchId || match?.status !== 'active') return
    const beat = () => matchAction({ action: 'heartbeat', match: matchId })
    beat()
    const a = window.setInterval(beat, HEARTBEAT_MS)
    const b = window.setInterval(() => setNow(Date.now()), 5000)
    return () => {
      clearInterval(a)
      clearInterval(b)
    }
  }, [matchId, match?.status])

  /** Sends the player's move (already shown on the board) to the referee */
  const sendMove = useCallback(
    async (from: Square, to: Square, promotion?: PromotionPiece) => {
      const m = latest.current
      if (!m) return
      const ply = gameRef.current.history().length - 1
      const res = await matchAction({ action: 'move', match: m.id, from, to, promotion, ply })
      if (res.error) {
        setError(res.error)
        const fresh = await fetchMatch(m.id)
        if (fresh) {
          latest.current = fresh
          setMatch(fresh)
          gameRef.current.loadMoves(fresh.moves)
        }
      } else setError(null)
    },
    [],
  )

  const act = useCallback(async (action: 'resign' | 'leave' | 'claim' | 'offer_draw' | 'accept_draw' | 'decline_draw') => {
    const m = latest.current
    if (!m) return
    const res = await matchAction({ action, match: m.id })
    setError(res.error ?? null)
    if (res.match) {
      latest.current = res.match
      setMatch(res.match)
    }
  }, [])

  const theirSeen = !match || !myColor ? null : myColor === 'w' ? match.black_seen : match.white_seen
  const opponentSilentMs = theirSeen ? Math.max(0, now - new Date(theirSeen).getTime()) : 0

  /** A clock reached zero: ask the referee to end the game (he checks the time himself) */
  const flag = useCallback(async () => {
    const m = latest.current
    if (!m || m.status !== 'active') return
    const res = await matchAction({ action: 'flag', match: m.id })
    if (res.match) {
      latest.current = res.match
      setMatch(res.match)
    }
  }, [])

  return { match, myColor, error, sendMove, resign: () => act('resign'), leave: () => act('leave'), claim: () => act('claim'),
    offerDraw: () => act('offer_draw'),
    acceptDraw: () => act('accept_draw'),
    declineDraw: () => act('decline_draw'),
    flag,
    opponentSilentMs,
  }
}
