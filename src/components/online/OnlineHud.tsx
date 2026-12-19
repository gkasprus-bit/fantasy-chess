import { useEffect, useRef, useState } from 'react'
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
  onOfferDraw,
  onAcceptDraw,
  onDeclineDraw,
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
  onOfferDraw: () => void
  onAcceptDraw: () => void
  onDeclineDraw: () => void
  onMenu: () => void
  onAgain: () => void
}) {
  const [showNote, setShowNote] = useState(true)
  useEffect(() => {
    const t = window.setTimeout(() => setShowNote(false), 9000)
    return () => clearTimeout(t)
  }, [])
  // My draw offer disappeared without a move being made = the opponent declined it
  const mine = myColor === 'w' ? 'white' : 'black'
  const offer = match?.draw_offer ?? null
  const ply = match?.ply ?? 0
  const before = useRef({ offer, ply })
  const [declined, setDeclined] = useState(false)
  useEffect(() => {
    if (before.current.offer === mine && offer === null && before.current.ply === ply && match?.status === 'active') {
      setDeclined(true)
      const t = window.setTimeout(() => setDeclined(false), 5000)
      before.current = { offer, ply }
      return () => clearTimeout(t)
    }
    before.current = { offer, ply }
  }, [offer, ply, mine, match?.status])
  if (!match || !myColor) return null

  if (match.status === 'finished') {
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
      {offer && offer !== mine ? (
        <div className="warn draw-offer">
          <span>Przeciwnik proponuje remis.</span>
          <span className="draw-buttons">
            <button className="btn small" onClick={onAcceptDraw}>
              Przyjmij
            </button>
            <button className="btn small" onClick={onDeclineDraw}>
              Odrzuć
            </button>
          </span>
        </div>
      ) : offer === mine ? (
        <div className="warn">Proponujesz remis, czekam na odpowiedź…</div>
      ) : (
        <button className="btn small" disabled={match.draw_offer_by === mine && match.draw_offer_ply === ply} onClick={onOfferDraw} title="Jedna propozycja na ruch">
          Zaproponuj remis
        </button>
      )}
      {declined && <div className="warn">Przeciwnik odrzucił remis.</div>}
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
