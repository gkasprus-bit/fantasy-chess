import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { polishError, supabase, type GameRow, type PlayerStats } from '../../online/supabase'
import { WinLossChart } from './WinLossChart'

/** The player's account: signing in / signing up, then the profile with statistics and the chart. */
export function AccountScreen({ onBack }: { onBack: () => void }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  return (
    <div className="online-screen">
      <div className="panel">
        <h2 className="panel-title">Profil gracza</h2>
        {!supabase ? (
          <p className="panel-note">Serwer nie jest jeszcze podłączony.</p>
        ) : !ready ? (
          <p className="panel-note">Łączenie z serwerem…</p>
        ) : session ? (
          <Profile session={session} />
        ) : (
          <SignIn />
        )}
        <div className="panel-actions">
          <button className="menu-btn small" onClick={onBack}>
            Wstecz
          </button>
          {session && (
            <button className="menu-btn small" onClick={() => supabase?.auth.signOut()}>
              Wyloguj
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function SignIn() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setBusy(true)
    setMessage(null)
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) setMessage(polishError(error.message))
        return
      }
      const nick = nickname.trim()
      if (nick.length < 3 || nick.length > 20) return setMessage('Pseudonim musi mieć od 3 do 20 znaków.')
      if (!firstName.trim() || !lastName.trim()) return setMessage('Podaj imię i nazwisko.')
      const { data: taken } = await supabase.from('players').select('id').ilike('nickname', nick).maybeSingle()
      if (taken) return setMessage('Ten pseudonim jest już zajęty.')
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { nickname: nick, first_name: firstName.trim(), last_name: lastName.trim() },
          emailRedirectTo: window.location.origin + window.location.pathname,
        },
      })
      if (error) setMessage(polishError(error.message))
      else if (!data.session) setMessage('Konto założone! Sprawdź skrzynkę e-mail i kliknij link, żeby je potwierdzić, a potem się zaloguj.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="account-form" onSubmit={submit}>
      <div className="tabs">
        <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>
          Logowanie
        </button>
        <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>
          Nowe konto
        </button>
      </div>
      {mode === 'register' && (
        <>
          <label>
            Pseudonim <small>(widoczny w rankingu)</small>
            <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={20} autoComplete="nickname" required />
          </label>
          <div className="row">
            <label>
              Imię <small>(prywatne)</small>
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} maxLength={40} autoComplete="given-name" required />
            </label>
            <label>
              Nazwisko <small>(prywatne)</small>
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} maxLength={60} autoComplete="family-name" required />
            </label>
          </div>
        </>
      )}
      <label>
        E-mail
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </label>
      <label>
        Hasło
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required />
      </label>
      {message && <p className="form-message">{message}</p>}
      <button className="menu-btn small primary" type="submit" disabled={busy}>
        {mode === 'login' ? 'Zaloguj' : 'Załóż konto'}
      </button>
    </form>
  )
}

function Profile({ session }: { session: Session }) {
  const me = session.user.id
  const [stats, setStats] = useState<PlayerStats | null>(null)
  const [names, setNames] = useState<{ first_name: string; last_name: string } | null>(null)
  const [games, setGames] = useState<GameRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)

  const load = useCallback(async () => {
    if (!supabase) return
    const [s, n, g] = await Promise.all([
      supabase.from('player_ranking').select('*').eq('id', me).maybeSingle(),
      supabase.from('player_private').select('first_name, last_name').eq('id', me).maybeSingle(),
      supabase.from('games').select('id, white, black, winner, reason, finished_at').or(`white.eq.${me},black.eq.${me}`).order('finished_at'),
    ])
    const err = s.error ?? n.error ?? g.error
    if (err) setError(polishError(err.message))
    setStats(s.data as PlayerStats | null)
    setNames(n.data)
    setGames((g.data as GameRow[]) ?? [])
  }, [me])

  useEffect(() => {
    load()
  }, [load])

  if (error) return <p className="form-message">{error}</p>
  if (!stats || !names) return <p className="panel-note">Wczytywanie profilu…</p>
  if (editing) return <EditProfile me={me} nickname={stats.nickname} names={names} onDone={() => { setEditing(false); load() }} />

  const otherWins = stats.wins - stats.wins_checkmate - stats.wins_resignation - (stats.wins_timeout ?? 0)
  return (
    <div className="profile">
      <div className="profile-head">
        <div>
          <div className="nickname">{stats.nickname}</div>
          <div className="realname">
            {names.first_name} {names.last_name}
          </div>
        </div>
        <div className="place">
          <span>Miejsce</span>
          <strong>{stats.place}</strong>
        </div>
      </div>
      <div className="stat-grid">
        <Stat label="Wygrane" value={stats.wins} detail={`szach-mat ${stats.wins_checkmate} · poddanie ${stats.wins_resignation} · na czas ${stats.wins_timeout ?? 0}${otherWins > 0 ? ` · inne ${otherWins}` : ''}`} />
        <Stat label="Przegrane" value={stats.losses} />
        <Stat label="Remisy" value={stats.draws} />
        <Stat label="Opuszczone partie" value={stats.left_disconnection + stats.left_abandonment} detail={`rozłączenie ${stats.left_disconnection} · porzucenie ${stats.left_abandonment}`} />
      </div>
      <h3 className="section-title">Wygrane i przegrane w czasie</h3>
      <WinLossChart games={games} me={me} />
      <button className="link-btn" onClick={() => setEditing(true)}>
        Zmień dane profilu
      </button>
    </div>
  )
}

function Stat({ label, value, detail }: { label: string; value: number; detail?: string }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {detail && <span className="stat-detail">{detail}</span>}
    </div>
  )
}

function EditProfile({ me, nickname, names, onDone }: { me: string; nickname: string; names: { first_name: string; last_name: string }; onDone: () => void }) {
  const [nick, setNick] = useState(nickname)
  const [first, setFirst] = useState(names.first_name)
  const [last, setLast] = useState(names.last_name)
  const [message, setMessage] = useState<string | null>(null)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    const n = nick.trim()
    if (n.length < 3 || n.length > 20) return setMessage('Pseudonim musi mieć od 3 do 20 znaków.')
    const a = await supabase.from('players').update({ nickname: n }).eq('id', me)
    if (a.error) return setMessage(polishError(a.error.message))
    const b = await supabase.from('player_private').update({ first_name: first.trim(), last_name: last.trim() }).eq('id', me)
    if (b.error) return setMessage(polishError(b.error.message))
    onDone()
  }

  return (
    <form className="account-form" onSubmit={save}>
      <label>
        Pseudonim <small>(widoczny w rankingu)</small>
        <input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} required />
      </label>
      <div className="row">
        <label>
          Imię
          <input value={first} onChange={(e) => setFirst(e.target.value)} maxLength={40} required />
        </label>
        <label>
          Nazwisko
          <input value={last} onChange={(e) => setLast(e.target.value)} maxLength={60} required />
        </label>
      </div>
      {message && <p className="form-message">{message}</p>}
      <div className="row buttons">
        <button type="button" className="menu-btn small" onClick={onDone}>
          Anuluj
        </button>
        <button type="submit" className="menu-btn small primary">
          Zapisz
        </button>
      </div>
    </form>
  )
}
