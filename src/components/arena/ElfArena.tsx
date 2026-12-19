import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox } from '@react-three/drei'
import { AdditiveBlending, BufferAttribute, DoubleSide, ExtrudeGeometry, InstancedMesh, Object3D, PointLight, Points, Shape, type Mesh, type ShaderMaterial, type Texture } from 'three'
import { SQUARE } from '../../game/coords'
import { TIME_SCALE } from '../../game/time'
import { ENTRANCE, PORTALS } from '../../game/choreography'
import { SkyDome, paintedSky } from './SkyPanorama'
import { usePbr } from './pbr'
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

const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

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

/** A slender column of dark marble with a silver cap and a crystal floating above it */
function Column({ position, light = 12 }: { position: [number, number, number]; light?: number }) {
  const stone = usePbr('Marble006', [1, 3])
  return (
    <group position={position}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.6, 0.7, 0.4, 12]} />
        <meshStandardMaterial {...marble(stone, '#2a2236')} />
      </mesh>
      <mesh position={[0, 2.4, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.4, 4.2, 12]} />
        <meshStandardMaterial {...marble(stone, '#3a3048')} />
      </mesh>
      <mesh position={[0, 4.6, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.4, 0.3, 12]} />
        <meshStandardMaterial color="#c8c8dc" metalness={0.9} roughness={0.25} />
      </mesh>
      <Crystal position={[0, 5.5, 0]} size={1.1} light={light} />
    </group>
  )
}

/** The balustrade around the terrace: small posts and a marble rail on the four sides. Posts in one draw. */
function Balustrade() {
  const stone = usePbr('Marble006', [6, 0.3])
  const posts = useRef<InstancedMesh>(null)
  const spots = useMemo(() => {
    const out: [number, number][] = []
    const step = 0.55
    for (let i = -TERRACE; i <= TERRACE + 0.01; i += step) {
      out.push([i, -TERRACE], [i, TERRACE], [-TERRACE, i], [TERRACE, i])
    }
    return out
  }, [])
  useLayoutEffect(() => {
    const m = posts.current
    if (!m) return
    const o = new Object3D()
    spots.forEach(([x, z], i) => {
      o.position.set(x, FLOOR + 0.5, z)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  }, [spots])
  return (
    <>
      <instancedMesh ref={posts} args={[undefined, undefined, spots.length]} castShadow raycast={() => null}>
        <cylinderGeometry args={[0.09, 0.13, 1, 8]} />
        <meshStandardMaterial color="#cfc8dc" roughness={0.35} />
      </instancedMesh>
      {[
        [0, -TERRACE, 2 * TERRACE + 0.4, 0.4],
        [0, TERRACE, 2 * TERRACE + 0.4, 0.4],
        [-TERRACE, 0, 0.4, 2 * TERRACE + 0.4],
        [TERRACE, 0, 0.4, 2 * TERRACE + 0.4],
      ].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, FLOOR + 1.05, z]} castShadow receiveShadow raycast={() => null}>
          <boxGeometry args={[w, 0.14, d]} />
          <meshStandardMaterial {...marble(stone, '#e0dcea', 0.35)} />
        </mesh>
      ))}
    </>
  )
}

/** A slender castle spire: a tall dark tower, a pointed roof and a few lit windows */
function Spire({ position, height, radius }: { position: [number, number, number]; height: number; radius: number }) {
  const windows = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        y: height * (0.3 + rand(position[0] * 7 + i) * 0.6),
        a: rand(position[2] * 3 + i * 11) * Math.PI * 2,
      })),
    [height, position],
  )
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[radius * 0.85, radius, height, 10]} />
        <meshStandardMaterial color="#241c30" roughness={0.8} />
      </mesh>
      <mesh position={[0, height + radius * 1.6, 0]} castShadow>
        <coneGeometry args={[radius * 1.15, radius * 3.2, 10]} />
        <meshStandardMaterial color="#3a2a55" roughness={0.6} metalness={0.3} />
      </mesh>
      {windows.map((w, i) => (
        <mesh key={i} position={[Math.sin(w.a) * radius * 0.88, w.y, Math.cos(w.a) * radius * 0.88]} rotation-y={w.a}>
          <planeGeometry args={[0.35, 0.7]} />
          <meshBasicMaterial color="#e0a8ff" toneMapped={false} side={DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}

/** A magic portal: a silver ring standing on a round step, filled with swirling violet light */
function Portal({ x }: { x: number }) {
  const stone = usePbr('Marble006', [1, 1])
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
      <mesh position={[0, PORTALS.plinth / 2, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[PORTALS.plinthFront, PORTALS.plinthFront + 0.15, PORTALS.plinth, 32]} />
        <meshStandardMaterial {...marble(stone, '#2e2640')} />
      </mesh>
      <group position={[0, PORTALS.plinth + 1.45, 0]}>
        <mesh castShadow>
          <torusGeometry args={[1.35, 0.12, 12, 48]} />
          <meshStandardMaterial color="#d0d0e4" metalness={0.95} roughness={0.2} />
        </mesh>
        <mesh scale={[1, 1.06, 1]}>
          <circleGeometry args={[1.3, 48]} />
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
  // Night: deep blue-violet sky, a big pale moon, far dark mountains
  const sky = useMemo(
    () =>
      paintedSky({
        sky: ['#05040f', '#1a1238', '#3a2a6a'],
        glow: 'rgba(170,150,255,0.45)',
        glowAt: 0.62,
        moon: '#eae6ff',
        stars: 420,
        mountains: ['#241a40', '#140e26'],
      }),
    [],
  )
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

      <SkyDome picture={sky} topColor="#05040f" bottomColor="#140e26" />
      {/* The terrace: big black marble slabs */}
      <mesh position={[0, FLOOR - 0.25, 0]} receiveShadow raycast={() => null}>
        <boxGeometry args={[2 * TERRACE, 0.5, 2 * TERRACE]} />
        <meshStandardMaterial {...marble(floor, '#9a8cc0', 0.6)} envMapIntensity={0.5} />
      </mesh>
      <Balustrade />
      {[
        [-11, -6],
        [11, -6],
        [-11, 6],
        [11, 6],
        [-4, -15.5],
        [4, -15.5],
      ].map(([x, z]) => (
        // The two far columns glow without lighting anything (fewer lights = faster on phones)
        <Column key={`${x}${z}`} position={[x, FLOOR, z]} light={z < -10 ? 0 : 12} />
      ))}
      <Portal x={PORTALS.x.w} />
      <Portal x={PORTALS.x.b} />
      {/* The castle behind the terrace */}
      <Spire position={[0, FLOOR - 6, -28]} height={22} radius={2.2} />
      <Spire position={[-9, FLOOR - 6, -25]} height={16} radius={1.6} />
      <Spire position={[9, FLOOR - 6, -25]} height={17} radius={1.6} />
      <Spire position={[-18, FLOOR - 6, -20]} height={13} radius={1.3} />
      <Spire position={[18, FLOOR - 6, -21]} height={14} radius={1.3} />
      <Spire position={[-25, FLOOR - 6, -6]} height={11} radius={1.2} />
      <Spire position={[25, FLOOR - 6, -8]} height={12} radius={1.2} />
      <Motes />
    </>
  )
}

/** Purple-flamed braziers: a silver bowl with a violet crystal fire */
function Brazier({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.14, 0.5, 8]} />
        <meshStandardMaterial color="#c0c0d4" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.36, 0.18, 0.2, 12]} />
        <meshStandardMaterial color="#c0c0d4" metalness={0.9} roughness={0.25} />
      </mesh>
      <Crystal position={[0, 0.95, 0]} size={0.7} light={10} />
    </group>
  )
}

/**
 * The dais the board stands on: black marble with a silver edge, a lighter rim around the board
 * (open on the left and right where the armies come in), braziers on the corners and marble ramps.
 */
export function ElfPlatform() {
  const stone = usePbr('Marble006', [2, 2])
  const rim = usePbr('Marble006', [4, 0.4])
  const corner = SLAB + 0.25
  const ramp = useMemo(() => {
    const length = PORTALS.rampFoot - ENTRANCE.edge
    const s = new Shape()
    s.moveTo(-0.3, FLOOR)
    s.lineTo(length, FLOOR)
    s.lineTo(0, 0.04)
    s.lineTo(-0.3, 0.04)
    s.lineTo(-0.3, FLOOR)
    const g = new ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: false })
    g.translate(0, 0, -0.95)
    return g
  }, [])
  const rims = useMemo(() => {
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
  return (
    <>
      <RoundedBox args={[2 * (SLAB + 0.5), 0.46, 2 * (SLAB + 0.5)]} radius={0.05} smoothness={2} position={[0, 0.02 - 0.23, 0]} receiveShadow castShadow>
        <meshStandardMaterial {...marble(stone, '#2a2236')} />
      </RoundedBox>
      {/* Silver band around the dais */}
      <mesh position={[0, -0.08, 0]}>
        <boxGeometry args={[2 * (SLAB + 0.52), 0.06, 2 * (SLAB + 0.52)]} />
        <meshStandardMaterial color="#d0d0e4" metalness={0.95} roughness={0.2} />
      </mesh>
      {rims.map((r, i) => (
        <RoundedBox key={i} args={[r.w, 0.22, r.d]} radius={0.05} smoothness={2} position={[r.x, 0.1, r.z]} castShadow receiveShadow>
          <meshStandardMaterial {...marble(rim, '#d8d2e6', 0.3)} />
        </RoundedBox>
      ))}
      {[
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ].map(([sx, sz]) => (
        <Brazier key={`${sx}${sz}`} position={[sx * corner, 0.02, sz * corner]} />
      ))}
      {(['w', 'b'] as const).map((color) => {
        const px = PORTALS.x[color]
        const lane = ENTRANCE.laneZ[color]
        const from = PORTALS.z + PORTALS.plinthFront
        const to = lane + 0.95
        return (
          <group key={color}>
            {/* A silver-edged walkway from the portal to the dais */}
            <mesh position={[px, FLOOR + 0.012, (from + to) / 2]} rotation-x={-Math.PI / 2} receiveShadow raycast={() => null}>
              <planeGeometry args={[2, to - from]} />
              <meshStandardMaterial color="#544a6e" roughness={0.3} metalness={0.2} />
            </mesh>
            <mesh geometry={ramp} position={[ENTRANCE.side[color] * ENTRANCE.edge, 0, lane]} rotation-y={color === 'w' ? Math.PI : 0} receiveShadow castShadow raycast={() => null}>
              <meshStandardMaterial {...marble(rim, '#3a3250', 0.3)} />
            </mesh>
          </group>
        )
      })}
    </>
  )
}
