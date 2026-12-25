import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SQUARE } from '../../game/coords'
import { ENTRANCE } from '../../game/choreography'

/**
 * The toolbox all arenas are built with, so they share one look: chunky, slightly crooked shapes with
 * rounded, worn (lighter) edges and painted colours. A Sculpt collects parts (logs, stone blocks, horns,
 * skulls, crystals...) and glues them into ONE shape, so even a rich object costs a single draw.
 * Colours are stored in the shape's corners; the brush strokes come from a shared picture (painted.tsx).
 */

export type V3 = [number, number, number]
/** Which part of the shared brush-stroke picture covers a part */
export type Grain = 'wood' | 'stone' | 'metal' | 'plain'
/** One colour, a gradient (bottom, top), or a function of the point and its direction (in the part's own space) */
export type Paint = string | [string, string] | ((p: Vector3, n: Vector3) => Color)

const CELL: Record<Grain, [number, number]> = { wood: [0, 0.5], stone: [0.5, 0.5], metal: [0, 0], plain: [0.5, 0] }
const UP = new Vector3(0, 1, 0)

/** Repeatable "random" number 0..1 */
export const rand = (n: number) => {
  const x = Math.sin(n * 91.7 + 47.3) * 24634.6345
  return x - Math.floor(x)
}
export const v3 = (x: number, y: number, z: number) => new Vector3(x, y, z)
const mix = (a: Color, b: Color, t: number) => a.clone().lerp(b, Math.min(1, Math.max(0, t)))

type Ring = { p: Vector3; r: number; c: Color; d: Vector3 }

export class Sculpt {
  private parts: BufferGeometry[] = []
  private frame = new Matrix4()
  private count = 0

  /** Builds the parts added in `make` moved, turned and scaled as a group */
  within(at: V3, turn: V3 | number, scale: number, make: () => void) {
    const before = this.frame
    const e = typeof turn === 'number' ? new Euler(0, turn, 0) : new Euler(...turn)
    this.frame = before.clone().multiply(new Matrix4().compose(v3(...at), new Quaternion().setFromEuler(e), v3(scale, scale, scale)))
    make()
    this.frame = before
    return this
  }

  /** Adds any shape. `at`/`turn` place it; `shade` (one number per corner) makes corners lighter or darker. */
  add(g: BufferGeometry, paint: Paint, grain: Grain = 'plain', at: V3 = [0, 0, 0], turn: V3 | Quaternion = [0, 0, 0], shade?: (i: number) => number) {
    const s = g.index ? g : mergeVertices(g)
    const p = s.attributes.position
    const n = s.attributes.normal
    const uv = s.attributes.uv
    // Every part is a touch lighter or darker than the others, as if painted one by one
    const vary = 0.92 + rand(++this.count * 1.37) * 0.16
    let color: (p: Vector3, n: Vector3) => Color
    if (typeof paint === 'function') color = paint
    else if (typeof paint === 'string') {
      const c = new Color(paint)
      color = () => c
    } else {
      s.computeBoundingBox()
      const { min, max } = s.boundingBox!
      const [a, b] = [new Color(paint[0]), new Color(paint[1])]
      color = (q) => mix(a, b, (q.y - min.y) / (max.y - min.y || 1))
    }
    const colors = new Float32Array(p.count * 3)
    const [cu, cv] = CELL[grain]
    const q = new Vector3()
    const m = new Vector3()
    for (let i = 0; i < p.count; i++) {
      const c = color(q.fromBufferAttribute(p, i), m.fromBufferAttribute(n, i))
      const k = vary * (shade ? shade(i) : 1)
      colors.set([c.r * k, c.g * k, c.b * k], i * 3)
      // Into this grain's quarter of the picture (with a margin, so the quarters don't bleed)
      const wrap = (t: number) => t - Math.floor(t * 0.9999)
      uv.setXY(i, cu + 0.02 + 0.46 * wrap(uv.getX(i)), cv + 0.02 + 0.46 * wrap(uv.getY(i)))
    }
    s.setAttribute('color', new BufferAttribute(colors, 3))
    for (const name of Object.keys(s.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) s.deleteAttribute(name)
    const rot = turn instanceof Quaternion ? turn : new Quaternion().setFromEuler(new Euler(...turn))
    s.applyMatrix4(this.frame.clone().multiply(new Matrix4().compose(v3(...at), rot, v3(1, 1, 1))))
    this.parts.push(s)
    return this
  }

  /** A tube through rings of different size and colour */
  private tube(rings: Ring[], sides: number, grain: Grain) {
    const pos: number[] = []
    const col: Color[] = []
    const uv: number[] = []
    const index: number[] = []
    const d0 = rings[0].d
    const side = new Vector3().crossVectors(d0, Math.abs(d0.y) > 0.9 ? v3(1, 0, 0) : UP).normalize()
    const other = new Vector3()
    const v = new Vector3()
    const w = sides + 1
    rings.forEach(({ p, r, c, d }, i) => {
      side.addScaledVector(d, -side.dot(d)).normalize()
      other.crossVectors(d, side)
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * Math.PI * 2
        v.copy(p).addScaledVector(side, Math.cos(a) * r).addScaledVector(other, Math.sin(a) * r)
        pos.push(v.x, v.y, v.z)
        uv.push(k / sides, i / (rings.length - 1))
        col.push(c)
        if (i < rings.length - 1 && k < sides) {
          const b = i * w + k
          index.push(b, b + 1, b + w, b + 1, b + w + 1, b + w)
        }
      }
    })
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
    g.setIndex(index)
    g.computeVertexNormals()
    // No visible line where the tube closes
    const n = g.attributes.normal
    const m = new Vector3()
    for (let i = 0; i < rings.length; i++) {
      m.fromBufferAttribute(n, i * w).add(v.fromBufferAttribute(n, i * w + sides)).normalize()
      n.setXYZ(i * w, m.x, m.y, m.z)
      n.setXYZ(i * w + sides, m.x, m.y, m.z)
    }
    let i = 0
    return this.add(g, () => col[i++], grain)
  }

  /** A slightly uneven log with pale cut ends; `sharp` > 0 whittles the far end to a point that long */
  log(from: Vector3, to: Vector3, r: number, { color = '#6b4426', cut = '#b08050', sharp = 0, sides = 8, end = r * 0.92 } = {}) {
    const d = to.clone().sub(from).normalize()
    const dark = new Color(color).multiplyScalar(0.72)
    const base = new Color(color)
    const pale = new Color(cut)
    const seed = ++this.count
    const rings: Ring[] = [
      { p: from, r: 0.001, c: pale, d },
      { p: from, r: r * 0.98, c: pale, d },
    ]
    for (let i = 0; i <= 4; i++) {
      const t = i / 4
      const bump = i === 0 || i === 4 ? 1 : 0.93 + rand(seed * 3.1 + i) * 0.14
      rings.push({ p: from.clone().lerp(to, t), r: (r + (end - r) * t) * bump, c: mix(dark, base, 0.25 + t), d })
    }
    rings.push({ p: to, r: end, c: pale, d }, { p: to.clone().addScaledVector(d, sharp), r: 0.001, c: mix(pale, new Color('#ffe9c0'), sharp ? 0.4 : 0), d })
    return this.tube(rings, sides, 'wood')
  }

  /** A curved horn, tusk or thorn: thick at p0, bending towards p1, sharp at p2 */
  horn(p0: Vector3, p1: Vector3, p2: Vector3, r: number, { rings = 7, sides = 7, colors = ['#4a301c', '#cbb283', '#ecdcb4'] as [string, string, string], ridges = true } = {}) {
    const [root, middle, tip] = colors.map((c) => new Color(c))
    const out: Ring[] = []
    for (let i = 0; i <= rings; i++) {
      const t = i / rings
      const c = t < 0.35 ? mix(root, middle, t / 0.35) : mix(middle, tip, (t - 0.35) / 0.65)
      if (ridges && i % 2) c.multiplyScalar(0.86)
      out.push({
        p: p0.clone().multiplyScalar((1 - t) ** 2).addScaledVector(p1, 2 * t * (1 - t)).addScaledVector(p2, t * t),
        d: p1.clone().sub(p0).multiplyScalar(1 - t).addScaledVector(p2.clone().sub(p1), t).normalize(),
        r: Math.max(0.001, r * (1 - t) ** 0.7 * (ridges ? (i % 2 ? 0.95 : 1.03) : 1)),
        c,
      })
    }
    return this.tube(out, sides, 'plain')
  }

  /** A crooked branch through the given points, thinning towards its end */
  branch(points: Vector3[], r0: number, r1: number, colors: [string, string], sides = 7, grain: Grain = 'wood') {
    const [a, b] = colors.map((c) => new Color(c))
    const last = points.length - 1
    return this.tube(
      points.map((p, i) => ({
        p,
        d: points[Math.min(last, i + 1)].clone().sub(points[Math.max(0, i - 1)]).normalize(),
        r: r0 + (r1 - r0) * (i / last),
        c: mix(a, b, i / last),
      })),
      sides,
      grain,
    )
  }

  /** A block of stone, wood or metal with rounded edges worn lighter, a little crooked. `at` is its middle. */
  block(size: V3, at: V3, paint: Paint, { grain = 'stone' as Grain, turn = [0, 0, 0] as V3, bevel = Math.min(...size) * 0.16, crooked = 0.02, wear = 1.45 } = {}) {
    const g = new RoundedBoxGeometry(size[0], size[1], size[2], 1, Math.min(bevel, Math.min(...size) * 0.49))
    // The strokes run along the longest side (the shape's six faces come in the order ±x, ±y, ±z)
    const uv = g.attributes.uv
    const longest = size.indexOf(Math.max(...size))
    const face = uv.count / 6
    for (let i = 0; i < uv.count; i++) {
      const f = Math.floor(i / face / 2)
      if ((longest === 0 && f > 0) || (longest === 2 && f === 0)) uv.setXY(i, uv.getY(i), uv.getX(i))
    }
    const s = mergeVertices(g)
    const p = s.attributes.position
    const n = s.attributes.normal
    const seed = ++this.count
    // Corners standing in the same place move together, so no cracks open
    const near = (x: number, y: number, z: number, k: number) => rand(seed + k + Math.sign(x) * 3.1 + Math.sign(y) * 5.7 + Math.sign(z) * 9.3) - 0.5
    const edge = new Float32Array(p.count)
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
      edge[i] = Math.max(Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))) < 0.95 ? wear : 1
      p.setXYZ(i, x + near(x, y, z, 1) * crooked * 2, y + near(x, y, z, 2) * crooked * 2, z + near(x, y, z, 3) * crooked * 2)
    }
    return this.add(s, paint, grain, at, turn, (i) => edge[i])
  }

  /** A rounded field stone */
  stone(size: number, at: V3, colors: [string, string] = ['#3c3640', '#8d8288'], seed = ++this.count) {
    const g = new IcosahedronGeometry(size, 1)
    g.deleteAttribute('normal')
    g.deleteAttribute('uv')
    const s = mergeVertices(g)
    const p = s.attributes.position
    const uv = new Float32Array(p.count * 2)
    for (let i = 0; i < p.count; i++) {
      const k = 0.88 + rand(seed * 7 + i) * 0.24
      p.setXYZ(i, p.getX(i) * k * 1.2, p.getY(i) * k * 0.78, p.getZ(i) * k)
      uv.set([0.5 + p.getX(i) / size / 3, 0.5 + p.getZ(i) / size / 3], i * 2)
    }
    s.setAttribute('uv', new BufferAttribute(uv, 2))
    s.computeVertexNormals()
    return this.add(s, colors, 'stone', at, [0, rand(seed) * 6, 0])
  }

  /** A few turns of thick rope (or a metal band) around something running along `dir` */
  coil(at: Vector3, dir: Vector3, r: number, turns: number, thick = 0.035, colors: [string, string] = ['#86643c', '#9a764a'], sides = 10) {
    for (let i = 0; i < turns; i++) {
      const p = at.clone().addScaledVector(dir, i * thick * 1.7)
      this.add(new TorusGeometry(r, thick, 4, sides), colors[i % 2], 'plain', [p.x, p.y, p.z], new Quaternion().setFromUnitVectors(v3(0, 0, 1), dir))
    }
    return this
  }

  /** A straight round bar */
  bar(from: Vector3, to: Vector3, r0: number, r1: number, paint: Paint, sides = 6, grain: Grain = 'wood') {
    const d = to.clone().sub(from)
    const mid = from.clone().add(to).multiplyScalar(0.5)
    return this.add(new CylinderGeometry(r1, r0, d.length(), sides), paint, grain, [mid.x, mid.y, mid.z], new Quaternion().setFromUnitVectors(UP, d.normalize()))
  }

  /** A skull looking along +Z, about `size` tall; `horns` adds curved horns that wide */
  skull(at: V3, size: number, { turn = 0 as number | V3, horns = 0, colors = ['#7d6440', '#dccaa0'] as [string, string] } = {}) {
    return this.within(at, turn, size, () => {
      const [low, high] = colors.map((c) => new Color(c))
      const bone = (p: Vector3) => mix(low, high, 0.55 + p.y * 1.1)
      const head = new SphereGeometry(0.4, 10, 8)
      head.scale(0.95, 0.9, 1.05)
      this.add(head, bone, 'plain', [0, 0.14, -0.04])
      // Heavy brow, cheeks and jaw make it read as a skull from far away
      this.block([0.66, 0.16, 0.24], [0, 0.17, 0.26], colors[1], { grain: 'plain', bevel: 0.07, crooked: 0, wear: 1.1 })
      this.block([0.5, 0.3, 0.34], [0, -0.13, 0.2], colors, { grain: 'plain', bevel: 0.08, crooked: 0, wear: 1.1 })
      this.block([0.38, 0.14, 0.3], [0, -0.4, 0.18], colors, { grain: 'plain', bevel: 0.05, crooked: 0, wear: 1.1 })
      for (const s of [-1, 1]) {
        const eye = new SphereGeometry(0.115, 7, 6)
        eye.scale(1.05, 0.85, 0.7)
        this.add(eye, '#120805', 'plain', [s * 0.16, 0.05, 0.35], [0, 0, s * 0.35])
        this.bar(v3(s * 0.07, -0.24, 0.36), v3(s * 0.07, -0.38, 0.36), 0.045, 0.03, '#f0e0b8', 5, 'plain')
        this.bar(v3(s * 0.18, -0.24, 0.32), v3(s * 0.18, -0.4, 0.32), 0.05, 0.02, '#f0e0b8', 5, 'plain')
        if (horns) this.horn(v3(s * 0.3, 0.26, 0), v3(s * horns * 1.1, 0.3, 0.05), v3(s * horns, 0.3 + horns * 0.75, 0.2), 0.15, { rings: 6, sides: 6 })
      }
      this.add(new CylinderGeometry(0.001, 0.07, 0.12, 3), '#120805', 'plain', [0, -0.08, 0.38])
    })
  }

  /** A pointed six-sided crystal growing from `at` along `dir`, every facet in its own shade */
  crystal(at: Vector3, dir: Vector3, length: number, r: number, colors: [string, string]) {
    const body = new CylinderGeometry(r * 0.9, r * 0.6, length * 0.7, 6, 1, true)
    body.translate(0, length * 0.35, 0)
    const tip = new CylinderGeometry(0.001, r * 0.9, length * 0.3, 6, 1, true)
    tip.translate(0, length * 0.85, 0)
    const g = mergeGeometries([body, tip]).toNonIndexed()
    g.computeVertexNormals()
    const [a, b] = colors.map((c) => new Color(c))
    const d = dir.clone().normalize()
    return this.add(g, (p, n) => mix(a, b, 0.15 + (p.y / length) * 0.85).multiplyScalar(0.3 + 0.95 * rand(Math.round(Math.atan2(n.z, n.x) * 3) * 1.7 + 5)), 'plain', [at.x, at.y, at.z], new Quaternion().setFromUnitVectors(UP, d))
  }

  /** Nothing added yet? */
  get empty() {
    return this.parts.length === 0
  }

  build(): BufferGeometry {
    const g = mergeGeometries(this.parts)
    this.parts.forEach((p) => p.dispose())
    this.parts = []
    return g
  }
}

/**
 * The border around the squares: straight pieces, open on the left and right where the armies step in.
 * `along` says which way a piece runs.
 */
export function rimPieces(width: number, gap = 1.9) {
  const inner = 4 * SQUARE + 0.03
  const mid = inner + width / 2
  const out: { x: number; z: number; length: number; along: 'x' | 'z' }[] = []
  for (const s of [-1, 1]) out.push({ x: 0, z: s * mid, length: 2 * (inner + width), along: 'x' })
  for (const color of ['w', 'b'] as const) {
    const lane = ENTRANCE.laneZ[color]
    for (const [from, to] of [
      [-inner, lane - gap / 2],
      [lane + gap / 2, inner],
    ])
      if (to - from > 0.05) out.push({ x: ENTRANCE.side[color] * mid, z: (from + to) / 2, length: to - from, along: 'z' })
  }
  return out
}

/** Lays `size`-long blocks along every border piece; `make` gets each block's middle, its length and direction */
export function alongRim(width: number, size: number, make: (x: number, z: number, length: number, along: 'x' | 'z', i: number) => void) {
  let i = 0
  for (const p of rimPieces(width)) {
    const n = Math.max(1, Math.round(p.length / size))
    const l = p.length / n
    for (let k = 0; k < n; k++) {
      const o = -p.length / 2 + (k + 0.5) * l
      make(p.along === 'x' ? p.x + o : p.x, p.along === 'z' ? p.z + o : p.z, l, p.along, i++)
    }
  }
}
