import { useEffect, useMemo, useRef } from 'react'
import { useAnimations, useGLTF } from '@react-three/drei'
import { Box3, Group, LoopOnce, LoopRepeat, Mesh, Vector3 } from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Phase } from '../../game/choreography'

/** How animation clip names are recognised (names differ between Meshy, Mixamo, etc.). */
const CLIP_PATTERNS: Record<Phase, RegExp> = {
  idle: /idle|stand|breath/i,
  walk: /walk|run|move/i,
  attack: /attack|slash|swing|strike|punch/i,
  hit: /hit|react|impact|damage/i,
  death: /death|die|dying|dead/i,
}
const PLAY_ONCE: Phase[] = ['attack', 'hit', 'death']

type Props = {
  url: string
  height: number
  phase: Phase
  /** Tells the piece which phases this model can animate itself; the rest gets simple stand-in movement. */
  onSupported?: (phases: Set<Phase>) => void
}

/**
 * A character loaded from a GLB file. Each piece gets its own copy with its own
 * skeleton, so every piece can play its own animation. The model is scaled to the
 * given height and stood on the ground, centred on its square.
 */
export function GltfCharacter({ url, height, phase, onSupported }: Props) {
  const { scene, animations } = useGLTF(url)
  const root = useRef<Group>(null)

  const { object, scale, offset } = useMemo(() => {
    const object = cloneSkinned(scene)
    object.traverse((child) => {
      if ((child as Mesh).isMesh) {
        child.castShadow = true
        child.receiveShadow = true
      }
    })
    object.updateMatrixWorld(true)
    const box = new Box3().setFromObject(object, true)
    const size = box.getSize(new Vector3())
    const center = box.getCenter(new Vector3())
    const scale = size.y > 0 ? height / size.y : 1
    const offset: [number, number, number] = [-center.x * scale, -box.min.y * scale, -center.z * scale]
    return { object, scale, offset }
  }, [scene, height])

  const { actions, names } = useAnimations(animations, root)

  const clipFor = useMemo(() => {
    const map: Partial<Record<Phase, string>> = {}
    for (const phase of Object.keys(CLIP_PATTERNS) as Phase[]) {
      const name = names.find((n) => CLIP_PATTERNS[phase].test(n))
      if (name) map[phase] = name
    }
    return map
  }, [names])

  useEffect(() => {
    onSupported?.(new Set(Object.keys(clipFor) as Phase[]))
  }, [clipFor, onSupported])

  useEffect(() => {
    const name = clipFor[phase] ?? clipFor.idle
    const action = name ? actions[name] : null
    if (!action) return
    const once = PLAY_ONCE.includes(phase)
    action.reset()
    action.setLoop(once ? LoopOnce : LoopRepeat, Infinity)
    action.clampWhenFinished = once
    // Start idle at a random moment so the whole army doesn't breathe in sync.
    if (phase === 'idle') action.time = Math.random() * action.getClip().duration
    action.fadeIn(0.15).play()
    return () => {
      action.fadeOut(0.15)
    }
  }, [phase, clipFor, actions])

  return (
    <group position={offset} scale={scale}>
      <group ref={root}>
        <primitive object={object} />
      </group>
    </group>
  )
}
