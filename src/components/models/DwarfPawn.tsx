import type { Color } from 'chess.js'
import { RACES, TEAM } from '../../game/races'

/**
 * Test character: a dwarf warrior built in code from simple shapes.
 * Stocky body, big beard, horned helmet, axe and a round shield in the team colour.
 * Front of the model faces +z; the Piece component turns it towards the enemy.
 */
export function DwarfPawn({ color }: { color: Color }) {
  const race = RACES.dwarves
  const team = TEAM[color]
  const beard = '#b5532a'
  const leather = '#5a3a22'
  const steel = '#9aa3ad'

  return (
    <group scale={0.9}>
      {/* Boots */}
      {[-0.11, 0.11].map((x) => (
        <mesh key={x} position={[x, 0.1, 0.03]} castShadow>
          <boxGeometry args={[0.15, 0.12, 0.22]} />
          <meshStandardMaterial color={leather} roughness={0.8} />
        </mesh>
      ))}
      {/* Legs */}
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 0.22, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.08, 0.16, 10]} />
          <meshStandardMaterial color={leather} roughness={0.8} />
        </mesh>
      ))}
      {/* Barrel-shaped armoured body */}
      <mesh position={[0, 0.45, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.24, 0.36, 18]} />
        <meshStandardMaterial color={race.body} metalness={0.7} roughness={0.35} />
      </mesh>
      {/* Belt with buckle */}
      <mesh position={[0, 0.32, 0]} castShadow>
        <cylinderGeometry args={[0.245, 0.245, 0.06, 18]} />
        <meshStandardMaterial color={leather} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.32, 0.245]}>
        <boxGeometry args={[0.08, 0.07, 0.02]} />
        <meshStandardMaterial color={race.accent} metalness={0.9} roughness={0.25} />
      </mesh>
      {/* Shoulder pads */}
      {[-0.22, 0.22].map((x) => (
        <mesh key={x} position={[x, 0.6, 0]} castShadow>
          <sphereGeometry args={[0.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={race.accent} metalness={0.85} roughness={0.3} />
        </mesh>
      ))}
      {/* Head */}
      <mesh position={[0, 0.74, 0.02]} castShadow>
        <sphereGeometry args={[0.15, 18, 14]} />
        <meshStandardMaterial color={race.skin} roughness={0.7} />
      </mesh>
      {/* Big nose */}
      <mesh position={[0, 0.74, 0.17]} castShadow>
        <sphereGeometry args={[0.045, 10, 8]} />
        <meshStandardMaterial color="#d08f6a" roughness={0.7} />
      </mesh>
      {/* Eyes */}
      {[-0.055, 0.055].map((x) => (
        <mesh key={x} position={[x, 0.78, 0.14]}>
          <sphereGeometry args={[0.018, 8, 6]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      ))}
      {/* Beard: wide, down to the belt */}
      <mesh position={[0, 0.55, 0.13]} rotation={[Math.PI + 0.15, 0, 0]} castShadow>
        <coneGeometry args={[0.15, 0.4, 14]} />
        <meshStandardMaterial color={beard} roughness={0.9} />
      </mesh>
      {/* Moustache */}
      <mesh position={[0, 0.7, 0.15]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.03, 0.14, 4, 8]} />
        <meshStandardMaterial color={beard} roughness={0.9} />
      </mesh>
      {/* Helmet */}
      <mesh position={[0, 0.79, 0.01]} castShadow>
        <sphereGeometry args={[0.165, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={steel} metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.79, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.165, 0.02, 8, 24]} />
        <meshStandardMaterial color={race.accent} metalness={0.9} roughness={0.25} />
      </mesh>
      {/* Horns */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.19, 0.9, 0]} rotation={[0, 0, -s * 0.9]} castShadow>
          <coneGeometry args={[0.04, 0.2, 10]} />
          <meshStandardMaterial color="#efe6cf" roughness={0.5} />
        </mesh>
      ))}
      {/* Axe in the right hand */}
      <group position={[0.3, 0.45, 0.08]} rotation={[0.2, 0, -0.15]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.6, 8]} />
          <meshStandardMaterial color={leather} roughness={0.8} />
        </mesh>
        <mesh position={[0.07, 0.22, 0]} castShadow>
          <boxGeometry args={[0.14, 0.16, 0.03]} />
          <meshStandardMaterial color={steel} metalness={0.9} roughness={0.25} />
        </mesh>
      </group>
      {/* Round shield on the left arm, in the team colour */}
      <group position={[-0.28, 0.45, 0.1]} rotation={[0, -0.9, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.17, 0.035, 20]} />
          <meshStandardMaterial color={team.main} roughness={0.6} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.17, 0.02, 8, 24]} />
          <meshStandardMaterial color={team.trim} metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.025]}>
          <sphereGeometry args={[0.04, 10, 8]} />
          <meshStandardMaterial color={team.trim} metalness={0.9} roughness={0.25} />
        </mesh>
      </group>
    </group>
  )
}
