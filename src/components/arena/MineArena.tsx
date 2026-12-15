import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  CylinderGeometry,
  InstancedMesh,
  Matrix4,
  PointLight,
  Points,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three'
import { SQUARE } from '../../game/coords'
import { TIME_SCALE } from '../../game/time'
import { usePbr } from './pbr'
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

/** Bumps the surface of a geometry outwards/inwards a little, so it looks like rough rock. */
function roughen(geometry: BufferGeometry, amount: number, seed: number): BufferGeometry {
  const pos = geometry.getAttribute('position') as BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const n = Math.sin(x * 1.7 + seed) * Math.cos(z * 1.3 - seed) + Math.sin(y * 2.1 + x * 0.7 + seed * 2) * 0.6
    const len = Math.hypot(x, z) || 1
    pos.setXYZ(i, x + (x / len) * n * amount, y, z + (z / len) * n * amount)
  }
  geometry.computeVertexNormals()
  return geometry
}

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

/** Lantern with a light that flickers like a flame. Distant ones only glow (no real light, cheaper). */
function Lantern({ seed, light, scale = 1 }: { seed: number; light: boolean; scale?: number }) {
  const lamp = useRef<PointLight>(null)
  useFrame(({ clock }) => {
    if (!lamp.current) return
    const t = clock.elapsedTime * TIME_SCALE
    lamp.current.intensity = 16 * (0.82 + 0.1 * Math.sin(t * 9 + seed) + 0.08 * Math.sin(t * 23 + seed * 3))
  })
  return (
    <group scale={scale}>
      <mesh>
        <boxGeometry args={[0.24, 0.34, 0.24]} />
        <meshStandardMaterial color="#ffb35c" emissive="#ff8a2a" emissiveIntensity={6} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <coneGeometry args={[0.2, 0.14, 4]} />
        <meshStandardMaterial color="#3a2a1a" metalness={0.6} roughness={0.5} />
      </mesh>
      {light && <pointLight ref={lamp} color="#ff9a45" distance={16} decay={1.6} intensity={16} />}
    </group>
  )
}

/** A wooden walkway clinging to the shaft wall, with posts and a lantern. */
function Walkway({ angle, y, width, seed, light }: { angle: number; y: number; width: number; seed: number; light: boolean }) {
  const plank = usePbr('Wood098', [2, 0.5])
  const post = usePbr('Wood098', [0.5, 2])
  const r = SHAFT - 1.4
  return (
    <group position={[Math.sin(angle) * r, y, Math.cos(angle) * r]} rotation-y={angle}>
      {/* Deck */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, 0.18, 2.4]} />
        <meshStandardMaterial {...plank} color="#9a8670" />
      </mesh>
      {/* Beams under the deck, going into the wall */}
      {[-width / 2 + 0.4, width / 2 - 0.4].map((x) => (
        <mesh key={x} position={[x, -0.9, 0.6]} rotation-x={0.6}>
          <boxGeometry args={[0.25, 2.2, 0.25]} />
          <meshStandardMaterial {...post} color="#8a7864" />
        </mesh>
      ))}
      {/* Posts and a railing on the open side */}
      {[-width / 2 + 0.2, 0, width / 2 - 0.2].map((x) => (
        <mesh key={`p${x}`} position={[x, 0.6, -1.1]}>
          <boxGeometry args={[0.16, 1.2, 0.16]} />
          <meshStandardMaterial {...post} color="#8a7864" />
        </mesh>
      ))}
      <mesh position={[0, 1.15, -1.1]}>
        <boxGeometry args={[width, 0.12, 0.12]} />
        <meshStandardMaterial {...plank} color="#8a7864" />
      </mesh>
      <group position={[0, 1.7, -1.1]}>
        <Lantern seed={seed} light={light} />
      </group>
    </group>
  )
}

/** A cluster of glowing crystals in the rock. */
function Crystals({ position, rotation, color, light }: { position: [number, number, number]; rotation: [number, number, number]; color: string; light: boolean }) {
  const shards = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        h: 0.6 + ((i * 37) % 10) / 10,
        tiltX: ((i * 53) % 10) / 10 - 0.5,
        tiltZ: ((i * 29) % 10) / 10 - 0.5,
        x: ((i * 17) % 10) / 15 - 0.33,
        z: ((i * 41) % 10) / 15 - 0.33,
      })),
    [],
  )
  return (
    <group position={position} rotation={rotation}>
      {shards.map((s, i) => (
        <mesh key={i} position={[s.x, s.h / 2, s.z]} rotation={[s.tiltX * 0.8, 0, s.tiltZ * 0.8]} scale={[1, s.h * 4, 1]}>
          <octahedronGeometry args={[0.16, 0]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.6} roughness={0.15} transparent opacity={0.9} />
        </mesh>
      ))}
      {light && <pointLight position={[0, 1, 0]} color={color} intensity={8} distance={9} decay={1.8} />}
    </group>
  )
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

/** Iron frame around the board: thick bars raised above the squares, with rivets. */
function IronFrame() {
  const iron = usePbr('Metal064', [4, 0.4])
  const bar = 0.7
  const length = 2 * SLAB
  const rivets = Math.floor(length / 0.62)
  return (
    <>
      {[0, 1, 2, 3].map((side) => (
        <group key={side} rotation-y={(side * Math.PI) / 2}>
          <mesh position={[0, 0.0, SLAB - bar / 2]} castShadow receiveShadow>
            <boxGeometry args={[length, 0.36, bar]} />
            <meshStandardMaterial normalMap={iron.normalMap} roughnessMap={iron.roughnessMap} color="#7d6150" metalness={0.65} />
          </mesh>
          {Array.from({ length: rivets }, (_, i) => (
            <mesh key={i} position={[-length / 2 + 0.45 + i * ((length - 0.9) / (rivets - 1)), 0.19, SLAB - bar / 2]} castShadow>
              <sphereGeometry args={[0.07, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#a88468" metalness={0.8} roughness={0.35} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  )
}

/** Heavy iron block on each corner, where a chain holds the board. */
function CornerBlock({ x, z }: { x: number; z: number }) {
  const iron = usePbr('Metal064', [1, 1])
  return (
    <group position={[x, 0.1, z]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.25, 0.75, 1.25]} />
        <meshStandardMaterial normalMap={iron.normalMap} roughnessMap={iron.roughnessMap} color="#76594a" metalness={0.65} />
      </mesh>
      {[-1, 1].flatMap((a) =>
        [-1, 1].map((b) => (
          <mesh key={`${a}${b}`} position={[a * 0.42, 0.38, b * 0.42]}>
            <sphereGeometry args={[0.09, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#5e463a" metalness={0.85} roughness={0.4} />
          </mesh>
        )),
      )}
      <mesh position={[0, 0.5, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.3, 0.1, 10, 18]} />
        <meshStandardMaterial color="#6e5446" metalness={0.8} roughness={0.5} />
      </mesh>
    </group>
  )
}

export function MineArena() {
  const shaft = useMemo(() => roughen(new CylinderGeometry(SHAFT, SHAFT + 1, 90, 72, 30, true), 1.8, 4), [])
  const platformWood = usePbr('Wood098', [4, 0.6])
  const bandIron = usePbr('Metal064', [6, 0.3])
  const shaftRock = usePbr('Rock030', [14, 12])

  // Chains run from the board's corners up and outwards into the darkness.
  const corner = SLAB - 0.35
  const chains = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ].map(([sx, sz]) => ({
    x: sx * corner,
    z: sz * corner,
    to: [sx * (SLAB + 4.5), 24, sz * (SLAB + 4.5)] as [number, number, number],
  }))

  // Walkways around the shaft: near ones give real light, deeper ones only glow.
  const walkways = [
    { angle: 1.9, y: -2.5, width: 6, light: true },
    { angle: 4.3, y: -3.5, width: 5, light: true },
    { angle: 3.1, y: 1.5, width: 4, light: true },
    { angle: 0.9, y: -9, width: 5, light: false },
    { angle: 2.7, y: -14, width: 6, light: false },
    { angle: 5.2, y: -11, width: 4, light: false },
    { angle: 4.0, y: -21, width: 5, light: false },
    { angle: 0.2, y: -26, width: 6, light: false },
    { angle: 1.6, y: -33, width: 5, light: false },
  ]

  return (
    <>
      {/* Cool turquoise depths, warm lanterns: the two colours of the concept art */}
      <color attach="background" args={['#03191d']} />
      <fog attach="fog" args={['#07333a', 15, 55]} />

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
      <pointLight position={[0, -9, 0]} color="#2fd0d8" intensity={45} distance={30} decay={1.4} />
      <Environment resolution={256} environmentIntensity={0.5}>
        <Lightformer form="rect" intensity={2.5} color="#ffc27a" position={[0, 6, 6]} scale={[12, 4, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#2fc8d0" position={[0, -6, 0]} rotation-x={-Math.PI / 2} scale={[14, 14, 1]} />
        <Lightformer form="rect" intensity={1.0} color="#a07bff" position={[8, 3, -4]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} />
      </Environment>

      {/* The hanging platform: a thick wooden base with iron bands, under the board */}
      <mesh position={[0, -0.5, 0]} receiveShadow castShadow>
        <boxGeometry args={[2 * SLAB - 0.1, 1.0, 2 * SLAB - 0.1]} />
        <meshStandardMaterial {...platformWood} color="#7a5236" />
      </mesh>
      {[-0.25, -0.8].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[2 * SLAB + 0.02, 0.16, 2 * SLAB + 0.02]} />
          <meshStandardMaterial normalMap={bandIron.normalMap} roughnessMap={bandIron.roughnessMap} color="#6a5244" metalness={0.65} />
        </mesh>
      ))}
      <IronFrame />
      {chains.map((c, i) => (
        <CornerBlock key={i} x={c.x} z={c.z} />
      ))}
      {chains.map((c, i) => (
        <Chain key={i} from={[c.x, 0.75, c.z]} to={c.to} />
      ))}

      {/* The mine shaft: purple-brown rock going far down into the turquoise dark */}
      <mesh geometry={shaft} position={[0, -25, 0]} receiveShadow>
        <meshStandardMaterial {...shaftRock} color="#8a6c94" side={BackSide} />
      </mesh>
      <mesh position={[0, -62, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[SHAFT, 32]} />
        <meshBasicMaterial color={[0.15, 0.9, 1.0]} toneMapped={false} fog={false} />
      </mesh>
      {/* Glowing haze of the depths, seen around the edges of the platform */}
      {[
        { y: -22, size: 30, color: [0.02, 0.12, 0.14] },
        { y: -40, size: 40, color: [0.03, 0.18, 0.2] },
      ].map((h) => (
        <sprite key={h.y} position={[0, h.y, 0]} scale={[h.size, h.size, 1]} raycast={() => null}>
          <spriteMaterial map={dot()} color={h.color as [number, number, number]} blending={AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} />
        </sprite>
      ))}

      {walkways.map((w, i) => (
        <Walkway key={i} angle={w.angle} y={w.y} width={w.width} seed={i * 1.7} light={w.light} />
      ))}

      {/* Purple and turquoise crystals growing out of the shaft walls */}
      <Crystals position={[-SHAFT * 0.72, -1.5, -SHAFT * 0.62]} rotation={[0, 0.4, 0.5]} color="#a66bff" light />
      <Crystals position={[SHAFT * 0.8, -2.5, -SHAFT * 0.5]} rotation={[0, 1.2, -0.6]} color="#4fe8e0" light />
      <Crystals position={[-SHAFT * 0.9, -9, SHAFT * 0.3]} rotation={[0, 2.1, 0.7]} color="#4fe8e0" light={false} />
      <Crystals position={[SHAFT * 0.75, -12, SHAFT * 0.55]} rotation={[0, 3.6, -0.5]} color="#a66bff" light={false} />
      <Crystals position={[-SHAFT * 0.3, -18, -SHAFT * 0.92]} rotation={[0.5, 0.2, 0]} color="#a66bff" light={false} />

      <Particles kind="dust" />
      <Particles kind="embers" />
    </>
  )
}
