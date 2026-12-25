import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import { AnimationClip, Box3, Color, Group, LoopOnce, LoopRepeat, Mesh, MeshStandardMaterial, Object3D, Vector3, VectorKeyframeTrack } from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Phase } from '../../game/choreography'
import type { Attachment as AttachmentSpec } from '../../game/models'
import { Attachment } from './Attachment'
import { limitBrightness } from './limitBrightness'
import { retargetClips } from './retarget'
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
  /** Weapons and shields held by the character */
  attachments?: AttachmentSpec[]
  /** Tells the piece which phases this model can animate itself; the rest gets simple stand-in movement. */
  onSupported?: (phases: Set<Phase>) => void
  /** Another character's file to take the missing animations from (same kind of skeleton) */
  borrow?: string
  /** The moment (game time) the figure is struck: from then on blood stains spread over its body */
  hurtAt?: number
  blood?: Blood
}

/**
 * A character loaded from a GLB file. Each piece gets its own copy with its own
 * skeleton, so every piece can play its own animation. The model is scaled to the
 * given height and stood on the ground, centred on its square.
 */
export function GltfCharacter({ url, height, phase, phaseSeconds, speed, tint, attachments, onSupported, borrow, hurtAt, blood }: Props) {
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
  })

  const { object, scale, offset, modelHeight, boneScales } = useMemo(() => {
    const object = cloneSkinned(scene)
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
    // Bone sizes measured now, while the copy is not yet placed in the scene, so they
    // are relative to the character itself (the rig uses centimetres).
    const boneScales = new Map<string, number>()
    for (const spec of attachments ?? []) {
      const bone = object.getObjectByName(spec.bone)
      if (bone) boneScales.set(spec.bone, bone.getWorldScale(new Vector3()).x)
    }
    return { object, scale, offset, modelHeight: size.y, boneScales }
  }, [scene, height, tint, attachments, wounds])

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
    // Attacks are also slowed down a little if short, so every variant fills its moment
    // (a bow shot then lets go of the arrow at about the same time, whichever clip it is).
    const min = clipPhase === 'attack' ? 0.6 : 1
    action.timeScale = phaseSeconds > 0 ? Math.min(Math.max(clip / phaseSeconds, min), MAX_SPEEDUP[clipPhase]) : 1
  }, [clipName, clipPhase, phaseSeconds, speed, height, actions])

  return (
    <group position={offset} scale={scale}>
      <group ref={root}>
        <primitive object={object} />
      </group>
      {attachments?.map((spec) => {
        const bone = object.getObjectByName(spec.bone)
        return bone ? (
          <Attachment key={spec.url} spec={spec} bone={bone} boneScale={boneScales.get(spec.bone) ?? 1} characterHeight={modelHeight} tint={tint} />
        ) : null
      })}
    </group>
  )
}
