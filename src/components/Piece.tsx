import { Suspense, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import type { PieceState } from '../game/useChessGame'
import { squareToPosition } from '../game/coords'
import { TEAM, type Race } from '../game/races'
import { DwarfPawn } from './models/DwarfPawn'
import { GltfCharacter } from './models/GltfCharacter'
import { characterModel } from '../game/models'

type Props = {
  piece: PieceState
  race: Race
  lifted: boolean
  onClick: () => void
}

/**
 * One chess piece. Pieces that have a character model (see game/models.ts) use it;
 * the rest are placeholders built from simple shapes in the race's colours.
 */
export function Piece({ piece, race, lifted, onClick }: Props) {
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

  const team = TEAM[piece.color]
  const material = <meshStandardMaterial color={race.body} metalness={0.3} roughness={0.45} />
  const accent = <meshStandardMaterial color={race.accent} metalness={0.8} roughness={0.3} />
  const model = characterModel(race.id, piece.type)

  return (
    <group
      ref={ref}
      position={[x, 0.1, z]}
      // Models face +z, so White turns around to face Black across the board.
      rotation={[0, piece.color === 'w' ? Math.PI : 0, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
    >
      {/* Base in the team colour, so both armies are easy to tell apart even with the same race */}
      <mesh position={[0, 0.05, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.42, 0.1, 24]} />
        <meshStandardMaterial color={team.main} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <torusGeometry args={[0.36, 0.025, 8, 32]} />
        <meshStandardMaterial color={team.trim} metalness={0.8} roughness={0.3} />
      </mesh>
      {model ? (
        // While the GLB file loads, the dwarf built from shapes stands in.
        <Suspense
          fallback={
            <group position={[0, 0.08, 0]}>
              <DwarfPawn color={piece.color} />
            </group>
          }
        >
          <group position={[0, 0.1, 0]}>
            <GltfCharacter url={model.url} height={model.height} />
          </group>
        </Suspense>
      ) : (
        <Body type={piece.type} material={material} accent={accent} />
      )}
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
