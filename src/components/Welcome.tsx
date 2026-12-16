import { useEffect, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'

/** How long the welcome message stays on screen (ms), including fading in and out */
const SHOW_MS = 2600

/**
 * Start of a match: while the characters and textures load, a dark screen with a progress bar;
 * once everything is ready, a big "WELCOME LOSERS" message; when it fades away, `onDone` lets the
 * armies march in.
 */
export function Welcome({ onDone }: { onDone: () => void }) {
  const { active, progress } = useProgress()
  const [stage, setStage] = useState<'loading' | 'welcome' | 'gone'>('loading')
  const done = useRef(onDone)
  done.current = onDone

  // Loading counts as finished once nothing has been loading for a moment
  // (loads start one after another, so a single quiet frame is not enough).
  useEffect(() => {
    if (stage !== 'loading' || active) return
    const t = setTimeout(() => setStage('welcome'), 500)
    return () => clearTimeout(t)
  }, [active, stage])

  useEffect(() => {
    if (stage !== 'welcome') return
    const t = setTimeout(() => {
      setStage('gone')
      done.current()
    }, SHOW_MS)
    return () => clearTimeout(t)
  }, [stage])

  if (stage === 'gone') return null
  return (
    <div className={`welcome-overlay ${stage}`}>
      {stage === 'loading' ? (
        <div className="loading-box">
          <div className="loading-text">Wczytywanie armii…</div>
          <div className="loading-bar">
            <div className="loading-fill" style={{ width: `${Math.round(progress)}%` }} />
          </div>
        </div>
      ) : (
        <div className="title-wrap welcome-title">
          <h1 className="game-title">Welcome Losers</h1>
          <div className="title-flourish" />
        </div>
      )}
    </div>
  )
}
