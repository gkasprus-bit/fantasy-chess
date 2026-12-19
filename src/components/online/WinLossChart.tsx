import { useMemo, useRef, useState } from 'react'
import type { GameRow } from '../../online/supabase'

/**
 * Wins and losses over time: two step lines counting up with every game (one scale, one axis).
 * Hovering (or touching) shows the date and both totals at that point. A table with the same numbers
 * is available for anyone who can't read the chart.
 */
type Point = { t: number; wins: number; losses: number }

const W = 560
const H = 220
const PAD = { left: 34, right: 104, top: 14, bottom: 26 }

const fmtDate = (t: number) => new Date(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' })

export function WinLossChart({ games, me }: { games: GameRow[]; me: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const [asTable, setAsTable] = useState(false)
  const svg = useRef<SVGSVGElement>(null)

  const points = useMemo<Point[]>(() => {
    let wins = 0
    let losses = 0
    const sorted = [...games].sort((a, b) => a.finished_at.localeCompare(b.finished_at))
    const out: Point[] = []
    for (const g of sorted) {
      const mine = g.white === me ? 'white' : 'black'
      if (g.winner === mine) wins++
      else if (g.winner !== 'draw') losses++
      out.push({ t: new Date(g.finished_at).getTime(), wins, losses })
    }
    return out
  }, [games, me])

  if (points.length === 0) {
    return <p className="chart-empty">Wykres pojawi się po pierwszych partiach online.</p>
  }

  const t0 = points[0].t
  const t1 = Math.max(points[points.length - 1].t, t0 + 1)
  const maxY = Math.max(1, ...points.map((p) => Math.max(p.wins, p.losses)))
  const x = (t: number) => PAD.left + ((t - t0) / (t1 - t0)) * (W - PAD.left - PAD.right)
  const y = (v: number) => H - PAD.bottom - (v / maxY) * (H - PAD.top - PAD.bottom)
  const step = (key: 'wins' | 'losses') =>
    points.map((p, i) => (i === 0 ? `M${x(p.t)},${y(0)}V${y(p[key])}` : `H${x(p.t)}V${y(p[key])}`)).join('')
  const ticks = Array.from(new Set([0, Math.round(maxY / 2), maxY]))
  const last = points[points.length - 1]
  const h = hover !== null ? points[hover] : null

  const onMove = (clientX: number) => {
    const box = svg.current?.getBoundingClientRect()
    if (!box) return
    const px = ((clientX - box.left) / box.width) * W
    let best = 0
    points.forEach((p, i) => {
      if (Math.abs(x(p.t) - px) < Math.abs(x(points[best].t) - px)) best = i
    })
    setHover(best)
  }

  // End labels: keep them apart if the two lines finish close together
  let winLabelY = y(last.wins)
  let lossLabelY = y(last.losses)
  if (Math.abs(winLabelY - lossLabelY) < 14) {
    const mid = (winLabelY + lossLabelY) / 2
    const up = last.wins >= last.losses
    winLabelY = mid + (up ? -7 : 7)
    lossLabelY = mid + (up ? 7 : -7)
  }

  return (
    <div className="winloss">
      <div className="chart-head">
        <div className="chart-legend">
          <span><i className="key wins" />Wygrane</span>
          <span><i className="key losses" />Przegrane</span>
        </div>
        <button className="link-btn" onClick={() => setAsTable(!asTable)}>
          {asTable ? 'Pokaż wykres' : 'Pokaż tabelę'}
        </button>
      </div>
      {asTable ? (
        <table className="chart-table">
          <thead>
            <tr><th>Data</th><th>Wygrane (razem)</th><th>Przegrane (razem)</th></tr>
          </thead>
          <tbody>
            {points.map((p, i) => (
              <tr key={i}><td>{fmtDate(p.t)}</td><td>{p.wins}</td><td>{p.losses}</td></tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="chart-wrap">
          <svg
            ref={svg}
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`Wygrane i przegrane w czasie: razem ${last.wins} wygranych i ${last.losses} przegranych`}
            onMouseMove={(e) => onMove(e.clientX)}
            onMouseLeave={() => setHover(null)}
            onTouchStart={(e) => onMove(e.touches[0].clientX)}
            onTouchMove={(e) => onMove(e.touches[0].clientX)}
          >
            {ticks.map((v) => (
              <g key={v}>
                <line className="grid" x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} />
                <text className="axis" x={PAD.left - 8} y={y(v) + 4} textAnchor="end">{v}</text>
              </g>
            ))}
            <text className="axis" x={PAD.left} y={H - 6}>{fmtDate(t0)}</text>
            <text className="axis" x={W - PAD.right} y={H - 6} textAnchor="end">{fmtDate(t1)}</text>
            <path className="line losses" d={step('losses')} />
            <path className="line wins" d={step('wins')} />
            <text className="end-label" x={x(last.t) + 8} y={winLabelY + 4}>Wygrane {last.wins}</text>
            <text className="end-label" x={x(last.t) + 8} y={lossLabelY + 4}>Przegrane {last.losses}</text>
            {h && (
              <g>
                <line className="crosshair" x1={x(h.t)} x2={x(h.t)} y1={PAD.top} y2={H - PAD.bottom} />
                <circle className="dot losses" cx={x(h.t)} cy={y(h.losses)} r={4.5} />
                <circle className="dot wins" cx={x(h.t)} cy={y(h.wins)} r={4.5} />
              </g>
            )}
          </svg>
          {h && (
            <div className="chart-tip" style={{ left: `${(x(h.t) / W) * 100}%` }}>
              <strong>{fmtDate(h.t)}</strong>
              <span><i className="key wins" />Wygrane: {h.wins}</span>
              <span><i className="key losses" />Przegrane: {h.losses}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
