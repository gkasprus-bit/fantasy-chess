import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Box3, Mesh, Vector3 } from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'

/**
 * A character loaded from a GLB file. Each piece gets its own copy (with its own
 * skeleton, so later every piece can play its own animation). The model is scaled
 * to the given height and stood on the ground, centred on its square.
 */
export function GltfCharacter({ url, height }: { url: string; height: number }) {
  const { scene } = useGLTF(url)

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

  return (
    <group position={offset} scale={scale}>
      <primitive object={object} />
    </group>
  )
}
