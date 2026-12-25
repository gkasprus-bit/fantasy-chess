import { squareToPosition } from './coords'
import type { Motion } from './choreography'
import type { Blood } from './races'
import type { Damage, Strike } from './weapons'

/**
 * Effects (particles + sounds) that belong to a move, each with the exact moment
 * it should happen, so they line up with the animations.
 */
export type EffectKind = Damage | 'dust' | 'poof' | 'whoosh' | 'step' | 'landing' | 'arrow' | 'bolt' | 'charge' | 'blood'

export type EffectEvent = {
  id: number
  kind: EffectKind
  at: number
  x: number
  y: number
  z: number
  /** Blows, their blood, spells: what kind of blow, how strong, which colour */
  strike?: Strike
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

function bleeding(v: Victim, strike: Strike, at: number, until: number, x: number, z: number, dir: [number, number]): EffectEvent {
  return { ...event('blood', at, x, 0.1 + v.height * 0.6, z), blood: v.blood, dir, until, strike }
}

/** Board surface height */
const GROUND = 0.12

const PLAIN: Strike = { damage: 'slash', power: 1, color: '#ffd890', reach: 0.55 }

export function effectsForMotion(m: Motion, victim?: Victim, strike: Strike = PLAIN): EffectEvent[] {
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
  const dir: [number, number] = [(vx - px) / away, (vz - pz) / away]
  // Where the blow lands: on the victim's chest, on the attacker's side
  const chest = 0.1 + (victim?.height ?? 1) * 0.55
  const blow = { ...event(strike.damage, times.hit, vx - dir[0] * 0.06, chest, vz - dir[1] * 0.06), dir, strike }
  const after = [
    blow,
    ...(victim ? [bleeding(victim, strike, times.hit, times.vanishStart, vx, vz, dir)] : []),
    event('dust', fallLands, vx, GROUND, vz),
    event('poof', times.vanishStart, vx, 0.25, vz),
    event('step', times.stepEnd, tx, GROUND, tz),
  ]

  if (m.ranged) {
    // An arrow flies from the archer's hands, a magic bolt from the head of the staff.
    const magic = strike.damage === 'magic'
    const [sx, sy, sz] = magic ? [px + dir[0] * 0.5, 1.15, pz + dir[1] * 0.5] : [px, 0.6, pz]
    const flight: EffectEvent = { ...event(magic ? 'bolt' : 'arrow', times.release, sx, sy, sz), to: [vx, chest, vz], until: times.hit, strike }
    return [magic ? { ...event('charge', times.approachEnd + 0.35 * (times.release - times.approachEnd), sx, sy, sz), strike } : event('whoosh', times.release, px, 0.6, pz), flight, ...after]
  }

  return [event('whoosh', times.approachEnd + 0.72 * (times.hit - times.approachEnd), (px + vx) / 2, 0.55, (pz + vz) / 2), ...after]
}

/** With animations switched off a capture still gets a short flash and the sound of the blow on the square. */
export function instantCaptureEffects(square: Parameters<typeof squareToPosition>[0], now: number, victim?: Victim, strike: Strike = PLAIN): EffectEvent[] {
  const [x, z] = squareToPosition(square)
  const angle = Math.random() * Math.PI * 2
  const dir: [number, number] = [Math.cos(angle), Math.sin(angle)]
  return [{ ...event(strike.damage, now, x, 0.6, z), dir, strike }, ...(victim ? [bleeding(victim, strike, now, now + 300, x, z, dir)] : [])]
}
