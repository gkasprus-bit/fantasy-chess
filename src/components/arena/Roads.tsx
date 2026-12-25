import { useMemo } from 'react'
import { OctahedronGeometry } from 'three'
import { CRYPTS, ENTRANCE, GATES, PORTALS } from '../../game/choreography'
import { Flame, Glowing, GlowPools, Painted } from './painted'
import { rand, Sculpt, v3, type V3 } from './sculpt'

/**
 * The roads the armies march along, from their gate, crypt or portal to the ramp of the board. Each arena paves
 * them its own way. All stones and planks of an arena's two roads are one shape: one draw.
 */

const SIDES = ['w', 'b'] as const

/** Torches beside the orcs' roads: x, z */
const TORCHES: [number, number][] = [[-10.75, -14.2], [-7.4, -9.4], [-10.75, -3.4], [10.75, -14.2], [7.4, -9.4]]

/** Orcs: a road of split logs laid across the mud, worn and uneven, held by long beams; stakes with torches beside it */
export function OrcRoads() {
  const { road, pools } = useMemo(() => {
    const s = new Sculpt()
    const y = GATES.ground
    for (const color of SIDES) {
      const x = GATES.x[color]
      const from = GATES.z + 0.4
      const to = ENTRANCE.laneZ[color] + 1.15
      const n = Math.round((to - from) / 0.4)
      for (let i = 0; i < n; i++) {
        const k = i * 1.7 + x
        // Here and there a log is missing or broken in half
        if (rand(k) < 0.045) continue
        const half = rand(k + 0.3) < 0.07
        const w = half ? 1.1 : 2.2 + rand(k + 0.5) * 0.4
        s.block([w, 0.12, 0.35 + rand(k + 0.7) * 0.05], [x + (half ? 0.55 : (rand(k + 0.9) - 0.5) * 0.18), y - 0.015 + rand(k + 0.2) * 0.02, from + (i + 0.5) * 0.4], ['#8a5834', '#74472a', '#9a6a40', '#664028'][Math.floor(rand(k + 0.1) * 4)], {
          grain: 'wood',
          bevel: 0.045,
          crooked: 0.02,
          turn: [0, (rand(k + 0.4) - 0.5) * 0.07, 0],
        })
      }
      // Long beams along both edges, pinned with stakes
      for (const e of [-1, 1])
        for (let z = from; z < to - 1; z += 3.1) {
          const end = Math.min(to, z + 3)
          s.log(v3(x + e * 1.27, y + 0.03, z), v3(x + e * (1.27 + (rand(z) - 0.5) * 0.08), y + 0.03, end), 0.12, { color: '#5e3a24', sides: 7 })
          s.log(v3(x + e * 1.45, y - 0.2, z + 0.35), v3(x + e * 1.42, y + 0.32, z + 0.35), 0.075, { color: '#7a4c2c', sharp: 0.14, sides: 6 })
          s.stone(0.12 + rand(z * 3 + e) * 0.12, [x + e * (1.62 + rand(z) * 0.3), y + 0.02, z + 1.4], ['#3a2a28', '#94806f'])
        }
    }
    for (const [x, z] of TORCHES)
      s.within([x, y, z], 0, 1, () => {
        s.log(v3(0, -0.1, 0), v3(0, 1.75, 0), 0.1, { color: '#6a3f24', sides: 7 })
        s.coil(v3(0, 1.36, 0), v3(0, 1, 0), 0.11, 3, 0.035)
        s.skull([0, 1.12, 0.16], 0.42, { turn: x < 0 ? 0.5 : -0.5 })
        for (let i = 0; i < 4; i++) {
          const [c, n] = [Math.cos(i * 1.571 + 0.785), Math.sin(i * 1.571 + 0.785)]
          s.horn(v3(c * 0.08, 1.6, n * 0.08), v3(c * 0.34, 1.75, n * 0.34), v3(c * 0.24, 2.1, n * 0.24), 0.05, { rings: 4, sides: 5, colors: ['#2a2226', '#6a5a58', '#a08c80'] })
        }
        for (let i = 0; i < 4; i++) s.stone(0.14, [Math.cos(i * 1.6) * 0.22, 0.03, Math.sin(i * 1.6) * 0.22], ['#33262a', '#8a7670'])
      })
    return { road: s.build(), pools: [...TORCHES.map(([x, z]): V3 => [x, z, 6]), [GATES.x.w, GATES.z + 2, 8] as V3, [GATES.x.b, GATES.z + 2, 8] as V3] }
  }, [])
  return (
    <>
      <Painted geometry={road} shadow={false} />
      {TORCHES.map(([x, z]) => (
        <Flame key={`${x}${z}`} position={[x, GATES.ground + 1.7, z]} size={0.85} />
      ))}
      <GlowPools spots={pools} y={GATES.ground + 0.1} color={[0.6, 0.26, 0.07]} />
    </>
  )
}

/** Graveyard: broken flagstones between crooked kerbstones, moss and bones in the gaps, small skulls keeping watch */
export function graveRoads(s: Sculpt) {
  const y = CRYPTS.ground
  for (const color of SIDES) {
    const x = CRYPTS.x[color]
    const from = CRYPTS.z + CRYPTS.plinthFront
    const to = ENTRANCE.laneZ[color] + 1
    const n = Math.round((to - from) / 0.85)
    for (let i = 0; i < n; i++) {
      const z = from + 0.45 + i * 0.85
      // Two or three slabs to a row
      const cuts = i % 3 === 1 ? [-1, -0.35 + rand(i + x) * 0.2, 0.3 + rand(i * 2 + x) * 0.2, 1] : [-1, -0.25 + rand(i + x) * 0.5, 1]
      for (let k = 0; k < cuts.length - 1; k++) {
        const [a, b] = [cuts[k], cuts[k + 1]]
        s.block([b - a - 0.05, 0.16, 0.8], [x + (a + b) / 2, y - 0.035 + (rand(i * 9 + k) - 0.5) * 0.025, z], ['#66746f', '#7a8983', '#56635f', '#8a978c'][Math.floor(rand(i * 5 + a) * 4)], {
          crooked: 0.035,
          bevel: 0.04,
          turn: [(rand(i + k * 3) - 0.5) * 0.03, (rand(i + b) - 0.5) * 0.08, 0],
        })
      }
      if (i % 2) s.stone(0.09 + rand(i) * 0.07, [x + (rand(i * 7) - 0.5) * 1.7, y + 0.035, z + 0.42], ['#2e4a2a', '#6f9a4e'])
    }
    // Kerbstones: some sunken, some leaning, some gone
    for (const e of [-1, 1])
      for (let z = from + 0.3, i = 0; z < to; z += 0.78, i++) {
        const k = i * 2.3 + e + x
        if (rand(k) < 0.13 || (e === -Math.sign(x) && z > to - 2.2)) continue
        s.block([0.24, 0.34 + rand(k + 0.2) * 0.14, 0.7], [x + e * 1.17, y + 0.06, z], ['#56635f', '#717f79', '#4b5754'][i % 3], { crooked: 0.04, bevel: 0.06, turn: [(rand(k + 0.4) - 0.5) * 0.16, (rand(k + 0.6) - 0.5) * 0.14, (rand(k + 0.8) - 0.5) * 0.22] })
        if (i % 5 === 2) s.skull([x + e * 1.2, y + 0.42, z], 0.3, { turn: -e * 1.2, colors: ['#6f6d56', '#d8d6bc'] })
      }
  }
}

/** Dark elves: silver kerbs with gems and low thorns along the violet carpets */
export function ElfRoads() {
  const { stone, glow, pools } = useMemo(() => {
    const s = new Sculpt()
    const g = new Sculpt()
    const y = PORTALS.ground
    const pools: V3[] = []
    for (const color of SIDES) {
      const x = PORTALS.x[color]
      const from = PORTALS.z + PORTALS.plinthFront + 0.15
      const to = ENTRANCE.laneZ[color] + 1.05
      for (const e of [-1, 1]) {
        // The kerb stays open where the armies turn onto the ramp
        const end = e === -Math.sign(x) ? to - 2.15 : to
        const n = Math.round((end - from) / 1.45)
        const l = (end - from) / n
        for (let i = 0; i <= n; i++) {
          const z = from + i * l
          if (i < n) {
            s.block([0.3, 0.16, l - 0.3], [x + e * 1.17, y + 0.06, z + l / 2], i % 2 ? '#8d80b6' : '#a99dcc', { bevel: 0.045, crooked: 0.006 })
            s.block([0.07, 0.05, l - 0.42], [x + e * 1.17, y + 0.15, z + l / 2], ['#8c8cb0', '#f0f2ff'], { grain: 'metal', bevel: 0.02, crooked: 0 })
          }
          s.block([0.38, 0.3, 0.38], [x + e * 1.17, y + 0.12, z], ['#2a2044', '#6a5a94'], { bevel: 0.06, crooked: 0.008 })
          g.add(new OctahedronGeometry(0.12, 0).scale(0.9, 1.5, 0.9), ['#6a24c8', '#ecc8ff'], 'plain', [x + e * 1.17, y + 0.46, z])
          for (const f of [-1, 1]) s.horn(v3(x + e * 1.17 + f * 0.12, y + 0.24, z), v3(x + e * 1.17 + f * 0.26, y + 0.4, z), v3(x + e * 1.17 + f * 0.13, y + 0.66, z), 0.04, { rings: 4, sides: 5, colors: ['#4a4470', '#a8a8cc', '#f0f2ff'], ridges: false })
          if (i % 2 === 0) pools.push([x + e * 1.17, z, 2.6])
        }
      }
      // The far end of the carpet
      s.block([2.6, 0.16, 0.3], [x, y + 0.06, to + 0.05], '#a99dcc', { bevel: 0.045, crooked: 0.006 })
    }
    return { stone: s.build(), glow: g.build(), pools }
  }, [])
  return (
    <>
      <Painted geometry={stone} shadow={false} />
      <Glowing geometry={glow} strength={1.4} />
      <GlowPools spots={pools} y={PORTALS.ground + 0.035} color={[0.4, 0.18, 0.7]} />
    </>
  )
}
