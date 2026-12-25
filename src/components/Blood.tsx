import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, Euler, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, SRGBColorSpace, Vector3, type Texture } from 'three'
import { SQUARE } from '../game/coords'
import type { Blood } from '../game/races'
import type { Damage, Strike } from '../game/weapons'
import { now as gameNow } from '../game/time'

/** One wounded figure: where it bleeds, which way the blow pushed the blood, and until when */
export type Bleed = { id: number; x: number; y: number; z: number; dir: [number, number]; blood: Blood; born: number; until: number; strike?: Strike }

/**
 * How each kind of blow makes blood fly. drops: how much of it (power 1), spread: how wide the fan (1 = half a circle),
 * force and lift: how far and how high, size: of the drops, pool: under the body, back: part that squirts back at the attacker
 */
const SPLATTER: Record<Damage, { drops: number; spread: number; force: number; lift: number; size: number; pool: number; back: number }> = {
  slash: { drops: 90, spread: 1.15, force: 1.1, lift: 1, size: 1, pool: 1, back: 0.1 },
  crush: { drops: 74, spread: 2.1, force: 0.75, lift: 0.75, size: 1.35, pool: 1.05, back: 0.3 },
  pierce: { drops: 62, spread: 0.32, force: 1.35, lift: 0.8, size: 0.9, pool: 0.75, back: 0.3 },
  magic: { drops: 20, spread: 2.2, force: 0.8, lift: 1.1, size: 0.8, pool: 0.4, back: 0.2 },
}
const DROPS = 135
const POOLS = 3
/** Board surface, just above the square markings */
const GROUND = 0.145
const GRAVITY = 7.5
/** Stains stay this long after the body is gone, then fade away (so they never clutter the game) */
const STAY = 3500
const FADE = 1800

/** When the last trace of a bleeding is gone */
export const bleedEnd = (b: Bleed) => b.until + STAY + FADE

/** A painted splash: a dark uneven rim, a lighter middle, a few loose drops and a wet highlight */
let splashTexture: Texture | null = null
function splash(): Texture {
  if (splashTexture) return splashTexture
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const g = canvas.getContext('2d')!
  const wobble = (a: number) => 1 + 0.13 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5 + 2.4) + 0.07 * Math.sin(a * 9)
  const blob = (r: number, color: string) => {
    g.fillStyle = color
    g.beginPath()
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 2
      g.lineTo(128 + Math.cos(a) * r * wobble(a), 128 + Math.sin(a) * r * wobble(a))
    }
    g.fill()
  }
  const drop = (a: number, d: number, r: number) => {
    g.fillStyle = '#8c8c8c'
    g.beginPath()
    g.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r * 1.5, r, a, 0, Math.PI * 2)
    g.fill()
  }
  for (const [a, d, r] of [[0.4, 108, 8], [1.5, 104, 6], [2.3, 112, 9], [3.5, 102, 7], [4.4, 110, 5], [5.5, 106, 9]]) drop(a, d, r)
  blob(76, '#7c7c7c')
  blob(68, '#c4c4c4')
  blob(50, '#e2e2e2')
  g.strokeStyle = '#ffffff'
  g.lineWidth = 7
  g.lineCap = 'round'
  g.beginPath()
  g.arc(128, 128, 44, 3.6, 4.7)
  g.stroke()
  splashTexture = new CanvasTexture(canvas)
  splashTexture.colorSpace = SRGBColorSpace
  return splashTexture
}

const between = (a: number, b: number) => a + Math.random() * (b - a)
const noRay = () => null
const FLAT = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, 0))
const UP = new Vector3(0, 1, 0)
const HIDDEN = new Matrix4().makeScale(0, 0, 0)
/** Half of the board: drops that fly further leave no stain (there is no floor at that height) */
const EDGE = SQUARE * 4

type Drop = { born: number; from: Vector3; speed: Vector3; size: number; lands: number; at: Vector3; turn: Quaternion; stain: [number, number] | null }

function makeDrops(b: Bleed): Drop[] {
  const seconds = Math.max(0.15, (b.until - b.born) / 1000)
  const along = Math.atan2(b.dir[1], b.dir[0])
  const style = SPLATTER[b.strike?.damage ?? 'slash']
  const count = Math.min(DROPS, Math.round(style.drops * (b.strike?.power ?? 1)))
  return Array.from({ length: count }, (_, i) => {
    // Most of it bursts out with the blow, the rest comes in three weaker spurts while the figure falls
    const burst = i < count * 0.6
    const spurt = 1 + (i % 3)
    const born = burst ? between(0, 0.07) : (spurt / 4) * seconds * 0.8 + between(0, 0.08)
    const fallen = Math.min(1, born / seconds) ** 1.5
    const from = new Vector3(b.x + b.dir[0] * fallen * 0.25, GROUND + (b.y - GROUND) * (1 - fallen * 0.75), b.z + b.dir[1] * fallen * 0.25)
    // Pushed the way the blow went, with some splashing to the sides and back
    const angle = along + (Math.random() + Math.random() - 1) * style.spread + (Math.random() < style.back ? Math.PI : 0)
    const force = burst ? between(0.5, 2.3) * style.force : between(0.3, 1) * (1 - spurt * 0.15)
    const speed = new Vector3(Math.cos(angle) * force, (burst ? between(0.5, 2.6) : between(0.7, 1.7)) * style.lift, Math.sin(angle) * force)
    const lands = (speed.y + Math.sqrt(speed.y ** 2 + 2 * GRAVITY * (from.y - GROUND))) / GRAVITY
    const at = new Vector3(from.x + speed.x * lands, GROUND, from.z + speed.z * lands)
    // Many fine drops, a few heavy ones
    const size = (0.009 + 0.024 * Math.random() ** 2.5) * (burst ? 1 : 0.9) * style.size
    const width = 0.03 + size * between(4, 8)
    return {
      born, from, speed, size, lands, at,
      turn: new Quaternion().setFromAxisAngle(UP, -angle).multiply(FLAT),
      stain: Math.max(Math.abs(at.x), Math.abs(at.z)) < EDGE - 0.05 ? [width * (1 + force * 0.35), width] : null,
    }
  })
}

/**
 * Blood of one figure: drops flying out of the wound, stains where they land and a pool that spreads under
 * the falling body. Everything is drawn in two calls and removed a few seconds later.
 * Without `bleed` it draws nothing, but gets the graphics card ready, so the first blow doesn't stutter.
 */
export function BloodSplash({ bleed }: { bleed?: Bleed }) {
  const drops = useRef<InstancedMesh>(null)
  const stains = useRef<InstancedMesh>(null)
  const list = useMemo(() => (bleed ? makeDrops(bleed) : []), [bleed])
  const pools = useMemo(
    () => Array.from({ length: POOLS }, (_, i) => ({ side: between(-0.16, 0.16), ahead: 0.08 + i * 0.13, size: between(0.6, 0.85) * (1 - i * 0.12), turn: new Quaternion().setFromAxisAngle(UP, Math.random() * 6.3).multiply(FLAT) })),
    [],
  )
  const tools = useMemo(() => ({ m: new Matrix4(), p: new Vector3(), v: new Vector3(), s: new Vector3(), q: new Quaternion() }), [])

  useFrame(() => {
    const d = drops.current
    const f = stains.current
    if (!d || !f) return
    if (!bleed) {
      d.setMatrixAt(0, HIDDEN)
      f.setMatrixAt(0, HIDDEN)
      d.count = f.count = 1
      return
    }
    const { m, p, v, s, q } = tools
    const now = gameNow()
    const age = (now - bleed.born) / 1000
    list.forEach((o, i) => {
      const t = age - o.born
      if (t < 0 || t >= o.lands) d.setMatrixAt(i, HIDDEN)
      else {
        v.copy(o.speed).setY(o.speed.y - GRAVITY * t)
        p.copy(o.from).addScaledVector(o.speed, t).setY(o.from.y + o.speed.y * t - (GRAVITY * t * t) / 2)
        const stretch = 1.2 + v.length() * 0.8
        q.setFromUnitVectors(UP, v.normalize())
        d.setMatrixAt(i, m.compose(p, q, s.set(o.size, o.size * stretch, o.size)))
      }
      if (t < o.lands || !o.stain) f.setMatrixAt(i, HIDDEN)
      else {
        const grow = Math.min(1, 0.4 + (t - o.lands) * 9)
        f.setMatrixAt(i, m.compose(o.at, o.turn, s.set(o.stain[0] * grow, o.stain[1] * grow, 1)))
      }
    })
    // The pool spreads quickly at first, then ever slower
    const length = Math.max(300, bleed.until - bleed.born) / 1000
    const wide = SPLATTER[bleed.strike?.damage ?? 'slash'].pool * Math.sqrt(bleed.strike?.power ?? 1)
    for (let i = list.length; i < DROPS; i++) {
      d.setMatrixAt(i, HIDDEN)
      f.setMatrixAt(i, HIDDEN)
    }
    pools.forEach((o, i) => {
      const t = Math.max(0, age - length * (0.35 + i * 0.12)) / (length * 1.4)
      const grow = (1 - Math.exp(-3 * t)) * wide
      p.set(bleed.x + bleed.dir[0] * o.ahead - bleed.dir[1] * o.side, GROUND, bleed.z + bleed.dir[1] * o.ahead + bleed.dir[0] * o.side)
      f.setMatrixAt(DROPS + i, m.compose(p, o.turn, s.set(o.size * grow, o.size * grow, 1)))
    })
    d.instanceMatrix.needsUpdate = f.instanceMatrix.needsUpdate = true
    ;(f.material as MeshLambertMaterial).opacity = 1 - Math.min(1, Math.max(0, (now - bleed.until - STAY) / FADE))
  })

  const color = bleed?.blood.color ?? '#000000'
  const glow = bleed?.blood.glow ?? 0
  return (
    <>
      <instancedMesh ref={drops} args={[undefined, undefined, DROPS]} frustumCulled={false} raycast={noRay}>
        <sphereGeometry args={[1, 6, 5]} />
        <meshLambertMaterial color={color} emissive={color} emissiveIntensity={0.1 + glow} />
      </instancedMesh>
      <instancedMesh ref={stains} args={[undefined, undefined, DROPS + POOLS]} frustumCulled={false} raycast={noRay} renderOrder={1}>
        <planeGeometry />
        {/* Matt on purpose: a shiny stain mirrors the strong lamps above the board as white patches */}
        <meshLambertMaterial map={splash()} color={color} emissive={color} emissiveMap={splash()} emissiveIntensity={0.05 + glow * 0.6} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
      </instancedMesh>
    </>
  )
}
