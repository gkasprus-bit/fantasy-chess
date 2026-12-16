import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox } from '@react-three/drei'
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  CanvasTexture,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  InstancedMesh,
  Matrix4,
  Object3D,
  PointLight,
  Points,
  RingGeometry,
  SRGBColorSpace,
  Shape,
  SphereGeometry,
  type BufferGeometry,
  type Texture,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SQUARE } from '../../game/coords'
import { TIME_SCALE } from '../../game/time'
import { CRYPTS, ENTRANCE } from '../../game/choreography'
import { Backdrop } from './Backdrop'
import { asset } from '../../assetUrl'
import { usePbr } from './pbr'
import { dot } from '../Effects'
import { CarvedRim } from './MineArena'

/**
 * Arena of the undead: an old graveyard at night. The carved board stands on a stone altar
 * in the middle; around it crooked gravestones, dead trees, a crypt, an iron fence, fog,
 * green ghost lights and a big moon. Everything here is built in code (no pictures needed).
 */

const HALF = 4 * SQUARE
/** Half-width of the board with its stone border (same as in the mine) */
const SLAB = HALF + 0.6
/** Height of the ground (the altar raises the board above it) */
const GROUND = -0.62

/** Only the colour and bumps of a texture set: without its roughness map stone and earth look matt, not wet. */
const matte = (m: { map: Texture; normalMap: Texture }) => ({ map: m.map, normalMap: m.normalMap, envMapIntensity: 0.3 })

/** Repeatable "random" number 0..1 */
const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** Night sky: a big dome going from deep blue overhead to a sickly green glow at the horizon, with stars. */
function Sky() {
  const geometry = useMemo(() => {
    const g = new SphereGeometry(90, 32, 16)
    const pos = g.getAttribute('position') as BufferAttribute
    const colors = new Float32Array(pos.count * 3)
    const top = new Color('#060a1c')
    const horizon = new Color('#16362e')
    const c = new Color()
    for (let i = 0; i < pos.count; i++) {
      const t = Math.min(Math.max(pos.getY(i) / 90, 0), 1)
      c.copy(horizon).lerp(top, Math.pow(t, 0.6))
      colors.set([c.r, c.g, c.b], i * 3)
    }
    g.setAttribute('color', new BufferAttribute(colors, 3))
    return g
  }, [])
  // The painted panorama (moon, clouds, far ruins) covers the view all around; this dark dome
  // only fills the opening above it, if the camera ever looks that high.
  return (
    <mesh geometry={geometry} raycast={() => null}>
      <meshBasicMaterial vertexColors side={BackSide} fog={false} toneMapped={false} />
    </mesh>
  )
}

/** The shape of a gravestone: a slab with a rounded top. */
function tombstoneGeometry(): BufferGeometry {
  const s = new Shape()
  const w = 0.36
  s.moveTo(-w, 0)
  s.lineTo(-w, 0.6)
  s.absarc(0, 0.6, w, Math.PI, 0, true)
  s.lineTo(w, 0)
  s.lineTo(-w, 0)
  const g = new ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 1, curveSegments: 10 })
  g.translate(0, 0, -0.07)
  return g
}

/** A stone cross. */
function crossGeometry(): BufferGeometry {
  const post = new BoxGeometry(0.16, 1.15, 0.14)
  post.translate(0, 0.575, 0)
  const arm = new BoxGeometry(0.6, 0.15, 0.14)
  arm.translate(0, 0.82, 0)
  return mergeGeometries([post, arm])!
}

/** Is a spot free for a grave (not on the altar, the paths or too close to the board)? */
function free(x: number, z: number) {
  if (Math.hypot(x, z) < SLAB + 3) return false
  for (const color of ['w', 'b'] as const) {
    const cx = CRYPTS.x[color]
    // Not on a crypt, its path to the altar or the ramp
    if (Math.abs(x - cx) < 4.4 && Math.abs(z - CRYPTS.z) < 4.2) return false
    if (Math.abs(x - cx) < 1.8 && z > CRYPTS.z && z < ENTRANCE.laneZ[color] + 1.8) return false
    if (Math.sign(x) === ENTRANCE.side[color] && Math.abs(z - ENTRANCE.laneZ[color]) < 1.8 && Math.abs(x) < CRYPTS.rampFoot + 1.5) return false
  }
  return true
}

/** Crooked gravestones and crosses scattered around, one draw for each kind. */
function Graves() {
  const stone = usePbr('Rock030', [0.6, 0.6])
  const stones = useRef<InstancedMesh>(null)
  const crosses = useRef<InstancedMesh>(null)
  const tomb = useMemo(() => tombstoneGeometry(), [])
  const cross = useMemo(() => crossGeometry(), [])
  const spots = useMemo(() => {
    const out: { x: number; z: number; rot: number; tilt: number; tiltZ: number; scale: number; cross: boolean }[] = []
    for (let i = 0; out.length < 70 && i < 600; i++) {
      const a = rand(i * 3) * Math.PI * 2
      const r = SLAB + 3 + rand(i * 3 + 1) * 22
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      if (!free(x, z)) continue
      out.push({
        x,
        z,
        // Roughly facing the board, a bit crooked
        rot: Math.atan2(-x, -z) + (rand(i * 7) - 0.5) * 0.6,
        tilt: (rand(i * 11) - 0.5) * 0.35,
        tiltZ: (rand(i * 13) - 0.5) * 0.3,
        scale: 0.8 + rand(i * 17) * 0.6,
        cross: rand(i * 19) < 0.3,
      })
    }
    return out
  }, [])
  useLayoutEffect(() => {
    const o = new Object3D()
    let si = 0
    let ci = 0
    for (const g of spots) {
      o.position.set(g.x, GROUND - 0.05, g.z)
      o.rotation.set(g.tilt, g.rot, g.tiltZ)
      o.scale.setScalar(g.scale)
      o.updateMatrix()
      if (g.cross) crosses.current?.setMatrixAt(ci++, o.matrix)
      else stones.current?.setMatrixAt(si++, o.matrix)
    }
    if (stones.current) {
      stones.current.count = si
      stones.current.instanceMatrix.needsUpdate = true
    }
    if (crosses.current) {
      crosses.current.count = ci
      crosses.current.instanceMatrix.needsUpdate = true
    }
  }, [spots])
  return (
    <>
      <instancedMesh ref={stones} args={[tomb, undefined, spots.length]} castShadow receiveShadow raycast={() => null}>
        <meshStandardMaterial {...matte(stone)} color="#8f9590" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={crosses} args={[cross, undefined, spots.length]} castShadow receiveShadow raycast={() => null}>
        <meshStandardMaterial {...matte(stone)} color="#7f857f" roughness={1} />
      </instancedMesh>
    </>
  )
}

/** Dead, crooked trees: a trunk with a few bare branches, all trees glued into one shape. */
function DeadTrees() {
  const geometry = useMemo(() => {
    const parts: BufferGeometry[] = []
    const m = new Matrix4()
    const places = [
      [-13, -9],
      [15, -12],
      [-19, 6],
      [18, 9],
      [0, -21],
      [9, 20],
    ]
    places.forEach(([x, z], t) => {
      const height = 3.5 + rand(t * 5) * 2.5
      const trunk = new CylinderGeometry(0.1, 0.32, height, 7)
      trunk.translate(0, height / 2, 0)
      const lean = new Matrix4().makeRotationZ((rand(t * 9) - 0.5) * 0.25)
      trunk.applyMatrix4(lean)
      const tree = [trunk]
      const branches = 4 + Math.floor(rand(t * 13) * 3)
      for (let b = 0; b < branches; b++) {
        const len = 1 + rand(t * 31 + b) * 1.6
        const br = new CylinderGeometry(0.03, 0.09, len, 5)
        br.translate(0, len / 2, 0)
        const at = height * (0.45 + rand(t * 17 + b) * 0.5)
        const rot = new Matrix4().makeRotationY(rand(t * 23 + b) * Math.PI * 2).multiply(new Matrix4().makeRotationZ(0.7 + rand(t * 29 + b) * 0.6))
        br.applyMatrix4(rot)
        br.translate(0, at, 0)
        br.applyMatrix4(lean)
        tree.push(br)
      }
      const merged = mergeGeometries(tree)!
      m.makeTranslation(x, GROUND, z).multiply(new Matrix4().makeRotationY(rand(t * 37) * Math.PI * 2))
      merged.applyMatrix4(m)
      parts.push(merged)
      tree.forEach((g) => g.dispose())
    })
    return mergeGeometries(parts)!
  }, [])
  return (
    <mesh geometry={geometry} castShadow raycast={() => null}>
      <meshStandardMaterial color="#2b2522" roughness={1} flatShading />
    </mesh>
  )
}

/** A crypt far behind the board: a small stone mausoleum with pillars and a green glow in the doorway. One army comes out of it. */
function Crypt({ x }: { x: number }) {
  const stone = usePbr('PavingStones142', [1.5, 1.5])
  const rock = usePbr('Rock030', [1, 1])
  const roof = useMemo(() => {
    const s = new Shape()
    s.moveTo(-3.3, 0)
    s.lineTo(0, 1.6)
    s.lineTo(3.3, 0)
    s.lineTo(-3.3, 0)
    const g = new ExtrudeGeometry(s, { depth: 4.6, bevelEnabled: false })
    g.translate(0, 0, -2.3)
    return g
  }, [])
  return (
    <group position={[x, GROUND, CRYPTS.z]}>
      <RoundedBox args={[7, CRYPTS.plinth, 2 * CRYPTS.plinthFront]} radius={0.08} position={[0, CRYPTS.plinth / 2, 0]} receiveShadow>
        <meshStandardMaterial {...matte(rock)} color="#6d716c" roughness={1} />
      </RoundedBox>
      <mesh position={[0, 2.5, -0.4]} castShadow receiveShadow>
        <boxGeometry args={[5.6, 4, 4]} />
        <meshStandardMaterial {...matte(stone)} color="#7d827c" roughness={1} />
      </mesh>
      <mesh geometry={roof} position={[0, 4.5, -0.4]} castShadow>
        <meshStandardMaterial {...matte(rock)} color="#565a56" roughness={1} />
      </mesh>
      {[-2.4, -0.8, 0.8, 2.4].map((x) => (
        <mesh key={x} position={[x, 2.25, 1.95]} castShadow>
          <cylinderGeometry args={[0.22, 0.26, 3.5, 10]} />
          <meshStandardMaterial {...matte(rock)} color="#8a8e88" roughness={1} />
        </mesh>
      ))}
      {/* Doorway with an eerie green light inside */}
      <mesh position={[0, 1.6, 1.61]}>
        <planeGeometry args={[1.4, 2.4]} />
        <meshBasicMaterial color={[0.25, 1.4, 0.6]} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 1.8, 3]} color="#55ff99" intensity={14} distance={10} decay={1.6} />
    </group>
  )
}

/** A see-through strip that fades from `color` at one end to nothing at the other (for mist). */
function fadeTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 4
  canvas.height = 128
  const g = canvas.getContext('2d')!
  const fade = g.createLinearGradient(0, 0, 0, 128)
  fade.addColorStop(0, 'rgba(255,255,255,0)')
  fade.addColorStop(1, 'rgba(255,255,255,1)')
  g.fillStyle = fade
  g.fillRect(0, 0, 4, 128)
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  return t
}

/**
 * Mist where the 3D ground meets the painted panorama, so there is no hard line between them:
 * a ring on the ground getting thicker towards the picture, and a low wall of mist in front of it.
 */
function HorizonMist({ radius, color }: { radius: number; color: string }) {
  const texture = useMemo(fadeTexture, [])
  const ring = useMemo(() => {
    const g = new RingGeometry(radius - 22, radius - 0.5, 96, 1)
    // Ring UVs go across the ring's square, not along its width: set them by distance from the middle.
    const pos = g.getAttribute('position') as BufferAttribute
    const uv = g.getAttribute('uv') as BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const d = Math.hypot(pos.getX(i), pos.getY(i))
      uv.setXY(i, 0.5, 1 - (d - (radius - 22)) / 21.5)
    }
    return g
  }, [radius])
  return (
    <group raycast={() => null}>
      <mesh geometry={ring} rotation-x={-Math.PI / 2} position={[0, GROUND + 0.05, 0]} raycast={() => null}>
        <meshBasicMaterial color={color} alphaMap={texture} transparent opacity={0.9} depthWrite={false} fog={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, GROUND + 2.5, 0]} raycast={() => null}>
        <cylinderGeometry args={[radius - 0.5, radius - 0.5, 6, 96, 1, true]} />
        <meshBasicMaterial color={color} alphaMap={texture} transparent opacity={0.9} side={BackSide} depthWrite={false} fog={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

/** Iron fence around the whole graveyard: bars and two rails. */
function Fence() {
  const radius = 31
  const bars = useRef<InstancedMesh>(null)
  const count = Math.round((2 * Math.PI * radius) / 0.9)
  useLayoutEffect(() => {
    const m = bars.current
    if (!m) return
    const o = new Object3D()
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      o.position.set(Math.cos(a) * radius, GROUND + 0.9, Math.sin(a) * radius)
      o.rotation.set((rand(i) - 0.5) * 0.08, 0, (rand(i + 9) - 0.5) * 0.08)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  }, [count])
  return (
    <>
      <instancedMesh ref={bars} args={[undefined, undefined, count]} raycast={() => null}>
        <cylinderGeometry args={[0.04, 0.04, 1.8, 5]} />
        <meshStandardMaterial color="#1d1f22" metalness={0.7} roughness={0.5} />
      </instancedMesh>
      {[0.35, 1.5].map((y) => (
        <mesh key={y} position={[0, GROUND + y, 0]} rotation-x={Math.PI / 2} raycast={() => null}>
          <torusGeometry args={[radius, 0.035, 4, 160]} />
          <meshStandardMaterial color="#1d1f22" metalness={0.7} roughness={0.5} />
        </mesh>
      ))}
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
export function GraveyardArena() {
  const ground = usePbr('Ground068', [18, 18])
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

      <Sky />
      <Backdrop url={asset('/arenas/cmentarz-panorama.jpg')} radius={55} y={3.8} brightness={0.9} copies={2} />
      <HorizonMist radius={55} color="#1d5352" />
      <mesh position={[0, GROUND, 0]} rotation-x={-Math.PI / 2} receiveShadow raycast={() => null}>
        <circleGeometry args={[70, 48]} />
        <meshStandardMaterial map={ground.map} normalMap={ground.normalMap} color="#3a4632" roughness={1} envMapIntensity={0.25} />
      </mesh>
      <Graves />
      <DeadTrees />
      <Crypt x={CRYPTS.x.w} />
      <Crypt x={CRYPTS.x.b} />
      <Fence />
      <GhostLight position={[-11, GROUND + 1.2, -6]} seed={1} />
      <GhostLight position={[12, GROUND + 1.2, 7]} seed={2} />
      <Wisps />
    </>
  )
}

/** A candle with a small glowing flame. */
function Candle({ position }: { position: [number, number, number] }) {
  const flame = useRef<Object3D>(null)
  useFrame(({ clock }) => {
    if (!flame.current) return
    const t = clock.elapsedTime * TIME_SCALE
    flame.current.scale.y = 1 + Math.sin(t * 13 + position[0]) * 0.15
  })
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.08, 0.09, 0.36, 10]} />
        <meshStandardMaterial color="#e8e0cc" roughness={0.7} />
      </mesh>
      <mesh ref={flame} position={[0, 0.26, 0]}>
        <coneGeometry args={[0.05, 0.16, 8]} />
        <meshStandardMaterial color="#ffcc66" emissive="#ff9933" emissiveIntensity={4} toneMapped={false} />
      </mesh>
    </group>
  )
}

/**
 * The altar the board stands on (two stone steps), candles on its corners and the two low
 * stone paths and ramps the armies come in along from their crypts.
 */
export function GraveyardPlatform() {
  const rock = usePbr('Rock030', [2, 2])
  const path = usePbr('PavingStones142', [2, 8])
  const corner = SLAB + 0.15
  // A stone ramp from the ground up to the edge of the board (pointing outwards along +x)
  const ramp = useMemo(() => {
    const length = CRYPTS.rampFoot - ENTRANCE.edge
    const s = new Shape()
    s.moveTo(-0.3, GROUND)
    s.lineTo(length, GROUND)
    s.lineTo(0, 0.04)
    s.lineTo(-0.3, 0.04)
    s.lineTo(-0.3, GROUND)
    const g = new ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: false })
    g.translate(0, 0, -0.95)
    return g
  }, [])
  return (
    <>
      <RoundedBox args={[2 * (SLAB + 0.5), 0.62, 2 * (SLAB + 0.5)]} radius={0.08} smoothness={2} position={[0, 0.02 - 0.31, 0]} receiveShadow castShadow>
        <meshStandardMaterial {...matte(rock)} color="#7c7f7a" roughness={1} />
      </RoundedBox>
      <RoundedBox args={[2 * (SLAB + 1.4), 0.36, 2 * (SLAB + 1.4)]} radius={0.06} smoothness={2} position={[0, GROUND + 0.18, 0]} receiveShadow>
        <meshStandardMaterial {...matte(rock)} color="#6c706b" roughness={1} />
      </RoundedBox>
      <CarvedRim />
      {[
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ].map(([sx, sz]) => (
        <Candle key={`${sx}${sz}`} position={[sx * corner, 0.3, sz * corner]} />
      ))}
      {/* Stone paths from each crypt door to the altar, and a ramp up onto the board */}
      {(['w', 'b'] as const).map((color) => {
        const cx = CRYPTS.x[color]
        const lane = ENTRANCE.laneZ[color]
        const from = CRYPTS.z + CRYPTS.plinthFront
        const to = lane + 0.95
        return (
          <group key={color}>
            <mesh position={[cx, GROUND + 0.02, (from + to) / 2]} receiveShadow raycast={() => null}>
              <boxGeometry args={[1.9, 0.04, to - from]} />
              <meshStandardMaterial {...matte(path)} color="#80847e" roughness={1} />
            </mesh>
            <mesh geometry={ramp} position={[ENTRANCE.side[color] * ENTRANCE.edge, 0, lane]} rotation-y={color === 'w' ? Math.PI : 0} receiveShadow castShadow raycast={() => null}>
              <meshStandardMaterial {...matte(path)} color="#80847e" roughness={1} />
            </mesh>
          </group>
        )
      })}
    </>
  )
}

