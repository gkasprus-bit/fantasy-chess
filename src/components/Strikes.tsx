import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, Color, DoubleSide, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Quaternion, ShaderMaterial, Vector3 } from 'three'
import type { Damage, Strike } from '../game/weapons'
import { now as gameNow } from '../game/time'
import { TRAIL_MATERIAL } from './models/Trail'

/** A blow that has just landed: where, when, which way (on the ground) and of what kind */
export type Hit = { id: number; x: number; y: number; z: number; dir: [number, number]; strike: Strike; born: number }
/** A magic bolt on its way from the staff to the victim */
export type Bolt = { id: number; from: [number, number, number]; to: [number, number, number]; at: number; until: number; color: string }

const noRay = () => null
const PLANE = new PlaneGeometry(2, 2)
const DOT = new PlaneGeometry(0.001, 0.001)
DOT.setAttribute('color', new BufferAttribute(new Float32Array(12), 3))
/** The pictures the shader below can draw */
const LOOK = { slash: 0, crush: 1, pierce: 2, magic: 3, ring: 4, bolt: 5 }
/** How long each flash lasts (seconds) and how big it is (board units, for power 1) */
const FLASH: Record<Damage, { life: number; size: number }> = {
  slash: { life: 0.42, size: 0.5 },
  crush: { life: 0.36, size: 0.48 },
  pierce: { life: 0.36, size: 0.55 },
  magic: { life: 0.65, size: 0.72 },
}

/** One small program draws every flash: a painted crescent, a star, a streak, a burst of magic, a ring on the ground */
function glare(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    forceSinglePass: true,
    blending: AdditiveBlending,
    toneMapped: false,
    uniforms: { look: { value: 0 }, t: { value: 0 }, seed: { value: 0 }, color: { value: new Color() } },
    vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 p;
      uniform float look; uniform float t; uniform float seed; uniform vec3 color;
      float bump(float a) { return sin(a * 3.0 + seed) * 0.5 + sin(a * 7.0 - seed * 2.0) * 0.3 + sin(a * 13.0 + seed * 5.0) * 0.2; }
      void main() {
        float r = length(p);
        float a = atan(p.y, p.x);
        float fade = 1.0 - smoothstep(0.35, 1.0, t);
        float core = 0.0; float halo = 0.0;
        if (look < 0.5) {
          // The path of the blade: a crescent that is drawn quickly and thins out
          float d = length(p - vec2(0.0, -0.75)) - 1.1;
          float w = 0.17 * max(0.0, 1.0 - p.x * p.x * 1.25) * (1.0 - 0.6 * t);
          float sweep = 1.0 - smoothstep(-0.1, 0.1, p.x - mix(-1.1, 1.4, min(1.0, t * 4.0)));
          core = (1.0 - smoothstep(w * 0.25, w * 0.55, abs(d + w * 0.3))) * step(0.004, w) * sweep;
          halo = (1.0 - smoothstep(0.0, w * 1.6 + 0.001, abs(d))) * sweep * 0.7;
        } else if (look < 1.5) {
          // Impact star with uneven rays
          float grow = 1.0 - pow(1.0 - min(1.0, t * 3.5), 3.0);
          float ray = (0.5 + 0.35 * bump(a * 2.0)) * (0.35 + 0.65 * pow(abs(cos(a * 4.0 + seed)), 5.0));
          float edge = ray * grow;
          core = 1.0 - smoothstep(edge * 0.45, edge * 0.6, r);
          halo = (1.0 - smoothstep(edge * 0.6, edge + 0.02, r)) * 0.8;
        } else if (look < 2.5) {
          // A streak straight through the body and a small star where it went in
          float head = mix(-0.9, 1.0, min(1.0, t * 4.0));
          float tail = mix(-0.9, 0.8, smoothstep(0.15, 0.9, t));
          float w = 0.055 * smoothstep(tail, head, p.x) * (1.0 - smoothstep(head - 0.05, head, p.x));
          core = 1.0 - smoothstep(w * 0.5, w + 0.001, abs(p.y));
          halo = (1.0 - smoothstep(0.0, w * 3.5 + 0.001, abs(p.y))) * 0.6;
          float star = 0.05 / (0.02 + abs(p.x * p.y) * 60.0 + r * r * 14.0) * 0.5;
          core += smoothstep(0.5, 0.9, star); halo += min(1.0, star) * 0.7;
        } else if (look < 3.5) {
          // A burst of magic: a bright ball, a ragged ring and wisps
          float grow = 1.0 - pow(1.0 - min(1.0, t * 1.6), 3.0);
          float ring = grow * (0.78 + 0.1 * bump(a));
          core = (1.0 - smoothstep(0.0, 0.42 * (1.0 - t), r)) + (1.0 - smoothstep(0.015, 0.05, abs(r - ring))) * 0.7;
          halo = (1.0 - smoothstep(0.0, 0.2, abs(r - ring))) * 0.6 + (1.0 - smoothstep(0.0, 0.75, r)) * 0.8 * (1.0 - t);
          halo += (1.0 - smoothstep(0.0, 0.5, abs(sin(a * 3.0 + r * 9.0 - t * 7.0 + seed)))) * (1.0 - smoothstep(ring - 0.25, ring, r)) * 0.5;
        } else if (look < 4.5) {
          // A shock wave on the ground
          float grow = 1.0 - pow(1.0 - t, 3.0);
          float ring = grow * (0.86 + 0.05 * bump(a * 2.0));
          core = (1.0 - smoothstep(0.0, 0.045 * (1.0 - t) + 0.004, abs(r - ring))) * 0.22;
          halo = (1.0 - smoothstep(0.0, 0.22 * (1.0 - t) + 0.02, ring - r)) * step(r, ring) * 0.6;
        } else {
          // A bolt in flight: a white heart in a flickering flame
          fade = 1.0;
          float flick = 1.0 + 0.12 * bump(a + t * 40.0);
          core = 1.0 - smoothstep(0.14, 0.26, r * flick);
          halo = pow(max(0.0, 1.0 - r * flick), 2.2) * 1.3;
        }
        float power = clamp(core + halo, 0.0, 1.6) * fade;
        if (power < 0.004) discard;
        gl_FragColor = vec4((mix(color, vec3(1.0), 0.75) * core * 1.7 + color * halo * 1.5) * fade, 1.0);
      }`,
  })
}

type GlareProps = { look: number; color: string; size: number; at: [number, number, number]; /** 0–1 = visible */ time: () => number; flat?: boolean; /** Direction (world) that the picture's +x should follow on the screen */ along?: [number, number]; /** Extra turn on the screen */ turn?: number }

function Glare({ look, color, size, at, time, flat, along, turn = 0 }: GlareProps) {
  const mesh = useRef<Mesh>(null)
  const material = useMemo(glare, [])
  const tools = useMemo(() => ({ v: new Vector3(), q: new Quaternion() }), [])
  const seed = useMemo(() => Math.random() * 6, [])
  useFrame(({ camera }) => {
    const m = mesh.current
    if (!m) return
    const t = time()
    m.visible = t >= 0 && t < 1
    if (!m.visible) return
    const u = material.uniforms
    u.look.value = look
    u.t.value = t
    u.seed.value = seed
    u.color.value.set(color)
    if (flat) return
    m.quaternion.copy(camera.quaternion)
    let angle = turn
    if (along) {
      const { v, q } = tools
      v.set(along[0], 0, along[1]).applyQuaternion(q.copy(camera.quaternion).invert())
      angle += Math.atan2(v.y, v.x)
    }
    m.rotateZ(angle)
  })
  return <mesh ref={mesh} geometry={PLANE} material={material} position={at} rotation-x={flat ? -Math.PI / 2 : 0} scale={size} raycast={noRay} renderOrder={flat ? 2 : 11} frustumCulled={false} material-depthTest={!!flat} />
}

const CHUNKS = 16
const GROUND = 0.12
const HIDDEN = new Matrix4().makeScale(0, 0, 0)

/** Bits of armour and stone knocked off by a heavy blow; they bounce on the board and shrink away */
export function Chunks({ hit }: { hit?: Hit }) {
  const mesh = useRef<InstancedMesh>(null)
  const list = useMemo(
    () =>
      Array.from({ length: CHUNKS }, () => {
        const a = (hit ? Math.atan2(hit.dir[1], hit.dir[0]) : 0) + (Math.random() + Math.random() - 1) * 2.2
        const f = 0.4 + Math.random() * 1.5
        return { v: new Vector3(Math.cos(a) * f, 1.2 + Math.random() * 2, Math.sin(a) * f), axis: new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), spin: 5 + Math.random() * 12, size: 0.018 + Math.random() * 0.03 }
      }),
    [hit],
  )
  const tools = useMemo(() => ({ m: new Matrix4(), p: new Vector3(), q: new Quaternion(), s: new Vector3() }), [])
  useFrame(() => {
    const c = mesh.current
    if (!c) return
    if (!hit) {
      c.setMatrixAt(0, HIDDEN)
      c.count = 1
      return
    }
    const { m, p, q, s } = tools
    const age = (gameNow() - hit.born) / 1000
    list.forEach((o, i) => {
      // One bounce at half the speed, then lying still
      const land = (o.v.y + Math.sqrt(o.v.y ** 2 + 2 * 9 * (hit.y - GROUND))) / 9
      const up = (o.v.y * 0.9) / 2
      const second = (2 * up) / 9
      const moving = Math.min(age, land + second)
      const y = age < land ? hit.y + o.v.y * age - 4.5 * age * age : age < land + second ? GROUND + up * (age - land) - 4.5 * (age - land) ** 2 : GROUND
      p.set(hit.x + o.v.x * moving, Math.max(GROUND, y), hit.z + o.v.z * moving)
      s.setScalar(o.size * hit.strike.power * (1 - Math.min(1, Math.max(0, (age - 1.4) / 0.6))))
      c.setMatrixAt(i, m.compose(p, q.setFromAxisAngle(o.axis, o.spin * moving), s))
    })
    c.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, CHUNKS]} frustumCulled={false} raycast={noRay}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshLambertMaterial color="#8f8478" flatShading />
    </instancedMesh>
  )
}

/** Everything seen at the moment of a blow, depending on its kind; stronger figures make it bigger */
export function StrikeFlash({ hit }: { hit: Hit }) {
  const { damage, power, color } = hit.strike
  const { life, size } = FLASH[damage]
  const time = (seconds: number) => () => (gameNow() - hit.born) / 1000 / seconds
  const parts: ReactNode[] = [
    <Glare key="flash" look={LOOK[damage]} color={color} size={size * power} at={[hit.x, hit.y, hit.z]} time={time(life)} along={damage === 'pierce' ? hit.dir : undefined} turn={damage === 'slash' ? -0.65 : 0} />,
  ]
  // The strongest cut twice
  if (damage === 'slash' && power > 1.2) parts.push(<Glare key="second" look={LOOK.slash} color={color} size={size * power * 0.85} at={[hit.x, hit.y, hit.z]} time={() => (gameNow() - hit.born - 90) / 1000 / life} turn={2.3} />)
  if (damage === 'crush' || damage === 'magic')
    parts.push(<Glare key="ring" look={LOOK.ring} flat color={damage === 'crush' ? '#ffd9a8' : color} size={0.95 * power} at={[hit.x + hit.dir[0] * 0.06, 0.16, hit.z + hit.dir[1] * 0.06]} time={time(0.6)} />)
  if (damage === 'crush') parts.push(<Chunks key="chunks" hit={hit} />)
  return <>{parts}</>
}

const TAIL = 7
/** A ball of magic flying in a slight arc, with a tail of smaller and smaller lights */
export function BoltFlight({ bolt }: { bolt: Bolt }) {
  const spots = useRef<(Mesh | null)[]>([])
  const material = useMemo(() => Array.from({ length: TAIL }, glare), [])
  useFrame(({ camera }) => {
    const now = gameNow()
    const long = Math.max(1, bolt.until - bolt.at)
    spots.current.forEach((m, i) => {
      if (!m) return
      const t = (now - bolt.at - i * 26) / long
      m.visible = t >= 0 && t <= 1
      if (!m.visible) return
      const at = (k: number) => bolt.from[k] + (bolt.to[k] - bolt.from[k]) * t
      m.position.set(at(0), at(1) + Math.sin(Math.PI * t) * 0.22, at(2))
      m.quaternion.copy(camera.quaternion)
      m.scale.setScalar(0.42 * (1 - i / TAIL))
      const u = material[i].uniforms
      u.look.value = LOOK.bolt
      u.t.value = (now / 1000) % 1
      u.seed.value = i
      u.color.value.set(bolt.color)
    })
  })
  return (
    <>
      {material.map((m, i) => (
        <mesh key={i} ref={(o) => void (spots.current[i] = o)} geometry={PLANE} material={m} visible={false} raycast={noRay} renderOrder={11} frustumCulled={false} />
      ))}
    </>
  )
}

/** Draws nothing visible, but gets the graphics card ready before the first blow (no stutter) */
export function StrikeWarmUp() {
  return (
    <>
      <Glare look={LOOK.ring} flat color="#000000" size={0.001} at={[0, -0.5, 0]} time={() => 0.5} />
      <Chunks />
      <mesh geometry={DOT} material={TRAIL_MATERIAL} position={[0, -0.5, 0]} raycast={noRay} frustumCulled={false} />
    </>
  )
}
