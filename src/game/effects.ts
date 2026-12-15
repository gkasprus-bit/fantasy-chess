import { squareToPosition } from './coords'
import { strikePoint, type Motion } from './choreography'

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

  if (m.kind === 'move') {
    return m.hop ? [event('landing', m.end, tx, GROUND, tz)] : [event('step', m.end, tx, GROUND, tz)]
  }

  const { times } = m
  const [vx, vz] = squareToPosition(m.victim)
  // Where the blow lands: between the attacker's striking spot and the victim, at chest height.
  const [px, pz] = strikePoint(m.from, m.victim)
  const hitX = (px + vx) / 2
  const hitZ = (pz + vz) / 2
  const fallLands = times.hit + 0.6 * (times.vanishStart - times.hit)

  return [
    event('whoosh', times.approachEnd + 0.1 * (times.hit - times.approachEnd), hitX, 0.55, hitZ),
    event('sparks', times.hit, hitX, 0.55, hitZ),
    event('dust', fallLands, vx, GROUND, vz),
    event('poof', times.vanishStart, vx, 0.25, vz),
    event('step', times.stepEnd, tx, GROUND, tz),
  ]
}

/** With animations switched off a capture still gets a short spark and clang on the square. */
export function instantCaptureEffects(square: Parameters<typeof squareToPosition>[0], now: number): EffectEvent[] {
  const [x, z] = squareToPosition(square)
  return [event('sparks', now, x, 0.45, z)]
}
