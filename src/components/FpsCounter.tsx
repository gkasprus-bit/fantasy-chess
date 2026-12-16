import { useEffect, useRef } from 'react'

/**
 * Frames per second in the top-left corner. Counts the browser's animation frames
 * (the 3D scene draws one picture per frame) and refreshes the number twice a second.
 * Writes straight into the page, so the counter itself costs almost nothing.
 */
export function FpsCounter() {
  const label = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let frames = 0
    let since = performance.now()
    let id = 0
    const tick = (now: number) => {
      frames++
      if (now - since >= 500) {
        const fps = Math.round((frames * 1000) / (now - since))
        const el = label.current
        if (el) {
          el.textContent = `${fps} FPS`
          el.dataset.level = fps >= 50 ? 'good' : fps >= 30 ? 'ok' : 'bad'
        }
        frames = 0
        since = now
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [])
  return <div ref={label} className="fps" data-level="good" aria-hidden />
}
