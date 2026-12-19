import { useEffect, useState } from 'react'
import { polishError, supabase, type PlayerStats } from '../../online/supabase'

/** The ranking of all players: more wins = higher place (equal wins: fewer losses first). */
export function RankingScreen({ onBack }: { onBack: () => void }) {
  const [rows, setRows] = useState<PlayerStats[] | null>(null)
  const [me, setMe] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setMe(data.session?.user.id ?? null))
    supabase
      .from('player_ranking')
      .select('*')
      .order('place')
      .order('nickname')
      .limit(200)
      .then(({ data, error }) => {
        if (error) setError(polishError(error.message))
        else setRows(data as PlayerStats[])
      })
  }, [])

  return (
    <div className="online-screen">
      <div className="panel wide">
        <h2 className="panel-title">Ranking</h2>
        {!supabase ? (
          <p className="panel-note">Serwer nie jest jeszcze podłączony.</p>
        ) : error ? (
          <p className="form-message">{error}</p>
        ) : !rows ? (
          <p className="panel-note">Wczytywanie rankingu…</p>
        ) : rows.length === 0 ? (
          <p className="panel-note">Nikt jeszcze nie założył konta. Bądź pierwszy!</p>
        ) : (
          <div className="ranking-scroll">
            <table className="ranking">
              <thead>
                <tr>
                  <th>#</th>
                  <th className="left">Gracz</th>
                  <th>Wygrane</th>
                  <th>Przegrane</th>
                  <th>Remisy</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className={r.id === me ? 'me' : ''}>
                    <td className="place-cell">{r.place}</td>
                    <td className="left">{r.nickname}</td>
                    <td>{r.wins}</td>
                    <td>{r.losses}</td>
                    <td>{r.draws}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="panel-note small">Liczą się tylko partie online (wkrótce).</p>
        <div className="panel-actions">
          <button className="menu-btn small" onClick={onBack}>
            Wstecz
          </button>
        </div>
      </div>
    </div>
  )
}
