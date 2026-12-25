import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import {
  AdditiveBlending,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  OctahedronGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  type BufferAttribute,
  type Mesh,
  type PointLight,
  type Points,
  type ShaderMaterial,
  type Texture,
} from 'three'
import { SQUARE } from '../../game/coords'
import { TIME_SCALE } from '../../game/time'
import { ENTRANCE, PORTALS } from '../../game/choreography'
import { SkyPanorama } from './SkyPanorama'
import { asset } from '../../assetUrl'
import { usePbr } from './pbr'
import { Flame, Glowing, Painted, Scatter, type Spot } from './painted'
import { alongRim, rand, Sculpt, v3, type V3 } from './sculpt'
import { dot } from '../Effects'

/**
 * Arena of the dark elves: a terrace of black marble high on their castle, at night. The board stands on
 * a marble dais with silver edges; around the terrace a balustrade, slender columns crowned with glowing
 * violet crystals, and behind it the castle's spires with lit windows under a big moon. The armies step
 * out of two magic portals. Built in code; the far sky is painted in code until the panorama exists.
 */

const HALF = 4 * SQUARE
const SLAB = HALF + 0.6
const FLOOR = PORTALS.ground
/** Half the size of the square terrace */
const TERRACE = 17

const VIOLET = '#b366ff'

/** Glossy marble: the photo's colour and bumps, tinted */
const marble = (m: { map: Texture; normalMap: Texture }, color: string, roughness = 0.3) => ({
  map: m.map,
  normalMap: m.normalMap,
  color,
  roughness,
  envMapIntensity: 1,
})

/** A glowing violet crystal that slowly turns and bobs, with its light */
function Crystal({ position, size = 1, light = 12 }: { position: [number, number, number]; size?: number; light?: number }) {
  const mesh = useRef<Mesh>(null)
  const lamp = useRef<PointLight>(null)
  const seed = position[0] * 1.3 + position[2]
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * TIME_SCALE
    if (mesh.current) {
      mesh.current.rotation.y = t * 0.5 + seed
      mesh.current.position.y = Math.sin(t * 1.2 + seed) * 0.12
    }
    if (lamp.current) lamp.current.intensity = light * (0.85 + 0.15 * Math.sin(t * 2 + seed))
  })
  return (
    <group position={position}>
      <mesh ref={mesh} scale={[size * 0.5, size, size * 0.5]}>
        <octahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial color="#d9a8ff" emissive={VIOLET} emissiveIntensity={2.5} roughness={0.2} metalness={0.1} toneMapped={false} />
      </mesh>
      {light > 0 && <pointLight ref={lamp} color={VIOLET} intensity={light} distance={12} decay={1.6} />}
    </group>
  )
}

/** Painted colours: night marble, pale marble, silver */
const NIGHT: [string, string] = ['#2a2044', '#6a5a94']
const PALE: [string, string] = ['#8a80ac', '#e4def4']
const SILVER: [string, string] = ['#6a6a90', '#e6e8fa']
const THORN: [string, string, string] = ['#4a4470', '#a8a8cc', '#f0f2ff']
const GEM: [string, string] = ['#5a1cb0', '#dca8ff']

/** A silver crescent moon standing upright, points up, about `r` wide */
function crescent(s: Sculpt, at: V3, r: number) {
  for (const e of [-1, 1]) s.horn(v3(at[0], at[1] - r, at[2]), v3(at[0] + e * r * 1.35, at[1] - r, at[2]), v3(at[0] + e * r * 0.62, at[1] + r * 0.75, at[2]), r * 0.24, { rings: 8, sides: 6, colors: THORN, ridges: false })
}

/**
 * A column of the terrace: a stepped foot, a slender ribbed shaft with silver bands, and four silver
 * thorns opening like a flower around the floating crystal.
 */
function columnGeometries() {
  const s = new Sculpt()
  const glow = new Sculpt()
  s.block([1.6, 0.3, 1.6], [0, 0.12, 0], NIGHT, { bevel: 0.08 })
  s.block([1.24, 0.3, 1.24], [0, 0.4, 0], NIGHT, { bevel: 0.08, turn: [0, Math.PI / 4, 0] })
  s.branch([v3(0, 0.5, 0), v3(0, 0.75, 0), v3(0, 1.1, 0), v3(0, 2.6, 0), v3(0, 4.3, 0)], 0.46, 0.27, NIGHT, 12, 'stone')
  for (let i = 0; i < 6; i++) {
    const [c, n] = [Math.cos((i / 6) * Math.PI * 2), Math.sin((i / 6) * Math.PI * 2)]
    s.bar(v3(c * 0.42, 0.7, n * 0.42), v3(c * 0.28, 4.25, n * 0.28), 0.07, 0.05, '#8478b0', 5, 'stone')
  }
  for (const [y, r] of [
    [0.72, 0.5],
    [2.55, 0.42],
    [4.25, 0.36],
  ])
    s.coil(v3(0, y, 0), v3(0, 1, 0), r, 1, 0.08, [SILVER[1], SILVER[1]], 14)
  // A gem on each side of the middle band
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2
    glow.add(new OctahedronGeometry(0.13, 0), GEM, 'plain', [Math.cos(a) * 0.47, 2.55, Math.sin(a) * 0.47])
  }
  s.branch([v3(0, 4.25, 0), v3(0, 4.45, 0), v3(0, 4.6, 0)], 0.3, 0.6, SILVER, 12, 'metal')
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const [c, n] = [Math.cos(a), Math.sin(a)]
    const big = i % 2 === 0
    s.horn(v3(c * 0.42, 4.5, n * 0.42), v3(c * (big ? 1.15 : 1), big ? 5 : 4.55, n * (big ? 1.15 : 1)), v3(c * (big ? 0.55 : 1.15), big ? 6.2 : 5, n * (big ? 0.55 : 1.15)), big ? 0.12 : 0.09, { colors: THORN, ridges: false })
  }
  return { stone: s.build(), glow: glow.build() }
}

const COLUMNS: [number, number][] = [
  [-11, -6],
  [11, -6],
  [-11, 6],
  [11, 6],
  [-4, -15.5],
  [4, -15.5],
]

function Columns() {
  const { stone, glow } = useMemo(columnGeometries, [])
  const spots = useMemo<Spot[]>(() => COLUMNS.map(([x, z]) => ({ at: [x, FLOOR, z] })), [])
  return (
    <>
      <Scatter geometry={stone} spots={spots} />
      <Scatter geometry={glow} spots={spots} glow={1.5} />
      {COLUMNS.map(([x, z]) => (
        // The two far columns glow without lighting anything (fewer lights = faster on phones)
        <Crystal key={`${x}${z}`} position={[x, FLOOR + 5.45, z]} size={1.3} light={z < -10 ? 0 : 12} />
      ))}
    </>
  )
}

/** The balustrade around the terrace: vase-shaped posts, a thick rail, and tall posts with silver crescents */
function Balustrade() {
  const { baluster, post, balusters, posts, rail } = useMemo(() => {
    const baluster = new Sculpt()
      .branch([v3(0, 0.1, 0), v3(0, 0.22, 0)], 0.16, 0.12, PALE, 7, 'stone')
      .branch([v3(0, 0.2, 0), v3(0, 0.42, 0)], 0.09, 0.17, PALE, 7, 'stone')
      .branch([v3(0, 0.42, 0), v3(0, 0.92, 0)], 0.17, 0.07, PALE, 7, 'stone')
      .build()
    const p = new Sculpt()
    p.block([0.8, 0.34, 0.8], [0, 0.12, 0], NIGHT, { bevel: 0.08 })
    p.block([0.58, 1.3, 0.58], [0, 0.85, 0], NIGHT, { bevel: 0.08 })
    p.block([0.78, 0.2, 0.78], [0, 1.52, 0], PALE, { bevel: 0.06 })
    p.add(new SphereGeometry(0.2, 10, 7), SILVER, 'metal', [0, 1.72, 0])
    crescent(p, [0, 2.25, 0], 0.36)
    const post = p.build()
    const r = new Sculpt()
    const balusters: Spot[] = []
    const posts: Spot[] = []
    const n = 8
    const step = (2 * TERRACE) / n
    for (const [ax, az, turn] of [
      [1, 0, 0],
      [0, 1, Math.PI / 2],
    ])
      for (const e of [-1, 1])
        for (let i = 0; i < n; i++) {
          const place = (o: number): V3 => [ax * o + az * e * TERRACE, FLOOR, az * o + ax * e * TERRACE]
          const start = -TERRACE + i * step
          // One post per stretch; each side leaves its last corner to the next side
          posts.push({ at: place(e > 0 === (ax === 1) ? start : start + step), turn: [0, turn, 0] })
          for (let k = 1; k < 7; k++) balusters.push({ at: place(start + (k * step) / 7), scale: [1, 1, 1] })
          const m = place(start + step / 2)
          r.block([step - 0.5, 0.18, 0.46], [m[0], FLOOR + 1.02, m[2]], PALE, { turn: [0, turn, 0], bevel: 0.05, crooked: 0.01 })
          r.block([step - 0.5, 0.14, 0.42], [m[0], FLOOR + 0.06, m[2]], NIGHT, { turn: [0, turn, 0], bevel: 0.04, crooked: 0.01 })
        }
    return { baluster, post, balusters, posts, rail: r.build() }
  }, [])
  return (
    <>
      <Scatter geometry={baluster} spots={balusters} shadow={false} />
      <Scatter geometry={post} spots={posts} />
      <Painted geometry={rail} />
    </>
  )
}

/**
 * A magic portal: a ring of night marble and silver with thorns curling outwards, a crescent on top and
 * gems around it, standing on round steps between two claws; inside, swirling violet light.
 */
function portalGeometries() {
  const s = new Sculpt()
  const glow = new Sculpt()
  const y = PORTALS.plinth + 1.45
  const R = PORTALS.plinthFront
  // Round steps made of wedge blocks around a solid middle
  s.add(new CylinderGeometry(R - 0.3, R - 0.3, PORTALS.plinth, 24), NIGHT, 'stone', [0, PORTALS.plinth / 2, 0])
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    s.block([0.5, PORTALS.plinth, (2 * Math.PI * R) / 14 - 0.05], [Math.cos(a) * (R - 0.2), PORTALS.plinth / 2, Math.sin(a) * (R - 0.2)], i % 2 ? NIGHT : ['#332a54', '#7a6aa8'], { turn: [0, -a, 0], bevel: 0.06 })
  }
  // The ring: marble wedges with a silver rim inside and out
  for (let i = 0; i < 18; i++) {
    const a = ((i + 0.5) / 18) * Math.PI * 2
    s.block([0.36, 0.56, 0.46], [Math.cos(a) * 1.55, y + Math.sin(a) * 1.55, 0], i % 2 ? NIGHT : ['#3a3060', '#8274b4'], { turn: [0, 0, a], bevel: 0.05, crooked: 0.01 })
  }
  s.add(new TorusGeometry(1.36, 0.075, 6, 40), SILVER, 'metal', [0, y, 0.12])
  s.add(new TorusGeometry(1.75, 0.07, 6, 40), SILVER, 'metal', [0, y, 0.05])
  for (let i = 0; i < 9; i++) {
    const a = -0.35 + (i / 8) * (Math.PI + 0.7)
    // Thorns all along the upper part, curling the same way on each side
    const [c, n] = [Math.cos(a), Math.sin(a)]
    const curl = c > 0 ? 0.3 : -0.3
    if (i === 4) continue
    s.horn(v3(c * 1.7, y + n * 1.7, 0), v3(c * 2.15, y + n * 2.15, 0), v3(Math.cos(a + curl) * 2.55, y + Math.sin(a + curl) * 2.55, 0.1), 0.15, { colors: THORN, ridges: false })
    glow.add(new OctahedronGeometry(0.12, 0), GEM, 'plain', [Math.cos(a + 0.2) * 1.56, y + Math.sin(a + 0.2) * 1.56, 0.26])
  }
  crescent(s, [0, y + 2.35, 0], 0.5)
  glow.add(new OctahedronGeometry(0.24, 0), GEM, 'plain', [0, y + 2.35, 0])
  // Big claws holding the ring from below
  for (const e of [-1, 1]) {
    s.horn(v3(e * 1.7, 0.1, 0.35), v3(e * 2.5, y - 0.6, 0.35), v3(e * 1.75, y + 0.35, 0.25), 0.24, { rings: 8, sides: 8, colors: THORN, ridges: false })
    s.block([0.62, 0.42, 0.9], [e * 1.72, 0.2, 0.2], NIGHT, { bevel: 0.08 })
  }
  return { stone: s.build(), glow: glow.build() }
}

const PORTAL_SPOTS: Spot[] = [{ at: [PORTALS.x.w, FLOOR, PORTALS.z] }, { at: [PORTALS.x.b, FLOOR, PORTALS.z] }]

function Portals() {
  const { stone, glow } = useMemo(portalGeometries, [])
  return (
    <>
      <Scatter geometry={stone} spots={PORTAL_SPOTS} />
      <Scatter geometry={glow} spots={PORTAL_SPOTS} glow={1.5} />
      <Swirl x={PORTALS.x.w} />
      <Swirl x={PORTALS.x.b} />
    </>
  )
}

/** The swirling violet light inside a portal */
function Swirl({ x }: { x: number }) {
  const swirl = useRef<ShaderMaterial>(null)
  const lamp = useRef<PointLight>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * TIME_SCALE
    if (swirl.current) swirl.current.uniforms.time.value = t
    if (lamp.current) lamp.current.intensity = 22 * (0.85 + 0.15 * Math.sin(t * 3 + x))
  })
  const uniforms = useMemo(() => ({ time: { value: 0 } }), [])
  return (
    <group position={[x, FLOOR, PORTALS.z]}>
      <group position={[0, PORTALS.plinth + 1.45, 0]}>
        <mesh>
          <circleGeometry args={[1.36, 48]} />
          <shaderMaterial
            ref={swirl}
            uniforms={uniforms}
            transparent
            side={DoubleSide}
            depthWrite={false}
            blending={AdditiveBlending}
            vertexShader={`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`}
            fragmentShader={`
              uniform float time;
              varying vec2 vUv;
              void main(){
                vec2 p = vUv - 0.5;
                float r = length(p) * 2.0;
                float a = atan(p.y, p.x);
                float swirl = sin(a * 4.0 + r * 9.0 - time * 3.0) * 0.5 + 0.5;
                float glow = smoothstep(1.0, 0.0, r);
                vec3 col = mix(vec3(0.35, 0.1, 0.7), vec3(0.95, 0.7, 1.0), swirl * glow);
                gl_FragColor = vec4(col * (0.4 + glow), (0.35 + 0.5 * swirl) * smoothstep(1.0, 0.85, r));
              }
            `}
          />
        </mesh>
      </group>
      <pointLight ref={lamp} position={[0, PORTALS.plinth + 1.4, 1]} color={VIOLET} intensity={22} distance={10} decay={1.6} />
    </group>
  )
}

/** Tiny violet lights drifting over the terrace */
function Motes() {
  const points = useRef<Points>(null)
  const count = 80
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr.set([(rand(i * 3) - 0.5) * 2 * TERRACE, FLOOR + 0.5 + rand(i * 3 + 1) * 5, (rand(i * 3 + 2) - 0.5) * 2 * TERRACE], i * 3)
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
      arr[i * 3] += Math.sin(t * 0.3 + i) * 0.12 * d
      arr[i * 3 + 1] += Math.sin(t * 0.6 + i * 1.7) * 0.1 * d
      arr[i * 3 + 2] += Math.cos(t * 0.27 + i) * 0.12 * d
    }
    attr.needsUpdate = true
  })
  return (
    <points ref={points} raycast={() => null} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial map={dot()} color="#d9a8ff" size={0.22} sizeAttenuation transparent opacity={0.85} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </points>
  )
}

export function ElfArena() {
  const floor = usePbr('Marble006', [10, 10])
  return (
    <>
      <color attach="background" args={['#07060f']} />
      <fog attach="fog" args={['#1a1430', 30, 80]} />

      <ambientLight intensity={0.5} color="#c8c0ff" />
      <hemisphereLight args={['#8a80d0', '#1a1024', 0.9]} />
      {/* Moonlight: silver-blue, from the moon's side */}
      <directionalLight
        position={[9, 16, -14]}
        intensity={2.3}
        color="#d6dcff"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8 * SQUARE}
        shadow-camera-right={8 * SQUARE}
        shadow-camera-top={8 * SQUARE}
        shadow-camera-bottom={-8 * SQUARE}
      />
      <spotLight position={[0, 15, 3]} angle={0.62} penumbra={0.95} intensity={75} distance={30} decay={1.2} color="#f0ecff" />
      <Environment resolution={256} environmentIntensity={0.6}>
        <Lightformer form="rect" intensity={1.6} color="#b8b0ff" position={[6, 8, -8]} scale={[12, 6, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#b366ff" position={[0, -2, 8]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} />
      </Environment>

      {/* The painted city of the dark elves under the moon (author, ChatGPT) */}
      <SkyPanorama url={asset('/arenas/zamek-panorama.jpg')} horizonRow={0.66} copies={4} offset={0.5} horizonDrop={4} brightness={0.95} topColor="#0a0820" bottomColor="#6a52a0" />
      {/* The terrace: big black marble slabs */}
      <mesh position={[0, FLOOR - 0.25, 0]} receiveShadow raycast={() => null}>
        <boxGeometry args={[2 * TERRACE, 0.5, 2 * TERRACE]} />
        <meshStandardMaterial {...marble(floor, '#9a8cc0', 0.6)} envMapIntensity={0.5} />
      </mesh>
      <Balustrade />
      <Columns />
      <Portals />
      <Motes />
    </>
  )
}

/** Corners of the dais, where the fire bowls stand */
const CORNERS = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => [sx * (SLAB + 0.32), sz * (SLAB + 0.32)]))

/**
 * The dais under the board: a border of pale marble with silver diamonds (open where the armies come
 * in), a stepped edge with gems and low thorns, silver-clawed fire bowls, and marble ramps.
 */
function daisGeometries() {
  const s = new Sculpt()
  const glow = new Sculpt()
  alongRim(0.52, 1.3, (x, z, length, along, i) => {
    const flat = along === 'x'
    s.block(flat ? [length - 0.025, 0.24, 0.5] : [0.5, 0.24, length - 0.025], [x, 0.1, z], i % 2 ? '#b8aed4' : '#a398c4', { bevel: 0.055, crooked: 0.006 })
    if (i % 2) s.block([0.22, 0.05, 0.22], [x, 0.22, z], SILVER, { grain: 'metal', turn: [0, Math.PI / 4, 0], bevel: 0.02, crooked: 0 })
    else s.block(flat ? [length * 0.6, 0.04, 0.07] : [0.07, 0.04, length * 0.6], [x, 0.22, z], SILVER, { grain: 'metal', bevel: 0.015, crooked: 0 })
  })
  // The stepped edge: dark blocks, a silver band, gems and small thorns between them
  const edge = SLAB + 0.55
  const n = 9
  const l = (2 * edge) / n
  for (let i = 0; i < n; i++)
    for (const e of [-1, 1]) {
      const o = -edge + (i + 0.5) * l
      const shade: [string, string] = i % 2 ? NIGHT : ['#332a54', '#7a6aa8']
      s.block([l - 0.03, 0.44, 0.6], [o, -0.2, e * (edge - 0.2)], shade, { bevel: 0.07, crooked: 0.012 })
      s.block([0.6, 0.44, l - 0.03], [e * (edge - 0.2), -0.21, o], shade, { bevel: 0.07, crooked: 0.012 })
      if (i % 2) glow.add(new OctahedronGeometry(0.13, 0), GEM, 'plain', [o, -0.18, e * (edge + 0.12)])
      else s.horn(v3(o, -0.3, e * (edge + 0.05)), v3(o, -0.25, e * (edge + 0.5)), v3(o, 0.12, e * (edge + 0.5)), 0.09, { rings: 5, sides: 6, colors: THORN, ridges: false })
    }
  for (const e of [-1, 1]) {
    s.block([2 * edge + 0.3, 0.07, 0.07], [0, -0.37, e * (edge + 0.12)], SILVER, { grain: 'metal', bevel: 0.02, crooked: 0 })
    s.block([0.07, 0.07, 2 * edge + 0.3], [e * (edge + 0.12), -0.37, 0], SILVER, { grain: 'metal', bevel: 0.02, crooked: 0 })
  }
  // Fire bowls: a silver cup held by four thorns
  for (const [x, z] of CORNERS)
    s.within([x, 0, z], Math.PI / 4, 1, () => {
      s.block([0.56, 0.2, 0.56], [0, 0.08, 0], NIGHT, { bevel: 0.06 })
      s.branch([v3(0, 0.12, 0), v3(0, 0.28, 0), v3(0, 0.5, 0)], 0.1, 0.38, SILVER, 10, 'metal')
      s.add(new TorusGeometry(0.37, 0.045, 5, 14), SILVER, 'metal', [0, 0.51, 0], [Math.PI / 2, 0, 0])
      for (let i = 0; i < 4; i++) {
        const [c, k] = [Math.cos((i / 4) * Math.PI * 2), Math.sin((i / 4) * Math.PI * 2)]
        s.horn(v3(c * 0.2, 0.14, k * 0.2), v3(c * 0.8, 0.4, k * 0.8), v3(c * 0.46, 0.98, k * 0.46), 0.07, { rings: 6, sides: 5, colors: THORN, ridges: false })
      }
    })
  // Ramps of wide marble slabs with silver edges
  for (const color of ['w', 'b'] as const) {
    const side = ENTRANCE.side[color]
    const lane = ENTRANCE.laneZ[color]
    const x0 = side * (ENTRANCE.edge - 0.1)
    const run = side * (PORTALS.rampFoot - ENTRANCE.edge + 0.1)
    const drop = FLOOR - 0.02
    const tilt = Math.atan2(drop, Math.abs(run)) * side
    const m = 4
    for (let i = 0; i < m; i++)
      s.block([Math.abs(run) / m - 0.02, 0.26, 1.9], [x0 + (run * (i + 0.5)) / m, -0.09 + (drop * (i + 0.5)) / m, lane], i % 2 ? '#5a4e84' : '#6a5c98', { turn: [0, 0, tilt], bevel: 0.05, crooked: 0.008 })
    for (const e of [-1, 1]) s.block([Math.abs(run), 0.3, 0.12], [x0 + run / 2, -0.07 + drop / 2, lane + e * 0.98], SILVER, { grain: 'metal', turn: [0, 0, tilt], bevel: 0.03, crooked: 0 })
  }
  return { stone: s.build(), glow: glow.build() }
}

/** A violet carpet with a silver border and crescents, from a portal to the ramp */
function carpetTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 1024
  const g = canvas.getContext('2d')!
  g.fillStyle = '#3c1a6a'
  g.fillRect(0, 0, 256, 1024)
  g.lineCap = 'round'
  for (let i = 0; i < 170; i++) {
    g.strokeStyle = rand(i) > 0.5 ? 'rgba(170,110,255,0.14)' : 'rgba(14,2,40,0.22)'
    g.lineWidth = 6 + rand(i + 0.3) * 16
    const x = rand(i + 0.6) * 256
    const y = rand(i + 0.8) * 1024
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + (rand(i + 0.9) - 0.5) * 20, y + 50 + rand(i + 0.1) * 90)
    g.stroke()
  }
  for (const [inset, width, color] of [
    [10, 14, '#1c0c38'],
    [24, 9, '#c0c2e0'],
    [40, 4, '#8a86b8'],
  ] as [number, number, string][]) {
    g.strokeStyle = color
    g.lineWidth = width
    g.strokeRect(inset, inset, 256 - 2 * inset, 1024 - 2 * inset)
  }
  // Crescents and diamonds down the middle
  for (let i = 0; i < 6; i++) {
    const y = 110 + i * 161
    g.fillStyle = '#c0c2e0'
    if (i % 2) {
      g.beginPath()
      g.moveTo(128, y - 36)
      g.lineTo(152, y)
      g.lineTo(128, y + 36)
      g.lineTo(104, y)
      g.fill()
    } else {
      g.beginPath()
      g.arc(128, y, 40, 0.25, Math.PI - 0.25)
      g.quadraticCurveTo(128, y + 34, 128 + Math.cos(0.25) * 40, y + Math.sin(0.25) * 40)
      g.fill()
    }
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/** A violet flame with its flickering light */
function VioletFire({ position }: { position: V3 }) {
  const lamp = useRef<PointLight>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * TIME_SCALE
    if (lamp.current) lamp.current.intensity = 10 * (0.86 + 0.14 * Math.sin(t * 5 + position[0] + position[2]))
  })
  return (
    <group position={position}>
      <Flame position={[0, 0, 0]} size={1} kind="violet" />
      <pointLight ref={lamp} position={[0, 0.6, 0]} color={VIOLET} intensity={10} distance={12} decay={1.6} />
    </group>
  )
}

/** The dais the board stands on, its violet fires, and carpets from the portals */
export function ElfPlatform() {
  const { stone, glow } = useMemo(daisGeometries, [])
  const carpet = useMemo(carpetTexture, [])
  return (
    <>
      {/* The solid middle, hidden between the blocks and under the squares */}
      <mesh position={[0, -0.22, 0]} receiveShadow raycast={() => null}>
        <boxGeometry args={[2 * SLAB + 0.4, 0.44, 2 * SLAB + 0.4]} />
        <meshStandardMaterial color="#2a2240" roughness={0.8} />
      </mesh>
      <Painted geometry={stone} />
      <Glowing geometry={glow} strength={1.5} />
      {CORNERS.map(([x, z]) => (
        <VioletFire key={`${x}${z}`} position={[x, 0.46, z]} />
      ))}
      {(['w', 'b'] as const).map((color) => {
        const from = PORTALS.z + PORTALS.plinthFront
        const to = ENTRANCE.laneZ[color] + 0.95
        return (
          <mesh key={color} position={[PORTALS.x[color], FLOOR + 0.012, (from + to) / 2]} rotation-x={-Math.PI / 2} receiveShadow raycast={() => null}>
            <planeGeometry args={[2, to - from]} />
            <meshStandardMaterial map={carpet} roughness={0.9} />
          </mesh>
        )
      })}
    </>
  )
}
