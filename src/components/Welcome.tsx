import { useEffect, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'

/** How long each message stays on screen (ms), including fading in and out */
const SHOW_MS = 2600

/**
 * Start of a match: while the characters and textures load, a dark screen with a progress bar;
 * once everything is ready, a big "WELCOME LOSERS" message; when it fades away, `onDone` lets the
 * armies march in (and says how long that takes); when they stand on their squares: "Let the war begin!".
 */
export function Welcome({ onDone }: { onDone: () => number }) {
  const { active, progress } = useProgress()
  const [stage, setStage] = useState<'loading' | 'welcome' | 'marching' | 'war' | 'gone'>('loading')
  const done = useRef(onDone)
  done.current = onDone

  // Loading counts as finished once nothing has been loading for a moment
  // (loads start one after another, so a single quiet frame is not enough).
  useEffect(() => {
    if (stage !== 'loading' || active) return
    const t = setTimeout(() => setStage('welcome'), 500)
    return () => clearTimeout(t)
  }, [active, stage])

  // How long the armies need to reach their squares (told by onDone when they set off)
  const marchMs = useRef(0)

  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined
    if (stage === 'welcome') {
      t = setTimeout(() => {
        marchMs.current = done.current()
        setStage('marching')
      }, SHOW_MS)
    } else if (stage === 'marching') {
      // Everyone stands on their square: announce the start of the battle.
      t = setTimeout(() => setStage('war'), marchMs.current + 200)
    } else if (stage === 'war') {
      t = setTimeout(() => setStage('gone'), SHOW_MS)
    }
    return () => clearTimeout(t)
  }, [stage])

  if (stage === 'gone' || stage === 'marching') return null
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
        <div className="title-wrap welcome-title" key={stage}>
          <h1 className="game-title">{stage === 'war' ? 'Let the war begin!' : 'Welcome Losers'}</h1>
          <div className="title-flourish" />
        </div>
      )}
    </div>
  )
}
