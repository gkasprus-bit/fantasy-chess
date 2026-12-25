import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import {
  AdditiveBlending,
  type BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  type PointLight,
  type Points,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  type Vector3,
} from 'three'
import { SQUARE } from '../../game/coords'
import { TIME_SCALE } from '../../game/time'
import { CRYPTS, ENTRANCE } from '../../game/choreography'
import { SkyPanorama } from './SkyPanorama'
import { asset } from '../../assetUrl'
import { usePbr } from './pbr'
import { Flame, Glowing, Painted, Scatter, type Spot } from './painted'
import { alongRim, rand, Sculpt, v3, type V3 } from './sculpt'
import { dot } from '../Effects'

/**
 * Arena of the undead: an old graveyard at night. The carved board stands on a stone altar
 * in the middle; around it crooked gravestones, dead trees, a crypt, an iron fence, fog,
 * green ghost lights. Everything here is built in code; only the sky is a painted panorama (ChatGPT).
 */

const HALF = 4 * SQUARE
/** Half-width of the board with its stone border (same as in the mine) */
const SLAB = HALF + 0.6
/** Height of the ground (the altar raises the board above it) */
const GROUND = -0.62

/** Old stone, dark below and pale above, in three moods */
const STONE: [string, string] = ['#3a4346', '#8d9a98']
const DARK: [string, string] = ['#232b30', '#5f6c70']
const MOSS = new Color('#3f6a34')

/** Gravestone paint: mossy at the ground, worn pale at the top */
const mossy = (low: string, high: string) => {
  const [a, b] = [new Color(low), new Color(high)]
  const c = new Color()
  return (p: Vector3) => c.copy(a).lerp(b, Math.min(1, Math.max(0, p.y / 1.1))).lerp(MOSS, Math.max(0, 0.75 - p.y * 2.2))
}

/** A thick slab cut from an outline, with worn edges */
function slab(points: (s: Shape) => void, depth: number) {
  const s = new Shape()
  points(s)
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 6 })
  return g.translate(0, 0, -depth / 2)
}

/** The grave in front of a stone: a mound of earth with a few pebbles */
function mound(s: Sculpt) {
  const g = new SphereGeometry(0.62, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2)
  g.scale(0.72, 0.3, 1.25)
  s.add(g, ['#1f1a1c', '#4a4038'], 'stone', [0, 0, 0.85])
  for (let i = 0; i < 3; i++) s.stone(0.1 + rand(i) * 0.06, [(i - 1) * 0.42, 0.06, 0.4 + rand(i * 3) * 1.1], STONE)
}

/** Four kinds of graves */
function graveGeometries(): BufferGeometry[] {
  const out: BufferGeometry[] = []
  const base = (s: Sculpt, w: number) => s.block([w, 0.24, 0.46], [0, 0.1, 0], mossy('#39433f', '#7d8a86'), { crooked: 0.03 })
  // Rounded stone with a skull
  let s = new Sculpt()
  base(s, 1.05)
  s.add(
    slab((o) => {
      o.moveTo(-0.38, 0.15)
      o.lineTo(-0.43, 0.8)
      o.absarc(0, 0.8, 0.43, Math.PI, 0, true)
      o.lineTo(0.38, 0.15)
    }, 0.16),
    mossy('#3a4543', '#96a39f'),
    'stone',
  )
  s.skull([0, 0.85, 0.12], 0.36, { colors: ['#56605c', '#b4beb4'] })
  for (const y of [0.42, 0.54]) s.block([0.44, 0.045, 0.04], [0, y, 0.14], '#2b3436', { bevel: 0.01, wear: 1 })
  mound(s)
  out.push(s.build())
  // Pointed stone, its corner broken off
  s = new Sculpt()
  base(s, 0.95)
  s.add(
    slab((o) => {
      o.moveTo(-0.36, 0.15)
      o.lineTo(-0.4, 0.86)
      o.lineTo(-0.22, 1.02)
      o.lineTo(-0.08, 0.98)
      o.lineTo(0.1, 1.3)
      o.lineTo(0.42, 0.9)
      o.lineTo(0.36, 0.15)
    }, 0.18),
    mossy('#343d42', '#838f92'),
    'stone',
  )
  s.block([0.1, 0.5, 0.05], [0.06, 0.72, 0.15], '#2b3436', { bevel: 0.015, wear: 1 })
  s.block([0.34, 0.1, 0.05], [0.06, 0.82, 0.15], '#2b3436', { bevel: 0.015, wear: 1 })
  s.block([0.34, 0.2, 0.2], [-0.62, 0.08, 0.35], STONE, { turn: [0.3, 0.5, 0.7], crooked: 0.04 })
  mound(s)
  out.push(s.build())
  // A heavy cross with a ring
  s = new Sculpt()
  base(s, 0.9)
  s.block([0.26, 1.5, 0.22], [0, 0.85, 0], mossy('#3a4543', '#96a39f'), { bevel: 0.05, crooked: 0.03 })
  s.block([0.98, 0.25, 0.21], [0, 1.12, 0], '#88958f', { bevel: 0.05, crooked: 0.03 })
  s.add(new TorusGeometry(0.33, 0.065, 5, 12), '#6b7876', 'stone', [0, 1.12, 0])
  s.add(new SphereGeometry(0.11, 7, 5), '#a8b4aa', 'plain', [0, 1.12, 0.12])
  mound(s)
  out.push(s.build())
  // A sword left standing in the grave, a helmet hung on it
  s = new Sculpt()
  mound(s)
  s.block([0.15, 0.95, 0.05], [0, 0.5, 0.35], ['#3f4a4c', '#8b9896'], { grain: 'metal', bevel: 0.02 })
  s.block([0.52, 0.1, 0.12], [0, 1, 0.35], '#7a6a42', { grain: 'metal' })
  s.log(v3(0, 1.02, 0.35), v3(0, 1.36, 0.35), 0.05, { color: '#3a2a24', sides: 6 })
  s.add(new SphereGeometry(0.24, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), ['#323c40', '#87938f'], 'metal', [0, 1.28, 0.35], [0.15, 0, 0.3])
  s.block([0.06, 0.22, 0.08], [0.03, 1.2, 0.6], '#87938f', { grain: 'metal', turn: [0.15, 0, 0.3] })
  out.push(s.build())
  return out
}

/** Is a spot free for a grave (not on the altar, the paths or too close to the board)? */
function free(x: number, z: number) {
  if (Math.hypot(x, z) < SLAB + 3.4) return false
  for (const color of ['w', 'b'] as const) {
    const cx = CRYPTS.x[color]
    // Not on a crypt, its path to the altar or the ramp
    if (Math.abs(x - cx) < 5 && Math.abs(z - CRYPTS.z) < 4.2) return false
    if (Math.abs(x - cx) < 1.8 && z > CRYPTS.z && z < ENTRANCE.laneZ[color] + 1.8) return false
    if (Math.sign(x) === ENTRANCE.side[color] && Math.abs(z - ENTRANCE.laneZ[color]) < 1.8 && Math.abs(x) < CRYPTS.rampFoot + 1.5) return false
  }
  return true
}

/** Crooked graves scattered around, one draw for each kind */
function Graves() {
  const kinds = useMemo(graveGeometries, [])
  const spots = useMemo(() => {
    const out: Spot[][] = kinds.map(() => [])
    const all: V3[] = []
    for (let i = 0; all.length < 58 && i < 900; i++) {
      const a = rand(i * 3) * Math.PI * 2
      const r = SLAB + 3.4 + rand(i * 3 + 1) * 21
      const at: V3 = [Math.cos(a) * r, GROUND - 0.05, Math.sin(a) * r]
      if (!free(at[0], at[2]) || all.some((o) => Math.hypot(o[0] - at[0], o[2] - at[2]) < 1.9)) continue
      if (TREES.some(([x, z]) => Math.hypot(x - at[0], z - at[2]) < 1.8)) continue
      all.push(at)
      const k = rand(i * 19)
      out[k < 0.36 ? 0 : k < 0.62 ? 1 : k < 0.88 ? 2 : 3].push({
        at,
        // Roughly facing the board, a bit crooked
        turn: [(rand(i * 11) - 0.5) * 0.2, Math.atan2(-at[0], -at[2]) + (rand(i * 7) - 0.5) * 0.6, (rand(i * 13) - 0.5) * 0.26],
        scale: 0.95 + rand(i * 17) * 0.45,
      })
    }
    return out
  }, [kinds])
  return (
    <>
      {kinds.map((g, i) => (
        <Scatter key={i} geometry={g} spots={spots[i]} />
      ))}
    </>
  )
}

const TREES: [number, number][] = [
  [-13, -9],
  [15, -12],
  [-19, 6],
  [18, 9],
  [0.5, -19],
  [9, 20],
]

/** Dead trees: fat twisted trunks on gnarled roots, clawing branches, some with a hanging ghost lantern */
function DeadTrees() {
  const { trees, glow } = useMemo(() => {
    const s = new Sculpt()
    const g = new Sculpt()
    const bark: [string, string] = ['#40343a', '#8f7c7a']
    TREES.forEach(([x, z], t) => {
      const height = 4.2 + rand(t * 5) * 1.8
      // The trunk winds upwards
      const trunk: Vector3[] = []
      for (let i = 0; i <= 7; i++) {
        const k = i / 7
        trunk.push(v3(Math.sin(k * 3.6 + t) * 0.42 * k, height * k - 0.1, Math.cos(k * 3 + t * 2) * 0.36 * k))
      }
      const make = () => {
        s.branch(trunk, 0.52, 0.13, bark, 9)
        for (let r = 0; r < 6; r++) {
          const a = (r / 6) * Math.PI * 2 + rand(t + r) * 0.6
          const l = 0.9 + rand(t * 3 + r) * 0.6
          s.branch([v3(Math.cos(a) * 0.2, 0.6, Math.sin(a) * 0.2), v3(Math.cos(a) * 0.55, 0.22, Math.sin(a) * 0.55), v3(Math.cos(a + 0.25) * l, -0.12, Math.sin(a + 0.25) * l)], 0.2, 0.05, bark, 6)
        }
        for (let b = 0; b < 7; b++) {
          const from = trunk[3 + (b % 5)]
          const a = b * 2.4 + t
          const l = 1.5 + rand(t * 31 + b) * 1.1
          const bend = (k: number, up: number) => v3(from.x + Math.cos(a + k * 0.5) * l * k, from.y + up, from.z + Math.sin(a + k * 0.5) * l * k)
          const path = [from.clone(), bend(0.35, 0.3), bend(0.7, 0.35), bend(1, 0.95)]
          s.branch(path, 0.17, 0.025, bark, 6)
          // Claw-like twigs
          s.branch([path[2], bend(0.9, 0.1), bend(1.15, 0.2)], 0.07, 0.012, bark, 5)
          s.branch([path[1], bend(0.45, 0.8), bend(0.75, 1.15)], 0.07, 0.012, bark, 5)
          if (b === 0 && t % 2 === 0) {
            // The lantern hangs on a chain from this branch
            const [lx, ly, lz] = path[2].toArray()
            s.bar(v3(lx, ly, lz), v3(lx, ly - 0.6, lz), 0.025, 0.025, '#3a4246', 4, 'metal')
            s.add(new ConeGeometry(0.24, 0.2, 6), DARK, 'metal', [lx, ly - 0.66, lz])
            s.block([0.34, 0.08, 0.34], [lx, ly - 1.12, lz], '#4a5658', { grain: 'metal' })
            for (let k = 0; k < 4; k++) s.bar(v3(lx + Math.cos(k * 1.571 + 0.785) * 0.18, ly - 0.75, lz + Math.sin(k * 1.571 + 0.785) * 0.18), v3(lx + Math.cos(k * 1.571 + 0.785) * 0.18, ly - 1.1, lz + Math.sin(k * 1.571 + 0.785) * 0.18), 0.025, 0.025, '#4a5658', 4, 'metal')
            g.add(new SphereGeometry(0.14, 8, 6), '#6dffae', 'plain', [lx, ly - 0.92, lz])
          }
        }
      }
      s.within([x, GROUND, z], 0, 1, () => g.within([x, GROUND, z], 0, 1, make))
    })
    return { trees: s.build(), glow: g.build() }
  }, [])
  return (
    <>
      <Painted geometry={trees} />
      <Glowing geometry={glow} />
    </>
  )
}

/**
 * A crypt far behind the board: walls of big crooked blocks, fat pillars, a stepped slate roof with
 * spikes, a huge skull in the gable and green mist in the arched doorway. One army comes out of it.
 */
function cryptGeometry(): BufferGeometry {
  const s = new Sculpt()
  const top = CRYPTS.plinth
  // Steps: big slabs with an uneven front
  for (let i = -3; i <= 3; i++) for (const e of [-1, 1]) s.block([1.02, top, CRYPTS.plinthFront], [i * 1.04, top / 2, (e * CRYPTS.plinthFront) / 2], i % 2 ? '#5c6869' : '#6b7776', { crooked: 0.025 })
  // Dark core behind the blocks
  s.block([5.3, 4, 3.7], [0, 2.4, -0.45], '#10161a', { grain: 'plain', wear: 1, crooked: 0 })
  const shades = ['#66736f', '#78857f', '#56625f', '#707d7c']
  for (let row = 0; row < 5; row++) {
    const y = top + 0.4 + row * 0.8
    const shift = row % 2 ? 0.55 : 0
    for (let x = -2.75 + shift; x <= 2.8; x += 1.1) {
      // Leave the doorway open
      if (Math.abs(x) < 1.25 && y < 3.2) continue
      s.block([1.06, 0.77, 0.4], [Math.min(2.55, x), y, 1.45], shades[Math.floor(rand(row * 7 + x * 3) * 4)], { crooked: 0.035 })
    }
    for (const e of [-1, 1]) for (let z = -1.9 + shift * 0.6; z <= 1; z += 1.1) s.block([0.4, 0.77, 1.06], [e * 2.7, y, z], shades[Math.floor(rand(row * 5 + z * 9 + e) * 4)], { crooked: 0.035 })
  }
  // Door frame: two posts and an arch of wedge stones with a skull as the keystone
  for (const e of [-1, 1]) s.block([0.36, 1.75, 0.55], [e * 0.98, top + 0.87, 1.55], STONE, { crooked: 0.03 })
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI
    s.block([0.4, 0.5, 0.6], [Math.cos(a) * 1, top + 1.8 + Math.sin(a) * 0.95, 1.56], i % 2 ? '#7d8a84' : '#93a09a', { turn: [0, 0, a - Math.PI / 2], crooked: 0.03 })
  }
  s.skull([0, top + 3.02, 1.98], 0.8, { colors: ['#6a7468', '#d6dcc4'] })
  // Pillars with thick rings
  for (const x of [-2.62, -1.62, 1.62, 2.62]) {
    s.block([0.66, 0.3, 0.66], [x, top + 0.15, 2.05], '#7d8a84')
    s.branch([v3(x, top + 0.2, 2.05), v3(x, top + 1.2, 2.05), v3(x, top + 2.4, 2.05), v3(x, top + 3.75, 2.05)], 0.27, 0.23, ['#4d5a5a', '#94a19c'], 10, 'stone')
    s.coil(v3(x, top + 0.42, 2.05), v3(0, 1, 0), 0.28, 1, 0.07, ['#8b9892', '#8b9892'])
    s.coil(v3(x, top + 3.4, 2.05), v3(0, 1, 0), 0.25, 1, 0.07, ['#8b9892', '#8b9892'])
    s.block([0.7, 0.3, 0.7], [x, top + 3.75, 2.05], '#87948e')
  }
  s.block([6.3, 0.42, 1.1], [0, top + 4.1, 1.85], '#7a8782', { crooked: 0.04 })
  // The gable: a dark triangle with a skull, and slate rows stepping up to the ridge
  const gable = slab((o) => {
    o.moveTo(-2.9, 0)
    o.lineTo(0, 1.75)
    o.lineTo(2.9, 0)
  }, 0.3)
  s.add(gable, ['#3a4548', '#6b7876'], 'stone', [0, top + 4.25, 1.9])
  s.skull([0, top + 4.88, 2.2], 1.05, { horns: 0.75, colors: ['#6a7468', '#d6dcc4'] })
  const pitch = Math.atan2(1.95, 3.35)
  for (const e of [-1, 1])
    for (let row = 0; row < 5; row++) {
      const k = (row + 0.5) / 5
      for (let i = 0; i < 5; i++)
        s.block([0.92, 0.2, 1.02], [e * 3.35 * (1 - k), top + 4.3 + 1.95 * k, 2.05 - i * 1.02], (row + i) % 2 ? '#39464f' : '#4a5862', { turn: [0, 0, -e * pitch - e * 0.1], crooked: 0.04 })
    }
  s.block([0.42, 0.36, 5.2], [0, top + 6.36, 0], '#64727a', { crooked: 0.03 })
  // Spikes on the ridge and stone thorns on the corners
  for (const z of [2.3, 0.6, -1.1]) s.horn(v3(0, top + 6.4, z), v3(0, top + 7, z), v3(0, top + (z > 2 ? 7.9 : 7.3), z), 0.2, { sides: 5, colors: ['#4a5862', '#8d9aa0', '#c4d0cc'] })
  for (const e of [-1, 1]) s.horn(v3(e * 3.2, top + 4.35, 2.1), v3(e * 4, top + 4.3, 2.4), v3(e * 3.9, top + 5.4, 2.5), 0.24, { sides: 6, colors: ['#4a5862', '#8d9aa0', '#c4d0cc'] })
  // Fire bowls beside the steps
  for (const e of [-1, 1]) {
    s.block([0.6, 0.9, 0.6], [e * 3.1, top + 0.4, CRYPTS.plinthFront - 0.45], STONE, { crooked: 0.03 })
    s.add(new CylinderGeometry(0.46, 0.24, 0.32, 9), DARK, 'metal', [e * 3.1, top + 1, CRYPTS.plinthFront - 0.45])
  }
  return s.build()
}

/** The green mist in the doorway: an arched pane, brightest at the ground */
function mistGeometry(): BufferGeometry {
  const o = new Shape()
  o.moveTo(-0.82, 0)
  o.lineTo(-0.82, 1.75)
  o.absarc(0, 1.75, 0.82, Math.PI, 0, true)
  o.lineTo(0.82, 0)
  const s = new Sculpt()
  s.add(new ShapeGeometry(o, 10), ['#3fe08c', '#04351f'], 'plain')
  return s.build()
}

const CRYPT_SPOTS: Spot[] = [{ at: [CRYPTS.x.w, GROUND, CRYPTS.z] }, { at: [CRYPTS.x.b, GROUND, CRYPTS.z] }]

function Crypts() {
  const stone = useMemo(cryptGeometry, [])
  const mist = useMemo(mistGeometry, [])
  return (
    <>
      <Scatter geometry={stone} spots={CRYPT_SPOTS} />
      {CRYPT_SPOTS.map(({ at }) => (
        <group key={at[0]} position={at}>
          <Glowing geometry={mist} position={[0, CRYPTS.plinth, 1.62]} strength={1.3} />
          {[-3.1, 3.1].map((x) => (
            <Flame key={x} position={[x, CRYPTS.plinth + 1.05, CRYPTS.plinthFront - 0.45]} size={1.1} kind="ghost" />
          ))}
          <pointLight position={[0, 1.8, 3]} color="#55ff99" intensity={14} distance={10} decay={1.6} />
        </group>
      ))}
    </>
  )
}

/** The fence around the graveyard: crooked spear-headed bars between fat stone posts */
function Fence() {
  const radius = 31
  const { bar, post, bars, posts } = useMemo(() => {
    const bar = new Sculpt()
      .bar(v3(0, -0.1, 0), v3(0, 1.75, 0), 0.06, 0.06, '#39424a', 5, 'metal')
      .add(new ConeGeometry(0.14, 0.44, 4), ['#39424a', '#8a979c'], 'metal', [0, 1.95, 0])
      // Its piece of the two rails (runs along x)
      .block([1.12, 0.09, 0.09], [0, 0.4, 0], '#2f373e', { grain: 'metal', crooked: 0 })
      .block([1.12, 0.09, 0.09], [0, 1.45, 0], '#2f373e', { grain: 'metal', crooked: 0 })
      .build()
    const post = new Sculpt()
      .block([0.95, 0.4, 0.95], [0, 0.15, 0], '#56625f', { crooked: 0.04 })
      .block([0.74, 1.9, 0.74], [0, 1.2, 0], mossy('#3a4543', '#7d8a84'), { crooked: 0.04 })
      .block([0.98, 0.26, 0.98], [0, 2.2, 0], '#87948e', { crooked: 0.04 })
      .add(new ConeGeometry(0.58, 0.6, 4), ['#4d5a5a', '#94a19c'], 'stone', [0, 2.6, 0], [0, Math.PI / 4, 0])
      .build()
    const count = Math.round((2 * Math.PI * radius) / 1.1)
    const bars: Spot[] = []
    const posts: Spot[] = []
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      const at: V3 = [Math.cos(a) * radius, GROUND, Math.sin(a) * radius]
      const turn = Math.PI / 2 - a
      if (i % 7 === 0) posts.push({ at, turn: [0, turn, (rand(i) - 0.5) * 0.08] })
      else bars.push({ at, turn: [(rand(i) - 0.5) * 0.14, turn, 0] })
    }
    return { bar, post, bars, posts }
  }, [])
  return (
    <>
      <Scatter geometry={bar} spots={bars} shadow={false} />
      <Scatter geometry={post} spots={posts} shadow={false} />
    </>
  )
}

/** Green ghost lights between the graves, flickering. */
function GhostLight({ position, seed }: { position: [number, number, number]; seed: number }) {
  const lamp = useRef<PointLight>(null)
  useFrame(({ clock }) => {
    if (!lamp.current) return
    const t = clock.elapsedTime * TIME_SCALE
    lamp.current.intensity = 9 * (0.7 + 0.2 * Math.sin(t * 3 + seed) + 0.1 * Math.sin(t * 11 + seed * 2))
    lamp.current.position.y = position[1] + Math.sin(t * 0.8 + seed) * 0.4
  })
  return <pointLight ref={lamp} position={position} color="#5dff9a" distance={12} decay={1.6} intensity={9} />
}

/** Glowing green wisps drifting slowly over the graves. */
function Wisps() {
  const points = useRef<Points>(null)
  const count = 90
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const a = rand(i * 5) * Math.PI * 2
      const r = SLAB + 2 + rand(i * 5 + 1) * 20
      arr.set([Math.cos(a) * r, GROUND + 0.3 + rand(i * 5 + 2) * 2.5, Math.sin(a) * r], i * 3)
    }
    return arr
  }, [])
  useFrame(({ clock }, delta) => {
    const p = points.current
    if (!p) return
    const attr = p.geometry.getAttribute('position') as BufferAttribute
    const arr = attr.array as Float32Array
    const t = clock.elapsedTime * TIME_SCALE
    const d = delta * TIME_SCALE
    for (let i = 0; i < count; i++) {
      arr[i * 3] += Math.sin(t * 0.3 + i) * 0.15 * d
      arr[i * 3 + 1] += Math.sin(t * 0.7 + i * 1.3) * 0.12 * d
      arr[i * 3 + 2] += Math.cos(t * 0.25 + i) * 0.15 * d
    }
    attr.needsUpdate = true
  })
  return (
    <points ref={points} raycast={() => null} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial map={dot()} color="#7dffb0" size={0.28} sizeAttenuation transparent opacity={0.85} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </points>
  )
}

/** Everything around the board: sky, ground, graves, trees, crypt, fence, lights and fog. */
/** Radius of the 3D ground; past the fence it slowly turns see-through */
const GROUND_RADIUS = 60

/**
 * See-through edge of the ground: solid up to just past the fence, then fading out, so the far
 * ground becomes the painted misty land of the sky picture behind it (no hard edge, no arc).
 */
function groundFadeTexture(): CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const g = canvas.getContext('2d')!
  const fade = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  fade.addColorStop(0, '#fff')
  fade.addColorStop(33 / GROUND_RADIUS, '#fff')
  fade.addColorStop(52 / GROUND_RADIUS, '#000')
  fade.addColorStop(1, '#000')
  g.fillStyle = fade
  g.fillRect(0, 0, size, size)
  return new CanvasTexture(canvas)
}

export function GraveyardArena() {
  const ground = usePbr('Ground068', [18, 18])
  const groundFade = useMemo(groundFadeTexture, [])
  return (
    <>
      <color attach="background" args={['#060a14']} />
      <fog attach="fog" args={['#0f2a2c', 16, 62]} />

      <ambientLight intensity={0.55} color="#9fb4d8" />
      <hemisphereLight args={['#4a5f8a', '#0d1a12', 1.0]} />
      {/* Moonlight: cold, from the moon's side, casting long shadows */}
      <directionalLight
        position={[-12, 18, -14]}
        intensity={2.4}
        color="#b8c8ff"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8 * SQUARE}
        shadow-camera-right={8 * SQUARE}
        shadow-camera-top={8 * SQUARE}
        shadow-camera-bottom={-8 * SQUARE}
      />
      {/* A warm light from the candles on the altar, so the pieces aren't only blue-green */}
      <pointLight position={[0, 4, 3]} color="#ffb070" intensity={40} distance={20} decay={1.5} />
      {/* A pale beam of moonlight straight onto the board, so the battle stays easy to see */}
      <spotLight position={[0, 15, 2]} angle={0.62} penumbra={0.95} intensity={75} distance={30} decay={1.2} color="#e2e8ff" />
      <Environment resolution={256} environmentIntensity={0.45}>
        <Lightformer form="rect" intensity={1.6} color="#a8b8ff" position={[-6, 8, -8]} scale={[12, 6, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#4dff9a" position={[0, -2, 8]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} />
      </Environment>

      <SkyPanorama url={asset('/arenas/cmentarz-panorama.jpg')} brightness={0.9} />
      <mesh position={[0, GROUND, 0]} rotation-x={-Math.PI / 2} receiveShadow raycast={() => null}>
        <circleGeometry args={[GROUND_RADIUS, 64]} />
        <meshStandardMaterial
          map={ground.map}
          normalMap={ground.normalMap}
          alphaMap={groundFade}
          transparent
          color="#3a4632"
          roughness={1}
          envMapIntensity={0.25}
        />
      </mesh>
      <Graves />
      <DeadTrees />
      <Crypts />
      <Fence />
      <GhostLight position={[-11, GROUND + 1.2, -6]} seed={1} />
      <GhostLight position={[12, GROUND + 1.2, 7]} seed={2} />
      <Wisps />
    </>
  )
}

/** Corners of the altar, where the candles stand */
const CORNERS = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => [sx * (SLAB + 0.35), sz * (SLAB + 0.35)]))
/** The candles in a cluster: x, z and height */
const CANDLES: V3[] = [
  [0, 0, 0.5],
  [0.24, 0.1, 0.3],
  [-0.12, 0.24, 0.22],
]

/**
 * The altar under the board: a border of old carved blocks with skulls on the corners and melted
 * candles, two uneven stone steps, flagstone paths and ramps from the crypts.
 */
function altarGeometry(): BufferGeometry {
  const s = new Sculpt()
  // Border around the squares
  alongRim(0.55, 1.15, (x, z, length, along, i) => {
    const size: V3 = along === 'x' ? [length - 0.03, 0.27, 0.54] : [0.54, 0.27, length - 0.03]
    s.block(size, [x, 0.11, z], i % 3 ? '#74817d' : '#626f6e', { bevel: 0.05, crooked: 0.015 })
  })
  // The upper and the lower step, block by block
  const step = (out: number, y: number, h: number, depth: number, size: number, colors: string[]) => {
    const n = Math.round((2 * out) / size)
    const l = (2 * out) / n
    for (let i = 0; i < n; i++)
      for (const e of [-1, 1]) {
        const o = -out + (i + 0.5) * l
        const c = () => colors[Math.floor(rand(i * 3.7 + e + y * 9) * colors.length)]
        s.block([l - 0.03, h, depth], [o, y, e * (out - depth / 2)], c(), { crooked: 0.03, bevel: 0.07 })
        if (Math.abs(o) < out - depth) s.block([depth, h, l - 0.03], [e * (out - depth / 2), y, o], c(), { crooked: 0.03, bevel: 0.07 })
      }
  }
  step(SLAB + 0.62, -0.16, 0.36, 0.72, 1.5, ['#5d6a69', '#6c7976', '#525e5f'])
  step(SLAB + 1.45, GROUND + 0.16, 0.36, 0.95, 1.8, ['#4d595a', '#5a6766', '#465253'])
  // Skulls carved into the front and back of the altar
  for (const e of [-1, 1]) for (const x of [-4.4, -1.5, 1.5, 4.4]) s.skull([x, -0.14, e * (SLAB + 0.66)], 0.42, { turn: e > 0 ? 0 : Math.PI, colors: ['#5a645a', '#bcc6b4'] })
  // Candle clusters on the corners, wax running down over a skull
  for (const [x, z] of CORNERS)
    s.within([x, 0.02, z], Math.atan2(x, z), 1, () => {
      s.block([0.72, 0.14, 0.72], [0, 0.03, 0], '#5d6a69')
      for (const [cx, cz, h] of CANDLES) {
        s.branch([v3(cx, 0.05, cz), v3(cx, 0.16, cz), v3(cx, 0.1 + h * 0.6, cz), v3(cx, 0.1 + h, cz)], 0.12, 0.085, ['#a89a78', '#efe6cc'], 8, 'plain')
        s.stone(0.13, [cx + 0.03, 0.1, cz], ['#a89a78', '#e0d4b4'])
      }
      s.skull([-0.26, 0.24, 0.12], 0.34, { turn: -0.4, colors: ['#7a7458', '#dcd6b8'] })
    })
  // Paths of worn flagstones, and ramps built of slabs
  for (const color of ['w', 'b'] as const) {
    const cx = CRYPTS.x[color]
    const lane = ENTRANCE.laneZ[color]
    const from = CRYPTS.z + CRYPTS.plinthFront
    const n = Math.round((lane + 1 - from) / 0.85)
    for (let i = 0; i < n; i++) {
      const z = from + 0.45 + i * 0.85
      const split = -0.25 + rand(i + cx) * 0.5
      for (const [a, b] of [
        [-1, split],
        [split, 1],
      ])
        s.block([b - a - 0.05, 0.16, 0.8], [cx + (a + b) / 2, GROUND - 0.035, z], ['#5a6766', '#6c7976', '#4d595a'][Math.floor(rand(i * 5 + a) * 3)], { crooked: 0.035, bevel: 0.04, turn: [0, (rand(i + b) - 0.5) * 0.06, 0] })
    }
    const side = ENTRANCE.side[color]
    const run = v3(side * (CRYPTS.rampFoot - ENTRANCE.edge + 0.1), GROUND - 0.04, 0)
    const m = Math.round(run.length() / 0.6)
    const tilt = Math.atan2(run.y, Math.abs(run.x)) * side
    for (let i = 0; i < m; i++)
      s.block([0.58, 0.34, 1.95], [side * (ENTRANCE.edge - 0.1) + (run.x * (i + 0.5)) / m, -0.13 + (run.y * (i + 0.5)) / m, lane], i % 2 ? '#6c7976' : '#5d6a69', { turn: [0, 0, tilt], crooked: 0.02, bevel: 0.05 })
  }
  return s.build()
}

/** The altar the board stands on, with its candle flames */
export function GraveyardPlatform() {
  const geometry = useMemo(altarGeometry, [])
  return (
    <>
      {/* The solid middle, hidden between the blocks and under the squares */}
      <mesh position={[0, -0.32, 0]} receiveShadow raycast={() => null}>
        <boxGeometry args={[2 * SLAB, 0.62, 2 * SLAB]} />
        <meshStandardMaterial color="#2a3336" roughness={1} />
      </mesh>
      <Painted geometry={geometry} />
      {CORNERS.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0.02, z]} rotation-y={Math.atan2(x, z)}>
          {CANDLES.map(([cx, cz, h]) => (
            <Flame key={h} position={[cx, 0.1 + h, cz]} size={0.34} />
          ))}
        </group>
      ))}
    </>
  )
}
