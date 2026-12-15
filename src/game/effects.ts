import { squareToPosition } from './coords'
import { CAPTURE, STRIKE_DISTANCE, type Motion } from './choreography'

/**
 * Effects (particles + sounds) that belong to a move, each with the exact moment
 * it should happen, so they line up with the animations.
 */
export type EffectKind = 'sparks' | 'dust' | 'poof' | 'whoosh' | 'step' | 'landing'

export type EffectEvent = { id: number; kind: EffectKind; at: number; x: number; y: number; z: number }

let nextId = 1
const event = (kind: EffectKind, at: number, x: number, y: number, z: number): EffectEvent => ({ id: nextId++, kind, at, x, y, z })

/** Board surface height */
const GROUND = 0.12

export function effectsForMotion(m: Motion): EffectEvent[] {
  const [tx, tz] = squareToPosition(m.to)
  const end = m.start + m.duration

  if (m.kind === 'move') {
    return m.hop ? [event('landing', end, tx, GROUND, tz)] : [event('step', end, tx, GROUND, tz)]
  }

  const [fx, fz] = squareToPosition(m.from)
  const [vx, vz] = squareToPosition(m.victim)
  const at = (fraction: number) => m.start + fraction * m.duration

  // Where the blow lands: between the attacker's striking spot and the victim, at chest height.
  const dx = vx - fx
  const dz = vz - fz
  const len = Math.hypot(dx, dz) || 1
  const hitX = vx - (dx / len) * STRIKE_DISTANCE * 0.55
  const hitZ = vz - (dz / len) * STRIKE_DISTANCE * 0.55

  const fallLands = CAPTURE.hit + 0.6 * (CAPTURE.vanishStart - CAPTURE.hit)
  return [
    event('whoosh', at(CAPTURE.approachEnd + 0.04), hitX, 0.5, hitZ),
    event('sparks', at(CAPTURE.hit), hitX, 0.55, hitZ),
    event('dust', at(fallLands), vx, GROUND, vz),
    event('poof', at(CAPTURE.vanishStart), vx, 0.25, vz),
    event('step', end, tx, GROUND, tz),
  ]
}

/** With animations switched off a capture still gets a short spark and clang on the square. */
export function instantCaptureEffects(square: Parameters<typeof squareToPosition>[0], now: number): EffectEvent[] {
  const [x, z] = squareToPosition(square)
  return [event('sparks', now, x, 0.45, z)]
}
