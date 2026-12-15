import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { AdditiveBlending, BackSide, BufferAttribute, CylinderGeometry, PointLight, Points, type BufferGeometry } from 'three'
import { SQUARE } from '../../game/coords'
import { TIME_SCALE } from '../../game/time'
import { runes } from './textures'
import { usePbr } from './pbr'
import { dot } from '../Effects'

/**
 * Arena of the dwarves: the inside of a mine.
 * Near the board everything is real 3D (stone platform, rune frame, wooden mine
 * supports with flickering lanterns, crystals, floating dust). Later a 360° picture
 * of the far cave will be added behind it all.
 */

const HALF = 4 * SQUARE
/** Distance from the centre at which the wooden mine supports stand */
const SUPPORT_RING = HALF + 4.2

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

/** Lantern hanging from a support, with a light that flickers like a flame. */
function Lantern({ seed, light }: { seed: number; light: boolean }) {
  const lamp = useRef<PointLight>(null)
  useFrame(({ clock }) => {
    if (!lamp.current) return
    const t = clock.elapsedTime * TIME_SCALE
    lamp.current.intensity = 14 * (0.82 + 0.1 * Math.sin(t * 9 + seed) + 0.08 * Math.sin(t * 23 + seed * 3))
  })
  return (
    <group>
      <mesh position={[0, -0.15, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.3, 6]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      <mesh position={[0, -0.45, 0]}>
        <boxGeometry args={[0.22, 0.32, 0.22]} />
        <meshStandardMaterial color="#ffb35c" emissive="#ff8a2a" emissiveIntensity={6} toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.27, 0]}>
        <coneGeometry args={[0.18, 0.12, 4]} />
        <meshStandardMaterial color="#3a2a1a" metalness={0.6} roughness={0.5} />
      </mesh>
      {light && <pointLight ref={lamp} position={[0, -0.5, 0]} color="#ff9a45" distance={14} decay={1.6} intensity={14} />}
    </group>
  )
}

/** A wooden mine support: two posts and a beam across, with a lantern in the middle. */
function MineSupport({ angle, lantern, seed }: { angle: number; lantern: boolean; seed: number }) {
  const x = Math.sin(angle) * SUPPORT_RING
  const z = Math.cos(angle) * SUPPORT_RING
  const post = usePbr('Wood098', [0.5, 2])
  const beam = usePbr('Wood098', [2, 0.5])
  return (
    <group position={[x, 0, z]} rotation-y={angle}>
      {[-1.7, 1.7].map((px) => (
        <mesh key={px} position={[px, 1.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.38, 4.6, 0.38]} />
          <meshStandardMaterial {...post} color="#a89580" />
        </mesh>
      ))}
      <mesh position={[0, 3.95, 0]} castShadow>
        <boxGeometry args={[4.2, 0.42, 0.42]} />
        <meshStandardMaterial {...beam} color="#a89580" />
      </mesh>
      {/* Diagonal braces */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.25, 3.45, 0]} rotation-z={s * 0.8}>
          <boxGeometry args={[0.2, 1.0, 0.2]} />
          <meshStandardMaterial {...post} color="#968470" />
        </mesh>
      ))}
      <group position={[0, 3.75, 0.05]}>
        <Lantern seed={seed} light={lantern} />
      </group>
    </group>
  )
}

/** A cluster of glowing crystals growing from the rock. */
function Crystals({ position, rotation, color }: { position: [number, number, number]; rotation: number; color: string }) {
  const shards = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        h: 0.6 + ((i * 37) % 10) / 10,
        tiltX: ((i * 53) % 10) / 10 - 0.5,
        tiltZ: ((i * 29) % 10) / 10 - 0.5,
        x: ((i * 17) % 10) / 20 - 0.25,
        z: ((i * 41) % 10) / 20 - 0.25,
      })),
    [],
  )
  return (
    <group position={position} rotation-y={rotation}>
      {shards.map((s, i) => (
        <mesh key={`b${i}`} position={[s.x, s.h / 2, s.z]} rotation={[s.tiltX * 0.8, 0, s.tiltZ * 0.8]} scale={[1, s.h * 4, 1]}>
          <octahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.6} roughness={0.15} transparent opacity={0.9} />
        </mesh>
      ))}
      <pointLight position={[0, 1, 0]} color={color} intensity={6} distance={7} decay={1.8} />
    </group>
  )
}

/** Specks of dust floating slowly in the lantern light. */
function Dust() {
  const points = useRef<Points>(null)
  const count = 220
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 24
      arr[i * 3 + 1] = Math.random() * 6
      arr[i * 3 + 2] = (Math.random() - 0.5) * 24
    }
    return arr
  }, [])
  useFrame(({ clock }, delta) => {
    const p = points.current
    if (!p) return
    const attr = p.geometry.getAttribute('position') as BufferAttribute
    const arr = attr.array as Float32Array
    const t = clock.elapsedTime * TIME_SCALE
    for (let i = 0; i < count; i++) {
      arr[i * 3] += Math.sin(t * 0.3 + i) * 0.04 * delta * TIME_SCALE
      arr[i * 3 + 1] += (0.05 + (i % 5) * 0.01) * delta * TIME_SCALE
      if (arr[i * 3 + 1] > 6) arr[i * 3 + 1] = 0
    }
    attr.needsUpdate = true
  })
  return (
    <points ref={points} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial map={dot()} color="#ffcf8a" size={0.09} sizeAttenuation transparent opacity={0.55} depthWrite={false} blending={AdditiveBlending} />
    </points>
  )
}

export function MineArena() {
  const platform = useMemo(() => roughen(new CylinderGeometry(HALF + 2.2, HALF + 3.2, 1.2, 48, 3), 0.25, 1), [])
  const walls = useMemo(() => roughen(new CylinderGeometry(24, 26, 16, 64, 8, true), 1.6, 4), [])
  const platformRock = usePbr('Rock030', [4, 1])
  const frameStone = usePbr('PavingStones142', [3, 3])
  const floor = usePbr('Ground068', [10, 10])
  const wallRock = usePbr('Rock030', [10, 3])
  const runeMap = runes()
  // Angles around the board (0 = in front of the player). Nothing straight in front, so the view stays clear.
  const supports = [90, 140, 180, 220, 270].map((deg) => (deg * Math.PI) / 180)

  return (
    <>
      <color attach="background" args={['#0b0806']} />
      <fog attach="fog" args={['#120c08', 16, 40]} />

      {/* Lighting: dim warm cave, a soft key light from above, lanterns and crystals do the rest */}
      <ambientLight intensity={0.32} color="#ffd9b0" />
      <hemisphereLight args={['#ffcf99', '#1a120c', 0.35]} />
      <directionalLight
        position={[4, 14, 7]}
        intensity={2.1}
        color="#ffd7a0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7 * SQUARE}
        shadow-camera-right={7 * SQUARE}
        shadow-camera-top={7 * SQUARE}
        shadow-camera-bottom={-7 * SQUARE}
      />
      <Environment resolution={256} environmentIntensity={0.45}>
        <Lightformer form="rect" intensity={2.5} color="#ffc27a" position={[0, 6, 6]} scale={[12, 4, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#ff9a45" position={[-8, 3, 0]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={1.0} color="#5fb8ff" position={[8, 3, -4]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} />
      </Environment>

      {/* Rough stone platform the board rests on */}
      <mesh geometry={platform} position={[0, -0.75, 0]} receiveShadow castShadow>
        <meshStandardMaterial {...platformRock} color="#a89c90" />
      </mesh>
      {/* Dark stone frame with a bronze edge and glowing runes */}
      <mesh position={[0, -0.12, 0]} receiveShadow castShadow>
        <boxGeometry args={[2 * HALF + 1.2, 0.3, 2 * HALF + 1.2]} />
        <meshStandardMaterial {...frameStone} color="#8a8178" />
      </mesh>
      <mesh position={[0, 0.0, 0]}>
        <boxGeometry args={[2 * HALF + 0.25, 0.06, 2 * HALF + 0.25]} />
        <meshStandardMaterial color="#b07a3a" metalness={0.85} roughness={0.35} />
      </mesh>
      {[0, 1, 2, 3].map((side) => (
        <group key={side} rotation-y={(side * Math.PI) / 2}>
          <mesh position={[0, 0.035, HALF + 0.38]} rotation-x={-Math.PI / 2} raycast={() => null}>
            <planeGeometry args={[2 * HALF, 0.3]} />
            <meshBasicMaterial map={runeMap} color={[1.9, 0.85, 0.28]} transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Cave floor and walls */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -1.3, 0]} receiveShadow>
        <circleGeometry args={[30, 48]} />
        <meshStandardMaterial {...floor} color="#8a7f72" />
      </mesh>
      <mesh geometry={walls} position={[0, 6.5, 0]}>
        <meshStandardMaterial {...wallRock} color="#6e655b" side={BackSide} />
      </mesh>

      {/* Wooden mine supports around the board; four of them have a lantern that gives real light */}
      {supports.map((angle, i) => (
        <group key={i} position={[0, -1.3, 0]}>
          <MineSupport angle={angle} lantern={i !== 2} seed={i * 1.7} />
        </group>
      ))}

      {/* Glowing crystals near the walls */}
      <Crystals position={[-11, -1.3, -9]} rotation={0.4} color="#5fc8ff" />
      <Crystals position={[12, -1.3, -6]} rotation={1.2} color="#7fe0ff" />
      <Crystals position={[-13, -1.3, 6]} rotation={2.1} color="#5fc8ff" />

      <Dust />
    </>
  )
}
