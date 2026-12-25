import { useMemo } from 'react'
import { ConeGeometry, CylinderGeometry, DoubleSide, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { ENTRANCE, MINE_GATE } from '../../game/choreography'
import { DoorGlow, Flame, Scatter, type Spot } from './painted'
import { usePbr } from './pbr'
import { makeRock } from './rock'
import { rand, Sculpt, v3 } from './sculpt'

/**
 * The dwarves' way onto the board: on each side a gatehouse hewn into a hanging crag, with the glow of the
 * forges behind its door, and a stone bridge from there to the board.
 */

const GOLD: [string, string] = ['#7a4a1c', '#e8b04a']
const IRON: [string, string] = ['#3a322f', '#9a8576']
const GRANITE = ['#7d6f63', '#8f8070', '#6c6056', '#9a8a78']
/** Top of the bridge, just under the marching feet */
const DECK = 0.09

const pick = (k: number) => GRANITE[Math.floor(rand(k) * GRANITE.length)]

/** Built facing +z with the doorstep at the middle; the bridge starts in front of it */
function gateGeometries() {
  const s = new Sculpt()
  const glow = new Sculpt()
  // The doorstep and floor
  for (let i = -3; i <= 3; i++) s.block([0.98, 0.5, 1.9], [i, DECK - 0.25, 0.35], i % 2 ? '#7d6f63' : '#8f8070', { bevel: 0.06, crooked: 0.015 })
  // The dark hall behind the door: the armies wait in here
  s.block([4.6, 4.3, 3.2], [0, DECK + 2.1, -2.15], '#17110f', { grain: 'plain', wear: 1, crooked: 0 })
  // The front wall: rows of blocks getting narrower like steps, leaving the door open
  for (let row = 0; row < 7; row++) {
    const y = DECK + 0.36 + row * 0.72
    const half = row < 4 ? 3.1 : 3.1 - (row - 3) * 0.62
    const n = Math.round((half * 2) / 1.05)
    const w = (half * 2) / n
    for (let i = 0; i < n; i++) {
      const x = -half + (i + 0.5) * w
      if (Math.abs(x) < 1.45 && y < 2.9) continue
      s.block([w - 0.03, 0.69, 0.75 + rand(row * 5 + i) * 0.12], [x, y, -0.35], pick(row * 7 + i * 3), { bevel: 0.07, crooked: 0.02 })
    }
    // Side walls
    for (const e of [-1, 1]) for (let k = 0; k < 3; k++) if (row < 5) s.block([0.6, 0.69, 1.02], [e * Math.min(2.75, half - 0.2), y, -1.2 - k * 1.05], pick(row * 11 + k + e), { bevel: 0.07, crooked: 0.02 })
  }
  // The door frame: straight posts and slanted corners, a golden line running around it
  for (const e of [-1, 1]) {
    s.block([0.42, 2.2, 0.62], [e * 1.2, DECK + 1.1, 0.02], '#9a8a78', { bevel: 0.07, crooked: 0.012 })
    s.block([0.42, 1.1, 0.62], [e * 0.92, DECK + 2.48, 0.02], '#9a8a78', { bevel: 0.07, crooked: 0.012, turn: [0, 0, e * 0.72] })
    s.block([0.1, 2.15, 0.1], [e * 1.12, DECK + 1.1, 0.34], GOLD, { grain: 'metal', bevel: 0.03, crooked: 0 })
    s.block([0.1, 0.95, 0.1], [e * 0.85, DECK + 2.46, 0.34], GOLD, { grain: 'metal', bevel: 0.03, crooked: 0, turn: [0, 0, e * 0.72] })
    // Fat eight-sided pillars with golden rings, a fire bowl on top
    const x = e * 2.25
    s.block([1.05, 0.42, 1.05], [x, DECK + 0.2, 0.5], '#6c6056', { bevel: 0.08 })
    s.add(new CylinderGeometry(0.34, 0.42, 2.7, 8), ['#6c6056', '#a59480'], 'stone', [x, DECK + 1.7, 0.5])
    for (const y of [0.6, 1.7, 2.8]) s.add(new CylinderGeometry(0.44, 0.44, 0.17, 8), GOLD, 'metal', [x, DECK + y, 0.5])
    s.block([1.05, 0.3, 1.05], [x, DECK + 3.15, 0.5], '#8f8070', { bevel: 0.07 })
    s.add(new CylinderGeometry(0.44, 0.24, 0.32, 8), IRON, 'metal', [x, DECK + 3.44, 0.5])
    s.add(new TorusGeometry(0.42, 0.05, 5, 12), GOLD, 'metal', [x, DECK + 3.58, 0.5], [Math.PI / 2, 0, 0])
    // Gems set into the wall
    glow.crystal(v3(e * 2.75, DECK + 3.35, 0.05), v3(e * 0.35, 1, 0.25), 0.8, 0.13, ['#0a4a5c', '#3fd4d0'])
  }
  s.block([1.5, 0.42, 0.62], [0, DECK + 2.86, 0.02], '#9a8a78', { bevel: 0.07, crooked: 0.012 })
  s.block([1.25, 0.1, 0.1], [0, DECK + 2.74, 0.34], GOLD, { grain: 'metal', bevel: 0.03, crooked: 0 })
  // Over the door: a golden hammer on an iron shield
  s.add(new CylinderGeometry(0.85, 0.85, 0.16, 8), IRON, 'metal', [0, DECK + 4, 0.18], [Math.PI / 2, Math.PI / 8, 0])
  s.add(new TorusGeometry(0.84, 0.09, 6, 8), GOLD, 'metal', [0, DECK + 4, 0.24], [0, 0, Math.PI / 8])
  s.block([0.16, 1.05, 0.14], [0, DECK + 3.88, 0.34], '#a8782c', { grain: 'metal', bevel: 0.04, crooked: 0 })
  s.block([0.84, 0.4, 0.26], [0, DECK + 4.32, 0.38], GOLD, { grain: 'metal', bevel: 0.07, crooked: 0.01 })
  for (let i = 0; i < 8; i++) s.add(new SphereGeometry(0.07, 6, 5), '#ffd98a', 'plain', [Math.cos((i / 8) * 6.283) * 0.68, DECK + 4 + Math.sin((i / 8) * 6.283) * 0.68, 0.29])
  // The cap: a golden pyramid on the topmost step
  s.block([2.2, 0.26, 1.5], [0, DECK + 5.2, -0.4], '#6c6056', { bevel: 0.07 })
  s.add(new ConeGeometry(0.72, 0.85, 4), GOLD, 'metal', [0, DECK + 5.75, -0.4], [0, Math.PI / 4, 0])
  // Rough rock growing around the back and sides
  for (let i = 0; i < 26; i++) {
    const a = Math.PI + (i / 25) * Math.PI
    s.stone(0.5 + rand(i) * 0.55, [Math.cos(a) * 3.15, 0.15 + rand(i * 3) * 3.6 * Math.abs(Math.sin(a)) ** 0.6, -1.5 + Math.sin(a) * 2.3], ['#2e2622', '#6e5e52'])
  }
  return { stone: s.build(), glow: glow.build() }
}

/** From the board's edge (x = 0) to the gate, along +x; the armies walk down its middle */
function bridgeGeometry(length: number): BufferGeometry {
  const s = new Sculpt()
  const step = 0.92
  const n = Math.round(length / step)
  const l = length / n
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * l
    // Three paving stones across
    const cut = 0.12 + rand(i) * 0.16
    for (const [a, b] of [[-0.8, -cut], [-cut, cut + 0.1], [cut + 0.1, 0.8]]) s.block([l - 0.03, 0.2, b - a - 0.025], [x, DECK - 0.1 - rand(i * 3 + a) * 0.015, (a + b) / 2], pick(i * 3.3 + a), { bevel: 0.035, crooked: 0.012 })
    // The body of the bridge: thick at both ends, thin in the middle, so it reads as an arch
    const t = (2 * x) / length - 1
    const h = 0.4 + 2.1 * t * t
    s.block([l + 0.02, h, 1.6], [x, DECK - 0.2 - h / 2, 0], ['#4a3f38', '#7d6f63'], { bevel: 0.07, crooked: 0.02 })
    for (const e of [-1, 1]) {
      s.block([l - 0.02, 0.3, 0.26], [x, DECK - 0.02, e * 0.92], i % 2 ? '#8f8070' : '#a08f7c', { bevel: 0.05, crooked: 0.01 })
      if (i % 2) s.block([l * 0.6, 0.05, 0.09], [x, DECK + 0.135, e * 0.92], GOLD, { grain: 'metal', bevel: 0.02, crooked: 0 })
    }
  }
  // Posts with golden caps, a sagging iron chain between them
  const posts = Math.round(length / 2.3)
  for (let i = 1; i <= posts; i++) {
    const x = (i / (posts + 0.4)) * length
    for (const e of [-1, 1]) {
      s.block([0.27, 0.72, 0.27], [x, DECK + 0.45, e * 0.92], '#7d6f63', { bevel: 0.05 })
      s.block([0.35, 0.12, 0.35], [x, DECK + 0.84, e * 0.92], GOLD, { grain: 'metal', bevel: 0.035, crooked: 0 })
      if (i < posts) {
        const next = ((i + 1) / (posts + 0.4)) * length
        const links = 9
        for (let k = 0; k < links; k++) {
          const f = (k + 0.5) / links
          s.add(new TorusGeometry(0.085, 0.03, 4, 7), IRON, 'metal', [x + (next - x) * f, DECK + 0.72 - 0.34 * 4 * f * (1 - f), e * 0.92], [k % 2 ? Math.PI / 2 : 0, 0, 0])
        }
      }
    }
  }
  return s.build()
}

const sideTurn = (side: number) => (-side * Math.PI) / 2

export function MineRoads() {
  const maps = usePbr('Rock030', [1, 1])
  const start = ENTRANCE.edge + 0.25
  const { gate, bridge, crag, gates, bridges } = useMemo(() => {
    const sides = ['w', 'b'] as const
    return {
      gate: gateGeometries(),
      bridge: bridgeGeometry(MINE_GATE.x - 1.2 - start),
      crag: makeRock(61, 3.7, 7.5, 28),
      gates: sides.map((c): Spot => ({ at: [ENTRANCE.side[c] * MINE_GATE.x, 0, ENTRANCE.laneZ[c]], turn: [0, sideTurn(ENTRANCE.side[c]), 0] })),
      bridges: sides.map((c): Spot => ({ at: [ENTRANCE.side[c] * start, 0, ENTRANCE.laneZ[c]], turn: [0, ENTRANCE.side[c] < 0 ? Math.PI : 0, 0] })),
    }
  }, [start])
  return (
    <>
      <Scatter geometry={gate.stone} spots={gates} shadow={false} />
      <Scatter geometry={gate.glow} spots={gates} glow={1.2} />
      <Scatter geometry={bridge} spots={bridges} />
      {gates.map((g) => (
        <group key={g.at[0]} position={g.at} rotation={g.turn}>
          <mesh geometry={crag} position={[0, DECK - 0.3, -1.6]} raycast={() => null}>
            <meshStandardMaterial map={maps.map} normalMap={maps.normalMap} color="#a08d7b" flatShading roughness={1} envMapIntensity={0.5} side={DoubleSide} />
          </mesh>
          <DoorGlow size={[2.4, 2.95]} position={[0, DECK, -0.3]} colors={['#3a0c04', '#ff7a1c', '#ffd880']} />
          {[-2.25, 2.25].map((x) => (
            <Flame key={x} position={[x, DECK + 3.5, 0.5]} size={1.2} />
          ))}
          <pointLight position={[0, 1.8, 2]} color="#ff9a45" intensity={26} distance={13} decay={1.6} />
        </group>
      ))}
    </>
  )
}
