import { useEffect, useMemo, useRef } from 'react'
import { useAnimations, useGLTF } from '@react-three/drei'
import { AnimationClip, Box3, Color, Group, LoopOnce, LoopRepeat, Mesh, MeshStandardMaterial, Object3D, Vector3, VectorKeyframeTrack } from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Phase } from '../../game/choreography'
import type { Attachment as AttachmentSpec } from '../../game/models'
import { Attachment } from './Attachment'
import { limitBrightness } from './limitBrightness'
import { TIME_SCALE } from '../../game/time'

/**
 * How animation clip names are recognised (names differ between Meshy, Mixamo, etc.).
 * Patterns are tried in order, so "Walking" wins over "Running".
 */
const CLIP_PATTERNS: Record<Phase, RegExp[]> = {
  idle: [/idle/i, /stand|breath/i],
  walk: [/walk/i, /run|move/i],
  attack: [/attack|slash|swing|strike/i, /punch|combo/i],
  hit: [/hit|react|impact|damage/i],
  death: [/death|die|dying|dead/i],
}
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
}

/**
 * A character loaded from a GLB file. Each piece gets its own copy with its own
 * skeleton, so every piece can play its own animation. The model is scaled to the
 * given height and stood on the ground, centred on its square.
 */
export function GltfCharacter({ url, height, phase, phaseSeconds, speed, tint, attachments, onSupported }: Props) {
  const { scene, animations } = useGLTF(url)
  const root = useRef<Group>(null)
  useMemo(() => removeRootMotion(animations, scene), [animations, scene])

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
  }, [scene, height, tint, attachments])

  const { actions, names, mixer } = useAnimations(animations, root)
  mixer.timeScale = TIME_SCALE

  const clipFor = useMemo(() => {
    const map: Partial<Record<Phase, string>> = {}
    for (const phase of Object.keys(CLIP_PATTERNS) as Phase[]) {
      for (const pattern of CLIP_PATTERNS[phase]) {
        const name = names.find((n) => pattern.test(n))
        if (name) {
          map[phase] = name
          break
        }
      }
    }
    return map
  }, [names])

  useEffect(() => {
    onSupported?.(new Set(Object.keys(clipFor) as Phase[]))
  }, [clipFor, onSupported])

  // Without a "hit" clip the death starts straight away; anything else missing falls back to idle.
  const clipName = (phase === 'hit' ? (clipFor.hit ?? clipFor.death) : clipFor[phase]) ?? clipFor.idle
  const clipPhase: Phase = phase === 'hit' && !clipFor.hit ? 'death' : phase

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
    action.timeScale = phaseSeconds > 0 ? Math.min(Math.max(clip / phaseSeconds, 1), MAX_SPEEDUP[clipPhase]) : 1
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
