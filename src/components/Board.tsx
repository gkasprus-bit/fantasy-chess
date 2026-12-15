import type { Square } from 'chess.js'
import { ALL_SQUARES, SQUARE, isDarkSquare, squareToPosition } from '../game/coords'
import { stoneTile } from './arena/textures'

type Props = {
  selected: Square | null
  legalTargets: Square[]
  lastMove: { from: Square; to: Square } | null
  checkedKingSquare: Square | null
  onSquareClick: (square: Square) => void
}

type BoardStyle = 'wood' | 'stone'

/** Square colours per style. Stone squares are tinted on top of a painted stone texture. */
const COLORS: Record<BoardStyle, { light: string; dark: string; lastLight: string; lastDark: string; selected: string; check: string }> = {
  wood: { light: '#d9b98a', dark: '#6b4a2f', lastLight: '#d6c86a', lastDark: '#8a7a2a', selected: '#5f9e4a', check: '#b8332a' },
  stone: { light: '#e6dccb', dark: '#6e6358', lastLight: '#f2d98a', lastDark: '#a08a4a', selected: '#8fd07a', check: '#e05a48' },
}

/** The 64 squares, highlights and move hints. The surroundings (frame, table, cave) belong to the arena. */
export function Board({ selected, legalTargets, lastMove, checkedKingSquare, onSquareClick, style = 'wood' }: Props & { style?: BoardStyle }) {
  const c = COLORS[style]
  return (
    <group>
      {ALL_SQUARES.map((sq) => {
        const [x, z] = squareToPosition(sq)
        const isTarget = legalTargets.includes(sq)
        const dark = isDarkSquare(sq)
        let color = dark ? c.dark : c.light
        if (lastMove && (lastMove.from === sq || lastMove.to === sq)) color = dark ? c.lastDark : c.lastLight
        if (sq === selected) color = c.selected
        if (sq === checkedKingSquare) color = c.check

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
              <meshStandardMaterial
                color={color}
                roughness={style === 'stone' ? 0.85 : 0.6}
                map={style === 'stone' ? stoneTile(ALL_SQUARES.indexOf(sq) % 4) : null}
              />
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
