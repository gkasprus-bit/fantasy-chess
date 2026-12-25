import { CanvasTexture, SRGBColorSpace, type Texture } from 'three'
import { rand } from './sculpt'

/**
 * Hand-painted pictures for the board's squares (drawn in code). Each style is one picture with four light
 * squares (upper row) and four dark ones (lower row), so no two neighbours look the same.
 */
export type TileStyle = 'stone' | 'grave' | 'plank' | 'marble'

/** Size of one painted square in pixels */
const T = 512
const VARIANTS = 4

const pictures = new Map<TileStyle, Texture>()

export function tilePicture(style: TileStyle): Texture {
  const known = pictures.get(style)
  if (known) return known
  const canvas = document.createElement('canvas')
  canvas.width = T * VARIANTS
  canvas.height = T * 2
  const g = canvas.getContext('2d')!
  g.lineCap = 'round'
  g.lineJoin = 'round'
  for (let row = 0; row < 2; row++)
    for (let col = 0; col < VARIANTS; col++) {
      g.save()
      g.translate(col * T, row * T)
      g.beginPath()
      g.rect(0, 0, T, T)
      g.clip()
      PAINTERS[style](g, row === 1, col, brushes(g, row * 97 + col * 31 + style.length * 7))
      g.restore()
    }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  pictures.set(style, tex)
  return tex
}

/** Painting helpers with their own repeatable randomness */
function brushes(g: CanvasRenderingContext2D, seed: number) {
  let n = seed
  const r = () => rand(n++ * 0.717 + 3.1)
  const line = (points: [number, number][], width: number, color: string) => {
    g.strokeStyle = color
    g.lineWidth = width
    g.beginPath()
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.stroke()
  }
  const fill = (middle: string, edge: string) => {
    const b = g.createRadialGradient(T * 0.42, T * 0.38, 30, T / 2, T / 2, T * 0.75)
    b.addColorStop(0, middle)
    b.addColorStop(1, edge)
    g.fillStyle = b
    g.fillRect(0, 0, T, T)
  }
  /** Soft overlapping brush strokes */
  const strokes = (count: number, lit: string, dim: string, long = 90) => {
    for (let i = 0; i < count; i++) {
      const [x, y, a] = [r() * T, r() * T, r() * 6.3]
      g.strokeStyle = r() > 0.5 ? lit : dim
      g.lineWidth = 10 + r() * 30
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x + Math.cos(a) * long * 0.5 + 14, y + Math.sin(a) * long * 0.5, x + Math.cos(a) * long, y + Math.sin(a) * long)
      g.stroke()
    }
  }
  /** A crack wandering inwards from an edge, with a lit lower side */
  const crack = (dark: string, lit: string, length = 5) => {
    let [x, y] = r() > 0.5 ? [r() * T, r() > 0.5 ? 0 : T] : [r() > 0.5 ? 0 : T, r() * T]
    let a = Math.atan2(T / 2 - y, T / 2 - x) + (r() - 0.5)
    for (let k = 0; k < length; k++) {
      const [px, py] = [x, y]
      a += (r() - 0.5) * 1.5
      x += Math.cos(a) * (26 + r() * 42)
      y += Math.sin(a) * (26 + r() * 42)
      line([[px + 3, py + 4], [x + 3, y + 4]], 4, lit)
      line([[px, py], [x, y]], 7 - k * 0.9, dark)
      if (r() > 0.6) line([[x, y], [x + (r() - 0.5) * 60, y + (r() - 0.5) * 60]], 3, dark)
    }
  }
  /** Worn light rim and a dark outer edge: makes the square look cut and rounded */
  const rim = (lit: string, dark: string) => {
    g.lineWidth = 26
    g.strokeStyle = dark
    g.strokeRect(0, 0, T, T)
    for (let i = 0; i < 44; i++) {
      const o = r() * T
      const l = 20 + r() * 60
      const e = 15 + r() * 5
      const side = i % 4
      const p: [number, number][] = side === 0 ? [[o, e], [o + l, e]] : side === 1 ? [[e, o], [e, o + l]] : side === 2 ? [[o, T - e], [o + l, T - e]] : [[T - e, o], [T - e, o + l]]
      line(p, 5 + r() * 5, lit)
    }
  }
  /** A line cut into the surface: dark groove with a lit lower edge. Points go round and close. */
  const carve = (points: [number, number][], width: number, dark: string, lit: string) => {
    const closed = [...points, points[0]]
    line(closed.map(([x, y]) => [x + 3, y + 4]), width, lit)
    line(closed, width, dark)
  }
  return { r, line, fill, strokes, crack, rim, carve }
}

type Brushes = ReturnType<typeof brushes>

/** A square frame `inset` from the edge whose corners are cut off (`cut` > 0) */
const frame = (inset: number, cut: number): [number, number][] => {
  const [a, b] = [inset, T - inset]
  return [[a + cut, a], [b - cut, a], [b, a + cut], [b, b - cut], [b - cut, b], [a + cut, b], [a, b - cut], [a, a + cut]]
}
const corners = [0, 1, 2, 3].map((i) => [i % 2 ? 1 : -1, i > 1 ? 1 : -1] as const)

const PAINTERS: Record<TileStyle, (g: CanvasRenderingContext2D, dark: boolean, i: number, b: Brushes) => void> = {
  /** Dwarves: cut sandstone and slate, a carved angular line, golden studs in the corners */
  stone(g, dark, i, b) {
    b.fill(dark ? '#5d5a68' : '#dcc7a0', dark ? '#3a3844' : '#b79c74')
    b.strokes(40, dark ? 'rgba(150,150,178,0.13)' : 'rgba(255,244,214,0.2)', dark ? 'rgba(14,14,26,0.18)' : 'rgba(110,76,44,0.12)')
    for (let k = 0; k < 2 + (i % 2); k++) b.crack(dark ? 'rgba(16,14,24,0.7)' : 'rgba(86,58,36,0.6)', dark ? 'rgba(170,168,196,0.3)' : 'rgba(255,248,226,0.6)', 3 + (i % 3))
    b.carve(frame(46, 44), 8, dark ? 'rgba(18,16,26,0.8)' : 'rgba(104,72,42,0.6)', dark ? 'rgba(160,158,190,0.35)' : 'rgba(255,246,220,0.7)')
    b.rim(dark ? 'rgba(156,154,180,0.5)' : 'rgba(255,246,220,0.65)', dark ? 'rgba(18,16,26,0.75)' : 'rgba(104,72,44,0.6)')
    for (const [sx, sz] of corners) {
      const [x, y] = [T / 2 + sx * 204, T / 2 + sz * 204]
      for (const [k, c] of [[19, dark ? '#1c1822' : '#7a5228'], [14, '#a8701c'], [9, '#ffd878']] as [number, string][]) {
        g.fillStyle = c
        g.beginPath()
        g.moveTo(x, y - k)
        g.lineTo(x + k, y)
        g.lineTo(x, y + k)
        g.lineTo(x - k, y)
        g.fill()
      }
    }
  },
  /** Undead: old grave slabs, badly cracked, moss creeping in from the seams, a faint skull or cross on some */
  grave(g, dark, i, b) {
    b.fill(dark ? '#465259' : '#b3bdac', dark ? '#28313a' : '#84917f')
    b.strokes(46, dark ? 'rgba(140,166,172,0.13)' : 'rgba(250,255,244,0.2)', dark ? 'rgba(6,12,18,0.2)' : 'rgba(62,80,76,0.14)')
    const ink = dark ? 'rgba(12,18,24,0.42)' : 'rgba(74,90,86,0.34)'
    const lit = dark ? 'rgba(150,176,180,0.16)' : 'rgba(255,255,250,0.4)'
    if (i === 1) {
      // A cross
      for (const [o, c] of [[4, lit], [0, ink]] as [number, string][]) {
        b.line([[256 + o, 140 + o], [256 + o, 372 + o]], 34, c)
        b.line([[176 + o, 214 + o], [336 + o, 214 + o]], 34, c)
      }
    } else if (i === 3) {
      // A skull
      for (const [o, c] of [[4, lit], [0, ink]] as [number, string][]) {
        g.fillStyle = c
        g.beginPath()
        g.arc(256 + o, 236 + o, 84, 0, 6.3)
        g.rect(214 + o, 296 + o, 84, 60)
        g.arc(222 + o, 246 + o, 23, 0, 6.3, true)
        g.arc(290 + o, 246 + o, 23, 0, 6.3, true)
        g.fill('evenodd')
      }
    }
    for (let k = 0; k < 4; k++) b.crack(dark ? 'rgba(8,12,18,0.8)' : 'rgba(58,68,66,0.66)', dark ? 'rgba(146,172,178,0.28)' : 'rgba(255,255,248,0.6)', 4 + ((i + k) % 4))
    b.rim(dark ? 'rgba(136,160,166,0.45)' : 'rgba(250,255,244,0.6)', dark ? 'rgba(10,16,20,0.8)' : 'rgba(56,70,64,0.65)')
    // Moss
    for (let k = 0; k < 74; k++) {
      const along = b.r() * T
      const inwards = b.r() ** 2.4 * 78
      const side = Math.floor(b.r() * 4)
      const [x, y] = side === 0 ? [along, inwards] : side === 1 ? [along, T - inwards] : side === 2 ? [inwards, along] : [T - inwards, along]
      // Thicker in patches than evenly around
      if (Math.sin(along / 60 + side * 2 + i) < 0.05) continue
      g.fillStyle = ['rgba(62,104,48,0.6)', 'rgba(94,142,62,0.5)', 'rgba(38,70,40,0.6)'][k % 3]
      g.beginPath()
      g.ellipse(x, y, 8 + b.r() * 17, 6 + b.r() * 10, b.r() * 3, 0, 6.3)
      g.fill()
    }
  },
  /** Orcs: three rough planks per square, iron nails, notches from axes; the dark ones are charred */
  plank(g, dark, _i, b) {
    for (let k = 0; k < 3; k++) {
      const y = (k * T) / 3
      const h = T / 3
      const tone = 0.86 + b.r() * 0.28
      const c = (dark ? [82, 50, 34] : [176, 126, 78]).map((v) => Math.round(v * tone))
      g.save()
      g.beginPath()
      g.rect(0, y, T, h)
      g.clip()
      g.fillStyle = `rgb(${c.join()})`
      g.fillRect(0, y, T, h)
      for (let n = 0; n < 34; n++) {
        const yy = y + b.r() * h
        const x = b.r() * T - 120
        g.strokeStyle = b.r() > 0.5 ? (dark ? 'rgba(180,122,82,0.17)' : 'rgba(255,226,168,0.28)') : dark ? 'rgba(14,6,6,0.28)' : 'rgba(110,62,28,0.2)'
        g.lineWidth = 4 + b.r() * 10
        g.beginPath()
        g.moveTo(x, yy)
        g.bezierCurveTo(x + 80, yy + (b.r() - 0.5) * 16, x + 160, yy + (b.r() - 0.5) * 16, x + 170 + b.r() * 240, yy + (b.r() - 0.5) * 10)
        g.stroke()
      }
      // Long splits in the wood
      for (let n = 0; n < 2; n++) {
        const [x, yy, l] = [b.r() * T * 0.7, y + 24 + b.r() * (h - 48), 70 + b.r() * 190]
        b.line([[x, yy + 5], [x + l, yy + 7]], 4, dark ? 'rgba(170,112,76,0.4)' : 'rgba(255,232,184,0.7)')
        b.line([[x, yy], [x + l * 0.6, yy + 3], [x + l, yy + 1]], 6, dark ? 'rgba(10,4,4,0.8)' : 'rgba(80,42,20,0.75)')
      }
      if (b.r() > 0.45) {
        // A knot
        const [x, yy] = [90 + b.r() * 330, y + h / 2]
        for (const [q, col] of [[24, dark ? 'rgba(20,8,6,0.6)' : 'rgba(110,62,30,0.55)'], [15, dark ? 'rgba(120,76,50,0.6)' : 'rgba(178,120,68,0.9)'], [7, dark ? 'rgba(10,4,4,0.8)' : 'rgba(80,42,20,0.85)']] as [number, string][]) {
          g.fillStyle = col
          g.beginPath()
          g.ellipse(x, yy, q * 1.5, q, 0, 0, 6.3)
          g.fill()
        }
      }
      // Lit upper edge, dark lower edge
      b.line([[0, y + 9], [T, y + 9]], 7, dark ? 'rgba(186,126,84,0.4)' : 'rgba(255,232,180,0.65)')
      b.line([[0, y + h - 4], [T, y + h - 4]], 12, dark ? 'rgba(8,2,2,0.7)' : 'rgba(84,46,22,0.6)')
      g.restore()
      for (const x of [40, T - 40]) {
        const yy = y + h / 2 + (b.r() - 0.5) * 30
        for (const [q, ox, col] of [[14, 2, 'rgba(20,10,8,0.6)'], [11, 0, '#4e484c'], [5, -3, '#b8aea8']] as [number, number, string][]) {
          g.fillStyle = col
          g.beginPath()
          g.arc(x + ox, yy + ox, q, 0, 6.3)
          g.fill()
        }
      }
    }
    // Axe cuts
    for (let n = 0; n < 2; n++) {
      const [x, y, a] = [100 + b.r() * 300, 80 + b.r() * 350, b.r() * 6.3]
      const [dx, dy] = [Math.cos(a) * 46, Math.sin(a) * 46]
      b.line([[x - dx + 3, y - dy + 4], [x + dx + 3, y + dy + 4]], 5, dark ? 'rgba(186,126,84,0.4)' : 'rgba(255,236,190,0.7)')
      b.line([[x - dx, y - dy], [x + dx, y + dy]], 7, dark ? 'rgba(8,2,2,0.75)' : 'rgba(84,46,22,0.7)')
    }
    g.strokeStyle = dark ? 'rgba(8,2,2,0.6)' : 'rgba(84,46,22,0.5)'
    g.lineWidth = 18
    g.strokeRect(0, 0, T, T)
  },
  /** Dark elves: white and midnight marble with veins, an inlaid silver line with curled-in corners */
  marble(g, dark, i, b) {
    b.fill(dark ? '#3a2b60' : '#c9bfdd', dark ? '#20153c' : '#a396c0')
    b.strokes(34, dark ? 'rgba(160,126,232,0.13)' : 'rgba(240,234,252,0.22)', dark ? 'rgba(10,4,30,0.2)' : 'rgba(140,120,186,0.13)', 130)
    for (let v = 0; v < 4; v++) {
      let [x, y] = [b.r() * T, -10]
      const lean = (b.r() - 0.5) * 60
      const points: [number, number][] = [[x, y]]
      while (y < T) points.push([(x += lean + (b.r() - 0.5) * 74), (y += 34 + b.r() * 44)])
      b.line(points, 7, dark ? 'rgba(150,104,236,0.16)' : 'rgba(150,128,200,0.2)')
      b.line(points, 2.5, dark ? 'rgba(214,190,255,0.42)' : 'rgba(118,92,176,0.42)')
    }
    b.rim(dark ? 'rgba(150,124,214,0.4)' : 'rgba(240,234,252,0.6)', dark ? 'rgba(12,6,30,0.75)' : 'rgba(110,92,156,0.55)')
    // The silver inlay
    for (const [o, w, c] of [[3, 9, dark ? 'rgba(8,2,24,0.7)' : 'rgba(96,78,146,0.5)'], [0, 7, dark ? '#9d95c6' : '#a79dc8'], [-1, 3, dark ? '#e6e0ff' : '#ffffff']] as [number, number, string][]) {
      g.strokeStyle = c
      g.lineWidth = w
      const [a, z, k] = [42 + o, T - 42 + o, 46]
      g.beginPath()
      g.moveTo(a + k, a)
      g.lineTo(z - k, a)
      g.arc(z, a, k, Math.PI, Math.PI / 2, true)
      g.lineTo(z, z - k)
      g.arc(z, z, k, -Math.PI / 2, Math.PI, true)
      g.lineTo(a + k, z)
      g.arc(a, z, k, 0, -Math.PI / 2, true)
      g.lineTo(a, a + k)
      g.arc(a, a, k, Math.PI / 2, 0, true)
      g.stroke()
    }
    if (i % 2 === 0)
      for (const [sx, sz] of corners) {
        g.fillStyle = dark ? '#b684ff' : '#8a5ad0'
        g.beginPath()
        g.arc(T / 2 + sx * 210, T / 2 + sz * 210, 7, 0, 6.3)
        g.fill()
      }
  },
}

let glyphs: Texture | null = null
/** The letters a–h and digits 1–8 in one picture (8 columns, 2 rows), white on see-through */
export function glyphPicture(): Texture {
  if (glyphs) return glyphs
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const g = canvas.getContext('2d')!
  g.fillStyle = '#fff'
  g.font = 'bold 112px Georgia, "Times New Roman", serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  ;['ABCDEFGH', '12345678'].forEach((row, y) => [...row].forEach((c, x) => g.fillText(c, x * 128 + 64, y * 128 + 68)))
  glyphs = new CanvasTexture(canvas)
  glyphs.anisotropy = 8
  return glyphs
}
