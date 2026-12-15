import { Suspense, useCallback, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import type { PieceState } from '../game/useChessGame'
import { squareToPosition } from '../game/coords'
import { TEAM, type Race } from '../game/races'
import { characterModel } from '../game/models'
import { isActive, poseAt, type Phase } from '../game/choreography'
import { DwarfPawn } from './models/DwarfPawn'
import { GltfCharacter } from './models/GltfCharacter'

type Props = {
  piece: PieceState
  race: Race
  lifted: boolean
  onClick: () => void
}

const BASE_Y = 0.1
const LIFT = 0.35

/** Turns `from` towards `to` by fraction t, the short way round. */
function turnTowards(from: number, to: number, t: number): number {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + diff * t
}

/**
 * One chess piece. Pieces that have a character model (see game/models.ts) use it;
 * the rest are placeholders built from simple shapes in the race's colours.
 *
 * Every frame it asks the choreography where to stand and what to do. If the model
 * has a matching animation (walk, attack, death...) it plays it; otherwise simple
 * stand-in movement is used (a forward lunge, falling over).
 */
export function Piece({ piece, race, lifted, onClick }: Props) {
  const ref = useRef<Group>(null)
  const body = useRef<Group>(null)
  const [x, z] = squareToPosition(piece.square)
  /** Resting direction: models face +z, so White turns around to face Black. */
  const restYaw = piece.color === 'w' ? Math.PI : 0
  const yaw = useRef(restYaw)
  const [phase, setPhase] = useState<Phase>('idle')
  const phaseRef = useRef<Phase>('idle')
  const supported = useRef<Set<Phase>>(new Set())
  const onSupported = useCallback((phases: Set<Phase>) => {
    supported.current = phases
  }, [])

  useFrame((_, delta) => {
    const g = ref.current
    const b = body.current
    if (!g || !b) return
    const now = performance.now()
    const pose = poseAt(piece.square, piece.motion, piece.dying, now)
    const smooth = 1 - Math.pow(0.0001, delta)

    if (isActive(piece.motion, piece.dying, now)) {
      g.position.x = pose.x
      g.position.z = pose.z
      g.position.y = BASE_Y + pose.y
    } else {
      // At rest: settle on the square (also after "New game"), lift when selected.
      g.position.x += (pose.x - g.position.x) * smooth
      g.position.z += (pose.z - g.position.z) * smooth
      g.position.y += (BASE_Y + (lifted ? LIFT : 0) - g.position.y) * smooth
    }

    yaw.current = turnTowards(yaw.current, pose.yaw ?? restYaw, 1 - Math.pow(0.00001, delta))
    g.rotation.y = yaw.current

    // Stand-in movement when the model has no animation of its own
    b.position.z = pose.lunge
    b.rotation.x = supported.current.has('death') ? 0 : -pose.fall * 1.4
    const size = 1 - pose.vanish
    g.scale.setScalar(Math.max(size, 0.001))
    g.position.y -= pose.vanish * 0.3

    if (pose.phase !== phaseRef.current) {
      phaseRef.current = pose.phase
      setPhase(pose.phase)
    }
  })

  const team = TEAM[piece.color]
  const material = <meshStandardMaterial color={race.body} metalness={0.3} roughness={0.45} />
  const accent = <meshStandardMaterial color={race.accent} metalness={0.8} roughness={0.3} />
  const model = characterModel(race.id, piece.type)

  return (
    <group
      ref={ref}
      position={[x, BASE_Y, z]}
      rotation={[0, restYaw, 0]}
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
      {/* The body can lean, lunge and fall over without moving the base */}
      <group ref={body} position={[0, 0.1, 0]}>
        {model ? (
          // While the GLB file loads, the dwarf built from shapes stands in.
          <Suspense fallback={<DwarfPawn color={piece.color} />}>
            <GltfCharacter url={model.url} height={model.height} phase={phase} onSupported={onSupported} />
          </Suspense>
        ) : (
          <group position={[0, -0.1, 0]}>
            <Body type={piece.type} material={material} accent={accent} />
          </group>
        )}
      </group>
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
