import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import { AnimationClip, Box3, Color, Group, LoopOnce, LoopRepeat, Mesh, MeshStandardMaterial, Object3D, Vector3, VectorKeyframeTrack } from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Phase } from '../../game/choreography'
import { IMPACT, type Damage, type Strike, type WeaponSpec } from '../../game/weapons'
import { armFigure, type Blow } from './arm'
import { Trail } from './Trail'
import { limitBrightness } from './limitBrightness'
import { retargetClips } from './retarget'
import { paintAlike } from './style'
import { addWounds, noWounds } from './wounds'
import type { Blood } from '../../game/races'
import { now as gameNow, TIME_SCALE } from '../../game/time'

/**
 * How animation clip names are recognised (names differ between Meshy, Mixamo, etc.).
 * Each clip belongs to exactly one phase; phases are checked in this order, so
 * "Shot_and_Fall_Backward" counts as a death, not as a (bow) shot.
 * Within a phase, earlier pattern groups win: "Walking" is used rather than "Running".
 * All clips of the winning group are variants: one is picked at random each time.
 */
const CLIP_PATTERNS: [Phase, RegExp[]][] = [
  ['death', [/death|die|dying|dead|fall|knock_?down/i]],
  ['hit', [/hit|react|impact|damage/i]],
  ['attack', [/attack|slash|swing|strike|punch|combo|shoot|shot|archery|cast|spell|thrust|chop|slam|kick|pounce|jab|hook|uppercut|judgment|spin/i]],
  ['walk', [/walk/i, /run|move|canter|sprint/i]],
  ['idle', [/idle/i, /stand|breath/i]],
]

/** Sorts the clip names into phases (see CLIP_PATTERNS). */
function sortClips(names: string[]): Partial<Record<Phase, string[]>> {
  const groups: Partial<Record<Phase, string[][]>> = {}
  for (const name of names) {
    for (const [phase, patterns] of CLIP_PATTERNS) {
      const i = patterns.findIndex((p) => p.test(name))
      if (i < 0) continue
      const g = (groups[phase] ??= [])
      ;(g[i] ??= []).push(name)
      break
    }
  }
  const out: Partial<Record<Phase, string[]>> = {}
  for (const [phase] of CLIP_PATTERNS) {
    const best = groups[phase]?.find((g) => g && g.length)
    if (best) out[phase] = best
  }
  return out
}

const pick = <T,>(list: T[] | undefined): T | undefined => (list?.length ? list[Math.floor(Math.random() * list.length)] : undefined)

const PLAY_ONCE: Phase[] = ['attack', 'hit', 'death']
/** Limits on how much a clip may be sped up to fit its moment in a move. */
const MAX_SPEEDUP: Record<Phase, number> = { idle: 1, walk: 3, attack: 2.6, hit: 3, death: 2.2 }
/** Ground covered by one walk cycle (two steps), as a fraction of the character's height. */
const WALK_CYCLE_LENGTH = 0.7

const processedClips = new WeakSet<AnimationClip>()

/**
 * Some clips move the whole character forward (a step in an attack, falling a metre
 * away). The game moves pieces itself, so we keep the hips' height but pin them in
 * place horizontally, at their resting position.
 */
function removeRootMotion(clips: AnimationClip[], scene: Object3D) {
  for (const clip of clips) {
    if (processedClips.has(clip)) continue
    processedClips.add(clip)
    // Sizes of the head and hands are ours to set (see BUILD)
    clip.tracks = clip.tracks.filter((t) => !/(Head|Hand)\.scale$/.test(t.name))
    for (const track of clip.tracks) {
      if (!(track instanceof VectorKeyframeTrack) || !/hips\.position$/i.test(track.name)) continue
      const hips = scene.getObjectByName(track.name.replace(/\.position$/, ''))
      const restX = hips ? hips.position.x : track.values[0]
      const restZ = hips ? hips.position.z : track.values[2]
      for (let i = 0; i < track.values.length; i += 3) {
        track.values[i] = restX
        track.values[i + 2] = restZ
      }
    }
  }
}

const WOUND_KIND: Record<Damage, number> = { slash: 0, crush: 1, pierce: 2, magic: 3 }
/** Development only: ?raw=1 shows the models as they came, to compare */
const PLAIN = import.meta.env.DEV && new URLSearchParams(window.location.search).has('raw')
const BUILD: [string, number][] = [
  ['mixamorigHead', 1.17],
  ['mixamorigRightHand', 1.3],
  ['mixamorigLeftHand', 1.3],
]
const NO_WEAPONS: WeaponSpec[] = []

type Props = {
  url: string
  height: number
  phase: Phase
  /** Length of the current phase in seconds (0 = no limit) */
  phaseSeconds: number
  /** Walking speed in board units per second, so the steps match the ground covered */
  speed: number
  /** Colour multiplied over the model (e.g. to darken Black's army); null = original colours */
  tint: string | null
  /** Weapons and shields carried by the character */
  weapons?: WeaponSpec[]
  /** Slim figure: enlarge its head and hands, so it matches the stocky ones */
  chunky?: boolean
  /** The attack in progress: the animation is timed so that its blow lands exactly at `hit` */
  blow?: Blow
  /** Colour of the streak its blades leave in the air (none for staffs) */
  trailColor?: string
  /** Tells the piece which phases this model can animate itself; the rest gets simple stand-in movement. */
  onSupported?: (phases: Set<Phase>) => void
  /** Another character's file to take the missing animations from (same kind of skeleton) */
  borrow?: string
  /** The moment (game time) the figure is struck: from then on blood stains spread over its body */
  hurtAt?: number
  /** What struck it: decides what the wound looks like */
  strike?: Strike
  blood?: Blood
}

/**
 * A character loaded from a GLB file. Each piece gets its own copy with its own
 * skeleton, so every piece can play its own animation. The model is scaled to the
 * given height and stood on the ground, centred on its square.
 */
export function GltfCharacter({ url, height, phase, phaseSeconds, speed, tint, weapons, chunky, blow, trailColor, onSupported, borrow, hurtAt, strike, blood }: Props) {
  const { scene, animations: own } = useGLTF(url)
  // The donor file (the same file again if nothing is borrowed: loaded once, costs nothing)
  const donor = useGLTF(borrow ?? url)
  const root = useRef<Group>(null)

  // Own clips, plus the donor's clips for every phase this model has no animation for
  const animations = useMemo(() => {
    if (!borrow) return own
    const have = sortClips(own.map((c) => c.name))
    const lent = sortClips(donor.animations.map((c) => c.name))
    const wanted = (Object.keys(lent) as Phase[]).filter((p) => !have[p]).flatMap((p) => lent[p]!)
    const clips = donor.animations.filter((c) => wanted.includes(c.name))
    return [...own, ...retargetClips(clips, donor.scene, scene, `${borrow}>${url}`)]
  }, [own, borrow, donor, scene, url])
  useMemo(() => removeRootMotion(animations, scene), [animations, scene])

  const wounds = useMemo(noWounds, [])
  useFrame(() => {
    const t = hurtAt === undefined ? 0 : Math.min(1, Math.max(0, (gameNow() - hurtAt) / 450))
    wounds.amount.value = 1 - (1 - t) ** 2
    if (!t || !blood) return
    wounds.color.value.set(blood.color)
    wounds.glow.value = blood.glow
    if (!strike) return
    wounds.kind.value = WOUND_KIND[strike.damage]
    wounds.power.value = strike.power
    wounds.spell.value.set(strike.color)
  })

  const { object, scale, offset, armed } = useMemo(() => {
    const object = cloneSkinned(scene)
    // Slim figures get a bigger head and hands: the same sturdy, toy-like build as the stocky ones
    if (chunky && !PLAIN)
      for (const [bone, size] of BUILD) object.getObjectByName(bone)?.scale.multiplyScalar(size)
    const tintColor = tint ? new Color(tint) : null
    object.traverse((child) => {
      const mesh = child as Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
      // Every copy gets its own material, so tinting and the brightness cap never touch the shared one.
      if (mesh.material instanceof MeshStandardMaterial) {
        const material = mesh.material.clone()
        if (tintColor) material.color.multiply(tintColor)
        limitBrightness(material)
        if (!PLAIN) paintAlike(material, mesh.geometry)
        addWounds(material, mesh.geometry, wounds)
        mesh.material = material
      }
    })
    object.updateMatrixWorld(true)
    const box = new Box3().setFromObject(object, true)
    const size = box.getSize(new Vector3())
    const center = box.getCenter(new Vector3())
    const scale = size.y > 0 ? height / size.y : 1
    const offset: [number, number, number] = [-center.x * scale, -box.min.y * scale, -center.z * scale]
    // Measured and armed now, while the copy is not yet in the scene and still in its resting pose
    const armed = armFigure(object, size.y, new Vector3(center.x, box.min.y, center.z), weapons ?? NO_WEAPONS, tint, url)
    return { object, scale, offset, armed }
  }, [scene, height, tint, weapons, chunky, wounds, url])

  /** The blow of the current attack has already landed */
  const landed = useRef(false)
  const { actions, names, mixer } = useAnimations(animations, root)
  mixer.timeScale = TIME_SCALE

  const clipsFor = useMemo(() => sortClips(names), [names])

  useEffect(() => {
    onSupported?.(new Set(Object.keys(clipsFor) as Phase[]))
  }, [clipsFor, onSupported])

  // Without a "hit" clip the death starts straight away; anything else missing falls back to idle.
  const clipPhase: Phase = phase === 'hit' && !clipsFor.hit ? 'death' : clipsFor[phase] ? phase : 'idle'
  // A new random variant each time the phase starts (e.g. a different bow shot each capture).
  const clipName = useMemo(() => pick(clipsFor[clipPhase]), [clipsFor, clipPhase])

  useEffect(() => {
    const action = clipName ? actions[clipName] : null
    if (!action) return
    const once = PLAY_ONCE.includes(clipPhase)
    action.reset()
    landed.current = false
    action.setLoop(once ? LoopOnce : LoopRepeat, Infinity)
    action.clampWhenFinished = once
    // Start idle at a random moment so the whole army doesn't breathe in sync.
    if (clipPhase === 'idle') action.time = Math.random() * action.getClip().duration
    action.fadeIn(0.15).play()
    return () => {
      action.fadeOut(0.15)
    }
  }, [clipName, clipPhase, actions])

  // Speed clips up so they fit their moment (e.g. a 2.8 s attack in a 1.5 s window).
  useEffect(() => {
    const action = clipName ? actions[clipName] : null
    if (!action) return
    const clip = action.getClip().duration
    if (clipPhase === 'walk' && speed > 0) {
      // Walk cycles per second = speed / stride; feet then keep pace with the ground.
      action.timeScale = Math.min(Math.max((speed / (WALK_CYCLE_LENGTH * height)) * clip, 0.5), MAX_SPEEDUP.walk)
      return
    }
    if (clipPhase === 'attack' && blow) {
      // The moment the blow lands in the animation must meet the moment it lands in the game. A long
      // wind-up is cut at the beginning, a short one is played slower.
      const seconds = Math.max(0.05, (blow.hit - blow.start) / 1000)
      const impact = IMPACT[clipName!] ?? clip * 0.55
      const rate = Math.min(Math.max(impact / seconds, 0.45), Math.max(1.7, 2 / seconds))
      action.timeScale = rate
      action.time = Math.max(0, impact - rate * Math.max(0, (blow.hit - gameNow()) / 1000))
      return
    }
    action.timeScale = phaseSeconds > 0 ? Math.min(Math.max(clip / phaseSeconds, 1), MAX_SPEEDUP[clipPhase]) : 1
  }, [clipName, clipPhase, phaseSeconds, speed, height, actions, blow])

  // Runs after the animation has moved the bones
  useFrame(() => {
    const now = gameNow()
    // After the blow: finish the movement at a natural pace
    if (blow && now >= blow.hit && !landed.current && clipPhase === 'attack') {
      landed.current = true
      const action = clipName ? actions[clipName] : null
      if (action) action.timeScale = Math.min(Math.max((action.getClip().duration - action.time) / Math.max(0.1, (blow.end - now) / 1000), 0.8), 1.4)
    }
    for (const w of armed) w.update?.(now, blow, phase === 'death' || phase === 'hit')
  })

  return (
    <group position={offset} scale={scale}>
      <group ref={root}>
        <primitive object={object} />
      </group>
      {blow &&
        phase === 'attack' &&
        trailColor &&
        armed.filter((w) => w.trail[1] > 0).map((w) => <Trail key={w.mesh.uuid} armed={w} blow={blow} color={trailColor} />)}
    </group>
  )
}
