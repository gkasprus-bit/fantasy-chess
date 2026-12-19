import { useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../../online/supabase'
import { findActiveMatch, matchAction, useMatchUpdates, type Match } from '../../online/match'
import { RACES, type RaceId } from '../../game/races'

const RACE_ORDER: RaceId[] = ['dwarves', 'undead', 'elves', 'orcs']
/** Thinking time per player for a game with a friend, in minutes (quick games: always 10) */
const TIME_CHOICES = [5, 10, 15]

/** The address that opens the game straight in the lobby with the code filled in */
const inviteLink = (code: string) => `${window.location.origin}${import.meta.env.BASE_URL}?gra=${code}`

/**
 * The online lobby: choose your race, then a quick game (any opponent with a different race),
 * a game with a friend (you get a code to send) or join a friend's code.
 * Simple look for now: the visual polish comes at the end of the project.
 */
export function OnlineLobby({
  invite,
  onBack,
  onLogin,
  onStart,
}: {
  /** Code from an invitation link, if the game was opened from one */
  invite: string | null
  onBack: () => void
  onLogin: () => void
  onStart: (m: Match, me: string, chosenRace: RaceId) => void
}) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  // A random race to start with, so two friends don't both keep the same default one
  const [race, setRace] = useState<RaceId>(() => RACE_ORDER[Math.floor(Math.random() * RACE_ORDER.length)])
  const [code, setCode] = useState(invite ?? '')
  const [copied, setCopied] = useState(false)
  const [minutes, setMinutes] = useState(10)
  const [waiting, setWaiting] = useState<Match | null>(null)
  const [running, setRunning] = useState<Match | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!supabase) return setSession(null)
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (data.session) findActiveMatch(data.session.user.id).then(setRunning)
    })
  }, [])

  const me = session?.user.id ?? null

  // While waiting: the match starts when an opponent joins
  useMatchUpdates(waiting?.id ?? null, (m) => {
    if (m.status === 'active' && me) onStart(m, me, race)
    else if (m.status === 'cancelled') setWaiting(null)
  })

  // Quick game: every few seconds ask whether someone else is waiting too (two players who
  // clicked at the same moment would otherwise both wait for each other)
  const startRef = useRef(onStart)
  startRef.current = onStart
  useEffect(() => {
    if (!waiting?.quick || !me) return
    // Also a backup for the live update: if my own match has already started, go straight in
    let stopped = false
    const check = async () => {
      const res = await matchAction({ action: 'poll', match: waiting.id })
      if (!stopped && res.match?.status === 'active') startRef.current(res.match, me, race)
    }
    const first = window.setTimeout(check, 1200)
    const id = window.setInterval(check, 2500)
    return () => {
      stopped = true
      clearTimeout(first)
      clearInterval(id)
    }
  }, [waiting, me, race])

  const run = async (body: Record<string, unknown>) => {
    setBusy(true)
    setMessage(null)
    const res = await matchAction(body)
    setBusy(false)
    if (res.error) return setMessage(res.error)
    if (!res.match || !me) return
    if (res.match.status === 'active') onStart(res.match, me, race)
    else setWaiting(res.match)
  }

  const cancel = async () => {
    if (waiting) await matchAction({ action: 'cancel', match: waiting.id })
    setWaiting(null)
  }

  let content
  if (!supabase) content = <p className="panel-note">Serwer nie jest jeszcze podłączony.</p>
  else if (session === undefined) content = <p className="panel-note">Łączenie z serwerem…</p>
  else if (!session)
    content = (
      <div className="lobby">
        {invite && <p className="panel-note">Masz zaproszenie do gry od znajomego!</p>}
        <p className="panel-note">Żeby grać online, zaloguj się albo załóż konto{invite ? ' — potem „Wstecz” wróci tutaj' : ''}.</p>
        <button className="menu-btn small primary" onClick={onLogin}>
          Zaloguj się
        </button>
      </div>
    )
  else if (waiting)
    content = (
      <div className="lobby">
        {waiting.code ? (
          <>
            <p className="panel-note">Wyślij znajomemu link do gry:</p>
            <div className="invite-link">{inviteLink(waiting.code)}</div>
            <div className="lobby-actions">
              {'share' in navigator && (
                <button
                  className="menu-btn small primary"
                  onClick={() =>
                    navigator
                      .share({ title: 'Fantasy Chess', text: 'Zagraj ze mną w Fantasy Chess!', url: inviteLink(waiting.code!) })
                      .catch(() => {})
                  }
                >
                  Udostępnij
                </button>
              )}
              <button
                className="menu-btn small"
                onClick={async () => {
                  await navigator.clipboard?.writeText(inviteLink(waiting.code!)).catch(() => {})
                  setCopied(true)
                  window.setTimeout(() => setCopied(false), 2500)
                }}
              >
                {copied ? 'Skopiowano!' : 'Kopiuj link'}
              </button>
            </div>
            <p className="panel-note small">
              Albo podaj kod: <strong className="invite-code inline">{waiting.code}</strong> (Online → „Dołącz”). Czas:{' '}
              {Math.round(waiting.time_ms / 60_000)} min na gracza.
            </p>
          </>
        ) : (
          <p className="panel-note">Szukam przeciwnika… (10 min na gracza)</p>
        )}
        <div className="spinner" aria-hidden />
        <button className="menu-btn small" onClick={cancel}>
          Anuluj
        </button>
      </div>
    )
  else
    content = (
      <div className="lobby">
        {running && (
          <div className="resume">
            <p className="panel-note">Masz rozpoczętą partię.</p>
            <button className="menu-btn small primary" onClick={() => me && onStart(running, me, (running.white === me ? running.white_race : running.black_race) ?? race)}>
              Wróć do gry
            </button>
          </div>
        )}
        {invite && (
          <div className="resume">
            <p className="panel-note">
              Masz zaproszenie do gry (kod <strong>{invite}</strong>). Wybierz rasę i dołącz.
            </p>
            <button className="menu-btn small primary" disabled={busy} onClick={() => run({ action: 'join', code: invite, race })}>
              Dołącz do znajomego
            </button>
          </div>
        )}
        <h3 className="section-title">Twoja rasa</h3>
        <div className="race-pick">
          {RACE_ORDER.map((r) => (
            <button key={r} className={r === race ? 'active' : ''} onClick={() => setRace(r)}>
              {RACES[r].name}
            </button>
          ))}
        </div>
        <h3 className="section-title">Czas na gracza (gra ze znajomym)</h3>
        <div className="race-pick">
          {TIME_CHOICES.map((t) => (
            <button key={t} className={t === minutes ? 'active' : ''} onClick={() => setMinutes(t)}>
              {t} min
            </button>
          ))}
        </div>
        <div className="lobby-actions">
          <button className="menu-btn small primary" disabled={busy} onClick={() => run({ action: 'quick', race })}>
            Szybka gra (10 min)
          </button>
          <button className="menu-btn small" disabled={busy} onClick={() => run({ action: 'create', race, time: minutes * 60_000 })}>
            Gra ze znajomym
          </button>
        </div>
        <form
          className="join-row"
          onSubmit={(e) => {
            e.preventDefault()
            run({ action: 'join', code, race })
          }}
        >
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Kod od znajomego" maxLength={6} aria-label="Kod gry" />
          <button className="menu-btn small" type="submit" disabled={busy || code.trim().length < 6}>
            Dołącz
          </button>
        </form>
        <p className="panel-note small">Przeciwnicy zawsze grają różnymi rasami (przy tej samej serwer zmienia ją dołączającemu). Kolory losuje serwer.</p>
      </div>
    )

  return (
    <div className="online-screen">
      <div className="panel">
        <h2 className="panel-title">Gra online</h2>
        {message && <p className="form-message">{message}</p>}
        {content}
        {!waiting && (
          <div className="panel-actions">
            <button className="menu-btn small" onClick={onBack}>
              Wstecz
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
