import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import {
  AdditiveBlending,
  type BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  type Mesh,
  PlaneGeometry,
  type PointLight,
  type Points,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  TorusGeometry,
} from 'three'
import { SQUARE } from '../../game/coords'
import { TIME_SCALE } from '../../game/time'
import { ENTRANCE, GATES } from '../../game/choreography'
import { clanMark, OrcTents, type TentSpot } from './OrcTent'
import { SkyPanorama } from './SkyPanorama'
import { asset } from '../../assetUrl'
import { usePbr } from './pbr'
import { Flame, Glowing, Painted, Scatter, type Spot } from './painted'
import { alongRim, rand, Sculpt, v3, type V3 } from './sculpt'
import { dot } from '../Effects'

/**
 * Arena of the orcs: a war camp at dusk. The board stands on a raised timber platform in the middle,
 * ringed by spiked beams and fire baskets; around it hide tents, skull totems, red war banners and two
 * big bonfires, all inside a palisade of sharpened logs. Each army strides out of its own gate.
 * Everything is sculpted in code (sculpt.ts); the far sky is a painted panorama (author, ChatGPT).
 */

const HALF = 4 * SQUARE
const SLAB = HALF + 0.6
const GROUND = GATES.ground
/** The palisade's radius: it passes through both gates */
const PALISADE = Math.hypot(GATES.x.b, GATES.z)
const GROUND_RADIUS = 60

/** Is a spot free for a tent or totem (not on the platform, the paths or in a gate)? */
function free(x: number, z: number, margin = 0) {
  if (Math.hypot(x, z) < SLAB + 3 + margin) return false
  for (const color of ['w', 'b'] as const) {
    const gx = GATES.x[color]
    const lane = ENTRANCE.laneZ[color]
    if (Math.abs(x - gx) < 2.6 + margin && z > GATES.z - 2 && z < lane + 2) return false
    if (Math.sign(x) === ENTRANCE.side[color] && Math.abs(z - lane) < 2 + margin && Math.abs(x) < GATES.rampFoot + 2) return false
  }
  return true
}

/** The palisade: fat sharpened logs bound with rope, stones at their feet, a skull on a stake here and there */
function Palisade() {
  const { log, skulls, stones, spots } = useMemo(() => {
    const log = new Sculpt()
      .log(v3(0, 0, 0), v3(0, 3.5, 0), 0.33, { color: '#7a4c2c', cut: '#c08d56', sharp: 0.85, sides: 8, end: 0.3 })
      .coil(v3(0, 2.5, 0), v3(0, 1, 0), 0.33, 2, 0.06, undefined, 8)
      .build()
    const spots: Spot[] = []
    const skulls = new Sculpt()
    const stones = new Sculpt()
    const count = Math.round((2 * Math.PI * PALISADE) / 0.66)
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      const x = Math.cos(a) * PALISADE
      const z = Math.sin(a) * PALISADE
      // Leave room for the gates
      if (Math.abs(Math.abs(x) - GATES.x.b) < 2.4 && Math.abs(z - GATES.z) < 2.4) continue
      const h = 0.85 + rand(i) * 0.32
      spots.push({ at: [x, GROUND - 0.2, z], turn: [(rand(i * 3) - 0.5) * 0.12, rand(i * 7) * 6, (rand(i * 5) - 0.5) * 0.12], scale: [1, h, 1] })
      const inward = Math.atan2(-x, -z)
      if (i % 11 === 4) skulls.skull([x * 0.985, GROUND + 3.4 * h, z * 0.985], 0.75, { turn: inward, horns: i % 2 ? 0.8 : 0 })
      if (i % 3 === 0) stones.stone(0.2 + rand(i * 13) * 0.26, [x * 0.965, GROUND + 0.05, z * 0.965], ['#33262a', '#8a7670'])
    }
    return { log, skulls: skulls.build(), stones: stones.build(), spots }
  }, [])
  return (
    <>
      {/* No shadows this far out: the sun's shadow picture only covers the middle of the camp */}
      <Scatter geometry={log} spots={spots} shadow={false} />
      <Painted geometry={skulls} shadow={false} />
      <Painted geometry={stones} shadow={false} />
    </>
  )
}

/** The clan's red cloth: painted folds, a torn lower edge and the black mark */
function clothTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 512
  const g = canvas.getContext('2d')!
  g.beginPath()
  g.moveTo(0, 0)
  g.lineTo(256, 0)
  g.lineTo(250, 400)
  // Torn tongues along the bottom
  for (const [x, y] of [
    [236, 500],
    [214, 420],
    [186, 470],
    [162, 412],
    [128, 510],
    [100, 420],
    [74, 478],
    [48, 414],
    [22, 492],
    [6, 400],
  ])
    g.lineTo(x, y)
  g.closePath()
  g.clip()
  const base = g.createLinearGradient(0, 0, 0, 512)
  base.addColorStop(0, '#6e1a18')
  base.addColorStop(0.45, '#a02a20')
  base.addColorStop(1, '#4a0f14')
  g.fillStyle = base
  g.fillRect(0, 0, 256, 512)
  g.lineCap = 'round'
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = rand(i) > 0.5 ? 'rgba(255,130,80,0.13)' : 'rgba(40,2,12,0.2)'
    g.lineWidth = 5 + rand(i + 0.3) * 14
    const x = rand(i + 0.6) * 256
    const y = rand(i + 0.8) * 420
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + (rand(i + 0.9) - 0.5) * 16, y + 60 + rand(i + 0.1) * 120)
    g.stroke()
  }
  g.fillStyle = '#8e6330'
  g.fillRect(0, 16, 256, 16)
  g.fillStyle = '#c79a5a'
  g.fillRect(0, 16, 256, 5)
  clanMark(g, 128, 220, 1.05)
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
const useClanCloth = () => useMemo(clothTexture, [])

/** A cloth hanging from its upper edge (at `position`) and moving in the wind */
function HangingCloth({ map, size, position, seed }: { map: Texture; size: [number, number]; position: V3; seed: number }) {
  const [w, h] = size
  const geometry = useMemo(() => new PlaneGeometry(w, h, 6, 8).translate(0, -h / 2, 0), [w, h])
  const mesh = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    if (!mesh.current) return
    const p = geometry.attributes.position as BufferAttribute
    const t = clock.elapsedTime * TIME_SCALE
    for (let i = 0; i < p.count; i++) {
      const down = -p.getY(i) / h
      p.setZ(i, (Math.sin(down * 4 - t * 2.2 + seed) * 0.16 + Math.sin(p.getX(i) * 5 + t * 1.6 + seed) * 0.07 + 0.08) * down)
    }
    p.needsUpdate = true
    geometry.computeVertexNormals()
  })
  return (
    <mesh ref={mesh} geometry={geometry} position={position} castShadow raycast={() => null}>
      <meshStandardMaterial map={map} alphaTest={0.5} side={DoubleSide} roughness={0.95} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.06} />
    </mesh>
  )
}

/**
 * A gate in the palisade: two leaning log towers with horned platforms and watch fires, a heavy beam
 * with a huge horned skull, war cloths beside a dark passage. One army comes out of it.
 */
function gateGeometry(): BufferGeometry {
  const s = new Sculpt()
  for (const side of [-1, 1]) {
    const tx = side * 2.05
    // Four fat legs leaning together, braces, rope at every joint
    for (const ox of [-1, 1])
      for (const oz of [-1, 1]) {
        const foot = v3(tx + ox * 0.55, -0.2, oz * 0.55)
        const top = v3(tx + ox * 0.36, 5.2, oz * 0.36)
        s.log(foot, top, 0.23, { color: '#744729' })
        const d = top.clone().sub(foot).normalize()
        for (const t of [0.42, 0.9]) s.coil(foot.clone().lerp(top, t), d, 0.23, 3, 0.04)
      }
    for (const y of [2.1, 4.75])
      for (const oz of [-1, 1]) s.log(v3(tx - 0.95, y, oz * 0.52), v3(tx + 0.95, y + 0.06, oz * 0.52), 0.15, { color: '#8a5834', sides: 7 })
    s.log(v3(tx - 0.62, 0.2, 0.68), v3(tx + 0.5, 2.05, 0.62), 0.11, { color: '#8a5834', sides: 7 })
    s.log(v3(tx + 0.62, 0.2, 0.72), v3(tx - 0.5, 2.05, 0.66), 0.11, { color: '#8a5834', sides: 7 })
    // The platform: thick planks and a tusk on every corner
    for (let i = -2; i <= 2; i++) s.block([0.4, 0.2, 2], [tx + i * 0.41, 5.25, 0], '#8a5834', { grain: 'wood' })
    for (const ox of [-1, 1])
      for (const oz of [-1, 1]) s.horn(v3(tx + ox * 0.9, 5.25, oz * 0.85), v3(tx + ox * 1.6, 5.2, oz * 1.4), v3(tx + ox * 1.6, 6.1, oz * 1.45), 0.17)
    // The iron fire bowl
    s.add(new CylinderGeometry(0.62, 0.34, 0.42, 10), ['#1d181c', '#6a5a58'], 'metal', [tx, 5.6, 0])
    s.add(new TorusGeometry(0.6, 0.07, 5, 12), '#8a746a', 'metal', [tx, 5.8, 0], [Math.PI / 2, 0, 0])
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      s.horn(v3(tx + Math.cos(a) * 0.58, 5.7, Math.sin(a) * 0.58), v3(tx + Math.cos(a) * 0.85, 5.85, Math.sin(a) * 0.85), v3(tx + Math.cos(a) * 0.8, 6.25, Math.sin(a) * 0.8), 0.07, {
        rings: 4,
        sides: 5,
        colors: ['#2a2226', '#6a5a58', '#a08c80'],
      })
    }
    for (let i = 0; i < 4; i++) s.stone(0.26 + rand(i + side) * 0.2, [tx + side * 0.3 + (rand(i * 3) - 0.5) * 1.5, 0.05, 0.9 + rand(i * 5) * 0.4], ['#33262a', '#8a7670'])
  }
  // The heavy double beam over the passage, bound to the towers
  s.log(v3(-3.1, 4.25, 0.45), v3(3.1, 4.35, 0.45), 0.3, { color: '#7a4c2c', sides: 9 })
  s.log(v3(-2.6, 3.72, 0.4), v3(2.6, 3.72, 0.4), 0.2, { color: '#8a5834' })
  for (const x of [-1.95, 1.75]) s.coil(v3(x, 4.3, 0.45), v3(1, 0, 0), 0.31, 4, 0.055)
  for (const side of [-1, 1]) s.horn(v3(side * 3, 4.3, 0.45), v3(side * 3.9, 4.3, 0.5), v3(side * 3.9, 5.2, 0.6), 0.22)
  s.skull([0, 4.35, 0.85], 1.5, { horns: 1.15 })
  for (const x of [-1, 1]) s.skull([x, 3.72, 0.72], 0.6)
  return s.build()
}

function Gates() {
  const geometry = useMemo(gateGeometry, [])
  const cloth = useClanCloth()
  return (
    <>
      <Scatter geometry={geometry} spots={GATE_SPOTS} shadow={false} />
      {GATE_SPOTS.map(({ at }) => (
        <group key={at[0]} position={at}>
          {/* Dark passage behind (the pieces wait in there) */}
          <mesh position={[0, 1.9, -1.2]}>
            <boxGeometry args={[3.4, 4.2, 0.2]} />
            <meshStandardMaterial color="#120a06" roughness={1} />
          </mesh>
          {[-2.05, 2.05].map((x) => (
            <group key={x}>
              <HangingCloth map={cloth} size={[1, 2.2]} position={[x, 4.65, 0.78]} seed={x} />
              <Flame position={[x, 5.65, 0]} size={1.7} />
            </group>
          ))}
        </group>
      ))}
    </>
  )
}
const GATE_SPOTS: Spot[] = [{ at: [GATES.x.w, GROUND, GATES.z] }, { at: [GATES.x.b, GROUND, GATES.z] }]

/** A flame with a warm flickering light */
function Fire({ position, size, light }: { position: V3; size: number; light: number }) {
  const lamp = useRef<PointLight>(null)
  const seed = position[0] * 3.1 + position[2] * 1.7
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * TIME_SCALE
    if (lamp.current) lamp.current.intensity = light * (0.85 + 0.1 * Math.sin(t * 7 + seed) + 0.05 * Math.sin(t * 17 + seed))
  })
  return (
    <group position={position}>
      <Flame position={[0, 0, 0]} size={size} />
      <pointLight ref={lamp} position={[0, 0.8, 0]} color="#ff8a3a" intensity={light} distance={14 * size} decay={1.6} />
    </group>
  )
}

/** A big bonfire: charred logs leaning together over embers, a ring of stones, tall flames and sparks */
function Bonfires() {
  const { wood, embers } = useMemo(() => {
    const s = new Sculpt()
    const e = new Sculpt()
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2
      s.log(v3(Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95), v3(-Math.cos(a) * 0.12, 1.25, -Math.sin(a) * 0.12), 0.15, { color: '#4a2a1a', cut: '#2a1610', sides: 7 })
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      s.stone(0.3 + rand(i) * 0.12, [Math.cos(a) * 1.35, 0.1, Math.sin(a) * 1.35], ['#3a2622', '#94807a'])
      e.stone(0.16, [Math.cos(a) * 0.5 * rand(i * 3), 0.05, Math.sin(a) * 0.5], ['#ff5a14', '#ffb040'])
    }
    return { wood: s.build(), embers: e.build() }
  }, [])
  return (
    <>
      {BONFIRES.map(([x, z]) => (
        <group key={x} position={[x, GROUND, z]}>
          <Painted geometry={wood} />
          <Glowing geometry={embers} />
          <Fire position={[0, 0.15, 0]} size={3} light={60} />
          <Sparks />
        </group>
      ))}
    </>
  )
}

/** Sparks flying up from a fire and fading */
function Sparks() {
  const points = useRef<Points>(null)
  const count = 40
  const positions = useMemo(() => new Float32Array(count * 3), [])
  useFrame(({ clock }) => {
    const p = points.current
    if (!p) return
    const attr = p.geometry.getAttribute('position') as BufferAttribute
    const arr = attr.array as Float32Array
    const t = clock.elapsedTime * TIME_SCALE
    for (let i = 0; i < count; i++) {
      // Each spark rises for 2.5 s, then starts again at the fire
      const life = (t * 0.4 + rand(i)) % 1
      arr[i * 3] = (rand(i * 3) - 0.5) * 1.2 + Math.sin(t + i) * 0.3 * life
      arr[i * 3 + 1] = 0.5 + life * 5
      arr[i * 3 + 2] = (rand(i * 7) - 0.5) * 1.2 + Math.cos(t * 0.8 + i) * 0.3 * life
    }
    attr.needsUpdate = true
  })
  return (
    <points ref={points} raycast={() => null} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial map={dot()} color="#ffa040" size={0.18} sizeAttenuation transparent opacity={0.9} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </points>
  )
}

/** Things standing in the camp that the tents must keep clear of (see OrcArena below) */
const TOTEMS: [number, number][] = [[-12.5, -4], [12.5, -4], [-5, -15], [5, -15]]
const BANNERS: [number, number][] = [[-14, 6], [14, 6], [-3.2, -18.5], [3.2, -18.5]]
const BONFIRES: [number, number][] = [[-15, -10], [15, -10]]
const GEAR: [number, number, 'rack' | 'crates'][] = [[-9.6, -3.2, 'crates'], [9.8, 3.4, 'rack'], [-11.5, 4.2, 'rack'], [10.6, -9.6, 'crates'], [-1.6, -11.2, 'rack']]

/** War tents scattered around the camp (their look: OrcTent.tsx) */
function Tents() {
  const spots = useMemo(() => {
    const taken = [...TOTEMS, ...BANNERS, ...BONFIRES, ...GEAR]
    const out: TentSpot[] = []
    for (let i = 0; out.length < 12 && i < 1500; i++) {
      const a = rand(i * 3 + 1) * Math.PI * 2
      const r = SLAB + 4.6 + rand(i * 3 + 2) * (PALISADE - SLAB - 7.4)
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      // Keep the view from the player's side open (no tents right in front of the camera)
      if (!free(x, z, 1.5) || (z > 6 && Math.abs(x) < 9)) continue
      if (taken.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 3)) continue
      if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 4.8)) continue
      out.push({ x, z, s: 0.85 + rand(i * 5) * 0.25, turn: (rand(i * 11) - 0.5) * 0.9 })
    }
    return out
  }, [])
  return <OrcTents spots={spots} ground={GROUND} />
}

/** A totem: grim faces carved into a thick trunk, a huge horned skull on top, feathers and rope */
function totemGeometry(): BufferGeometry {
  const s = new Sculpt()
  s.log(v3(0, -0.2, 0), v3(0, 3.3, 0), 0.36, { color: '#6a3f24', sides: 9, end: 0.28 })
  const wood: [string, string][] = [
    ['#4a2a1a', '#9a5a34'],
    ['#5a1c18', '#a83c2a'],
  ]
  // Two carved heads one above the other: brow, nose, glaring eyes, a mouth full of tusks
  ;[0.75, 1.95].forEach((y, i) => {
    s.block([1.02 - i * 0.12, 0.98, 0.95 - i * 0.1], [0, y, 0], wood[i], { grain: 'wood', crooked: 0.04 })
    s.block([1.12 - i * 0.12, 0.2, 0.3], [0, y + 0.28, 0.42 - i * 0.05], wood[i][1], { grain: 'wood', turn: [0.2, 0, 0] })
    s.block([0.2, 0.36, 0.26], [0, y + 0.04, 0.52 - i * 0.05], wood[i][1], { grain: 'wood' })
    s.block([0.66, 0.2, 0.12], [0, y - 0.3, 0.46 - i * 0.05], '#1a0b08', { grain: 'plain', wear: 1 })
    for (const e of [-1, 1]) {
      s.block([0.24, 0.14, 0.1], [e * 0.27, y + 0.1, 0.48 - i * 0.05], '#ffc23a', { grain: 'plain', turn: [0, 0, e * 0.35], wear: 1.2 })
      s.horn(v3(e * 0.24, y - 0.36, 0.5), v3(e * 0.36, y - 0.34, 0.78), v3(e * 0.32, y - 0.02, 0.74), 0.08, { rings: 5, sides: 6 })
      s.block([0.16, 0.34, 0.4], [e * (0.58 - i * 0.06), y + 0.06, 0], wood[i][1], { grain: 'wood', turn: [0, 0, -e * 0.3] })
    }
  })
  s.coil(v3(0, 1.28, 0), v3(0, 1, 0), 0.42, 4, 0.06)
  s.coil(v3(0, 2.55, 0), v3(0, 1, 0), 0.36, 4, 0.05)
  // Cross-bar with hanging feathers
  s.log(v3(-1, 2.85, 0.1), v3(1, 2.95, 0.1), 0.1, { color: '#7a4c2c', sides: 7 })
  for (const x of [-0.85, -0.62, 0.62, 0.85]) {
    s.coil(v3(x, 2.9, 0.1), v3(1, 0, 0), 0.11, 1, 0.035)
    s.block([0.17, 0.62, 0.04], [x, 2.45, 0.14], x % 0.5 > 0.2 ? ['#e8dcc0', '#8a1f1a'] : ['#c9702a', '#4a1512'], { grain: 'plain', turn: [0.1, 0, x * 0.18], bevel: 0.018, wear: 1.1 })
  }
  s.skull([0, 3.6, 0.12], 1.15, { horns: 1.2, turn: [0.15, 0, 0] })
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4
    s.stone(0.24 + rand(i) * 0.12, [Math.cos(a) * 0.62, 0.05, Math.sin(a) * 0.62], ['#33262a', '#8a7670'])
  }
  return s.build()
}

/** Turned towards the board */
const facing = ([x, z]: [number, number]): Spot => ({ at: [x, GROUND, z], turn: [0, Math.atan2(-x, -z), 0] })

/** Red war banners hanging from cross-bars on tall poles, as in the painted sky */
function Banners() {
  const pole = useMemo(() => {
    const s = new Sculpt()
    s.log(v3(0, -0.2, 0), v3(0, 5.5, 0), 0.13, { color: '#6a3f24', sides: 7 })
    s.log(v3(-1.05, 5, 0.12), v3(1.05, 5.06, 0.12), 0.09, { color: '#8a5834', sides: 7 })
    s.coil(v3(-0.1, 5.03, 0.1), v3(1, 0, 0), 0.13, 4, 0.04)
    for (const x of [-0.7, 0.7]) s.coil(v3(x, 5.03, 0.12), v3(1, 0, 0), 0.1, 3, 0.03)
    for (const e of [-1, 1]) s.horn(v3(e * 1, 5.03, 0.12), v3(e * 1.45, 5.02, 0.12), v3(e * 1.45, 5.5, 0.14), 0.1, { rings: 6, sides: 6 })
    // Iron spearhead
    s.add(new ConeGeometry(0.16, 0.6, 4), ['#4a4248', '#b0a4a0'], 'metal', [0, 5.8, 0])
    s.coil(v3(0, 5.42, 0), v3(0, 1, 0), 0.14, 2, 0.04)
    for (let i = 0; i < 5; i++) s.stone(0.2 + rand(i + 9) * 0.1, [Math.cos(i * 1.26) * 0.3, 0.05, Math.sin(i * 1.26) * 0.3], ['#33262a', '#8a7670'])
    return s.build()
  }, [])
  const cloth = useClanCloth()
  const spots = useMemo(() => BANNERS.map(facing), [])
  return (
    <>
      <Scatter geometry={pole} spots={spots} />
      {spots.map((s, i) => (
        <group key={i} position={s.at} rotation={s.turn}>
          <HangingCloth map={cloth} size={[1.55, 3.1]} position={[0, 5, 0.2]} seed={i * 2.1} />
        </group>
      ))}
    </>
  )
}

/** Camp gear: iron-bound crates, barrels, and racks with crude axes, swords and shields */
function Gear() {
  const geometry = useMemo(() => {
    const s = new Sculpt()
    const crate = (x: number, y: number, z: number, size: number, turn: number) =>
      s.within([x, y + size / 2, z], turn, size, () => {
        s.block([0.94, 0.94, 0.94], [0, 0, 0], ['#5a3520', '#96623a'], { grain: 'wood', bevel: 0.04 })
        for (const e of [-1, 1]) {
          for (const f of [-1, 1]) {
            s.block([0.16, 1.02, 0.16], [e * 0.44, 0, f * 0.44], '#6a4128', { grain: 'wood', bevel: 0.03 })
            s.block([1, 0.14, 0.14], [0, e * 0.44, f * 0.46], '#6a4128', { grain: 'wood', bevel: 0.03 })
          }
          s.block([0.12, 1.15, 0.08], [0, 0, e * 0.49], '#7a4c2c', { grain: 'wood', turn: [0, 0, 0.75], bevel: 0.03 })
        }
      })
    const barrel = (x: number, z: number) =>
      s.within([x, 0, z], 0, 1, () => {
        s.branch([v3(0, 0, 0), v3(0, 0.12, 0), v3(0, 0.5, 0), v3(0, 0.88, 0), v3(0, 1, 0)], 0.36, 0.36, ['#5a3520', '#96623a'], 12)
        s.add(new CylinderGeometry(0.34, 0.34, 0.06, 12), '#4a2c1c', 'wood', [0, 0.97, 0])
        for (const y of [0.16, 0.5, 0.84]) s.coil(v3(0, y, 0), v3(0, 1, 0), 0.36, 1, 0.04, ['#5a4e4e', '#5a4e4e'], 12)
      })
    const rack = () => {
      for (const e of [-1, 1]) s.log(v3(e * 0.95, -0.1, 0), v3(e * 0.8, 1.7, 0), 0.1, { color: '#6a3f24', sharp: 0.2, sides: 7 })
      s.log(v3(-1.15, 1.3, 0.06), v3(1.15, 1.32, 0.06), 0.08, { color: '#8a5834', sides: 7 })
      // Two axes and a jagged sword leaning on it
      for (const [x, tilt] of [
        [-0.55, 0.12],
        [0.62, -0.1],
      ])
        s.within([x, 0, 0.42], [-0.22, 0, tilt], 1, () => {
          s.log(v3(0, 0, 0), v3(0, 1.75, 0), 0.05, { color: '#7a4c2c', sides: 6 })
          s.coil(v3(0, 1.3, 0), v3(0, 1, 0), 0.07, 4, 0.025)
          for (const e of [-1, 1]) {
            s.block([0.36, 0.3, 0.07], [e * 0.2, 1.52, 0], ['#4a4248', '#a89c98'], { grain: 'metal', bevel: 0.03 })
            s.block([0.12, 0.62, 0.05], [e * 0.4, 1.52, 0], '#cfc4ba', { grain: 'metal', bevel: 0.022, crooked: 0.03 })
          }
        })
      s.within([0.05, 0, 0.42], [-0.22, 0, 0], 1, () => {
        s.block([0.2, 1.1, 0.05], [0, 0.6, 0], ['#a89c98', '#5a5054'], { grain: 'metal', bevel: 0.022, crooked: 0.03 })
        s.block([0.46, 0.1, 0.12], [0, 1.18, 0], '#7a5a34', { grain: 'metal' })
        s.log(v3(0, 1.2, 0), v3(0, 1.55, 0), 0.05, { color: '#5a2a1c', sides: 6 })
      })
    }
    const shield = (x: number, z: number, turn: number) =>
      s.within([x, 0.52, z], [-0.3, turn, 0], 1, () => {
        s.add(new CylinderGeometry(0.55, 0.55, 0.1, 14), '#7a2620', 'wood', [0, 0, 0], [Math.PI / 2, 0, 0])
        s.add(new TorusGeometry(0.54, 0.07, 6, 14), '#7a6a66', 'metal', [0, 0, 0.02])
        s.add(new SphereGeometry(0.2, 10, 8), ['#4a4248', '#b0a4a0'], 'metal', [0, 0, 0.05])
        s.horn(v3(0, 0, 0.2), v3(0, 0.02, 0.4), v3(0, 0.08, 0.55), 0.08, { rings: 4, sides: 6 })
      })
    for (const [x, z, kind] of GEAR)
      s.within([x, GROUND, z], Math.atan2(-x, -z), 1, () => {
        if (kind === 'rack') {
          rack()
          shield(1.35, 0.4, -0.3)
        } else {
          crate(-0.5, 0, 0, 0.95, 0.2)
          crate(0.62, 0, -0.1, 0.8, -0.3)
          crate(-0.35, 0.92, -0.05, 0.62, 0.6)
          barrel(1.45, 0.35)
          shield(-0.4, 0.85, 0.1)
        }
      })
    return s.build()
  }, [])
  return <Painted geometry={geometry} />
}

/** The see-through edge of the ground (solid near the camp, fading into the painted sky far away) */
function groundFadeTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const g = canvas.getContext('2d')!
  const fade = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  fade.addColorStop(0, '#fff')
  fade.addColorStop(30 / GROUND_RADIUS, '#fff')
  fade.addColorStop(52 / GROUND_RADIUS, '#000')
  fade.addColorStop(1, '#000')
  g.fillStyle = fade
  g.fillRect(0, 0, size, size)
  return canvas
}

export function OrcArena() {
  const ground = usePbr('Ground068', [18, 18])
  const fade = useMemo(groundFadeTexture, [])
  const totem = useMemo(totemGeometry, [])
  const totems = useMemo(() => TOTEMS.map(facing), [])
  return (
    <>
      <color attach="background" args={['#1a0e0a']} />
      <fog attach="fog" args={['#4a2a20', 28, 75]} />

      <ambientLight intensity={0.55} color="#e8dccf" />
      <hemisphereLight args={['#ffd8b0', '#3a2a22', 1.0]} />
      {/* The setting sun: low, red-orange, long shadows */}
      <directionalLight
        position={[10, 9, -18]}
        intensity={2.6}
        color="#ffbf8a"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8 * SQUARE}
        shadow-camera-right={8 * SQUARE}
        shadow-camera-top={8 * SQUARE}
        shadow-camera-bottom={-8 * SQUARE}
      />
      {/* A warm light over the board, so the battle is easy to see */}
      <spotLight position={[0, 15, 3]} angle={0.62} penumbra={0.95} intensity={85} distance={30} decay={1.2} color="#fff2e0" />
      <Environment resolution={256} environmentIntensity={0.5}>
        <Lightformer form="rect" intensity={1.8} color="#ff9a5a" position={[0, 4, -10]} scale={[16, 6, 1]} />
        <Lightformer form="rect" intensity={1} color="#ffcf9a" position={[0, 8, 8]} scale={[10, 4, 1]} />
      </Environment>

      {/* The painted camp at dusk (author, ChatGPT). Its towers are painted close, so the picture goes around
          4 times (everything half as big as with 2) to look far away behind the palisade. */}
      <SkyPanorama url={asset('/arenas/oboz-panorama.jpg')} horizonRow={0.65} copies={4} offset={0.5} horizonDrop={4} brightness={0.95} topColor="#2a1238" bottomColor="#6a3420" />
      <mesh position={[0, GROUND, 0]} rotation-x={-Math.PI / 2} receiveShadow raycast={() => null}>
        <circleGeometry args={[GROUND_RADIUS, 64]} />
        <meshStandardMaterial map={ground.map} normalMap={ground.normalMap} transparent color="#a88a70" roughness={1} envMapIntensity={0.25}>
          <canvasTexture attach="alphaMap" args={[fade]} />
        </meshStandardMaterial>
      </mesh>
      <Palisade />
      <Gates />
      <Tents />
      <Scatter geometry={totem} spots={totems} />
      <Banners />
      <Bonfires />
      <Gear />
    </>
  )
}

/** Corners of the platform, where the fire baskets stand */
const CORNERS = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => [sx * (SLAB + 0.3), sz * (SLAB + 0.3)]))

/**
 * The timber platform under the board: a border of thick planks bound with rope (open where the armies
 * come in), log sides with tusks, horned fire baskets on the corners and plank ramps.
 */
function platformGeometry(): BufferGeometry {
  const s = new Sculpt()
  const edge = SLAB + 0.55
  // Border planks around the squares
  alongRim(0.52, 1.5, (x, z, length, along, i) => {
    const h = 0.26 + rand(i) * 0.04
    s.block(along === 'x' ? [length - 0.03, h, 0.5] : [0.5, h, length - 0.03], [x, 0.11, z], i % 2 ? '#74482a' : '#86552f', { grain: 'wood', bevel: 0.06 })
  })
  // The outer edge: two layers of logs, lashed together, on fat posts
  for (const e of [-1, 1]) {
    for (const [y, r] of [
      [-0.05, 0.19],
      [-0.42, 0.21],
    ]) {
      s.log(v3(-edge - 0.45, y, e * edge), v3(edge + 0.45, y, e * edge), r, { color: '#7a4c2c', sides: 9 })
      s.log(v3(e * edge, y - 0.03, -edge - 0.45), v3(e * edge, y - 0.03, edge + 0.45), r, { color: '#6a4026', sides: 9 })
    }
    for (let x = -edge + 1.6; x < edge; x += 2.2) {
      s.coil(v3(x, -0.05, e * edge), v3(1, 0, 0), 0.2, 3, 0.045)
      // Short tusks leaning outwards (low, so they don't cover the first row)
      s.horn(v3(x + 0.75, -0.12, e * (edge + 0.1)), v3(x + 0.75, -0.05, e * (edge + 0.65)), v3(x + 0.75, 0.42, e * (edge + 0.62)), 0.12, { rings: 6, sides: 6 })
    }
  }
  // Fire baskets: iron bowls held by four claws
  for (const [x, z] of CORNERS)
    s.within([x, 0.05, z], Math.PI / 4, 1, () => {
      s.block([0.5, 0.2, 0.5], [0, 0.05, 0], '#5a4e4e', { grain: 'metal' })
      s.add(new CylinderGeometry(0.42, 0.2, 0.3, 10), ['#1d181c', '#6a5a58'], 'metal', [0, 0.42, 0])
      s.add(new TorusGeometry(0.41, 0.055, 5, 12), '#8a746a', 'metal', [0, 0.57, 0], [Math.PI / 2, 0, 0])
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2
        const [c, n] = [Math.cos(a), Math.sin(a)]
        s.horn(v3(c * 0.2, 0.1, n * 0.2), v3(c * 0.75, 0.4, n * 0.75), v3(c * 0.5, 0.92, n * 0.5), 0.075, { rings: 6, sides: 5, colors: ['#2a2226', '#6a5a58', '#a08c80'] })
      }
    })
  // Ramps: planks laid across two logs, from the ground up to the board
  for (const color of ['w', 'b'] as const) {
    const side = ENTRANCE.side[color]
    const lane = ENTRANCE.laneZ[color]
    const top = v3(side * (ENTRANCE.edge - 0.1), -0.03, lane)
    const foot = v3(side * GATES.rampFoot, GROUND - 0.03, lane)
    const run = foot.clone().sub(top)
    const n = Math.round(run.length() / 0.34)
    const tilt = Math.atan2(run.y, Math.abs(run.x)) * side
    for (let i = 0; i < n; i++) {
      const p = top.clone().addScaledVector(run, (i + 0.5) / n)
      s.block([0.33, 0.1, 1.9 + rand(i) * 0.14], [p.x, p.y, p.z], i % 2 ? '#7a4c2c' : '#8f5c36', { grain: 'wood', turn: [0, 0, tilt], bevel: 0.025 })
    }
    for (const e of [-1, 1]) s.log(top.clone().add(v3(0, -0.12, e * 0.85)), foot.clone().add(v3(side * 0.2, -0.05, e * 0.85)), 0.12, { color: '#5a3520', sides: 7 })
  }
  return s.build()
}

/** A trodden path: earth strokes fading out towards ragged edges */
function pathTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 512
  const g = canvas.getContext('2d')!
  for (let i = 0; i < 420; i++) {
    // Many strokes in the middle, few at the edges
    const x = 64 + (rand(i) + rand(i + 0.4) + rand(i + 0.7) - 1.5) * 62
    const y = rand(i + 0.2) * 512
    g.fillStyle = ['rgba(112,72,46,0.5)', 'rgba(82,50,32,0.5)', 'rgba(142,96,62,0.34)'][i % 3]
    g.beginPath()
    g.ellipse(x, y, 5 + rand(i + 0.5) * 12, 9 + rand(i + 0.9) * 24, 0, 0, Math.PI * 2)
    g.fill()
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** The raised platform under the board, its fires, and trodden paths from the gates */
export function OrcPlatform() {
  const geometry = useMemo(platformGeometry, [])
  const path = useMemo(pathTexture, [])
  return (
    <>
      {/* The solid middle, hidden between the logs and under the squares */}
      <mesh position={[0, -0.3, 0]} receiveShadow raycast={() => null}>
        <boxGeometry args={[2 * SLAB + 1, 0.6, 2 * SLAB + 1]} />
        <meshStandardMaterial color="#3a2417" roughness={1} />
      </mesh>
      <Painted geometry={geometry} />
      {CORNERS.map(([x, z]) => (
        <Fire key={`${x}${z}`} position={[x, 0.5, z]} size={1} light={14} />
      ))}
      {(['w', 'b'] as const).map((color) => {
        const from = GATES.z - 1
        const to = ENTRANCE.laneZ[color] + 1.4
        return (
          <mesh key={color} position={[GATES.x[color], GROUND + 0.015, (from + to) / 2]} rotation-x={-Math.PI / 2} receiveShadow raycast={() => null}>
            <planeGeometry args={[3, to - from]} />
            <meshStandardMaterial map={path} transparent depthWrite={false} roughness={1} />
          </mesh>
        )
      })}
    </>
  )
}
