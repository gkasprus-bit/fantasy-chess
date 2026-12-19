import { useEffect, useState } from 'react'
import type { Color } from 'chess.js'
import { supabase } from '../../online/supabase'
import { DISCONNECT_MS, type Match } from '../../online/match'
import { OnlineClocks } from './OnlineClocks'

const REASON: Record<string, string> = {
  checkmate: 'szach-mat',
  resignation: 'poddanie',
  disconnection: 'rozłączenie',
  abandonment: 'opuszczenie gry',
  timeout: 'koniec czasu',
  stalemate: 'pat',
  repetition: 'trzykrotne powtórzenie pozycji',
  insufficient_material: 'za mało figur do mata',
  fifty_moves: 'zasada 50 ruchów',
  agreement: 'zgoda obu graczy',
}

/** The opponent's nickname (public) */
export function useNickname(id: string | null): string | null {
  const [name, setName] = useState<string | null>(null)
  useEffect(() => {
    if (!supabase || !id) return
    supabase
      .from('players')
      .select('nickname')
      .eq('id', id)
      .maybeSingle()
      .then(({ data }) => setName(data?.nickname ?? null))
  }, [id])
  return name
}

/** What only an online game shows: a silent opponent, errors, and the result at the end. */
export function OnlineHud({
  match,
  myColor,
  error,
  opponentSilentMs,
  raceNote,
  opponentName,
  onClaim,
  onFlag,
  onMenu,
  onAgain,
}: {
  match: Match | null
  myColor: Color | null
  error: string | null
  opponentSilentMs: number
  /** Shown for a while at the start when the server had to give the player another race */
  raceNote: string | null
  opponentName: string
  onClaim: () => void
  /** A clock reached zero */
  onFlag: () => void
  onMenu: () => void
  onAgain: () => void
}) {
  const [showNote, setShowNote] = useState(true)
  useEffect(() => {
    const t = window.setTimeout(() => setShowNote(false), 9000)
    return () => clearTimeout(t)
  }, [])
  if (!match || !myColor) return null

  if (match.status === 'finished') {
    const mine = myColor === 'w' ? 'white' : 'black'
    const title = match.winner === 'draw' ? 'Remis' : match.winner === mine ? 'Zwycięstwo!' : 'Porażka'
    return (
      <div className="game-over">
        <div className="panel">
          <h2 className="panel-title">{title}</h2>
          <p>Powód: {REASON[match.reason ?? ''] ?? match.reason}</p>
          <div className="panel-actions">
            <button className="menu-btn small" onClick={onMenu}>
              Menu
            </button>
            <button className="menu-btn small primary" onClick={onAgain}>
              Zagraj jeszcze raz
            </button>
          </div>
        </div>
      </div>
    )
  }

  const silent = opponentSilentMs > 20_000
  const canClaim = opponentSilentMs >= DISCONNECT_MS
  return (
    <div className="online-bar">
      <OnlineClocks match={match} myColor={myColor} opponentName={opponentName} onFlag={onFlag} />
      {raceNote && showNote && <div className="warn">{raceNote}</div>}
      {error && <div className="warn">{error}</div>}
      {silent && (
        <div className="warn">
          {canClaim ? (
            <>
              Przeciwnik się rozłączył.{' '}
              <button className="btn small" onClick={onClaim}>
                Odbierz zwycięstwo
              </button>
            </>
          ) : (
            `Przeciwnik nie odpowiada… (zwycięstwo możesz odebrać za ${Math.ceil((DISCONNECT_MS - opponentSilentMs) / 1000)} s)`
          )}
        </div>
      )}
    </div>
  )
}
