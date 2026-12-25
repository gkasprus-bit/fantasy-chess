import { Suspense, useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import type { Group } from 'three'
import type { PieceState } from '../game/useChessGame'
import { squareToPosition } from '../game/coords'
import { TEAM, type Race } from '../game/races'
import { ARMAMENTS, strikeOf } from '../game/weapons'
import { bloodOf, characterModel } from '../game/models'
import { isActive, poseAt, type Phase } from '../game/choreography'
import { now as gameNow, TIME_SCALE } from '../game/time'
import { DwarfPawn } from './models/DwarfPawn'
import { GltfCharacter } from './models/GltfCharacter'

type Props = {
  piece: PieceState
  race: Race
  lifted: boolean
  onClick: (e: ThreeEvent<MouseEvent>) => void
  /** A finger (or mouse button) goes down on the piece: the start of dragging it */
  onPointerDown?: (e: ThreeEvent<PointerEvent>) => void
}

/** Height of the board's surface */
const BASE_Y = 0.1
/** Placeholder pieces rise a little when selected (characters stay on the ground) */
const LIFT = 0.25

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
export function Piece({ piece, race, lifted, onClick, onPointerDown }: Props) {
  const team = TEAM[piece.color]
  // Placeholders are painted in the team colour, with the race's colour as decoration.
  const material = <meshStandardMaterial color={team.main} metalness={0.2} roughness={0.5} />
  const accent = <meshStandardMaterial color={race.accent} metalness={0.8} roughness={0.3} />
  const model = characterModel(race.id, piece.type)

  const own = strikeOf(race.id, piece.type)
  // When its attack begins, lands (or the arrow or spell flies off) and ends
  const attack = piece.motion?.kind === 'capture' ? piece.motion.times : null
  const blow = useMemo(() => (attack ? { start: attack.approachEnd, hit: attack.release, end: attack.attackEnd } : undefined), [attack])

  const ref = useRef<Group>(null)
  const body = useRef<Group>(null)
  const [x, z] = squareToPosition(piece.square)
  /** Resting direction: models face +z, so White turns around to face Black. */
  const restYaw = piece.color === 'w' ? Math.PI : 0
  const yaw = useRef(restYaw)
  const [anim, setAnim] = useState<{ phase: Phase; seconds: number; speed: number }>({ phase: 'idle', seconds: 0, speed: 0 })
  const phaseRef = useRef<Phase>('idle')
  const supported = useRef<Set<Phase>>(new Set())
  const onSupported = useCallback((phases: Set<Phase>) => {
    supported.current = phases
  }, [])

  useFrame((_, realDelta) => {
    const g = ref.current
    const b = body.current
    if (!g || !b) return
    const delta = realDelta * TIME_SCALE
    const now = gameNow()
    const pose = poseAt(piece.square, piece.motion, piece.dying, now)
    const smooth = 1 - Math.pow(0.0001, delta)
    const active = isActive(piece.motion, piece.dying, now)

    if (active) {
      g.position.x = pose.x
      g.position.z = pose.z
      g.position.y = BASE_Y + pose.y
    } else {
      // At rest: settle on the square (also after "New game"), lift when selected.
      g.position.x += (pose.x - g.position.x) * smooth
      g.position.z += (pose.z - g.position.z) * smooth
      g.position.y += (BASE_Y + (lifted && !model ? LIFT : 0) - g.position.y) * smooth
    }

    // Archers stand sideways while shooting: the bow arm, not the face, points at the target.
    const m = piece.motion
    const aiming = !!model?.aimTurn && m?.kind === 'capture' && m.ranged && now < m.times.attackEnd
    const targetYaw = (pose.yaw ?? restYaw) + (aiming ? ((model?.aimTurn ?? 0) * Math.PI) / 180 : 0)
    yaw.current = turnTowards(yaw.current, targetYaw, 1 - Math.pow(0.00001, delta))
    g.rotation.y = yaw.current

    // Stand-in movement when the model has no animation of its own
    b.position.z = pose.lunge
    b.rotation.x = supported.current.has('death') ? 0 : -pose.fall * 1.4
    // No walk of its own (the boar, the crawling corpse): hop and rock while moving, breathe while standing
    b.position.y = 0
    if (model && !supported.current.has('walk')) {
      const t = now / 1000
      const h = model.height
      if (pose.phase === 'walk') {
        const step = Math.sin(t * Math.PI * 4.5)
        b.position.y = Math.abs(step) * 0.09 * h
        b.rotation.x += step * 0.09
        b.rotation.z = Math.sin(t * Math.PI * 2.25) * 0.05
      } else if (pose.phase === 'attack' && blow) {
        // Crouches back, then leaps at the enemy and lands with the blow
        const back = Math.min(1, Math.max(0, (now - blow.start) / ((blow.hit - blow.start) * 0.7)))
        const leap = Math.min(1, Math.max(0, (now - blow.hit + (blow.hit - blow.start) * 0.24) / ((blow.hit - blow.start) * 0.28)))
        const home = Math.min(1, Math.max(0, (now - blow.hit) / (blow.end - blow.hit)))
        b.position.z = (-0.14 * back * (1 - leap) + 0.24 * leap) * (1 - home)
        b.position.y = Math.sin(Math.PI * leap) * 0.24 * h
        b.rotation.x = -0.3 * back * (1 - leap) + 0.22 * leap * (1 - home)
      } else {
        b.position.y = (Math.sin(t * 2.2 + x) * 0.5 + 0.5) * 0.015 * h
        b.rotation.z = 0
      }
    }
    const size = 1 - pose.vanish
    g.scale.setScalar(Math.max(size, 0.001))
    g.position.y -= pose.vanish * 0.3

    if (pose.phase !== phaseRef.current) {
      phaseRef.current = pose.phase
      setAnim({ phase: pose.phase, seconds: pose.phaseSeconds, speed: pose.speed })
    }
  })


  return (
    <group
      ref={ref}
      position={[x, BASE_Y, z]}
      rotation={[0, restYaw, 0]}
      onClick={(e) => {
        e.stopPropagation()
        onClick(e)
      }}
      onPointerDown={onPointerDown}
    >
      {/* The body can lean, lunge and fall over */}
      <group ref={body}>
        {model ? (
          // While the GLB file loads, the dwarf built from shapes stands in.
          <Suspense fallback={<DwarfPawn color={piece.color} />}>
            <GltfCharacter url={model.url} height={model.height} phase={anim.phase} phaseSeconds={anim.seconds} speed={anim.speed} tint={team.tint} weapons={ARMAMENTS[race.id][piece.type].weapons} chunky={model.chunky} blow={blow} trailColor={own.damage === 'magic' ? undefined : own.color} onSupported={onSupported} borrow={model.borrow} hurtAt={piece.dying?.hit} strike={piece.dying?.strike} blood={bloodOf(race.id, piece.type)} />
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
