import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer, useTexture } from '@react-three/drei'
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  CanvasTexture,
  InstancedMesh,
  Matrix4,
  RepeatWrapping,
  SRGBColorSpace,
  PointLight,
  Points,
  Quaternion,
  Vector3,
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

/** The painted picture of the cavern (made with ChatGPT), in public/arenas/. */
const BACKDROP_URL = '/arenas/kopalnia-tlo.png'
const BACKDROP_RADIUS = 32

/**
 * The far cavern: one painted picture stretched all the way around the scene, like wallpaper
 * on a cylinder. The middle of the picture (the abyss with the arch) is in front of the player;
 * its left and right edges (both rock walls) meet behind the player.
 */
/**
 * The picture's left and right edges show different things, so where they meet there would be
 * a hard line. This blends the right edge into a mirrored copy of the left edge, so the two
 * edges continue smoothly into each other.
 */
function blendSeam(image: HTMLImageElement | ImageBitmap): HTMLCanvasElement {
  const w = image.width
  const h = image.height
  const band = Math.round(w * 0.1)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const g = canvas.getContext('2d')!
  g.drawImage(image, 0, 0)
  // The left edge, mirrored, faded in towards the right edge.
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
  // The picture covers the whole circle; keep its 2:1 shape (circumference = 2 × height).
  const height = Math.PI * BACKDROP_RADIUS
  return (
    <mesh position={[0, -10, 0]} raycast={() => null}>
      <cylinderGeometry args={[BACKDROP_RADIUS, BACKDROP_RADIUS, height, 96, 1, true]} />
      <meshBasicMaterial map={texture} side={BackSide} fog={false} toneMapped={false} color={[0.85, 0.85, 0.85]} />
    </mesh>
  )
}

export function MineArena() {
  const platformWood = usePbr('Wood098', [4, 0.6])
  const bandIron = usePbr('Metal064', [6, 0.3])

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

  return (
    <>
      {/* Cool turquoise depths, warm lanterns: the two colours of the concept art */}
      <color attach="background" args={['#03191d']} />
      <fog attach="fog" args={['#07333a', 18, 60]} />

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

      {/* The far cavern (painted picture) all around */}
      <Backdrop />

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
