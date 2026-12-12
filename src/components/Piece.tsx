import { useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import type { PieceState } from '../game/useChessGame'
import { squareToPosition } from '../game/coords'

type Props = {
  piece: PieceState
  lifted: boolean
  onClick: () => void
}

/**
 * Placeholder figure built from simple shapes. Later each piece type will be
 * replaced by a real 3D character model (dwarves for white).
 */
export function Piece({ piece, lifted, onClick }: Props) {
  const ref = useRef<Group>(null)
  const [x, z] = squareToPosition(piece.square)
  const targetY = lifted ? 0.45 : 0.1

  // Glide smoothly to the target square instead of jumping.
  useFrame((_, delta) => {
    const g = ref.current
    if (!g) return
    const t = 1 - Math.pow(0.0001, delta)
    g.position.x += (x - g.position.x) * t
    g.position.z += (z - g.position.z) * t
    g.position.y += (targetY - g.position.y) * t
  })

  const white = piece.color === 'w'
  const material = white ? (
    <meshStandardMaterial color="#e8dcc0" metalness={0.15} roughness={0.45} />
  ) : (
    <meshStandardMaterial color="#2a2233" metalness={0.3} roughness={0.4} />
  )
  const accent = white ? (
    <meshStandardMaterial color="#d4a63a" metalness={0.9} roughness={0.25} />
  ) : (
    <meshStandardMaterial color="#8e3bd1" metalness={0.6} roughness={0.3} emissive="#3a0a5a" />
  )

  return (
    <group
      ref={ref}
      position={[x, 0.1, z]}
      rotation={[0, white ? 0 : Math.PI, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
    >
      {/* Base shared by all pieces */}
      <mesh position={[0, 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.36, 0.4, 0.12, 24]} />
        {accent}
      </mesh>
      <Body type={piece.type} material={material} accent={accent} />
    </group>
  )
}

function Body({ type, material, accent }: { type: PieceState['type']; material: ReactNode; accent: ReactNode }) {
  switch (type) {
    case 'p':
      return (
        <>
          <mesh position={[0, 0.35, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.28, 0.5, 20]} />
            {material}
          </mesh>
          <mesh position={[0, 0.72, 0]} castShadow>
            <sphereGeometry args={[0.18, 20, 16]} />
            {material}
          </mesh>
        </>
      )
    case 'r':
      return (
        <>
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.3, 0.8, 20]} />
            {material}
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[Math.cos((i * Math.PI) / 2) * 0.2, 0.98, Math.sin((i * Math.PI) / 2) * 0.2]} castShadow>
              <boxGeometry args={[0.14, 0.18, 0.14]} />
              {accent}
            </mesh>
          ))}
        </>
      )
    case 'n':
      return (
        <>
          <mesh position={[0, 0.4, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.28, 0.6, 20]} />
            {material}
          </mesh>
          <mesh position={[0, 0.85, -0.1]} rotation={[-0.6, 0, 0]} castShadow>
            <boxGeometry args={[0.22, 0.5, 0.36]} />
            {material}
          </mesh>
          <mesh position={[0, 1.08, 0.02]} castShadow>
            <coneGeometry args={[0.06, 0.18, 8]} />
            {accent}
          </mesh>
        </>
      )
    case 'b':
      return (
        <>
          <mesh position={[0, 0.5, 0]} castShadow>
            <coneGeometry args={[0.28, 0.9, 20]} />
            {material}
          </mesh>
          <mesh position={[0, 1.0, 0]} castShadow>
            <sphereGeometry args={[0.15, 20, 16]} />
            {material}
          </mesh>
          <mesh position={[0, 1.2, 0]} castShadow>
            <sphereGeometry args={[0.06, 12, 10]} />
            {accent}
          </mesh>
        </>
      )
    case 'q':
      return (
        <>
          <mesh position={[0, 0.6, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.32, 1.0, 24]} />
            {material}
          </mesh>
          <mesh position={[0, 1.18, 0]} castShadow>
            <sphereGeometry args={[0.2, 20, 16]} />
            {material}
          </mesh>
          <mesh position={[0, 1.38, 0]} castShadow>
            <torusGeometry args={[0.14, 0.04, 8, 24]} />
            {accent}
          </mesh>
        </>
      )
    case 'k':
      return (
        <>
          <mesh position={[0, 0.65, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.34, 1.1, 24]} />
            {material}
          </mesh>
          <mesh position={[0, 1.28, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.18, 0.18, 24]} />
            {accent}
          </mesh>
          <mesh position={[0, 1.55, 0]} castShadow>
            <boxGeometry args={[0.08, 0.36, 0.08]} />
            {accent}
          </mesh>
          <mesh position={[0, 1.6, 0]} castShadow>
            <boxGeometry args={[0.26, 0.08, 0.08]} />
            {accent}
          </mesh>
        </>
      )
  }
}
