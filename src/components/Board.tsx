import type { Square } from 'chess.js'
import { ALL_SQUARES, SQUARE, isDarkSquare, squareToPosition } from '../game/coords'
import { usePbr } from './arena/pbr'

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
  stone: { light: '#e8dcc6', dark: '#9a8e84', lastLight: '#ffd98a', lastDark: '#d8b060', selected: '#9fe08a', check: '#ff6a58' },
}

/**
 * A stone square: light squares are pale rough rock, dark squares dark stone with a soft sheen.
 * Each square shows a different part of the stone, so no two look the same.
 */
function StoneMaterial({ dark, color, index }: { dark: boolean; color: string; index: number }) {
  const offset: [number, number] = [((index * 37) % 10) / 10, ((index * 53) % 10) / 10]
  const maps = usePbr(dark ? 'Marble006' : 'Rock030', dark ? [0.45, 0.45] : [0.35, 0.35], offset)
  return dark ? (
    // Dark stone: keep its pattern and bumps, but less mirror-like than polished marble
    <meshStandardMaterial map={maps.map} normalMap={maps.normalMap} color={color} roughness={0.55} />
  ) : (
    <meshStandardMaterial {...maps} color={color} roughness={1} normalScale={[1.2, 1.2]} />
  )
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
              {style === 'stone' ? (
                <StoneMaterial dark={dark} color={color} index={ALL_SQUARES.indexOf(sq)} />
              ) : (
                <meshStandardMaterial color={color} roughness={0.6} />
              )}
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
