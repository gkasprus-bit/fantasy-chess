import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox, useTexture } from '@react-three/drei'
import {
  AdditiveBlending,
  BufferAttribute,
  CatmullRomCurve3,
  DoubleSide,
  Group,
  InstancedMesh,
  TubeGeometry,
  Object3D,
  BackSide,
  CanvasTexture,
  RepeatWrapping,
  Matrix4,
  SRGBColorSpace,
  PointLight,
  Points,
  Quaternion,
  Vector3,
} from 'three'
import { SQUARE } from '../../game/coords'
import { TIME_SCALE } from '../../game/time'
import { ENTRANCE } from '../../game/choreography'
import { usePbr } from './pbr'
import { makeRock } from './rock'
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
      <torusGeometry args={[0.26, 0.085, 10, 16]} />
      <meshStandardMaterial normalMap={rust.normalMap} roughnessMap={rust.roughnessMap} color="#7a5642" metalness={0.55} />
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

/**
 * Many copies of one small shape (rivets, rings), drawn in one go instead of one by one.
 * `spots` are positions; `rotation` is the same for all copies.
 */
function Copies({ spots, rotation = [0, 0, 0], children }: { spots: [number, number, number][]; rotation?: [number, number, number]; children: ReactNode }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = mesh.current
    if (!m) return
    const o = new Object3D()
    spots.forEach((p, i) => {
      o.position.set(...p)
      o.rotation.set(...rotation)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  }, [spots, rotation])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, spots.length]} raycast={() => null}>
      {children}
    </instancedMesh>
  )
}

/**
 * The raised stone border around the carved board, with an opening on each side where a
 * bridge comes in (so the marching pieces don't walk through it).
 */
function CarvedRim() {
  const maps = usePbr('Rock030', [2, 0.3])
  const width = 0.55
  const inner = HALF + 0.03
  const mid = inner + width / 2
  const gap = 1.9
  const parts = useMemo(() => {
    const out: { x: number; z: number; w: number; d: number }[] = []
    // Front and back: whole bars (corners included)
    for (const sz of [-1, 1]) out.push({ x: 0, z: sz * mid, w: 2 * (inner + width), d: width })
    // Left and right: split around the bridge opening
    for (const color of ['w', 'b'] as const) {
      const sx = ENTRANCE.side[color]
      const lane = ENTRANCE.laneZ[color]
      const pieces: [number, number][] = [
        [-inner, lane - gap / 2],
        [lane + gap / 2, inner],
      ]
      for (const [from, to] of pieces) if (to - from > 0.05) out.push({ x: sx * mid, z: (from + to) / 2, w: width, d: to - from })
    }
    return out
  }, [inner, mid])
  return (
    <>
      {parts.map((p, i) => (
        <RoundedBox key={i} args={[p.w, 0.26, p.d]} radius={0.06} smoothness={2} position={[p.x, 0.12, p.z]} castShadow receiveShadow>
          <meshStandardMaterial {...maps} color="#8c7d70" roughness={1} />
        </RoundedBox>
      ))}
    </>
  )
}

/** Iron anchors set into the rock's corners, where the chains hold it (with rivets and a ring on top). */
function CornerBlocks({ corners }: { corners: { x: number; z: number }[] }) {
  const iron = usePbr('Metal064', [1, 1])
  const rivets = useMemo(
    () => corners.flatMap(({ x, z }) => [-1, 1].flatMap((a) => [-1, 1].map((b) => [x + a * 0.3, 0.33, z + b * 0.3] as [number, number, number]))),
    [corners],
  )
  const rings = useMemo(() => corners.map(({ x, z }) => [x, 0.42, z] as [number, number, number]), [corners])
  return (
    <>
      {corners.map(({ x, z }, i) => (
        <mesh key={i} position={[x, 0.18, z]} castShadow receiveShadow>
          <boxGeometry args={[0.85, 0.3, 0.85]} />
          <meshStandardMaterial normalMap={iron.normalMap} roughnessMap={iron.roughnessMap} color="#76594a" metalness={0.65} />
        </mesh>
      ))}
      <Copies spots={rivets}>
        <sphereGeometry args={[0.09, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#5e463a" metalness={0.85} roughness={0.4} />
      </Copies>
      <Copies spots={rings} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.3, 0.1, 10, 18]} />
        <meshStandardMaterial color="#6e5446" metalness={0.8} roughness={0.5} />
      </Copies>
    </>
  )
}

/** The painted picture of the cavern seen from the side (made with ChatGPT), in public/arenas/. */
const BACKDROP_URL = '/arenas/kopalnia-panorama.jpg'
const BACKDROP_RADIUS = 34

/**
 * The picture's left and right edges show different things, so where they meet there would be
 * a hard line. This blends the right edge into a mirrored copy of the left edge, so the two
 * edges continue smoothly into each other.
 */
function blendSeam(image: HTMLImageElement): HTMLCanvasElement {
  const w = image.width
  const h = image.height
  const band = Math.round(w * 0.1)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const g = canvas.getContext('2d')!
  g.drawImage(image, 0, 0)
  const strip = document.createElement('canvas')
  strip.width = band
  strip.height = h
  const sg = strip.getContext('2d')!
  sg.translate(band, 0)
  sg.scale(-1, 1)
  sg.drawImage(image, 0, 0, band, h, 0, 0, band, h)
  sg.setTransform(1, 0, 0, 1, 0, 0)
  const fade = sg.createLinearGradient(0, 0, band, 0)
  fade.addColorStop(0, 'rgba(0,0,0,0)')
  fade.addColorStop(1, 'rgba(0,0,0,1)')
  sg.globalCompositeOperation = 'destination-in'
  sg.fillStyle = fade
  sg.fillRect(0, 0, band, h)
  g.drawImage(strip, w - band, 0)
  return canvas
}

/**
 * The far cavern: the painted picture wrapped all the way around the scene, like wallpaper
 * on a huge cylinder, so there is something to see whichever way the camera turns.
 * The middle of the picture is in front of the player; its edges meet behind.
 */
function Backdrop() {
  const picture = useTexture(BACKDROP_URL)
  const texture = useMemo(() => {
    const t = new CanvasTexture(blendSeam(picture.image as HTMLImageElement))
    t.colorSpace = SRGBColorSpace
    t.wrapS = RepeatWrapping
    // Seen from inside the cylinder the picture would be flipped; -1 turns it the right way round.
    t.repeat.set(-1, 1)
    t.needsUpdate = true
    return t
  }, [picture])
  // Keep the picture's 2:1 shape: circumference = 2 x height.
  const height = Math.PI * BACKDROP_RADIUS
  return (
    <mesh position={[0, -12, 0]} raycast={() => null}>
      <cylinderGeometry args={[BACKDROP_RADIUS, BACKDROP_RADIUS, height, 96, 1, true]} />
      <meshBasicMaterial map={texture} side={BackSide} fog={false} toneMapped={false} color={[0.85, 0.85, 0.85]} />
    </mesh>
  )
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
 * A wooden rope bridge from the board's edge out into the cavern (the armies march in over it).
 * `side` is -1 for the left (White) bridge, 1 for the right (Black) one; `z` is where along the edge it starts.
 */
function Bridge({ side, z }: { side: number; z: number }) {
  const wood = usePbr('Wood098', [0.3, 1])
  const plankStep = 0.36
  const planks = useMemo(() => {
    const out: [number, number, number][] = []
    for (let d = plankStep / 2; d < BRIDGE_LENGTH; d += plankStep) out.push([side * (SLAB + d), 0.06, z])
    return out
  }, [side, z])
  const postStep = 2
  const posts = useMemo(() => {
    const out: [number, number, number][] = []
    for (let d = 0.2; d <= BRIDGE_LENGTH; d += postStep) for (const e of [-1, 1]) out.push([side * (SLAB + d), 0.42, z + e * (BRIDGE_WIDTH / 2 + 0.05)])
    return out
  }, [side, z])
  // Rope handrails: hanging a little between the posts.
  const ropes = useMemo(
    () =>
      [-1, 1].map((e) => {
        const points: Vector3[] = []
        for (let d = 0.2; d <= BRIDGE_LENGTH; d += 0.25) {
          const between = ((d - 0.2) % postStep) / postStep
          points.push(new Vector3(side * (SLAB + d), 0.78 - Math.sin(Math.PI * between) * 0.12, z + e * (BRIDGE_WIDTH / 2 + 0.05)))
        }
        return new TubeGeometry(new CatmullRomCurve3(points), points.length * 2, 0.025, 5)
      }),
    [side, z],
  )
  const middle = side * (SLAB + BRIDGE_LENGTH / 2)
  return (
    <group>
      <Copies spots={planks}>
        <boxGeometry args={[plankStep - 0.05, 0.08, BRIDGE_WIDTH]} />
        <meshStandardMaterial {...wood} color="#9a6a45" />
      </Copies>
      {/* Two long beams carrying the planks */}
      {[-1, 1].map((e) => (
        <mesh key={e} position={[middle, -0.06, z + e * (BRIDGE_WIDTH / 2 - 0.15)]}>
          <boxGeometry args={[BRIDGE_LENGTH, 0.16, 0.18]} />
          <meshStandardMaterial {...wood} color="#5e3f28" />
        </mesh>
      ))}
      <Copies spots={posts}>
        <boxGeometry args={[0.1, 0.8, 0.1]} />
        <meshStandardMaterial {...wood} color="#6e4a30" />
      </Copies>
      {ropes.map((geometry, i) => (
        <mesh key={i} geometry={geometry}>
          <meshStandardMaterial color="#8a6a44" roughness={1} />
        </mesh>
      ))}
      {/* A small glowing lantern on each post next to the board */}
      {[-1, 1].map((e) => (
        <mesh key={e} position={[side * (SLAB + 0.2), 0.95, z + e * (BRIDGE_WIDTH / 2 + 0.05)]}>
          <boxGeometry args={[0.16, 0.2, 0.16]} />
          <meshStandardMaterial color="#ffb45a" emissive="#ff9a35" emissiveIntensity={3} toneMapped={false} />
        </mesh>
      ))}
    </group>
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

  return (
    <>
      {/* The floating chunk of rock; its flat top is just under the squares */}
      <mesh geometry={rock} position={[0, 0.02, 0]} receiveShadow castShadow>
        {/* Fully matt rock, drawn from both sides (some faces of the generated shape face inwards) */}
        <meshStandardMaterial map={rockMaps.map} normalMap={rockMaps.normalMap} color="#9a8877" flatShading roughness={1} metalness={0} envMapIntensity={0.5} side={DoubleSide} />
      </mesh>
      <CarvedRim />
      <CornerBlocks corners={chains} />
      {chains.map((c, i) => (
        <Chain key={i} from={[c.x, 0.42, c.z]} to={c.to} />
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
      ].map((r) => ({ ...r, geometry: makeRock(r.seed, r.half, r.depth, 20) })),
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
        <mesh key={i} geometry={r.geometry} position={r.pos as [number, number, number]}>
          <meshStandardMaterial map={maps.map} normalMap={maps.normalMap} color="#8f8174" flatShading roughness={1} envMapIntensity={0.3} side={DoubleSide} />
        </mesh>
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
      <Backdrop />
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
