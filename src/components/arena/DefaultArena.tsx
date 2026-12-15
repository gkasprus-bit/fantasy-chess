import { Environment, Lightformer } from '@react-three/drei'
import { SQUARE } from '../../game/coords'

/** The simple training room used by races that don't have their own arena yet. */
export function DefaultArena() {
  return (
    <>
      <color attach="background" args={['#1b1712']} />
      <fog attach="fog" args={['#1b1712', 18 * SQUARE, 40 * SQUARE]} />

      <ambientLight intensity={0.35} color="#ffe6c4" />
      <hemisphereLight args={['#ffd9a0', '#2a1a10', 0.5]} />
      <directionalLight
        position={[5, 12, 6]}
        intensity={2.2}
        color="#ffe2b8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7 * SQUARE}
        shadow-camera-right={7 * SQUARE}
        shadow-camera-top={7 * SQUARE}
        shadow-camera-bottom={-7 * SQUARE}
      />
      <Environment resolution={256} environmentIntensity={0.6}>
        <Lightformer form="rect" intensity={3} color="#ffd9a8" position={[0, 6, 6]} scale={[12, 4, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#ffb070" position={[-8, 3, 0]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#9a80ff" position={[8, 3, -4]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="circle" intensity={2} color="#fff2dd" position={[0, 10, 0]} rotation-x={Math.PI / 2} scale={4} />
      </Environment>
      <pointLight position={[-6, 4, -6]} intensity={30} color="#8a6cff" distance={20} />

      {/* Stone table top */}
      <mesh position={[0, -0.55, 0]} receiveShadow>
        <boxGeometry args={[8 * SQUARE + 5, 0.5, 8 * SQUARE + 5]} />
        <meshStandardMaterial color="#3a3530" roughness={0.95} />
      </mesh>
      {/* Wooden frame */}
      <mesh position={[0, -0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[8 * SQUARE + 1.4, 0.4, 8 * SQUARE + 1.4]} />
        <meshStandardMaterial color="#3b2414" roughness={0.7} />
      </mesh>
      {/* Gold trim */}
      <mesh position={[0, -0.01, 0]} receiveShadow>
        <boxGeometry args={[8 * SQUARE + 0.3, 0.04, 8 * SQUARE + 0.3]} />
        <meshStandardMaterial color="#b8892e" metalness={0.8} roughness={0.35} />
      </mesh>
    </>
  )
}
