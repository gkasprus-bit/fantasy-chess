import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  Euler,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector3,
  type BufferAttribute,
  type BufferGeometry,
  type Mesh,
  type Texture,
} from 'three'
import { TIME_SCALE } from '../../game/time'
import { rand, type V3 } from './sculpt'

/** Materials, flames and helpers for things made with Sculpt (see sculpt.ts) */

let brush: Texture | null = null
/** The shared brush-stroke picture, light greys that multiply the painted colours: wood, stone, metal, plain */
export function brushTexture(): Texture {
  if (brush) return brush
  const S = 1024
  const C = S / 2
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = S
  const g = canvas.getContext('2d')!
  g.lineCap = 'round'
  g.lineJoin = 'round'
  const cell = (x: number, y: number, base: string, draw: () => void) => {
    g.save()
    g.translate(x, y)
    g.beginPath()
    g.rect(0, 0, C, C)
    g.clip()
    g.fillStyle = base
    g.fillRect(0, 0, C, C)
    draw()
    g.restore()
  }
  let seed = 1
  const r = () => rand(seed++ * 0.731)
  /** A soft curved stroke */
  const stroke = (x: number, y: number, dx: number, dy: number, width: number, color: string) => {
    g.strokeStyle = color
    g.lineWidth = width
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(x + dx / 2 + (r() - 0.5) * 26, y + dy / 2 + (r() - 0.5) * 26, x + dx, y + dy)
    g.stroke()
  }
  // Wood (top left): long strokes, a few deep dark cracks with a lit edge, knots
  cell(0, 0, '#d2d2d2', () => {
    for (let i = 0; i < 130; i++) stroke(r() * C, r() * C - 80, 0, 90 + r() * 200, 4 + r() * 12, r() > 0.5 ? 'rgba(255,255,255,0.2)' : 'rgba(60,50,50,0.16)')
    for (let i = 0; i < 13; i++) {
      const [x, y, l] = [r() * C, r() * C - 60, 90 + r() * 230]
      stroke(x + 5, y, 0, l, 4, 'rgba(255,255,255,0.5)')
      stroke(x, y, 0, l, 6, 'rgba(40,28,28,0.62)')
    }
    for (let i = 0; i < 4; i++) {
      const [x, y] = [50 + r() * (C - 100), 50 + r() * (C - 100)]
      for (const [k, color] of [
        [24, 'rgba(255,255,255,0.35)'],
        [18, 'rgba(50,36,36,0.55)'],
        [9, 'rgba(190,180,180,0.7)'],
      ] as [number, string][]) {
        g.fillStyle = color
        g.beginPath()
        g.ellipse(x, y, k * 0.7, k, 0, 0, Math.PI * 2)
        g.fill()
      }
    }
  })
  // Stone (top right): big soft blotches, chips, cracks with a lit lower edge
  cell(C, 0, '#d4d4d4', () => {
    for (let i = 0; i < 70; i++) {
      const [x, y, k] = [r() * C, r() * C, 26 + r() * 70]
      const b = g.createRadialGradient(x, y, 0, x, y, k)
      b.addColorStop(0, r() > 0.5 ? 'rgba(255,255,255,0.3)' : 'rgba(70,64,80,0.24)')
      b.addColorStop(1, 'rgba(128,128,128,0)')
      g.fillStyle = b
      g.fillRect(x - k, y - k, 2 * k, 2 * k)
    }
    for (let i = 0; i < 46; i++) stroke(r() * C, r() * C, (r() - 0.5) * 80, (r() - 0.5) * 30, 5 + r() * 10, r() > 0.5 ? 'rgba(255,255,255,0.2)' : 'rgba(60,54,70,0.18)')
    for (let i = 0; i < 6; i++) {
      let [x, y] = [r() * C, r() * C]
      for (let k = 0; k < 4; k++) {
        const [dx, dy] = [(r() - 0.5) * 90, 18 + r() * 40]
        stroke(x + 4, y + 4, dx, dy, 4, 'rgba(255,255,255,0.45)')
        stroke(x, y, dx, dy, 6 - k, 'rgba(38,32,46,0.6)')
        x += dx
        y += dy
      }
    }
  })
  // Metal (bottom left): hammer marks and slanted shine
  cell(0, C, '#c4c4c4', () => {
    for (let i = 0; i < 5; i++) stroke(i * 130 - 90, C + 20, 190, -C - 40, 26 + r() * 26, 'rgba(255,255,255,0.3)')
    for (let i = 0; i < 90; i++) {
      const [x, y, k] = [r() * C, r() * C, 7 + r() * 13]
      g.fillStyle = 'rgba(50,46,60,0.2)'
      g.beginPath()
      g.arc(x, y, k, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = 'rgba(255,255,255,0.26)'
      g.beginPath()
      g.arc(x - 2, y + 3, k * 0.72, 0, Math.PI * 2)
      g.fill()
    }
  })
  // Plain (bottom right): barely visible strokes
  cell(C, C, '#ececec', () => {
    for (let i = 0; i < 90; i++) stroke(r() * C, r() * C, (r() - 0.5) * 60, 30 + r() * 70, 5 + r() * 12, r() > 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(80,70,80,0.1)')
  })
  brush = new CanvasTexture(canvas)
  brush.colorSpace = SRGBColorSpace
  brush.anisotropy = 4
  return brush
}

const noRay = () => null

function PaintedMaterial() {
  return <meshStandardMaterial map={brushTexture()} vertexColors roughness={0.85} envMapIntensity={0.4} />
}

/** A sculpted thing standing in one place */
export function Painted({ geometry, position, rotation, shadow = true }: { geometry: BufferGeometry; position?: V3; rotation?: V3; shadow?: boolean }) {
  return (
    <mesh geometry={geometry} position={position} rotation={rotation} castShadow={shadow} receiveShadow raycast={noRay}>
      <PaintedMaterial />
    </mesh>
  )
}

/** Parts that shine by themselves (crystals, runes, lantern glass) */
export function Glowing({ geometry, position, rotation, strength = 1.6 }: { geometry: BufferGeometry; position?: V3; rotation?: V3; strength?: number }) {
  return (
    <mesh geometry={geometry} position={position} rotation={rotation} raycast={noRay}>
      <meshBasicMaterial vertexColors color={[strength, strength, strength]} toneMapped={false} />
    </mesh>
  )
}

export type Spot = { at: V3; turn?: V3; scale?: number | V3 }

/** The same sculpted thing in many places, in one draw */
export function Scatter({ geometry, spots, glow = 0, shadow = true }: { geometry: BufferGeometry; spots: Spot[]; glow?: number; shadow?: boolean }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = mesh.current
    if (!m) return
    const matrix = new Matrix4()
    spots.forEach(({ at, turn = [0, 0, 0], scale = 1 }, i) => {
      const s = typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale)
      m.setMatrixAt(i, matrix.compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), s))
    })
    m.instanceMatrix.needsUpdate = true
    m.computeBoundingSphere()
  }, [spots])
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, spots.length]} castShadow={shadow && !glow} receiveShadow={!glow} raycast={noRay}>
      {glow ? <meshBasicMaterial vertexColors color={[glow, glow, glow]} toneMapped={false} /> : <PaintedMaterial />}
    </instancedMesh>
  )
}

/** Flame colours, from the edge to the core */
const FLAMES = {
  fire: ['#c2280a', '#ff7a14', '#ffd45a'],
  ghost: ['#0c7a48', '#36e08a', '#d8ffe4'],
  violet: ['#5a14b0', '#b04cff', '#f2d6ff'],
} as const

const flameShape = new PlaneGeometry(1, 1, 1, 1).translate(0, 0.5, 0)
const flameMaterials = new Map<keyof typeof FLAMES, ShaderMaterial>()

/** One material per colour for all flames; each flame flickers differently because of where it stands */
function flameMaterial(kind: keyof typeof FLAMES) {
  const known = flameMaterials.get(kind)
  if (known) return known
  const [edge, body, core] = FLAMES[kind].map((c) => new Color(c))
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { time: { value: 0 }, edge: { value: edge }, body: { value: body }, core: { value: core } },
    vertexShader: `
      varying vec2 vUv; varying float vSeed;
      void main(){
        vUv = uv;
        vec4 foot = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vSeed = foot.x * 1.7 + foot.z * 2.3;
        float w = length(modelMatrix[0].xyz), h = length(modelMatrix[1].xyz);
        // Always turned to the camera; from above it leans back a little, so it doesn't look flat
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 up = normalize(mix(vec3(0.0, 1.0, 0.0), camUp, 0.55));
        gl_Position = projectionMatrix * viewMatrix * vec4(foot.xyz + right * position.x * w + up * position.y * h, 1.0);
      }`,
    fragmentShader: `
      uniform float time; uniform vec3 edge, body, core;
      varying vec2 vUv; varying float vSeed;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
      }
      void main(){
        float y = vUv.y;
        float n = noise(vec2(vUv.x * 5.0 + vSeed, y * 3.0 - time * 2.6)) * 0.65 + noise(vec2(vUv.x * 11.0 - vSeed, y * 6.0 - time * 4.2)) * 0.35;
        float x = (vUv.x - 0.5) * 2.0 + (n - 0.5) * y * 0.9 + sin(time * 3.0 + vSeed + y * 4.0) * 0.1 * y;
        // A drop shape: round at the bottom, tongues at the top
        float width = 0.78 * sqrt(clamp(y * 7.0, 0.0, 1.0)) * pow(1.0 - y, 0.75);
        float f = (width - abs(x)) + (n - 0.55) * (0.25 + y * 0.9);
        // Three flat colours with crisp borders, like painted fire
        float a = smoothstep(0.0, 0.05, f) * smoothstep(1.0, 0.92, y);
        vec3 c = mix(edge * 1.5, body * 1.7, smoothstep(0.13, 0.18, f));
        c = mix(c, core * 1.9, smoothstep(0.36, 0.43, f - y * 0.35));
        if (a < 0.02) discard;
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  })
  flameMaterials.set(kind, m)
  return m
}

/** A flickering painted flame, `size` metres tall */
export function Flame({ position, size = 1, kind = 'fire' }: { position: V3; size?: number; kind?: keyof typeof FLAMES }) {
  const material = useMemo(() => flameMaterial(kind), [kind])
  useFrame(({ clock }) => {
    material.uniforms.time.value = clock.elapsedTime * TIME_SCALE
  })
  return <mesh geometry={flameShape} material={material} position={position} scale={[size * 0.8, size, 1]} raycast={noRay} frustumCulled={false} renderOrder={2} />
}

/**
 * Glowing mist filling a doorway: thick and bright at the ground, dark at the top, slowly rolling. It hides the
 * pieces waiting behind it. `colors`: the dark, the mist, its brightest wisps; `arch` rounds off the top.
 */
export function DoorGlow({ size, position, colors, arch = false }: { size: [number, number]; position: V3; colors: [string, string, string]; arch?: boolean }) {
  const [w, h] = size
  const material = useMemo(
    () =>
      new ShaderMaterial({
        toneMapped: false,
        side: DoubleSide,
        uniforms: { time: { value: 0 }, seed: { value: position[0] + position[2] }, low: { value: new Color(colors[0]) }, mist: { value: new Color(colors[1]) }, high: { value: new Color(colors[2]) } },
        vertexShader: `varying vec2 vP; void main(){ vP = vec2(position.x / ${(w / 2).toFixed(3)}, position.y / ${h.toFixed(3)}); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float time, seed; uniform vec3 low, mist, high;
          varying vec2 vP;
          float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
          float noise(vec2 p){
            vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
          }
          void main(){
            float n = noise(vec2(vP.x * 1.7 + seed, vP.y * 2.6 - time * 0.45)) * 0.6 + noise(vec2(vP.x * 4.0 - time * 0.2, vP.y * 6.0 - time * 0.9 + seed)) * 0.4;
            float thick = 1.12 - vP.y * 1.05 + (n - 0.5) * 0.95 - vP.x * vP.x * 0.35;
            vec3 c = mix(low, mist, smoothstep(0.1, 0.65, thick));
            c = mix(c, high, smoothstep(0.72, 1.15, thick));
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [w, h, ...colors],
  )
  const geometry = useMemo(() => {
    const o = new Shape()
    const r = arch ? w / 2 : 0
    o.moveTo(-w / 2, 0)
    o.lineTo(-w / 2, h - r)
    if (arch) o.absarc(0, h - r, r, Math.PI, 0, true)
    else o.lineTo(w / 2, h)
    o.lineTo(w / 2, 0)
    return new ShapeGeometry(o, 12)
  }, [w, h, arch])
  useFrame(({ clock }) => {
    material.uniforms.time.value = clock.elapsedTime * TIME_SCALE
  })
  return <mesh geometry={geometry} material={material} position={position} raycast={noRay} />
}

/** A cloth hanging from its upper edge (at `position`) and moving in the wind */
export function HangingCloth({ map, size, position, seed }: { map: Texture; size: [number, number]; position: V3; seed: number }) {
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

let poolPicture: Texture | null = null
/** A very soft round glow (fades out slowly, so no edge shows on the ground) */
function poolTexture() {
  if (poolPicture) return poolPicture
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const g = canvas.getContext('2d')!
  const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (let i = 0; i <= 10; i++) glow.addColorStop(i / 10, `rgba(255,255,255,${(1 - i / 10) ** 2.4})`)
  g.fillStyle = glow
  g.fillRect(0, 0, 128, 128)
  poolPicture = new CanvasTexture(canvas)
  return poolPicture
}

/**
 * Soft pools of light on the ground under lamps and glowing things ([x, z, width] each). Not real lights,
 * so there can be many of them without slowing phones down.
 */
export function GlowPools({ spots, y, color }: { spots: V3[]; y: number; color: V3 }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = mesh.current
    if (!m) return
    const flat = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0))
    spots.forEach(([x, z, w], i) => m.setMatrixAt(i, new Matrix4().compose(new Vector3(x, y, z), flat, new Vector3(w, w, 1))))
    m.instanceMatrix.needsUpdate = true
    m.computeBoundingSphere()
  }, [spots, y])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, spots.length]} raycast={noRay}>
      <planeGeometry />
      <meshBasicMaterial map={poolTexture()} color={color} transparent blending={AdditiveBlending} depthWrite={false} />
    </instancedMesh>
  )
}
