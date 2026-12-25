import type { Color, Square } from 'chess.js'
import { SQUARE, squareToPosition } from './coords'
import { KNOCK_BACK, type Strike } from './weapons'

/**
 * "Choreography": where a piece stands, which way it looks and what it is doing
 * at any moment of a move. Pure maths, no drawing, so it works the same for
 * placeholder shapes and for animated character models.
 *
 * All times are in milliseconds of game time (see game/time.ts).
 */

/** What the character is doing. Matches the animation clips a model can have. */
export type Phase = 'idle' | 'walk' | 'attack' | 'hit' | 'death'

/** Walking pace in board units per second (a square is SQUARE units wide). */
export const WALK_SPEED = 1.15
/** How far before the victim the attacker stops to strike (board units). */
export const STRIKE_DISTANCE = 0.55

/** Lengths in seconds at normal animation speed. */
const TIMING = {
  /** Shortest walk, so even tiny steps look like steps */
  minWalk: 0.45,
  /** A knight's jump always takes this long, however far */
  hop: 0.9,
  /** The attack animation */
  attack: 1.55,
  /** From the start of the attack to the blow landing */
  hitAfter: 1.2,
  /** From the blow to the body starting to vanish */
  vanishAfterHit: 1.1,
  /** How long the body takes to vanish */
  vanish: 0.4,
  /** Pause between the attack and stepping onto the square */
  pause: 0.1,
  /** Archers and mages: turning to face the target before shooting */
  aim: 0.25,
  /** Archers: the whole shot (drawing, aiming, letting go) takes longer than a sword blow */
  shot: 2.2,
  /** Archers: the arrow leaves the bow at this fraction of the shot */
  release: 0.68,
}

/** Speed of arrows and of magic bolts in board units per second */
export const ARROW_SPEED = 9
export const BOLT_SPEED = 6.5

/** Exact moments of a capture. */
export type CaptureTimes = {
  approachEnd: number
  /** Archers only: the moment the arrow leaves the bow (otherwise equals hit) */
  release: number
  hit: number
  attackEnd: number
  stepStart: number
  stepEnd: number
  vanishStart: number
  vanishEnd: number
}

export type Motion =
  | { kind: 'move'; from: Square; to: Square; start: number; end: number; hop: boolean }
  | {
      kind: 'capture'
      from: Square
      to: Square
      victim: Square
      start: number
      end: number
      times: CaptureTimes
      /** Where the attacker stands while attacking */
      strike: [number, number]
      /** Shoots from its own square instead of walking up to the victim */
      ranged: boolean
    }
  | {
      /** Walking onto the board along a path (the entrance over the bridges or out of the crypts before a match) */
      kind: 'enter'
      from: Square
      to: Square
      /** Points [x, z, height]; height 0 is the board, below zero is the ground around it */
      path: [number, number, number][]
      start: number
      end: number
      speed: number
      /** Out of a magic portal: invisible while waiting, then grows out of the light */
      appear?: boolean
    }

/** A captured piece playing its death before it disappears. */
export type Dying = { attackerFrom: Square; hit: number; vanishStart: number; vanishEnd: number; strike?: Strike }

const dist = (a: Square, b: Square) => {
  const [ax, az] = squareToPosition(a)
  const [bx, bz] = squareToPosition(b)
  return Math.hypot(bx - ax, bz - az)
}
const walkMs = (distance: number, factor: number) => Math.max(TIMING.minWalk, distance / WALK_SPEED) * 1000 * factor

/** Where the attacker stops to strike: just in front of the victim. */
export function strikePoint(from: Square, victim: Square, distance = STRIKE_DISTANCE): [number, number] {
  const [fx, fz] = squareToPosition(from)
  const [vx, vz] = squareToPosition(victim)
  const len = Math.hypot(vx - fx, vz - fz) || 1
  return [vx - ((vx - fx) / len) * distance, vz - ((vz - fz) / len) * distance]
}

/** Plans an ordinary move. `factor` is the animation-speed setting (1 = normal, smaller = faster). */
export function planMove(from: Square, to: Square, hop: boolean, start: number, factor: number): Motion {
  const ms = hop ? TIMING.hop * 1000 * factor : walkMs(dist(from, to), factor)
  return { kind: 'move', from, to, start, end: start + ms, hop }
}

/**
 * Plans a capture for the attacker and the victim.
 * Melee: walk up to the victim, strike, step onto the square.
 * Ranged (archers and mages): turn, shoot from where it stands, wait for the victim to fall, then walk over.
 */
export function planCapture(
  from: Square,
  to: Square,
  victim: Square,
  start: number,
  factor: number,
  ranged = false,
  strike?: Strike,
): { motion: Motion; dying: Dying } {
  const [fx, fz] = squareToPosition(from)
  const [tx, tz] = squareToPosition(to)
  const [vx, vz] = squareToPosition(victim)
  const [px, pz] = ranged ? [fx, fz] : strikePoint(from, victim, strike?.reach)
  const s = 1000 * factor
  const approachEnd = ranged ? start + TIMING.aim * s : start + walkMs(Math.hypot(px - fx, pz - fz), factor)
  const release = ranged ? approachEnd + TIMING.shot * TIMING.release * s : approachEnd + TIMING.hitAfter * s
  const hit = ranged ? release + (Math.hypot(vx - px, vz - pz) / (strike?.damage === 'magic' ? BOLT_SPEED : ARROW_SPEED)) * 1000 * factor : release
  const attackEnd = approachEnd + (ranged ? TIMING.shot : TIMING.attack) * s
  const vanishStart = hit + TIMING.vanishAfterHit * s
  const vanishEnd = vanishStart + TIMING.vanish * s
  // Nobody walks through the falling victim: the attacker waits until the body is (almost) starting to vanish.
  const stepStart = Math.max(attackEnd, vanishStart - (ranged ? 0 : 0.35 * s)) + TIMING.pause * s
  const stepEnd = stepStart + walkMs(Math.hypot(tx - px, tz - pz), factor)
  const times: CaptureTimes = { approachEnd, release, hit, attackEnd, stepStart, stepEnd, vanishStart, vanishEnd }
  return {
    motion: { kind: 'capture', from, to, victim, start, end: Math.max(stepEnd, vanishEnd), times, strike: [px, pz], ranged },
    dying: { attackerFrom: from, hit, vanishStart, vanishEnd, strike },
  }
}

/** Where the bridges meet the board (see the mine arena) and how the armies march in. */
export const ENTRANCE = {
  /** Half the width of the board with its iron frame: the bridges start there */
  edge: 4 * SQUARE + 0.6,
  /** The bridges are on the left (White) and right (Black), between the first two ranks of each side */
  laneZ: { w: 3 * SQUARE, b: -3 * SQUARE } as Record<Color, number>,
  side: { w: -1, b: 1 } as Record<Color, number>,
}

/**
 * The dwarves' mine: each army marches out of a gatehouse hanging over the abyss and over a stone bridge.
 * `x` is the distance of the gate's doorstep from the board's centre (on the army's own side).
 */
export const MINE_GATE = {
  x: 15,
  /** How far behind the doorstep the pieces wait, hidden in the dark hall */
  inside: 1.7,
  /** Seconds between one piece and the next coming out */
  gap: 0.42,
  /** Marching pace (faster than a normal step, it's a parade, not a duel) */
  speed: 2.8,
}

/**
 * How an army comes onto the board: out of a gatehouse and over a bridge (mine), out of a crypt (graveyard), through a gate
 * in the palisade (orc war camp) or out of a magic portal (dark elves' castle).
 */
export type EntranceStyle = 'bridges' | 'crypts' | 'gates' | 'portals'

/** Where an army's "door" (crypt, gate, portal) stands and how it marches from there to the board */
export type DoorEntrance = {
  /** Height of the ground around the board (the board is at 0) */
  ground: number
  /** Height of the door's step above the ground */
  plinth: number
  /** Centre of each door; it faces the board (+z) */
  x: Record<Color, number>
  z: number
  /** From the door's centre to the front edge of its step */
  plinthFront: number
  /** Where the ramp onto the board's platform starts (distance from the board's centre) */
  rampFoot: number
  /** Seconds between one piece and the next coming out */
  gap: number
  /** Marching pace */
  speed: number
}

/**
 * The graveyard: each army has its own crypt far behind the board, White's on the left and
 * Black's on the right. The pieces come out of the door one by one, walk along a stone path
 * beside the altar, climb a ramp onto it and turn into their lane (the same lane as on the bridges).
 */
export const CRYPTS: DoorEntrance = {
  ground: -0.62,
  plinth: 0.5,
  x: { w: -8.8, b: 8.8 },
  z: -16,
  plinthFront: 3,
  rampFoot: 8.8,
  gap: 0.4,
  // The way from the crypts is long, so a bit quicker than over the bridges
  speed: 3,
}

/** The orc war camp: two gates in the palisade far behind the board; the armies stride out of them */
export const GATES: DoorEntrance = {
  ground: -0.62,
  plinth: 0,
  x: { w: -9, b: 9 },
  z: -19,
  plinthFront: 1.2,
  rampFoot: 8.8,
  gap: 0.4,
  speed: 3.2,
}

/** The dark elves' castle terrace: two magic portals on low steps behind the board */
export const PORTALS: DoorEntrance = {
  ground: -0.42,
  plinth: 0.36,
  x: { w: -8.4, b: 8.4 },
  z: -14,
  plinthFront: 1.8,
  rampFoot: 8,
  gap: 0.45,
  speed: 2.8,
}

/** The door settings of each style that uses doors */
export const DOORS: Record<'crypts' | 'gates' | 'portals', DoorEntrance> = { crypts: CRYPTS, gates: GATES, portals: PORTALS }

/** The way from a door (crypt, gate, portal) to the start of the lane on the board, for one army. */
export function doorPath(color: Color, door: DoorEntrance = CRYPTS): [number, number, number][] {
  const { ground, plinth, x, z, plinthFront, rampFoot } = door
  const cx = x[color]
  const side = ENTRANCE.side[color]
  const lane = ENTRANCE.laneZ[color]
  return [
    [cx, z - 0.3, ground + plinth], // inside, in the dark
    [cx, z + plinthFront - 0.4, ground + plinth], // out of the door, across the plinth
    [cx, z + plinthFront + 0.4, ground], // down the step
    [side * rampFoot, lane, ground], // along the path beside the altar
    [side * ENTRANCE.edge, lane, 0], // up the ramp onto the board
  ]
}

const pathLength = (path: [number, number, number][]) =>
  path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0)

/**
 * The entrance before a match. The pieces wait hidden inside their door (gatehouse, crypt, gate,
 * portal), come out one after another and march to the lane between their first two ranks. Every piece turns off at its
 * own file; the ones with the farthest squares lead, so nobody walks through anyone standing.
 */
export function planEntrance(
  pieces: { id: string; color: Color; square: Square }[],
  start: number,
  factor: number,
  style: EntranceStyle = 'bridges',
): Map<string, Motion> {
  // `start` may be Infinity: the armies then wait until the entrance is started.
  const out = new Map<string, Motion>()
  const door = style === 'bridges' ? null : DOORS[style]
  const speed = (door ?? MINE_GATE).speed / factor
  for (const color of ['w', 'b'] as Color[]) {
    const side = ENTRANCE.side[color]
    const lane = ENTRANCE.laneZ[color]
    // Farthest from this army's side first; on the same file, the back rank first.
    const army = pieces
      .filter((p) => p.color === color)
      .sort((a, b) => {
        const [ax, az] = squareToPosition(a.square)
        const [bx, bz] = squareToPosition(b.square)
        return side * ax - side * bx || Math.abs(bz) - Math.abs(az)
      })
    army.forEach((p, i) => {
      const [x, z] = squareToPosition(p.square)
      const onBoard: [number, number, number][] = [
        [x, lane, 0],
        [x, z, 0],
      ]
      const way: [number, number, number][] = door ? doorPath(color, door) : [[side * (MINE_GATE.x + MINE_GATE.inside), lane, 0], [side * ENTRANCE.edge, lane, 0]]
      const path = [...way, ...onBoard]
      const begin = start + i * (door ?? MINE_GATE).gap * 1000 * factor
      out.set(p.id, { kind: 'enter', from: p.square, to: p.square, path, start: begin, end: begin + (pathLength(path) / speed) * 1000, speed, appear: style === 'portals' })
    })
  }
  return out
}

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
  /** Walking speed in board units per second, so steps can match the ground covered */
  speed: number
}

/** How long a piece takes to grow out of a portal (game ms) */
const APPEAR_MS = 700

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
/** Walking: a short speed-up and slow-down, steady pace in between. */
const walkEase = (t: number) => {
  const a = 0.15
  const k = 1 / (1 - a)
  if (t < a) return (k * t * t) / (2 * a)
  if (t > 1 - a) return 1 - (k * (1 - t) * (1 - t)) / (2 * a)
  return k * (t - a / 2)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const progress = (now: number, from: number, to: number) => (to > from ? clamp01((now - from) / (to - from)) : 1)
/** Models face +z, so this turns a direction into a rotation around the vertical axis. */
const yawTo = (dx: number, dz: number) => Math.atan2(dx, dz)

export function isActive(motion: Motion | undefined, dying: Dying | undefined, now: number): boolean {
  if (dying) return true
  return !!motion && now < motion.end
}

function walkPose(rest: Pose, ax: number, az: number, bx: number, bz: number, from: number, to: number, now: number): Pose {
  const e = walkEase(progress(now, from, to))
  const seconds = (to - from) / 1000
  const d = Math.hypot(bx - ax, bz - az)
  return {
    ...rest,
    x: lerp(ax, bx, e),
    z: lerp(az, bz, e),
    yaw: d > 0.05 ? yawTo(bx - ax, bz - az) : rest.yaw,
    phase: 'walk',
    phaseSeconds: seconds,
    speed: seconds > 0 ? d / seconds : 0,
  }
}

export function poseAt(square: Square, motion: Motion | undefined, dying: Dying | undefined, now: number): Pose {
  const [sx, sz] = squareToPosition(square)
  const rest: Pose = { x: sx, z: sz, y: 0, yaw: null, phase: 'idle', lunge: 0, fall: 0, vanish: 0, phaseSeconds: 0, speed: 0 }

  if (dying) {
    const [ax, az] = squareToPosition(dying.attackerFrom)
    const faceAttacker = yawTo(ax - sx, az - sz)
    if (now < dying.hit) return { ...rest, yaw: faceAttacker }
    const fallT = progress(now, dying.hit, dying.vanishStart)
    const vanish = progress(now, dying.vanishStart, dying.vanishEnd)
    const isHit = fallT < 0.15
    // Thrown back by the blow: fast at first, then sliding to a stop
    const push = dying.strike ? KNOCK_BACK[dying.strike.damage] * dying.strike.power * (1 - (1 - Math.min(1, fallT * 2.5)) ** 3) : 0
    return {
      ...rest,
      x: sx - Math.sin(faceAttacker) * push,
      z: sz - Math.cos(faceAttacker) * push,
      yaw: faceAttacker,
      phase: isHit ? 'hit' : 'death',
      fall: ease(fallT),
      vanish,
      phaseSeconds: isHit ? (0.15 * (dying.vanishStart - dying.hit)) / 1000 : (dying.vanishEnd - dying.hit) / 1000,
    }
  }

  if (!motion || now >= motion.end) return rest

  if (motion.kind === 'enter') {
    const path = motion.path
    // Not started yet (waiting for the welcome message): stand in the column on the bridge (or inside the crypt).
    if (now < motion.start) {
      const [ax, az, ay] = path[0]
      const [bx, bz] = path[1]
      return { ...rest, x: ax, z: az, y: ay, yaw: yawTo(bx - ax, bz - az), vanish: motion.appear ? 1 : 0 }
    }
    // Out of a portal: grows from nothing during the first steps
    const appearing = motion.appear ? Math.max(0, 1 - (now - motion.start) / APPEAR_MS) : 0
    // Steady march along the path: find the segment we are on.
    let d = Math.max(0, ((now - motion.start) / 1000) * motion.speed)
    for (let i = 1; i < path.length; i++) {
      const [ax, az, ay] = path[i - 1]
      const [bx, bz, by] = path[i]
      const len = Math.hypot(bx - ax, bz - az)
      if (d <= len || i === path.length - 1) {
        const t = len > 0 ? Math.min(d / len, 1) : 1
        return {
          ...rest,
          x: ax + (bx - ax) * t,
          z: az + (bz - az) * t,
          y: ay + (by - ay) * t,
          yaw: len > 0.01 ? yawTo(bx - ax, bz - az) : rest.yaw,
          phase: 'walk',
          phaseSeconds: (motion.end - motion.start) / 1000,
          speed: motion.speed,
          vanish: appearing,
        }
      }
      d -= len
    }
    return rest
  }
  const [fx, fz] = squareToPosition(motion.from)
  const [tx, tz] = squareToPosition(motion.to)

  if (motion.kind === 'move') {
    if (motion.hop) {
      const t = progress(now, motion.start, motion.end)
      const e = ease(t)
      return {
        ...rest,
        x: lerp(fx, tx, e),
        z: lerp(fz, tz, e),
        y: Math.sin(Math.PI * t) * 0.6,
        yaw: yawTo(tx - fx, tz - fz),
        phase: 'walk',
        phaseSeconds: (motion.end - motion.start) / 1000,
      }
    }
    return walkPose(rest, fx, fz, tx, tz, motion.start, motion.end, now)
  }

  // Capture: walk up to the victim, strike, wait for it to fall, step onto the square.
  const { times } = motion
  const [px, pz] = motion.strike
  const [vx, vz] = squareToPosition(motion.victim)
  const strikeYaw = yawTo(vx - fx, vz - fz)

  if (now < times.approachEnd) {
    if (motion.ranged) return { ...rest, yaw: strikeYaw }
    return { ...walkPose(rest, fx, fz, px, pz, motion.start, times.approachEnd, now), yaw: strikeYaw }
  }
  if (now < times.attackEnd) {
    const a = progress(now, times.approachEnd, times.attackEnd)
    return {
      ...rest,
      x: px,
      z: pz,
      yaw: strikeYaw,
      phase: 'attack',
      lunge: motion.ranged ? 0 : Math.sin(Math.PI * a) * 0.2,
      phaseSeconds: (times.attackEnd - times.approachEnd) / 1000,
    }
  }
  if (now < times.stepStart) return { ...rest, x: px, z: pz, yaw: strikeYaw }
  if (now < times.stepEnd) return walkPose({ ...rest, yaw: strikeYaw }, px, pz, tx, tz, times.stepStart, times.stepEnd, now)
  // The attacker is already on the square, waiting for the victim to finish vanishing.
  return { ...rest, x: tx, z: tz }
}
