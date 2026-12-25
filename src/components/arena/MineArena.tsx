import { asset } from '../../assetUrl'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import {
  AdditiveBlending,
  BufferAttribute,
  ConeGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  PointLight,
  Points,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import { SQUARE } from '../../game/coords'
import { TIME_SCALE } from '../../game/time'
import { ENTRANCE } from '../../game/choreography'
import { Backdrop } from './Backdrop'
import { usePbr } from './pbr'
import { makeRock } from './rock'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Glowing, Painted } from './painted'
import { alongRim, rand, Sculpt, v3 } from './sculpt'
import { dot } from '../Effects'

/**
 * Arena of the dwarves: a stone board hanging on iron chains over the abyss of a mine shaft.
 * Around it: the rock walls of the shaft with wooden walkways and lanterns at different
 * depths, a forge glow far below, embers rising from the depths.
 */

const HALF = 4 * SQUARE
/** Half-width of the stone slab (board + frame) */
const SLAB = HALF + 0.6
/** Radius of the mine shaft */
const SHAFT = 17

/** A chain made of alternating iron links, from `from` to `to`. */
function Chain({ from, to }: { from: [number, number, number]; to: [number, number, number] }) {
  const mesh = useRef<InstancedMesh>(null)
  const rust = usePbr('Rust009', [1, 1])
  const linkLength = 0.62
  const a = useMemo(() => new Vector3(...from), [from])
  const b = useMemo(() => new Vector3(...to), [to])
  const count = Math.ceil(a.distanceTo(b) / linkLength)

  useLayoutEffect(() => {
    const m = mesh.current
    if (!m) return
    const dir = b.clone().sub(a).normalize()
    // A torus lies in its XY plane; turn its Y axis along the chain.
    const along = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir)
    const twist = new Quaternion().setFromAxisAngle(dir, Math.PI / 2)
    const matrix = new Matrix4()
    for (let i = 0; i < count; i++) {
      const p = a.clone().lerp(b, (i + 0.5) / count)
      const q = i % 2 === 0 ? along : twist.clone().multiply(along)
      matrix.compose(p, q, new Vector3(1, 1.45, 1))
      m.setMatrixAt(i, matrix)
    }
    m.instanceMatrix.needsUpdate = true
  }, [a, b, count])

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} castShadow>
      <torusGeometry args={[0.28, 0.105, 6, 12]} />
      <meshStandardMaterial normalMap={rust.normalMap} roughnessMap={rust.roughnessMap} color="#94705a" metalness={0.5} />
    </instancedMesh>
  )
}

/** Just the flickering warm light of a lantern (the lantern itself is in the backdrop picture). */
function LanternLight({ position, seed }: { position: [number, number, number]; seed: number }) {
  const lamp = useRef<PointLight>(null)
  useFrame(({ clock }) => {
    if (!lamp.current) return
    const t = clock.elapsedTime * TIME_SCALE
    lamp.current.intensity = 18 * (0.82 + 0.1 * Math.sin(t * 9 + seed) + 0.08 * Math.sin(t * 23 + seed * 3))
  })
  return <pointLight ref={lamp} position={position} color="#ff9a45" distance={16} decay={1.6} intensity={18} />
}

/** Floating particles: slow dust near the board, or glowing embers rising from the depths. */
function Particles({ kind }: { kind: 'dust' | 'embers' }) {
  const points = useRef<Points>(null)
  const embers = kind === 'embers'
  const count = embers ? 160 : 200
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(Math.random()) * (embers ? SHAFT - 2 : 12)
      const a = Math.random() * Math.PI * 2
      arr[i * 3] = Math.sin(a) * r
      arr[i * 3 + 1] = embers ? -40 + Math.random() * 50 : Math.random() * 6
      arr[i * 3 + 2] = Math.cos(a) * r
    }
    return arr
  }, [count, embers])
  useFrame(({ clock }, delta) => {
    const p = points.current
    if (!p) return
    const attr = p.geometry.getAttribute('position') as BufferAttribute
    const arr = attr.array as Float32Array
    const t = clock.elapsedTime * TIME_SCALE
    const d = delta * TIME_SCALE
    for (let i = 0; i < count; i++) {
      arr[i * 3] += Math.sin(t * 0.4 + i) * (embers ? 0.25 : 0.04) * d
      arr[i * 3 + 1] += (embers ? 1.2 + (i % 7) * 0.25 : 0.05 + (i % 5) * 0.01) * d
      const top = embers ? 12 : 6
      if (arr[i * 3 + 1] > top) arr[i * 3 + 1] = embers ? -40 : 0
    }
    attr.needsUpdate = true
  })
  return (
    <points ref={points} raycast={() => null} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={dot()}
        color={embers ? '#ff8a30' : '#ffcf8a'}
        size={embers ? 0.16 : 0.09}
        sizeAttenuation
        transparent
        opacity={embers ? 0.9 : 0.5}
        depthWrite={false}
        blending={AdditiveBlending}
        toneMapped={!embers}
      />
    </points>
  )
}

const GOLD: [string, string] = ['#7a4a1c', '#e8b04a']
const IRON: [string, string] = ['#3a322f', '#9a8576']
const GRANITE: [string, string] = ['#54483f', '#a08e7c']

/** A cluster of pointed crystals growing around `dir` */
function crystals(glow: Sculpt, at: Vector3, dir: Vector3, size: number, colors: [string, string], seed: number) {
  for (let i = 0; i < 6; i++) {
    const d = dir.clone().add(v3((rand(seed + i) - 0.5) * 1.3, (rand(seed + i + 0.3) - 0.5) * 0.9, (rand(seed + i + 0.6) - 0.5) * 1.3))
    const k = i === 0 ? 1 : 0.4 + rand(seed + i + 0.8) * 0.45
    glow.crystal(at, i === 0 ? dir : d, size * k * 1.15, size * k * 0.19, colors)
  }
}
const TEAL: [string, string] = ['#0a4a5c', '#3fd4d0']
const AMETHYST: [string, string] = ['#30106a', '#a562f0']

/**
 * The dwarves' stonework on the hanging rock: a border of cut blocks with golden inlays (open where the
 * bridges come in), forged anchors holding the chains, lantern pillars at the bridges, and crystals.
 */
function stoneworkGeometries(corners: { x: number; z: number }[]) {
  const s = new Sculpt()
  const glow = new Sculpt()
  alongRim(0.55, 1.3, (x, z, length, along, i) => {
    const flat = along === 'x'
    s.block(flat ? [length - 0.03, 0.27, 0.54] : [0.54, 0.27, length - 0.03], [x, 0.11, z], i % 2 ? '#8a7a6a' : '#786a5e', { bevel: 0.06, crooked: 0.01 })
    // A golden diamond on every other block, a golden bar on the rest
    if (i % 2) s.block([0.24, 0.05, 0.24], [x, 0.245, z], GOLD, { grain: 'metal', turn: [0, Math.PI / 4, 0], bevel: 0.02, crooked: 0 })
    else s.block(flat ? [length * 0.55, 0.05, 0.1] : [0.1, 0.05, length * 0.55], [x, 0.245, z], GOLD, { grain: 'metal', bevel: 0.02, crooked: 0 })
  })
  // Chain anchors: a granite foot, an iron plate with golden corners and fat rivets, a thick ring
  for (const { x, z } of corners)
    s.within([x, 0, z], 0, 1, () => {
      s.block([1.12, 0.34, 1.12], [0, 0.14, 0], GRANITE, { bevel: 0.08 })
      s.block([0.86, 0.2, 0.86], [0, 0.36, 0], IRON, { grain: 'metal', bevel: 0.06, crooked: 0.01 })
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          s.block([0.28, 0.24, 0.28], [a * 0.36, 0.37, b * 0.36], GOLD, { grain: 'metal', bevel: 0.05, crooked: 0.01 })
          s.add(new SphereGeometry(0.085, 7, 5), '#ffd98a', 'plain', [a * 0.36, 0.49, b * 0.36])
        }
      s.add(new TorusGeometry(0.28, 0.1, 7, 14), IRON, 'metal', [0, 0.52, 0], [Math.PI / 2, 0, 0])
    })
  // Lantern pillars on both sides of each bridge: stepped stone, golden bands, a glowing lamp under a little roof
  for (const color of ['w', 'b'] as const)
    for (const e of [-1, 1])
      s.within([ENTRANCE.side[color] * (SLAB + 0.4), 0, ENTRANCE.laneZ[color] + e * (BRIDGE_WIDTH / 2 + 0.22)], 0, 1, () => {
        s.block([0.52, 0.26, 0.52], [0, 0.1, 0], GRANITE, { bevel: 0.05 })
        s.block([0.34, 0.7, 0.34], [0, 0.55, 0], GRANITE, { bevel: 0.05 })
        s.block([0.42, 0.1, 0.42], [0, 0.42, 0], GOLD, { grain: 'metal', bevel: 0.03, crooked: 0 })
        s.block([0.48, 0.12, 0.48], [0, 0.95, 0], GOLD, { grain: 'metal', bevel: 0.03, crooked: 0 })
        for (const a of [-1, 1]) for (const b of [-1, 1]) s.bar(v3(a * 0.16, 1, b * 0.16), v3(a * 0.16, 1.32, b * 0.16), 0.03, 0.03, '#9a8576', 5, 'metal')
        s.block([0.5, 0.1, 0.5], [0, 1.36, 0], IRON, { grain: 'metal', bevel: 0.03, crooked: 0 })
        s.add(new ConeGeometry(0.3, 0.26, 4), GOLD, 'metal', [0, 1.53, 0], [0, Math.PI / 4, 0])
        glow.within([ENTRANCE.side[color] * (SLAB + 0.4), 0, ENTRANCE.laneZ[color] + e * (BRIDGE_WIDTH / 2 + 0.22)], 0, 1, () => glow.block([0.24, 0.3, 0.24], [0, 1.16, 0], ['#ff8a24', '#ffd884'], { grain: 'plain', wear: 1, bevel: 0.05 }))
      })
  // Crystals growing out of the rock's sides
  const out = SLAB + 0.12
  ;[
    [-4.2, 1],
    [-0.6, 1],
    [3.6, 1],
    [-2.4, -1],
    [2.8, -1],
  ].forEach(([x, e], i) => crystals(glow, v3(x, -0.3, e * out), v3(0.15, 0.75, e * 0.8), 0.7 + rand(i) * 0.3, i % 2 ? AMETHYST : TEAL, i * 10))
  ;[
    [0.5, 1],
    [3.2, -1],
    [-3.6, -1],
  ].forEach(([z, e], i) => crystals(glow, v3(e * out, -0.3, z), v3(e * 0.8, 0.75, 0.15), 0.7 + rand(i + 9) * 0.3, i % 2 ? TEAL : AMETHYST, i * 10 + 70))
  return { stone: s.build(), glow: glow.build() }
}

/** The depth under the board: a glow far below and layers of glowing mist, so the abyss looks deep. */
function Abyss() {
  return (
    <>
      {/* Soft glow far below (a blurred dot, so it has no hard edge) */}
      <sprite position={[0, -60, 0]} scale={[SHAFT * 3, SHAFT * 3, 1]} raycast={() => null}>
        <spriteMaterial map={dot()} color={[0.06, 0.4, 0.46]} blending={AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} />
      </sprite>
      {[
        { y: -8, size: 22, color: [0.02, 0.09, 0.1] },
        { y: -20, size: 30, color: [0.03, 0.13, 0.15] },
        { y: -38, size: 42, color: [0.04, 0.2, 0.22] },
      ].map((h) => (
        <sprite key={h.y} position={[0, h.y, 0]} scale={[h.size, h.size, 1]} raycast={() => null}>
          <spriteMaterial map={dot()} color={h.color as [number, number, number]} blending={AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} />
        </sprite>
      ))}
    </>
  )
}

/** Length of each bridge, from the board's edge out into the cavern */
const BRIDGE_LENGTH = 24
const BRIDGE_WIDTH = 1.7

/**
 * A bridge of floating stone slabs from the rock's edge out into the cavern (the armies march in
 * over it). Each slab is a small chunk of rock with a flat top, like the board's rock; all slabs of
 * a bridge are glued into one shape so they cost a single draw.
 * `side` is -1 for the left (White) bridge, 1 for the right (Black) one; `z` is where along the edge it starts.
 */
function Bridge({ side, z }: { side: number; z: number }) {
  const maps = usePbr('Rock030', [1, 1])
  const slabs = useMemo(() => {
    const step = 1.85
    const parts = []
    const m = new Matrix4()
    const r = new Matrix4()
    for (let i = 0, d = 0.9; d < BRIDGE_LENGTH; i++, d += step) {
      const seed = 101 + i * 7 + (side > 0 ? 50 : 0)
      const wobble = Math.sin(seed * 12.9898) * 0.08
      const rock = makeRock(seed, BRIDGE_WIDTH / 2, 1.1 + Math.abs(Math.sin(seed * 3.1)) * 0.9, 16)
      m.makeTranslation(side * (SLAB + d), 0.08, z).multiply(r.makeRotationY(wobble))
      rock.applyMatrix4(m)
      parts.push(rock)
    }
    const merged = mergeGeometries(parts)!
    parts.forEach((g) => g.dispose())
    return merged
  }, [side, z])
  return (
    <mesh geometry={slabs} receiveShadow>
      <meshStandardMaterial map={maps.map} normalMap={maps.normalMap} color="#9a8877" flatShading roughness={1} envMapIntensity={0.5} side={DoubleSide} />
    </mesh>
  )
}

/**
 * The hanging part of the arena: the thick platform under the board, its iron frame,
 * corner blocks and the four chains. Scene.tsx puts it (with the board and pieces) into a
 * slowly swaying group, so the whole thing visibly hangs.
 */
export function MinePlatform() {
  const rockMaps = usePbr('Rock030', [1, 1])
  const rock = useMemo(() => makeRock(3, SLAB + 0.45, 7.5, 64), [])

  // Chains run from the corners of the rock up and outwards into the darkness.
  const corner = SLAB - 0.3
  const chains = useMemo(
    () =>
      [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ].map(([sx, sz]) => ({
        x: sx * corner,
        z: sz * corner,
        to: [sx * (SLAB + 4.5), 26, sz * (SLAB + 4.5)] as [number, number, number],
      })),
    [corner],
  )
  const work = useMemo(() => stoneworkGeometries(chains), [chains])

  return (
    <>
      {/* The floating chunk of rock; its flat top is just under the squares */}
      <mesh geometry={rock} position={[0, 0.02, 0]} receiveShadow castShadow>
        {/* Fully matt rock, drawn from both sides (some faces of the generated shape face inwards) */}
        <meshStandardMaterial map={rockMaps.map} normalMap={rockMaps.normalMap} color="#9a8877" flatShading roughness={1} metalness={0} envMapIntensity={0.5} side={DoubleSide} />
      </mesh>
      <Painted geometry={work.stone} />
      <Glowing geometry={work.glow} strength={1} />
      {chains.map((c, i) => (
        <Chain key={i} from={[c.x, 0.5, c.z]} to={c.to} />
      ))}
      {/* The bridges the armies march in over: White's on the left, Black's on the right */}
      <Bridge side={ENTRANCE.side.w} z={ENTRANCE.laneZ.w} />
      <Bridge side={ENTRANCE.side.b} z={ENTRANCE.laneZ.b} />
    </>
  )
}

/** Small chunks of rock floating near the board, slowly bobbing up and down. */
function FloatingRocks() {
  const maps = usePbr('Rock030', [1, 1])
  const rocks = useMemo(
    () =>
      [
        { seed: 11, half: 0.9, depth: 1.4, pos: [-10.5, -1.5, -4] },
        { seed: 23, half: 0.6, depth: 1.0, pos: [11, -0.6, -6.5] },
        { seed: 37, half: 1.2, depth: 1.9, pos: [9.5, -3.5, 5.5] },
        { seed: 41, half: 0.5, depth: 0.8, pos: [-8.5, 0.8, 7.5] },
      ].map((r, i) => {
        // Each rock carries a cluster of crystals
        const glow = new Sculpt()
        crystals(glow, v3(r.half * 0.2, -0.05, 0), v3(0.15, 1, 0.1), r.half * 1.1, i % 2 ? AMETHYST : TEAL, r.seed)
        crystals(glow, v3(-r.half * 0.75, -0.2, r.half * 0.3), v3(-1, 0.5, 0.4), r.half * 0.7, i % 2 ? AMETHYST : TEAL, r.seed + 7)
        return { ...r, geometry: makeRock(r.seed, r.half, r.depth, 20), crystals: glow.build() }
      }),
    [],
  )
  const group = useRef<Group>(null)
  useFrame(({ clock }) => {
    const g = group.current
    if (!g) return
    const t = clock.elapsedTime * TIME_SCALE
    g.children.forEach((c, i) => {
      c.position.y = rocks[i].pos[1] + Math.sin(t * 0.5 + i * 1.7) * 0.25
      c.rotation.y = t * 0.05 * (i % 2 ? 1 : -1)
    })
  })
  return (
    <group ref={group}>
      {rocks.map((r, i) => (
        <group key={i} position={r.pos as [number, number, number]}>
          <mesh geometry={r.geometry}>
            <meshStandardMaterial map={maps.map} normalMap={maps.normalMap} color="#8f8174" flatShading roughness={1} envMapIntensity={0.3} side={DoubleSide} />
          </mesh>
          <Glowing geometry={r.crystals} strength={1} />
        </group>
      ))}
    </group>
  )
}

/** Everything around the hanging board: lights, the painted cavern, the abyss, floating dust and embers. */
export function MineArena() {
  return (
    <>
      {/* Cool turquoise depths, warm lanterns: the two colours of the concept art */}
      <color attach="background" args={['#03191d']} />
      <fog attach="fog" args={['#07333a', 30, 75]} />

      <ambientLight intensity={0.5} color="#cfe8ff" />
      <hemisphereLight args={['#ffd9a8', '#1a6670', 0.8]} />
      <directionalLight
        position={[4, 14, 7]}
        intensity={2.8}
        color="#ffd7a0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7 * SQUARE}
        shadow-camera-right={7 * SQUARE}
        shadow-camera-top={7 * SQUARE}
        shadow-camera-bottom={-7 * SQUARE}
      />
      {/* Cool light rising from the depths, lighting the platform from below */}
      <pointLight position={[0, -9, 0]} color="#2fd0d8" intensity={26} distance={30} decay={1.4} />
      <Environment resolution={256} environmentIntensity={0.5}>
        <Lightformer form="rect" intensity={2.5} color="#ffc27a" position={[0, 6, 6]} scale={[12, 4, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#2fc8d0" position={[0, -6, 0]} rotation-x={-Math.PI / 2} scale={[14, 14, 1]} />
        <Lightformer form="rect" intensity={1.0} color="#a07bff" position={[8, 3, -4]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} />
      </Environment>

      {/* The far cavern (painted picture) all around */}
      <Backdrop url={asset('/arenas/kopalnia-panorama.jpg')} radius={34} y={-12} brightness={0.85} />
      <Abyss />
      <FloatingRocks />

      {/* Lights of the lanterns and crystals in the picture, so they also light the board */}
      <LanternLight position={[-9, 2, -6]} seed={1} />
      <LanternLight position={[9, 1, -7]} seed={2} />
      <LanternLight position={[-10, 0, 6]} seed={3} />
      <pointLight position={[-10, 1, -2]} color="#a66bff" intensity={10} distance={14} decay={1.8} />
      <pointLight position={[10, 0, 2]} color="#4fe8e0" intensity={10} distance={14} decay={1.8} />

      <Particles kind="dust" />
      <Particles kind="embers" />
    </>
  )
}
