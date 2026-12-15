import { useMemo } from 'react'
import { createPortal } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Box3, Color, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three'
import type { Attachment as AttachmentSpec } from '../../game/models'

type Props = {
  spec: AttachmentSpec
  /** The bone the item is held by; the item moves with it during animations */
  bone: Object3D
  /** How big one unit of the bone is, compared with the character's own units */
  boneScale: number
  /** Height of the character in its own units, used to size the item */
  characterHeight: number
  tint: string | null
}

/** A weapon or shield placed in a character's hand (as a child of the hand bone). */
export function Attachment({ spec, bone, boneScale, characterHeight, tint }: Props) {
  const { scene } = useGLTF(spec.url)

  const { object, scale } = useMemo(() => {
    const object = scene.clone(true)
    const tintColor = tint ? new Color(tint) : null
    object.traverse((child) => {
      const mesh = child as Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      if (tintColor && mesh.material instanceof MeshStandardMaterial) {
        const material = mesh.material.clone()
        material.color.multiply(tintColor)
        mesh.material = material
      }
    })
    const size = new Box3().setFromObject(object).getSize(new Vector3())
    const longest = Math.max(size.x, size.y, size.z) || 1
    const scale = (spec.size * characterHeight) / longest / (boneScale || 1)
    return { object, scale }
  }, [scene, tint, boneScale, characterHeight, spec.size])

  const toRad = (d: number) => (d * Math.PI) / 180
  return createPortal(
    <group position={spec.position} rotation-y={toRad(spec.turn ?? 0)}>
      <group rotation={[toRad(spec.rotation[0]), toRad(spec.rotation[1]), toRad(spec.rotation[2])]}>
        <group scale={scale}>
          <primitive object={object} position={[-spec.grip[0], -spec.grip[1], -spec.grip[2]]} />
        </group>
      </group>
    </group>,
    bone,
  )
}
