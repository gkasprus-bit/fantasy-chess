import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox } from '@react-three/drei'
import {
  AdditiveBlending,
  BufferAttribute,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  InstancedMesh,
  Matrix4,
  Object3D,
  PlaneGeometry,
  PointLight,
  Points,
  Shape,
  SphereGeometry,
  type BufferGeometry,
  type Mesh,
  type Texture,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SQUARE } from '../../game/coords'
import { TIME_SCALE } from '../../game/time'
import { ENTRANCE, GATES } from '../../game/choreography'
import { SkyPanorama } from './SkyPanorama'
import { asset } from '../../assetUrl'
import { usePbr } from './pbr'
import { dot } from '../Effects'

/**
 * Arena of the orcs: a war camp at dusk. The board stands on a raised timber platform in the middle,
 * ringed by spiked beams and fire baskets; around it hide tents, skull totems, red war banners and two
 * big bonfires, all inside a palisade of sharpened logs. Each army strides out of its own gate.
 * Everything is built in code; the far sky is painted in code too until the painted panorama exists.
 */

const HALF = 4 * SQUARE
const SLAB = HALF + 0.6
const GROUND = GATES.ground
/** The palisade's radius: it passes through both gates */
const PALISADE = Math.hypot(GATES.x.b, GATES.z)
const GROUND_RADIUS = 60

/** Repeatable "random" number 0..1 */
const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** Only the colour and bumps of a texture set (matt, not wet) */
const matte = (m: { map: Texture; normalMap: Texture }) => ({ map: m.map, normalMap: m.normalMap, envMapIntensity: 0.3 })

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

/** The palisade: sharpened logs standing side by side, with openings for the two gates. One draw. */
function Palisade() {
  const wood = usePbr('Wood098', [1, 3])
  const logs = useRef<InstancedMesh>(null)
  const log = useMemo(() => {
    const body = new CylinderGeometry(0.28, 0.3, 3.4, 8)
    body.translate(0, 1.7, 0)
    const tip = new ConeGeometry(0.28, 0.7, 8)
    tip.translate(0, 3.75, 0)
    return mergeGeometries([body, tip])!
  }, [])
  const spots = useMemo(() => {
    const out: { x: number; z: number; h: number; tilt: number; tiltZ: number }[] = []
    const count = Math.round((2 * Math.PI * PALISADE) / 0.56)
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      const x = Math.cos(a) * PALISADE
      const z = Math.sin(a) * PALISADE
      // Leave room for the gates
      if (Math.abs(x - GATES.x.w) < 2.2 && Math.abs(z - GATES.z) < 2.2) continue
      if (Math.abs(x - GATES.x.b) < 2.2 && Math.abs(z - GATES.z) < 2.2) continue
      out.push({ x, z, h: 0.85 + rand(i) * 0.3, tilt: (rand(i * 3) - 0.5) * 0.08, tiltZ: (rand(i * 5) - 0.5) * 0.08 })
    }
    return out
  }, [])
  useLayoutEffect(() => {
    const m = logs.current
    if (!m) return
    const o = new Object3D()
    spots.forEach((s, i) => {
      o.position.set(s.x, GROUND - 0.2, s.z)
      o.rotation.set(s.tilt, rand(i * 7) * 6, s.tiltZ)
      o.scale.set(1, s.h, 1)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.count = spots.length
    m.instanceMatrix.needsUpdate = true
  }, [spots])
  return (
    <instancedMesh ref={logs} args={[log, undefined, spots.length]} castShadow receiveShadow raycast={() => null}>
      <meshStandardMaterial {...matte(wood)} color="#8a6a4e" roughness={1} />
    </instancedMesh>
  )
}

/** A gate in the palisade: two log towers, a beam with skulls and a dark passage. One army comes out of it. */
function Gate({ x }: { x: number }) {
  const wood = usePbr('Wood098', [1, 2])
  const towers = [-1.7, 1.7]
  return (
    <group position={[x, GROUND, GATES.z]}>
      {towers.map((tx) => (
        <group key={tx} position={[tx, 0, 0]}>
          {[-0.3, 0.3].flatMap((ox) =>
            [-0.3, 0.3].map((oz) => (
              <mesh key={`${ox}${oz}`} position={[ox, 2.6, oz]} castShadow>
                <cylinderGeometry args={[0.3, 0.32, 5.2, 8]} />
                <meshStandardMaterial {...matte(wood)} color="#7a5a40" roughness={1} />
              </mesh>
            )),
          )}
          {/* A little platform with a pointed hide roof on top of each tower */}
          <mesh position={[0, 5.3, 0]} castShadow>
            <boxGeometry args={[1.7, 0.25, 1.7]} />
            <meshStandardMaterial {...matte(wood)} color="#6a4c34" roughness={1} />
          </mesh>
          <mesh position={[0, 6.1, 0]} castShadow>
            <coneGeometry args={[1.35, 1.4, 4]} />
            <meshStandardMaterial color="#7a4a30" roughness={1} />
          </mesh>
        </group>
      ))}
      {/* The beam over the passage */}
      <mesh position={[0, 4.1, 0]} rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.32, 0.32, 4.6, 8]} />
        <meshStandardMaterial {...matte(wood)} color="#6a4c34" roughness={1} />
      </mesh>
      {[-0.8, 0, 0.8].map((sx) => (
        <Skull key={sx} position={[sx, 3.55, 0.35]} scale={0.6} />
      ))}
      {/* Dark passage behind (the pieces wait in there) */}
      <mesh position={[0, 1.9, -1.2]}>
        <boxGeometry args={[3, 3.8, 0.2]} />
        <meshStandardMaterial color="#120a06" roughness={1} />
      </mesh>
      <Torch position={[-2.6, 2.4, 0.6]} />
      <Torch position={[2.6, 2.4, 0.6]} />
    </group>
  )
}

/** A bone-white skull with dark eye holes */
function Skull({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow>
        <sphereGeometry args={[0.32, 12, 10]} />
        <meshStandardMaterial color="#d8ccb0" roughness={0.8} />
      </mesh>
      <mesh position={[0, -0.24, 0.08]}>
        <boxGeometry args={[0.32, 0.18, 0.28]} />
        <meshStandardMaterial color="#cfc2a4" roughness={0.8} />
      </mesh>
      {[-0.12, 0.12].map((ex) => (
        <mesh key={ex} position={[ex, 0.02, 0.27]}>
          <sphereGeometry args={[0.08, 8, 6]} />
          <meshBasicMaterial color="#1a0f08" />
        </mesh>
      ))}
    </group>
  )
}

/** Flames: a few glowing cones that flicker, plus a warm light */
function Fire({ position, size = 1, light = 30 }: { position: [number, number, number]; size?: number; light?: number }) {
  const group = useRef<Object3D>(null)
  const lamp = useRef<PointLight>(null)
  const seed = position[0] * 3.1 + position[2] * 1.7
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * TIME_SCALE
    group.current?.children.forEach((c, i) => {
      c.scale.y = 1 + 0.25 * Math.sin(t * (9 + i * 2) + seed + i)
      c.rotation.y = t * (0.6 + i * 0.3)
    })
    if (lamp.current) lamp.current.intensity = light * (0.85 + 0.1 * Math.sin(t * 7 + seed) + 0.05 * Math.sin(t * 17 + seed))
  })
  return (
    <group position={position} scale={size}>
      <group ref={group}>
        {[
          [0, 0.55, 0.3, '#c2410c'],
          [0.12, 0.4, 0.2, '#e8590c'],
          [-0.12, 0.42, 0.2, '#e8590c'],
          [0, 0.7, 0.14, '#f59f00'],
        ].map(([ox, h, r, color], i) => (
          <mesh key={i} position={[ox as number, (h as number) / 2, 0]}>
            <coneGeometry args={[r as number, h as number, 7]} />
            <meshBasicMaterial color={color as string} transparent opacity={0.75} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
        ))}
      </group>
      {/* No light of its own for small far fires (fewer lights = faster on phones) */}
      {light > 0 && <pointLight ref={lamp} position={[0, 0.8, 0]} color="#ff8a3a" intensity={light} distance={14 * size} decay={1.6} />}
    </group>
  )
}

/** A torch on a post */
function Torch({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, -1.2, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 2.4, 6]} />
        <meshStandardMaterial color="#3a2a1c" roughness={1} />
      </mesh>
      <Fire position={[0, 0, 0]} size={0.6} light={0} />
    </group>
  )
}

/** A big bonfire: crossed logs, a ring of stones, tall flames and sparks rising */
function Bonfire({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[0, 0.25, 0]} rotation={[0.5, (i / 5) * Math.PI * 2, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.14, 1.6, 6]} />
          <meshStandardMaterial color="#2a1c12" roughness={1} />
        </mesh>
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={`s${i}`} position={[Math.cos((i / 10) * Math.PI * 2) * 1.05, 0.12, Math.sin((i / 10) * Math.PI * 2) * 1.05]} castShadow>
          <dodecahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial color="#5a5550" roughness={1} />
        </mesh>
      ))}
      <Fire position={[0, 0.1, 0]} size={2.2} light={60} />
      <Sparks />
    </group>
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

/** Hide tents: cones of stitched leather on poles, scattered around the camp. One draw for the cloth, one for the poles. */
function Tents() {
  const cloth = useRef<InstancedMesh>(null)
  const poles = useRef<InstancedMesh>(null)
  const tent = useMemo(() => {
    const g = new ConeGeometry(1.6, 2.4, 7, 1, true)
    g.translate(0, 1.2, 0)
    return g
  }, [])
  const pole = useMemo(() => {
    const g = new CylinderGeometry(0.05, 0.05, 0.9, 5)
    g.translate(0, 2.6, 0)
    return g
  }, [])
  const spots = useMemo(() => {
    const out: { x: number; z: number; s: number }[] = []
    for (let i = 0; out.length < 12 && i < 400; i++) {
      const a = rand(i * 3 + 1) * Math.PI * 2
      const r = SLAB + 5 + rand(i * 3 + 2) * (PALISADE - SLAB - 8)
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      // Keep the view from the player's side open (no tents right in front of the camera)
      if (!free(x, z, 1.2) || (z > 6 && Math.abs(x) < 9)) continue
      if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 4)) continue
      out.push({ x, z, s: 0.85 + rand(i * 5) * 0.4 })
    }
    return out
  }, [])
  useLayoutEffect(() => {
    const o = new Object3D()
    spots.forEach((s, i) => {
      o.position.set(s.x, GROUND, s.z)
      o.rotation.set(0, rand(i * 11) * 6, 0)
      o.scale.setScalar(s.s)
      o.updateMatrix()
      cloth.current?.setMatrixAt(i, o.matrix)
      poles.current?.setMatrixAt(i, o.matrix)
    })
    if (cloth.current) cloth.current.instanceMatrix.needsUpdate = true
    if (poles.current) poles.current.instanceMatrix.needsUpdate = true
  }, [spots])
  return (
    <>
      <instancedMesh ref={cloth} args={[tent, undefined, spots.length]} castShadow receiveShadow raycast={() => null}>
        <meshStandardMaterial color="#b08a62" roughness={1} side={DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={poles} args={[pole, undefined, spots.length]} castShadow raycast={() => null}>
        <meshStandardMaterial color="#3a2818" roughness={1} />
      </instancedMesh>
    </>
  )
}

/** A totem: a tall pole with horns and a skull on top */
function Totem({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.8, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.2, 3.6, 7]} />
        <meshStandardMaterial color="#4a3220" roughness={1} />
      </mesh>
      <mesh position={[0, 2.9, 0]} castShadow>
        <boxGeometry args={[1.4, 0.14, 0.14]} />
        <meshStandardMaterial color="#4a3220" roughness={1} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.45, 3.95, 0]} rotation-z={-s * 0.6} castShadow>
          <coneGeometry args={[0.1, 0.8, 6]} />
          <meshStandardMaterial color="#e0d4b8" roughness={0.7} />
        </mesh>
      ))}
      <Skull position={[0, 3.75, 0.05]} scale={0.9} />
      {/* A strip of red cloth hanging from the cross-bar */}
      <mesh position={[0.5, 2.3, 0.08]}>
        <planeGeometry args={[0.3, 1.1]} />
        <meshStandardMaterial color="#8a1a14" roughness={1} side={DoubleSide} />
      </mesh>
    </group>
  )
}

/** A red war banner on a tall pole, waving in the wind */
function Banner({ position, seed }: { position: [number, number, number]; seed: number }) {
  const cloth = useRef<Mesh>(null)
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(1.3, 2.4, 10, 6)
    g.translate(0.65, 0, 0)
    return g
  }, [])
  const rest = useMemo(() => Float32Array.from(geometry.getAttribute('position').array), [geometry])
  useFrame(({ clock }) => {
    const m = cloth.current
    if (!m) return
    const attr = m.geometry.getAttribute('position') as BufferAttribute
    const t = clock.elapsedTime * TIME_SCALE
    for (let i = 0; i < attr.count; i++) {
      const x = rest[i * 3]
      attr.setZ(i, Math.sin(x * 2.4 - t * 3 + seed) * 0.18 * x)
    }
    attr.needsUpdate = true
    m.geometry.computeVertexNormals()
  })
  return (
    <group position={position} rotation-y={Math.atan2(-position[0], -position[2]) + Math.PI / 2}>
      <mesh position={[0, 2.6, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 5.2, 6]} />
        <meshStandardMaterial color="#2e2016" roughness={1} />
      </mesh>
      <mesh ref={cloth} geometry={geometry} position={[0.05, 3.9, 0]} castShadow>
        <meshStandardMaterial color="#9a1a12" roughness={0.9} side={DoubleSide} />
      </mesh>
      {/* A crude black sign painted on the cloth: two crossed strokes */}
      <mesh position={[0.7, 3.95, 0.02]} rotation-z={0.6}>
        <planeGeometry args={[0.12, 1.1]} />
        <meshBasicMaterial color="#1a0a06" side={DoubleSide} />
      </mesh>
      <mesh position={[0.7, 3.95, 0.02]} rotation-z={-0.6}>
        <planeGeometry args={[0.12, 1.1]} />
        <meshBasicMaterial color="#1a0a06" side={DoubleSide} />
      </mesh>
    </group>
  )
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
      <Gate x={GATES.x.w} />
      <Gate x={GATES.x.b} />
      <Tents />
      <Totem position={[-12.5, GROUND, -4]} />
      <Totem position={[12.5, GROUND, -4]} />
      <Totem position={[-5, GROUND, -15]} />
      <Totem position={[5, GROUND, -15]} />
      <Banner position={[-14, GROUND, 6]} seed={1} />
      <Banner position={[14, GROUND, 6]} seed={2} />
      <Banner position={[-3.2, GROUND, -18.5]} seed={3} />
      <Banner position={[3.2, GROUND, -18.5]} seed={4} />
      <Bonfire position={[-15, GROUND, -10]} />
      <Bonfire position={[15, GROUND, -10]} />
    </>
  )
}

/** Iron spikes along the timber frame around the board */
function spikesGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = []
  const m = new Matrix4()
  const out = HALF + 0.75
  const step = 1.1
  for (let i = -HALF; i <= HALF + 0.01; i += step) {
    for (const [x, z, rx, rz] of [
      [i, out, 0.5, 0],
      [i, -out, -0.5, 0],
    ] as const) {
      const c = new ConeGeometry(0.07, 0.45, 6)
      m.makeTranslation(x, 0.36, z).multiply(new Matrix4().makeRotationX(rx)).multiply(new Matrix4().makeRotationZ(rz))
      c.applyMatrix4(m)
      parts.push(c)
    }
  }
  return mergeGeometries(parts)!
}

/**
 * The raised timber platform under the board: thick beams around the board (with gaps where the
 * armies come in), iron spikes, fire baskets on the corners, plank ramps and trodden earth paths
 * from the gates.
 */
export function OrcPlatform() {
  const wood = usePbr('Wood098', [3, 3])
  const beam = usePbr('Wood098', [4, 0.4])
  const corner = SLAB + 0.25
  const spikes = useMemo(spikesGeometry, [])
  const ramp = useMemo(() => {
    const length = GATES.rampFoot - ENTRANCE.edge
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
  // Beams around the board, split on the left and right where the armies step onto it
  const beams = useMemo(() => {
    const inner = HALF + 0.03
    const width = 0.5
    const mid = inner + width / 2
    const gap = 1.9
    const out: { x: number; z: number; w: number; d: number }[] = []
    for (const sz of [-1, 1]) out.push({ x: 0, z: sz * mid, w: 2 * (inner + width), d: width })
    for (const color of ['w', 'b'] as const) {
      const sx = ENTRANCE.side[color]
      const lane = ENTRANCE.laneZ[color]
      for (const [from, to] of [
        [-inner, lane - gap / 2],
        [lane + gap / 2, inner],
      ] as [number, number][])
        if (to - from > 0.05) out.push({ x: sx * mid, z: (from + to) / 2, w: width, d: to - from })
    }
    return out
  }, [])
  const ironBowl = useMemo(() => new SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), [])
  return (
    <>
      <RoundedBox args={[2 * (SLAB + 0.5), 0.62, 2 * (SLAB + 0.5)]} radius={0.05} smoothness={2} position={[0, 0.02 - 0.31, 0]} receiveShadow castShadow>
        <meshStandardMaterial {...matte(wood)} color="#7a5a40" roughness={1} />
      </RoundedBox>
      {beams.map((b, i) => (
        <RoundedBox key={i} args={[b.w, 0.3, b.d]} radius={0.06} smoothness={2} position={[b.x, 0.12, b.z]} castShadow receiveShadow>
          <meshStandardMaterial {...matte(beam)} color="#5a3e2a" roughness={1} />
        </RoundedBox>
      ))}
      <mesh geometry={spikes} castShadow raycast={() => null}>
        <meshStandardMaterial color="#4a4440" metalness={0.7} roughness={0.5} />
      </mesh>
      {/* Fire baskets on iron legs at the four corners */}
      {[
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ].map(([sx, sz]) => (
        <group key={`${sx}${sz}`} position={[sx * corner, 0.3, sz * corner]}>
          <mesh geometry={ironBowl} position={[0, 0.45, 0]} castShadow>
            <meshStandardMaterial color="#3a3430" metalness={0.6} roughness={0.6} side={DoubleSide} />
          </mesh>
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.1, 0.5, 6]} />
            <meshStandardMaterial color="#3a3430" metalness={0.6} roughness={0.6} />
          </mesh>
          <Fire position={[0, 0.45, 0]} size={0.7} light={14} />
        </group>
      ))}
      {/* Trodden earth paths from each gate, and a plank ramp up onto the platform */}
      {(['w', 'b'] as const).map((color) => {
        const gx = GATES.x[color]
        const lane = ENTRANCE.laneZ[color]
        const from = GATES.z + GATES.plinthFront
        const to = lane + 0.95
        return (
          <group key={color}>
            <mesh position={[gx, GROUND + 0.015, (from + to) / 2]} rotation-x={-Math.PI / 2} receiveShadow raycast={() => null}>
              <planeGeometry args={[2.2, to - from]} />
              <meshStandardMaterial color="#4a3020" roughness={1} />
            </mesh>
            <mesh geometry={ramp} position={[ENTRANCE.side[color] * ENTRANCE.edge, 0, lane]} rotation-y={color === 'w' ? Math.PI : 0} receiveShadow castShadow raycast={() => null}>
              <meshStandardMaterial {...matte(beam)} color="#6a4c34" roughness={1} />
            </mesh>
          </group>
        )
      })}
    </>
  )
}
