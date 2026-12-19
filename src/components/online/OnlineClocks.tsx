import { useEffect, useRef, useState } from 'react'
import type { Color } from 'chess.js'
import { clockState, type Match } from '../../online/match'

/** 9:05, or 0:07.3 in the last 10 seconds */
function format(ms: number): string {
  const t = Math.max(0, ms)
  if (t < 10_000) return `0:0${(Math.floor(t / 100) / 10).toFixed(1)}`
  const s = Math.ceil(t / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/**
 * The two chess clocks of an online game. The running one glows; under 30 seconds it turns red.
 * When a clock reaches zero, the referee is asked to end the game (every few seconds, until he agrees:
 * his clock decides, not ours). Ticks on its own, so the 3D scene isn't redrawn by it.
 */
export function OnlineClocks({ match, myColor, opponentName, onFlag }: { match: Match; myColor: Color; opponentName: string; onFlag: () => void }) {
  const [, tick] = useState(0)
  const lastFlag = useRef(0)
  useEffect(() => {
    if (match.status !== 'active') return
    const id = window.setInterval(() => tick((n) => n + 1), 100)
    return () => clearInterval(id)
  }, [match.status])

  const clocks = clockState(match)
  const toMove: Color = match.ply % 2 === 0 ? 'w' : 'b'
  const timeUp = match.status === 'active' && clocks[toMove].ms <= 0
  // Checked after every tick
  useEffect(() => {
    if (!timeUp || Date.now() - lastFlag.current < 3000) return
    lastFlag.current = Date.now()
    onFlag()
  })

  const clock = (c: Color, name: string) => {
    const s = clocks[c]
    const low = s.running && s.ms < 30_000
    return (
      <div className={`clock ${s.running ? 'running' : ''} ${low ? 'low' : ''}`}>
        <span className="clock-name">{name}</span>
        <span className="clock-time">{format(s.ms)}</span>
        {s.first && <span className="clock-note">pierwszy ruch</span>}
      </div>
    )
  }
  const other: Color = myColor === 'w' ? 'b' : 'w'
  return (
    <div className="clocks">
      {clock(myColor, 'Ty')}
      {clock(other, opponentName)}
    </div>
  )
}
