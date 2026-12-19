import { useEffect, useState } from 'react'
import { supabase } from '../../online/supabase'

/** Who is logged in right now: the player's nickname, or null (undefined while checking) */
function useCurrentNickname(): string | null | undefined {
  const [nickname, setNickname] = useState<string | null | undefined>(supabase ? undefined : null)
  useEffect(() => {
    if (!supabase) return
    const client = supabase
    const lookUp = async (userId: string | undefined) => {
      if (!userId) return setNickname(null)
      const { data } = await client.from('players').select('nickname').eq('id', userId).maybeSingle()
      setNickname(data?.nickname ?? '')
    }
    client.auth.getSession().then(({ data }) => lookUp(data.session?.user.id))
    const { data } = client.auth.onAuthStateChange((_e, s) => {
      lookUp(s?.user.id)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return nickname
}

/** Badge in the corner of the main menu: logged in (green, with the nickname) or not (grey). Tapping it opens the profile. */
export function LoginBadge({ onClick }: { onClick: () => void }) {
  const nickname = useCurrentNickname()
  if (nickname === undefined) return null
  const loggedIn = nickname !== null
  return (
    <button
      className={`login-badge ${loggedIn ? 'on' : 'off'}`}
      onClick={onClick}
      title={loggedIn ? 'Zalogowany: otwórz profil' : 'Niezalogowany: zaloguj się'}
      aria-label={loggedIn ? `Zalogowany jako ${nickname}` : 'Niezalogowany'}
    >
      <span className="login-icon" aria-hidden>
        <svg viewBox="0 0 24 24" width="18" height="18">
          <circle cx="12" cy="8" r="4" fill="currentColor" />
          <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" fill="currentColor" />
        </svg>
        <i className="login-dot" />
      </span>
      <span className="login-text">{loggedIn ? nickname || 'Zalogowany' : 'Niezalogowany'}</span>
    </button>
  )
}
