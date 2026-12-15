import type { Square } from 'chess.js'
import { squareToPosition } from './coords'

/**
 * "Choreography": where a piece stands, which way it looks and what it is doing
 * at any moment of a move. Pure maths, no drawing, so it works the same for
 * placeholder shapes and for animated character models.
 */

/** What the character is doing. Matches the animation clips a model can have. */
export type Phase = 'idle' | 'walk' | 'attack' | 'hit' | 'death'

export type Motion =
  | { kind: 'move'; from: Square; to: Square; start: number; duration: number; hop: boolean }
  | { kind: 'capture'; from: Square; to: Square; victim: Square; start: number; duration: number }

/** A captured piece playing its death before it disappears. */
export type Dying = { start: number; duration: number; attackerFrom: Square }

/** Base lengths in seconds, before the animation-speed setting is applied. */
export const DURATION = { move: 0.6, capture: 3.0 }

/** Moments of a capture, as fractions of its duration. */
export const CAPTURE = { approachEnd: 0.2, hit: 0.6, attackEnd: 0.72, stepStart: 0.75, vanishStart: 0.88 }

/** How far before the victim the attacker stops to strike (in squares). */
export const STRIKE_DISTANCE = 0.55

export type Pose = {
  x: number
  z: number
  /** Extra height, e.g. the knight's jump */
  y: number
  /** Direction to face; null means the normal resting direction */
  yaw: number | null
  phase: Phase
  /** Forward push during a strike, used when the model has no attack animation */
  lunge: number
  /** 0 = standing, 1 = lying down; used when the model has no death animation */
  fall: number
  /** 0 = full size, 1 = gone (the body vanishes at the end of a death) */
  vanish: number
  /** How long (in seconds) the current phase lasts, so animations can be sped up to fit */
  phaseSeconds: number
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Models face +z, so this turns a direction into a rotation around the vertical axis. */
const yawTo = (dx: number, dz: number) => Math.atan2(dx, dz)

export function isActive(motion: Motion | undefined, dying: Dying | undefined, now: number): boolean {
  if (dying) return true
  return !!motion && now < motion.start + motion.duration
}

export function poseAt(square: Square, motion: Motion | undefined, dying: Dying | undefined, now: number): Pose {
  const [sx, sz] = squareToPosition(square)
  const rest: Pose = { x: sx, z: sz, y: 0, yaw: null, phase: 'idle', lunge: 0, fall: 0, vanish: 0, phaseSeconds: 0 }

  if (dying) {
    const t = (now - dying.start) / dying.duration
    const sec = dying.duration / 1000
    const [ax, az] = squareToPosition(dying.attackerFrom)
    const faceAttacker = yawTo(ax - sx, az - sz)
    if (t < CAPTURE.hit) return { ...rest, yaw: faceAttacker }
    const fallT = clamp01((t - CAPTURE.hit) / (CAPTURE.vanishStart - CAPTURE.hit))
    const vanish = clamp01((t - CAPTURE.vanishStart) / (1 - CAPTURE.vanishStart))
    const hit = fallT < 0.15
    return {
      ...rest,
      yaw: faceAttacker,
      phase: hit ? 'hit' : 'death',
      fall: ease(fallT),
      vanish,
      phaseSeconds: (hit ? 0.15 * (CAPTURE.vanishStart - CAPTURE.hit) : 1 - CAPTURE.hit) * sec,
    }
  }

  if (!motion) return rest
  const t = clamp01((now - motion.start) / motion.duration)
  if (t >= 1) return rest
  const sec = motion.duration / 1000

  const [fx, fz] = squareToPosition(motion.from)
  const [tx, tz] = squareToPosition(motion.to)

  if (motion.kind === 'move') {
    const e = ease(t)
    return {
      ...rest,
      x: lerp(fx, tx, e),
      z: lerp(fz, tz, e),
      y: motion.hop ? Math.sin(Math.PI * t) * 0.6 : 0,
      yaw: yawTo(tx - fx, tz - fz),
      phase: 'walk',
      phaseSeconds: sec,
    }
  }

  // Capture: walk up to the victim, strike, wait for it to fall, step onto the square.
  const [vx, vz] = squareToPosition(motion.victim)
  const dx = vx - fx
  const dz = vz - fz
  const len = Math.hypot(dx, dz) || 1
  const px = vx - (dx / len) * STRIKE_DISTANCE
  const pz = vz - (dz / len) * STRIKE_DISTANCE
  const strikeYaw = yawTo(dx, dz)

  if (t < CAPTURE.approachEnd) {
    const e = ease(t / CAPTURE.approachEnd)
    return { ...rest, x: lerp(fx, px, e), z: lerp(fz, pz, e), yaw: strikeYaw, phase: 'walk', phaseSeconds: CAPTURE.approachEnd * sec }
  }
  if (t < CAPTURE.attackEnd) {
    const a = (t - CAPTURE.approachEnd) / (CAPTURE.attackEnd - CAPTURE.approachEnd)
    return {
      ...rest,
      x: px,
      z: pz,
      yaw: strikeYaw,
      phase: 'attack',
      lunge: Math.sin(Math.PI * a) * 0.2,
      phaseSeconds: (CAPTURE.attackEnd - CAPTURE.approachEnd) * sec,
    }
  }
  if (t < CAPTURE.stepStart) return { ...rest, x: px, z: pz, yaw: strikeYaw }

  const e = ease((t - CAPTURE.stepStart) / (1 - CAPTURE.stepStart))
  const stepYaw = Math.hypot(tx - px, tz - pz) > 0.05 ? yawTo(tx - px, tz - pz) : strikeYaw
  return { ...rest, x: lerp(px, tx, e), z: lerp(pz, tz, e), yaw: stepYaw, phase: 'walk', phaseSeconds: (1 - CAPTURE.stepStart) * sec }
}
