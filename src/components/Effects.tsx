import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, CanvasTexture, Group, NormalBlending, Points, PointsMaterial, Vector3, type Texture } from 'three'
import type { EffectEvent, EffectKind } from '../game/effects'
import { playSound } from '../game/sound'
import { now as gameNow, TIME_SCALE } from '../game/time'
import { bleedEnd, BloodSplash, type Bleed } from './Blood'

/** How each particle effect looks and behaves. */
type BurstStyle = {
  count: number
  life: number
  color: string
  additive: boolean
  /** Starting speed range */
  speed: [number, number]
  /** How much the particles fly up (0 = flat along the ground) */
  lift: number
  gravity: number
  /** Particle size at start and at the end */
  size: [number, number]
  opacity: number
}

const STYLES: Partial<Record<EffectKind, BurstStyle>> = {
  sparks: { count: 34, life: 0.6, color: '#ffd27a', additive: true, speed: [0.7, 1.9], lift: 0.8, gravity: -4, size: [0.2, 0.07], opacity: 1 },
  dust: { count: 34, life: 1.2, color: '#c9b597', additive: false, speed: [0.5, 1.1], lift: 0.35, gravity: 0, size: [0.4, 0.85], opacity: 0.8 },
  poof: { count: 44, life: 1.4, color: '#e2d7c2', additive: false, speed: [0.3, 0.8], lift: 1.3, gravity: 0.3, size: [0.45, 0.95], opacity: 0.85 },
  // A fine mist around the wound (its colour comes from the figure's blood)
  blood: { count: 20, life: 0.5, color: '#a30a0a', additive: false, speed: [0.3, 1.2], lift: 0.5, gravity: -1.5, size: [0.16, 0.42], opacity: 0.6 },
  landing: { count: 16, life: 0.8, color: '#b8a184', additive: false, speed: [0.3, 0.8], lift: 0.15, gravity: 0, size: [0.18, 0.4], opacity: 0.55 },
}

/** Soft round dot, drawn once, used for all particles. */
let dotTexture: Texture | null = null
export function dot(): Texture {
  if (!dotTexture) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const g = canvas.getContext('2d')!
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.4, 'rgba(255,255,255,0.6)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 64, 64)
    dotTexture = new CanvasTexture(canvas)
  }
  return dotTexture
}

type Burst = { id: number; style: BurstStyle; x: number; y: number; z: number; born: number }

function BurstPoints({ burst }: { burst: Burst }) {
  const points = useRef<Points>(null)
  const { style } = burst

  const { positions, velocities } = useMemo(() => {
    const positions = new Float32Array(style.count * 3)
    const velocities = new Float32Array(style.count * 3)
    for (let i = 0; i < style.count; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = style.speed[0] + Math.random() * (style.speed[1] - style.speed[0])
      const up = style.lift * (0.3 + Math.random())
      velocities[i * 3] = Math.cos(angle) * speed
      velocities[i * 3 + 1] = up * speed
      velocities[i * 3 + 2] = Math.sin(angle) * speed
      positions[i * 3] = burst.x
      positions[i * 3 + 1] = burst.y
      positions[i * 3 + 2] = burst.z
    }
    return { positions, velocities }
  }, [burst, style])

  useFrame((_, realDelta) => {
    const p = points.current
    if (!p) return
    const delta = realDelta * TIME_SCALE
    const age = (gameNow() - burst.born) / 1000
    const t = Math.min(age / style.life, 1)
    const material = p.material as PointsMaterial
    material.opacity = style.opacity * (1 - t) * (1 - t)
    material.size = style.size[0] + (style.size[1] - style.size[0]) * t
    p.visible = t < 1
    const attr = p.geometry.getAttribute('position') as BufferAttribute
    const arr = attr.array as Float32Array
    const drag = style.additive ? 1 : Math.pow(0.15, delta)
    for (let i = 0; i < style.count; i++) {
      velocities[i * 3] *= drag
      velocities[i * 3 + 2] *= drag
      velocities[i * 3 + 1] = velocities[i * 3 + 1] * drag + style.gravity * delta
      arr[i * 3] += velocities[i * 3] * delta
      arr[i * 3 + 1] = Math.max(0.11, arr[i * 3 + 1] + velocities[i * 3 + 1] * delta)
      arr[i * 3 + 2] += velocities[i * 3 + 2] * delta
    }
    attr.needsUpdate = true
  })

  return (
    <points ref={points} frustumCulled={false} raycast={() => null} renderOrder={style.additive ? 10 : 0}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={dot()}
        color={style.color}
        size={style.size[0]}
        sizeAttenuation
        transparent
        depthWrite={false}
        // Sparks glow on top, even where the fighters' bodies overlap the point of impact.
        depthTest={!style.additive}
        blending={style.additive ? AdditiveBlending : NormalBlending}
      />
    </points>
  )
}

type Flight = { id: number; from: [number, number, number]; to: [number, number, number]; at: number; until: number }

/** An arrow flying in a slight arc from the archer to the target, pointing where it flies. */
function Arrow({ flight }: { flight: Flight }) {
  const group = useRef<Group>(null)
  const from = useMemo(() => new Vector3(...flight.from), [flight])
  const to = useMemo(() => new Vector3(...flight.to), [flight])
  const arc = Math.min(0.35, from.distanceTo(to) * 0.06)
  const at = (t: number, out: Vector3) => out.lerpVectors(from, to, t).setY(out.y + Math.sin(Math.PI * t) * arc)
  const here = useMemo(() => new Vector3(), [])
  const ahead = useMemo(() => new Vector3(), [])

  useFrame(() => {
    const g = group.current
    if (!g) return
    const t = (gameNow() - flight.at) / Math.max(1, flight.until - flight.at)
    g.visible = t >= 0 && t <= 1
    if (!g.visible) return
    at(t, here)
    at(Math.min(t + 0.02, 1.02), ahead)
    g.position.copy(here)
    g.lookAt(ahead)
  })

  // Built along +z (the direction lookAt points), centred on the arrow's middle.
  return (
    <group ref={group} visible={false}>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.012, 0.012, 0.6, 6]} />
        <meshStandardMaterial color="#3a2a3e" roughness={0.6} />
      </mesh>
      <mesh position-z={0.33} rotation-x={Math.PI / 2}>
        <coneGeometry args={[0.03, 0.09, 6]} />
        <meshStandardMaterial color="#d8d8e8" metalness={0.8} roughness={0.25} />
      </mesh>
      {[0, Math.PI / 2].map((r) => (
        <mesh key={r} position-z={-0.26} rotation-z={r}>
          <boxGeometry args={[0.07, 0.005, 0.1]} />
          <meshStandardMaterial color="#8a4fd0" emissive="#5a2a90" emissiveIntensity={0.6} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Plays each effect at its moment: shows the particles and makes the sound.
 * Events come from the game (see game/effects.ts).
 */
export function Effects({ events, sound }: { events: EffectEvent[]; sound: boolean }) {
  const fired = useRef(new Set<number>())
  const [bursts, setBursts] = useState<Burst[]>([])
  const [flights, setFlights] = useState<Flight[]>([])
  const [bleeds, setBleeds] = useState<Bleed[]>([])

  useFrame(() => {
    const now = gameNow()
    const due = events.filter((e) => e.at <= now && !fired.current.has(e.id))
    if (!due.length) return
    const fresh: Burst[] = []
    const launched: Flight[] = []
    const wounded: Bleed[] = []
    for (const e of due) {
      fired.current.add(e.id)
      // Skip effects that are long overdue (e.g. the tab was in the background).
      if (now - e.at > 500) continue
      if (sound) playSound(e.kind)
      if (e.kind === 'arrow' && e.to && e.until) launched.push({ id: e.id, from: [e.x, e.y, e.z], to: e.to, at: e.at, until: e.until })
      const style = STYLES[e.kind]
      if (e.kind === 'blood' && e.blood && e.dir && e.until) wounded.push({ id: e.id, x: e.x, y: e.y, z: e.z, dir: e.dir, blood: e.blood, born: e.at, until: e.until })
      if (style) fresh.push({ id: e.id, style: e.blood ? { ...style, color: e.blood.color } : style, x: e.x, y: e.y, z: e.z, born: now })
    }
    setBursts((prev) => [...prev.filter((b) => now - b.born < b.style.life * 1000), ...fresh])
    setFlights((prev) => [...prev.filter((f) => now < f.until + 200), ...launched])
    setBleeds((prev) => [...prev.filter((b) => now < bleedEnd(b)), ...wounded])
  })

  return (
    <>
      {bursts.map((b) => (
        <BurstPoints key={b.id} burst={b} />
      ))}
      <BloodSplash />
      {bleeds.map((b) => (
        <BloodSplash key={b.id} bleed={b} />
      ))}
      {flights.map((f) => (
        <Arrow key={f.id} flight={f} />
      ))}
    </>
  )
}
