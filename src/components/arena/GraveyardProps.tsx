import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, ConeGeometry, CylinderGeometry, LatheGeometry, SphereGeometry, Vector2, type BufferGeometry, type Group } from 'three'
import { CRYPTS, ENTRANCE } from '../../game/choreography'
import { TIME_SCALE } from '../../game/time'
import { dot } from '../Effects'
import { Flame, GlowPools, Glowing, Painted, Scatter, type Spot } from './painted'
import { rand, Sculpt, v3, type V3 } from './sculpt'

/** What fills the graveyard between the graves: statues, a well of souls, lanterns, coffins, bones, ruins, grass, mist */

const GROUND = CRYPTS.ground

/** Old stone, dark below and pale above */
export const STONE: [string, string] = ['#46524f', '#a3b0aa']
export const DARK: [string, string] = ['#232b30', '#5f6c70']
const BONE: [string, string] = ['#8a8262', '#e6dfc0']
const GHOST: [string, string] = ['#1fae6a', '#b4ffd8']

type Place = [x: number, z: number]
const REAPERS: Place[] = [[-4.9, -10.6], [4.9, -10.6]]
const WELL: Place = [0, -10.4]
const LANTERNS: Place[] = [[-10.7, -10.2], [-10.7, -4.6], [-10.7, 1.2], [-6.9, -9.2], [6.9, -9.2], [10.7, -10.2], [10.7, -5.6], [9.4, 1.6], [-8.6, 9.2], [8.6, 9.2]]
const COFFINS: Place[] = [[-13.2, 3.4], [12.6, -1.6], [2.4, -14.6]]
const RIBS: Place[] = [[13.6, 4.4], [-14.6, -3]]
const BONES: Place[] = [[-3.4, 9.3], [4, 9.8], [-8.9, 7.4], [9.2, 6.2], [2.7, -8.9], [-2.9, -8.8], [11.4, 2.2], [-12.4, -0.6]]
const RUINS: Place[] = [[-15.5, 10.5], [15.8, 11], [-16.5, -8.5], [17.5, -5]]
const MUSHROOMS: Place[] = [[-7, 8.4], [7.3, 8.1], [-11.9, 5.6], [11.8, -8], [-1.9, -12.4], [1.7, -12], [14.8, 1.4], [-14.8, 0.6], [0.4, 10.4]]

/** Everything big; graves and trees keep clear of these */
export const TAKEN: Place[] = [...REAPERS, WELL, ...LANTERNS, ...COFFINS, ...RIBS, ...BONES, ...RUINS]

/** Is a spot free (not on the altar, a crypt, the paths or a ramp)? */
export function free(x: number, z: number, margin = 3.4) {
  if (Math.hypot(x, z) < ENTRANCE.edge + margin) return false
  for (const color of ['w', 'b'] as const) {
    const cx = CRYPTS.x[color]
    if (Math.abs(x - cx) < 5 && Math.abs(z - CRYPTS.z) < 4.2) return false
    if (Math.abs(x - cx) < 1.8 && z > CRYPTS.z && z < ENTRANCE.laneZ[color] + 1.8) return false
    if (Math.sign(x) === ENTRANCE.side[color] && Math.abs(z - ENTRANCE.laneZ[color]) < 1.8 && Math.abs(x) < CRYPTS.rampFoot + 1.5) return false
  }
  return true
}

const toBoard = ([x, z]: Place) => Math.atan2(-x, -z)

/** A robe with deep folds: an outline turned around the middle */
export function robe(outline: [number, number][], folds: number, depth: number): BufferGeometry {
  const g = new LatheGeometry(
    outline.map(([r, y]) => new Vector2(r, y)),
    folds * 4,
  )
  const p = g.attributes.position
  const top = outline[outline.length - 1][1]
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const k = 1 + Math.sin(Math.atan2(z, x) * folds) * depth * (1 - y / top)
    p.setXYZ(i, x * k, y, z * k)
  }
  g.computeVertexNormals()
  return g
}

/** A stone reaper on a pedestal, green eyes under the hood, both hands on a scythe */
function reaperGeometries() {
  const s = new Sculpt()
  const glow = new Sculpt()
  s.block([1.9, 0.4, 1.9], [0, 0.15, 0], STONE, { crooked: 0.04 })
  s.block([1.45, 0.8, 1.45], [0, 0.72, 0], STONE, { crooked: 0.03 })
  s.block([1.7, 0.22, 1.7], [0, 1.2, 0], '#93a09a', { crooked: 0.03 })
  s.skull([0, 0.78, 0.76], 0.6, { colors: ['#5a645a', '#c4ceb8'] })
  s.within([0, 1.3, 0], 0, 1, () => {
    s.add(
      robe([[0.72, 0], [0.62, 0.35], [0.5, 1], [0.46, 1.5], [0.56, 1.9], [0.34, 2.15], [0.1, 2.2]], 9, 0.14),
      ['#36413f', '#9aa8a2'],
      'stone',
    )
    // Hood: a pointed shell with a black hollow
    const hood = new SphereGeometry(0.4, 12, 9)
    hood.scale(0.92, 1.12, 1)
    s.add(hood, STONE, 'stone', [0, 2.32, 0])
    s.horn(v3(0, 2.6, -0.1), v3(0, 2.95, -0.2), v3(0, 2.75, -0.62), 0.24, { colors: ['#93a09a', '#8a9892', '#7d8a84'], ridges: false })
    const hollow = new SphereGeometry(0.28, 10, 8)
    hollow.scale(0.9, 1.15, 0.6)
    s.add(hollow, '#070b0a', 'plain', [0, 2.27, 0.27])
    for (const e of [-1, 1]) {
      glow.add(new SphereGeometry(0.05, 6, 5), '#9dffcb', 'plain', [e * 0.1, 3.62, 0.44])
      // Wide sleeves reaching for the scythe
      s.branch([v3(e * 0.42, 1.8, 0), v3(e * 0.66, 1.45, 0.2), v3(e * 0.4, 1.3 + e * 0.18, 0.62)], 0.24, 0.17, ['#7d8a84', '#9aa8a2'], 8, 'stone')
      s.stone(0.12, [e * 0.36, 1.3 + e * 0.18, 0.72], BONE)
    }
    s.log(v3(-0.75, 0.1, 0.7), v3(0.95, 2.9, 0.68), 0.06, { color: '#5a4a40', sides: 6 })
    s.horn(v3(0.9, 2.82, 0.68), v3(0.1, 3.75, 0.7), v3(-0.95, 2.95, 0.72), 0.17, { rings: 9, colors: ['#5f6c70', '#b4c4c0', '#eafff4'], ridges: false })
  })
  return { stone: s.build(), glow: glow.build() }
}

/** The well of souls: a ring of skulled blocks around glowing green water, with stone fangs */
function wellGeometries() {
  const s = new Sculpt()
  const glow = new Sculpt()
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2
    const [c, n] = [Math.cos(a), Math.sin(a)]
    s.block([0.5, 0.75, 0.78], [c * 1.45, 0.32, n * 1.45], i % 2 ? '#7d8a84' : '#66736f', { turn: [0, -a, 0], crooked: 0.04 })
    if (i % 3 === 1) s.skull([c * 1.5, 0.9, n * 1.5], 0.5, { turn: Math.PI / 2 - a, colors: ['#7a7458', '#e2dcbc'] })
    if (i % 3 === 0) s.horn(v3(c * 1.7, 0.1, n * 1.7), v3(c * 2.4, 0.9, n * 2.4), v3(c * 1.75, 1.95, n * 1.75), 0.22, { colors: ['#46524f', '#93a09a', '#dfeae0'] })
  }
  glow.add(new CylinderGeometry(1.25, 1.25, 0.06, 20), (p) => new Color('#d6ffe6').lerp(new Color('#14a05c'), Math.min(1, Math.hypot(p.x, p.z) / 1.1)), 'plain', [0, 0.52, 0])
  return { stone: s.build(), glow: glow.build() }
}

/** A crooked iron post with a hook and a hanging ghost lantern */
function lanternGeometries() {
  const s = new Sculpt()
  const glow = new Sculpt()
  s.block([0.5, 0.3, 0.5], [0, 0.08, 0], STONE, { crooked: 0.04 })
  s.branch([v3(0, 0.1, 0), v3(0.05, 1, 0), v3(-0.04, 2, 0), v3(0.02, 2.65, 0)], 0.085, 0.06, ['#39424a', '#5f6c70'], 6, 'metal')
  s.branch([v3(0.02, 2.6, 0), v3(0.1, 2.95, 0), v3(0.42, 3, 0), v3(0.6, 2.72, 0)], 0.06, 0.035, ['#5f6c70', '#7d8a8e'], 6, 'metal')
  s.horn(v3(0, 2.6, 0), v3(-0.3, 2.75, 0), v3(-0.32, 3.1, 0), 0.06, { rings: 5, sides: 5, colors: ['#5f6c70', '#7d8a8e', '#a3b0aa'], ridges: false })
  s.within([0.6, 2.2, 0], 0, 1, () => {
    s.add(new ConeGeometry(0.27, 0.24, 6), DARK, 'metal', [0, 0.38, 0])
    s.add(new CylinderGeometry(0.2, 0.15, 0.1, 6), DARK, 'metal', [0, -0.24, 0])
    for (let k = 0; k < 6; k++) {
      const [c, n] = [Math.cos((k / 6) * Math.PI * 2) * 0.2, Math.sin((k / 6) * Math.PI * 2) * 0.2]
      s.bar(v3(c, 0.28, n), v3(c * 0.85, -0.2, n * 0.85), 0.022, 0.022, '#4a5658', 4, 'metal')
    }
  })
  glow.within([0.6, 2.2, 0], 0, 1, () => glow.add(new SphereGeometry(0.155, 8, 7), GHOST, 'plain', [0, 0.04, 0]))
  return { iron: s.build(), glow: glow.build() }
}

/** Smaller things, all in one shape: open coffins, giant ribs, heaps of bones, broken pillars */
function clutterGeometry(): BufferGeometry {
  const s = new Sculpt()
  COFFINS.forEach((c, i) =>
    s.within([c[0], GROUND, c[1]], toBoard(c) + 0.5 - i * 0.4, 1.1, () => {
      // Earth thrown out of the hole, the box of thick planks, the lid pushed aside
      for (let k = 0; k < 7; k++) s.stone(0.28 + rand(i + k) * 0.2, [Math.cos(k * 0.9) * 1.15, 0, Math.sin(k * 0.9) * 1.5], ['#2a2422', '#6a5a4c'])
      for (const e of [-1, 1]) {
        s.block([0.12, 0.5, 1.35], [e * 0.45, 0.24, 0.25], ['#4a3026', '#8a6248'], { grain: 'wood', turn: [0, e * 0.1, 0] })
        s.block([0.12, 0.5, 0.75], [e * 0.4, 0.24, -0.72], ['#4a3026', '#8a6248'], { grain: 'wood', turn: [0, -e * 0.32, 0] })
        s.block([0.66, 0.5, 0.12], [0, 0.24, e > 0 ? 0.95 : -1.05], ['#4a3026', '#8a6248'], { grain: 'wood' })
      }
      s.block([0.8, 0.1, 1.8], [0, 0.08, -0.05], '#1c1412', { grain: 'plain', wear: 1 })
      s.skull([0, 0.3, -0.6], 0.42, { turn: [-1.1, 0, 0], colors: BONE })
      for (let k = 0; k < 4; k++) s.bar(v3(-0.24, 0.28, -0.2 + k * 0.17), v3(0.24, 0.28, -0.2 + k * 0.17), 0.04, 0.04, BONE, 5, 'plain')
      s.within([1.05, 0.38, 0], [0, 0.25, -0.75], 1, () => {
        s.block([0.95, 0.12, 2.1], [0, 0, 0], ['#5a3c2e', '#9a7052'], { grain: 'wood', bevel: 0.04 })
        s.block([0.14, 0.08, 1.2], [0, 0.09, 0], '#8a9490', { grain: 'metal' })
        s.block([0.6, 0.08, 0.14], [0, 0.09, -0.3], '#8a9490', { grain: 'metal' })
      })
    }),
  )
  RIBS.forEach((c, i) =>
    s.within([c[0], GROUND, c[1]], toBoard(c) + 1 + i, 1.15, () => {
      // The spine and ribs of something enormous, half sunk in the ground
      for (let k = 0; k < 6; k++) {
        const z = -1.7 + k * 0.68
        const r = 1.05 + Math.sin((k / 5) * Math.PI) * 0.55
        s.stone(0.24, [0, 0.12, z], BONE)
        for (const e of [-1, 1]) s.horn(v3(e * 0.12, 0.05, z), v3(e * r * 1.35, r * 0.9, z + 0.1), v3(e * r * 0.28, r * 1.45, z + 0.25), 0.15, { rings: 8, sides: 6, colors: ['#8a8262', '#d2cba8', '#f2ecd0'] })
      }
      s.skull([0, 0.35, 2.75], 1.5, { horns: 0.8, turn: [-0.25, 0, 0.12], colors: BONE })
    }),
  )
  BONES.forEach((c, i) =>
    s.within([c[0], GROUND, c[1]], toBoard(c), 1, () => {
      for (let k = 0; k < 5; k++) {
        const [x, y, z] = k < 3 ? [(k - 1) * 0.42, 0.18, rand(i + k) * 0.2] : [(k - 3.5) * 0.42, 0.5, 0.06]
        if (k < 3 || i % 2) s.skull([x, y, z], 0.44, { turn: [(rand(i * 3 + k) - 0.5) * 0.5, (rand(i * 5 + k) - 0.5) * 1.3, (rand(i * 7 + k) - 0.5) * 0.5], colors: BONE })
      }
      for (let k = 0; k < 5; k++) {
        const a = rand(i * 11 + k) * 6
        const at = v3((rand(i * 13 + k) - 0.5) * 1.5, 0.08, 0.35 + rand(i * 17 + k) * 0.5)
        const to = at.clone().add(v3(Math.cos(a) * 0.55, 0.05, Math.sin(a) * 0.55))
        s.bar(at, to, 0.045, 0.045, BONE, 5, 'plain')
        s.stone(0.075, [at.x, at.y, at.z], BONE)
        s.stone(0.075, [to.x, to.y, to.z], BONE)
      }
      // A candle burning on top of the heap's edge (its flame is in GraveyardProps)
      s.branch([v3(-0.72, 0, 0.2), v3(-0.72, 0.3, 0.2)], 0.11, 0.09, ['#a89a78', '#efe6cc'], 8, 'plain')
    }),
  )
  RUINS.forEach((c, i) =>
    s.within([c[0], GROUND, c[1]], toBoard(c), 1, () => {
      // Two pillars that once held an arch; one still does, the other has fallen apart
      const pillar = (x: number, h: number) => {
        s.block([1.1, 0.4, 1.1], [x, 0.15, 0], STONE, { crooked: 0.05 })
        s.branch([v3(x, 0.3, 0), v3(x, h / 2, 0), v3(x + 0.04, h, 0)], 0.42, 0.36, STONE, 10, 'stone')
        s.coil(v3(x, 0.5, 0), v3(0, 1, 0), 0.43, 1, 0.09, ['#93a09a', '#93a09a'])
      }
      pillar(-1.5, 3.4)
      pillar(1.5, 1.4 + rand(i))
      s.block([1.05, 0.35, 1.05], [-1.5, 3.55, 0], '#93a09a', { crooked: 0.05 })
      for (let k = 0; k < 3; k++) {
        const a = Math.PI - 0.25 - k * 0.42
        s.block([0.62, 0.72, 0.75], [Math.cos(a) * 1.55, 3.7 + Math.sin(a) * 1.4, 0], k % 2 ? '#7d8a84' : '#93a09a', { turn: [0, 0, a - Math.PI / 2], crooked: 0.05 })
      }
      s.add(new CylinderGeometry(0.38, 0.38, 1.1, 10), STONE, 'stone', [0.5, 0.3, 1.1], [Math.PI / 2, 0, 0.7])
      for (let k = 0; k < 4; k++) s.block([0.4, 0.3, 0.35], [rand(i + k) * 2.4 - 0.4, 0.1, 0.8 + rand(i * 3 + k) * 1.2], STONE, { turn: [rand(k), rand(k + 3) * 3, 0], crooked: 0.05 })
    }),
  )
  return s.build()
}

/** Glowing mushrooms in clumps */
function mushroomGeometry(): BufferGeometry {
  const s = new Sculpt()
  for (let k = 0; k < 6; k++) {
    const [x, z] = [(rand(k) - 0.5) * 1.1, (rand(k + 9) - 0.5) * 0.9]
    const h = 0.18 + rand(k + 20) * 0.34
    const r = 0.11 + rand(k + 30) * 0.13
    s.branch([v3(x, 0, z), v3(x + 0.04, h, z)], 0.05, 0.035, ['#2a7a58', '#a4e8c4'], 5, 'plain')
    const cap = new SphereGeometry(r, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.55)
    s.add(cap, ['#8af4bc', '#128450'], 'plain', [x + 0.04, h - 0.02, z], [0.1, 0, (rand(k + 40) - 0.5) * 0.5])
  }
  return s.build()
}

/** A tuft of long dead grass */
function grassGeometry(): BufferGeometry {
  const s = new Sculpt()
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9
    const h = 0.32 + rand(k) * 0.34
    s.add(new ConeGeometry(0.045, h, 3, 1, true), ['#2e4634', '#9ab07a'], 'plain', [Math.cos(a) * 0.12, h / 2 - 0.02, Math.sin(a) * 0.12], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5])
  }
  return s.build()
}

/** Low banks of glowing mist drifting between the graves */
function Mist() {
  const group = useRef<Group>(null)
  const banks = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ a: (i / 9) * Math.PI * 2 + 0.3, r: 11 + rand(i) * 7, size: 9 + rand(i + 5) * 5 })), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * TIME_SCALE
    group.current?.children.forEach((c, i) => {
      const { a, r } = banks[i]
      const k = a + Math.sin(t * 0.06 + i) * 0.18
      c.position.set(Math.cos(k) * r, GROUND + 0.35, Math.sin(k) * r)
    })
  })
  return (
    <group ref={group}>
      {banks.map((b, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} scale={[b.size, b.size, 1]} raycast={() => null}>
          <planeGeometry />
          <meshBasicMaterial map={dot()} color={[0.05, 0.2, 0.14]} transparent blending={AdditiveBlending} depthWrite={false} fog={false} />
        </mesh>
      ))}
    </group>
  )
}

export function GraveyardProps() {
  const g = useMemo(
    () => ({ reaper: reaperGeometries(), well: wellGeometries(), lantern: lanternGeometries(), clutter: clutterGeometry(), mushroom: mushroomGeometry(), grass: grassGeometry() }),
    [],
  )
  const spots = useMemo(() => {
    const place = (p: Place): Spot => ({ at: [p[0], GROUND, p[1]], turn: [0, toBoard(p), 0] })
    const grass: Spot[] = []
    for (let i = 0; grass.length < 190 && i < 1200; i++) {
      const a = rand(i * 1.9 + 3) * Math.PI * 2
      const r = 8.5 + rand(i * 2.3 + 1) * 19
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
      if (free(x, z, 2.2)) grass.push({ at: [x, GROUND, z], turn: [0, rand(i) * 6, 0], scale: 0.8 + rand(i + 0.5) * 0.9 })
    }
    return {
      reapers: REAPERS.map(place),
      // The lanterns hang towards the path or the board
      lanterns: LANTERNS.map(([x, z]): Spot => ({ at: [x, GROUND, z], turn: [0, x < 0 ? 0 : Math.PI, 0], scale: 1.05 })),
      mushrooms: MUSHROOMS.map((p, i): Spot => ({ at: [p[0], GROUND, p[1]], turn: [0, i, 0], scale: 1.15 + rand(i) * 0.5 })),
      grass,
      pools: [
        ...LANTERNS.map(([x, z]): V3 => [x + (x < 0 ? 0.6 : -0.6), z, 8]),
        ...MUSHROOMS.map(([x, z]): V3 => [x, z, 3.6]),
        [WELL[0], WELL[1], 8] as V3,
      ],
      warm: BONES.map(([x, z]): V3 => [x, z, 4.5]),
    }
  }, [])
  return (
    <>
      <Scatter geometry={g.reaper.stone} spots={spots.reapers} />
      <Scatter geometry={g.reaper.glow} spots={spots.reapers} glow={1.8} />
      <Painted geometry={g.well.stone} position={[WELL[0], GROUND, WELL[1]]} />
      <Glowing geometry={g.well.glow} position={[WELL[0], GROUND, WELL[1]]} strength={1.4} />
      <Flame position={[WELL[0], GROUND + 0.5, WELL[1]]} size={2} kind="ghost" />
      <Scatter geometry={g.lantern.iron} spots={spots.lanterns} />
      <Scatter geometry={g.lantern.glow} spots={spots.lanterns} glow={1.8} />
      <Painted geometry={g.clutter} />
      <Scatter geometry={g.mushroom} spots={spots.mushrooms} glow={0.8} />
      <Scatter geometry={g.grass} spots={spots.grass} shadow={false} />
      {BONES.map((p) => {
        // The candle stands at (-0.72, 0.2) in the heap's own directions
        const a = toBoard(p)
        return <Flame key={p[0]} position={[p[0] - 0.72 * Math.cos(a) + 0.2 * Math.sin(a), GROUND + 0.28, p[1] + 0.72 * Math.sin(a) + 0.2 * Math.cos(a)]} size={0.42} />
      })}
      <GlowPools spots={spots.pools} y={GROUND + 0.12} color={[0.12, 0.6, 0.34]} />
      <GlowPools spots={spots.warm} y={GROUND + 0.1} color={[0.5, 0.24, 0.07]} />
      <Mist />
    </>
  )
}
