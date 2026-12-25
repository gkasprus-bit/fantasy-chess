import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import { rand } from './sculpt'

/** What the ground of an arena is painted with: base colour, patches, strokes, blades of grass, pebbles */
export type GroundPaint = { base: string; patches: string[]; strokes: string[]; blades: string[]; pebbles: [string, string][]; grass: number }

/** Orc camp: trampled red-brown earth, a little dry grass, stones */
export const CAMP_EARTH: GroundPaint = {
  base: '#8a5f42',
  patches: ['rgba(120,78,50,0.5)', 'rgba(84,52,36,0.45)', 'rgba(160,112,72,0.35)', 'rgba(122,106,52,0.3)'],
  strokes: ['rgba(190,138,92,0.28)', 'rgba(58,32,24,0.26)'],
  blades: ['#8c7a3a', '#6e6430', '#a89048'],
  pebbles: [['#4a342c', '#a88c78'], ['#3c2c28', '#8e7666']],
  grass: 130,
}
/** Graveyard: damp dark-green turf with bare earth showing through */
export const GRAVE_TURF: GroundPaint = {
  base: '#56704a',
  patches: ['rgba(64,92,52,0.5)', 'rgba(92,78,58,0.5)', 'rgba(104,132,74,0.35)', 'rgba(44,66,50,0.45)'],
  strokes: ['rgba(142,170,102,0.24)', 'rgba(24,40,30,0.28)'],
  blades: ['#7c9a54', '#4e6e3e', '#96b266', '#3e5a38'],
  pebbles: [['#3a4442', '#94a19a'], ['#454440', '#a39c8c']],
  grass: 430,
}

/** A painted piece of ground that repeats without seams (everything crossing an edge comes back on the other side) */
export function groundPicture(paint: GroundPaint, repeat: number) {
  const S = 1024
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = S
  const g = canvas.getContext('2d')!
  let n = 1
  const r = () => rand(n++ * 0.613 + 11)
  const everywhere = (x: number, y: number, reach: number, draw: (x: number, y: number) => void) => {
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) if (x + ox > -reach && x + ox < S + reach && y + oy > -reach && y + oy < S + reach) draw(x + ox, y + oy)
  }
  g.fillStyle = paint.base
  g.fillRect(0, 0, S, S)
  g.lineCap = 'round'
  for (let i = 0; i < 80; i++) {
    const [k, color] = [60 + r() * 120, paint.patches[i % paint.patches.length]]
    everywhere(r() * S, r() * S, k, (x, y) => {
      const b = g.createRadialGradient(x, y, 0, x, y, k)
      b.addColorStop(0, color)
      b.addColorStop(0.6, color)
      b.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'))
      g.fillStyle = b
      g.fillRect(x - k, y - k, 2 * k, 2 * k)
    })
  }
  for (let i = 0; i < 420; i++) {
    const [a, l, w, color] = [r() * 6.3, 20 + r() * 60, 5 + r() * 15, paint.strokes[i % 2]]
    everywhere(r() * S, r() * S, 90, (x, y) => {
      g.strokeStyle = color
      g.lineWidth = w
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 8, y + Math.sin(a) * l * 0.5 - 6, x + Math.cos(a) * l, y + Math.sin(a) * l)
      g.stroke()
    })
  }
  // Pebbles: dark below, light on top
  for (let i = 0; i < 74; i++) {
    const [k, [low, high]] = [4 + r() * 10, paint.pebbles[i % paint.pebbles.length]]
    everywhere(r() * S, r() * S, 20, (x, y) => {
      for (const [dy, q, color] of [[4, 1.15, 'rgba(10,6,6,0.4)'], [0, 1, low], [-2, 0.72, high]] as [number, number, string][]) {
        g.fillStyle = color
        g.beginPath()
        g.ellipse(x, y + dy, k * 1.25 * q, k * q, 0, 0, 6.3)
        g.fill()
      }
    })
  }
  // Tufts of grass: a few blades fanning out
  for (let i = 0; i < paint.grass; i++) {
    const [h, color, lean] = [12 + r() * 20, paint.blades[i % paint.blades.length], r() - 0.5]
    everywhere(r() * S, r() * S, 40, (x, y) => {
      for (let k = -2; k <= 2; k++) {
        g.strokeStyle = k === -2 ? 'rgba(14,20,14,0.4)' : color
        g.lineWidth = 4.5 - Math.abs(k)
        g.beginPath()
        g.moveTo(x + k * 2, y)
        g.quadraticCurveTo(x + k * 4, y - h * 0.6, x + k * 7 + lean * 14, y - h * (1 - Math.abs(k) * 0.14))
        g.stroke()
      }
    })
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.repeat.set(repeat, repeat)
  tex.anisotropy = 8
  return tex
}
