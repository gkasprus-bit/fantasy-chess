import { squareToPosition } from './coords'
import type { Motion } from './choreography'
import type { Blood } from './races'

/**
 * Effects (particles + sounds) that belong to a move, each with the exact moment
 * it should happen, so they line up with the animations.
 */
export type EffectKind = 'sparks' | 'dust' | 'poof' | 'whoosh' | 'step' | 'landing' | 'arrow' | 'blood'

export type EffectEvent = {
  id: number
  kind: EffectKind
  at: number
  x: number
  y: number
  z: number
  /** Blood: what flows and which way the blow pushes it (on the ground: x, z) */
  blood?: Blood
  dir?: [number, number]
  /** Flying things (arrows): where they land and when. Blood: how long the wound bleeds */
  to?: [number, number, number]
  until?: number
}

let nextId = 1
const event = (kind: EffectKind, at: number, x: number, y: number, z: number): EffectEvent => ({ id: nextId++, kind, at, x, y, z })

/** The figure being captured: how tall it is and what it bleeds */
export type Victim = { height: number; blood: Blood }

function bleeding(v: Victim, at: number, until: number, x: number, z: number, dir: [number, number]): EffectEvent {
  return { ...event('blood', at, x, 0.1 + v.height * 0.6, z), blood: v.blood, dir, until }
}

/** Board surface height */
const GROUND = 0.12

export function effectsForMotion(m: Motion, victim?: Victim): EffectEvent[] {
  const [tx, tz] = squareToPosition(m.to)

  if (m.kind === 'move') {
    return m.hop ? [event('landing', m.end, tx, GROUND, tz)] : [event('step', m.end, tx, GROUND, tz)]
  }
  if (m.kind === 'enter') return []

  const { times } = m
  const [vx, vz] = squareToPosition(m.victim)
  const [px, pz] = m.strike
  const fallLands = times.hit + 0.6 * (times.vanishStart - times.hit)
  const away = Math.hypot(vx - px, vz - pz) || 1
  const after = [
    ...(victim ? [bleeding(victim, times.hit, times.vanishStart, vx, vz, [(vx - px) / away, (vz - pz) / away])] : []),
    event('dust', fallLands, vx, GROUND, vz),
    event('poof', times.vanishStart, vx, 0.25, vz),
    event('step', times.stepEnd, tx, GROUND, tz),
  ]

  if (m.ranged) {
    // The arrow flies from the archer's hands into the victim's chest.
    const arrow = event('arrow', times.release, px, 0.6, pz)
    arrow.to = [vx, 0.5, vz]
    arrow.until = times.hit
    return [event('whoosh', times.release, px, 0.6, pz), arrow, event('sparks', times.hit, vx, 0.5, vz), ...after]
  }

  // Where the blow lands: between the attacker's striking spot and the victim, at chest height.
  const hitX = (px + vx) / 2
  const hitZ = (pz + vz) / 2
  return [
    event('whoosh', times.approachEnd + 0.1 * (times.hit - times.approachEnd), hitX, 0.55, hitZ),
    event('sparks', times.hit, hitX, 0.55, hitZ),
    ...after,
  ]
}

/** With animations switched off a capture still gets a short spark and clang on the square. */
export function instantCaptureEffects(square: Parameters<typeof squareToPosition>[0], now: number, victim?: Victim): EffectEvent[] {
  const [x, z] = squareToPosition(square)
  const angle = Math.random() * Math.PI * 2
  return [event('sparks', now, x, 0.45, z), ...(victim ? [bleeding(victim, now, now + 300, x, z, [Math.cos(angle), Math.sin(angle)])] : [])]
}
