import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three'

/**
 * Textures painted in code (no image files): stone, rock, wood and glowing runes.
 * Each is drawn once and reused.
 */

/** Small repeatable random numbers, so textures look the same every time. */
function random(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function canvasTexture(size: number | [number, number], draw: (g: CanvasRenderingContext2D, rnd: () => number) => void, seed: number, repeat = 1): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = typeof size === 'number' ? size : size[0]
  canvas.height = typeof size === 'number' ? size : size[1]
  draw(canvas.getContext('2d')!, random(seed))
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.repeat.set(repeat, repeat)
  tex.anisotropy = 4
  return tex
}

function blotches(g: CanvasRenderingContext2D, rnd: () => number, size: number, count: number, maxR: number, alpha: number) {
  for (let i = 0; i < count; i++) {
    const light = rnd() > 0.5
    g.fillStyle = light ? `rgba(255,255,255,${alpha * rnd()})` : `rgba(0,0,0,${alpha * rnd()})`
    g.beginPath()
    g.arc(rnd() * size, rnd() * size, 2 + rnd() * maxR, 0, Math.PI * 2)
    g.fill()
  }
}

const cache = new Map<string, Texture>()
function cached(key: string, make: () => Texture): Texture {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key)!
}

/** A cut stone tile: grain, a few cracks and darker bevelled edges. Painted grey, tinted by the material colour. */
export function stoneTile(variant: number): Texture {
  return cached(`stone-${variant}`, () =>
    canvasTexture(
      256,
      (g, rnd) => {
        g.fillStyle = '#9a9a9a'
        g.fillRect(0, 0, 256, 256)
        blotches(g, rnd, 256, 220, 18, 0.12)
        blotches(g, rnd, 256, 900, 2.5, 0.25)
        // cracks
        g.strokeStyle = 'rgba(0,0,0,0.35)'
        for (let c = 0; c < 2 + Math.floor(rnd() * 3); c++) {
          g.lineWidth = 0.8 + rnd() * 1.2
          g.beginPath()
          let x = rnd() * 256
          let y = rnd() * 256
          g.moveTo(x, y)
          for (let k = 0; k < 6; k++) {
            x += (rnd() - 0.5) * 50
            y += (rnd() - 0.5) * 50
            g.lineTo(x, y)
          }
          g.stroke()
        }
        // bevel: darker edges
        const edge = g.createLinearGradient(0, 0, 0, 256)
        edge.addColorStop(0, 'rgba(0,0,0,0.35)')
        edge.addColorStop(0.06, 'rgba(0,0,0,0)')
        edge.addColorStop(0.94, 'rgba(0,0,0,0)')
        edge.addColorStop(1, 'rgba(0,0,0,0.45)')
        g.fillStyle = edge
        g.fillRect(0, 0, 256, 256)
        const side = g.createLinearGradient(0, 0, 256, 0)
        side.addColorStop(0, 'rgba(0,0,0,0.3)')
        side.addColorStop(0.06, 'rgba(0,0,0,0)')
        side.addColorStop(0.94, 'rgba(0,0,0,0)')
        side.addColorStop(1, 'rgba(0,0,0,0.4)')
        g.fillStyle = side
        g.fillRect(0, 0, 256, 256)
      },
      101 + variant * 7,
    ),
  )
}

/** Rough cave rock for walls, floor and the platform. */
export function rock(repeat: number): Texture {
  return cached(`rock-${repeat}`, () =>
    canvasTexture(
      512,
      (g, rnd) => {
        g.fillStyle = '#7d756b'
        g.fillRect(0, 0, 512, 512)
        blotches(g, rnd, 512, 500, 40, 0.14)
        blotches(g, rnd, 512, 3000, 3, 0.3)
        g.strokeStyle = 'rgba(0,0,0,0.25)'
        for (let c = 0; c < 40; c++) {
          g.lineWidth = 1 + rnd() * 2
          g.beginPath()
          let x = rnd() * 512
          let y = rnd() * 512
          g.moveTo(x, y)
          for (let k = 0; k < 5; k++) {
            x += (rnd() - 0.5) * 60
            y += (rnd() - 0.5) * 60
            g.lineTo(x, y)
          }
          g.stroke()
        }
      },
      7,
      repeat,
    ),
  )
}

/** Wood with grain running along the beam. */
export function wood(): Texture {
  return cached('wood', () =>
    canvasTexture(
      256,
      (g, rnd) => {
        g.fillStyle = '#8a6440'
        g.fillRect(0, 0, 256, 256)
        for (let i = 0; i < 70; i++) {
          g.strokeStyle = `rgba(${rnd() > 0.5 ? '40,20,5' : '255,220,170'},${0.08 + rnd() * 0.15})`
          g.lineWidth = 1 + rnd() * 3
          const x = rnd() * 256
          g.beginPath()
          g.moveTo(x, 0)
          g.bezierCurveTo(x + (rnd() - 0.5) * 20, 85, x + (rnd() - 0.5) * 20, 170, x + (rnd() - 0.5) * 10, 256)
          g.stroke()
        }
        blotches(g, rnd, 256, 30, 6, 0.2)
      },
      33,
    ),
  )
}

/** A strip of carved runes that glow (transparent background). */
export function runes(): Texture {
  return cached('runes', () =>
    canvasTexture(
      [512, 64],
      (g, rnd) => {
        g.clearRect(0, 0, 512, 64)
        g.strokeStyle = '#ffffff'
        g.lineCap = 'round'
        g.shadowColor = '#ffffff'
        g.shadowBlur = 6
        const cell = 64
        for (let i = 0; i < 8; i++) {
          const cx = i * cell + cell / 2
          const cy = 32
          g.lineWidth = 5
          g.beginPath()
          // each rune: a vertical stave plus 2-3 angled strokes
          g.moveTo(cx, cy - 22)
          g.lineTo(cx, cy + 22)
          for (let k = 0; k < 2 + Math.floor(rnd() * 2); k++) {
            const y0 = cy - 20 + rnd() * 30
            const dir = rnd() > 0.5 ? 1 : -1
            g.moveTo(cx, y0)
            g.lineTo(cx + dir * 14, y0 + (rnd() > 0.5 ? 12 : -12))
          }
          g.stroke()
        }
      },
      55,
    ),
  )
}
