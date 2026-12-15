import type { Square } from 'chess.js'
import { ALL_SQUARES, SQUARE, isDarkSquare, squareToPosition } from '../game/coords'

type Props = {
  selected: Square | null
  legalTargets: Square[]
  lastMove: { from: Square; to: Square } | null
  checkedKingSquare: Square | null
  onSquareClick: (square: Square) => void
}

const LIGHT = '#d9b98a'
const DARK = '#6b4a2f'

export function Board({ selected, legalTargets, lastMove, checkedKingSquare, onSquareClick }: Props) {
  return (
    <group>
      {/* Stone table top under the board */}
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

      {ALL_SQUARES.map((sq) => {
        const [x, z] = squareToPosition(sq)
        const isTarget = legalTargets.includes(sq)
        let color = isDarkSquare(sq) ? DARK : LIGHT
        if (lastMove && (lastMove.from === sq || lastMove.to === sq)) color = isDarkSquare(sq) ? '#8a7a2a' : '#d6c86a'
        if (sq === selected) color = '#5f9e4a'
        if (sq === checkedKingSquare) color = '#b8332a'

        return (
          <group key={sq} position={[x, 0, z]}>
            <mesh
              position={[0, 0.05, 0]}
              receiveShadow
              onClick={(e) => {
                e.stopPropagation()
                onSquareClick(sq)
              }}
            >
              <boxGeometry args={[SQUARE, 0.1, SQUARE]} />
              <meshStandardMaterial color={color} roughness={0.6} />
            </mesh>
            {isTarget && (
              <mesh position={[0, 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
                <circleGeometry args={[0.16 * SQUARE, 24]} />
                <meshBasicMaterial color="#7fe07a" transparent opacity={0.85} />
              </mesh>
            )}
          </group>
        )
      })}
    </group>
  )
}
