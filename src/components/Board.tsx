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
  stone: { light: '#a08c7a', dark: '#7a7482', lastLight: '#ffd27a', lastDark: '#c8a860', selected: '#9fe08a', check: '#ff6a58' },
}

/** Dark square of the mine board: a slab of dark slate. Each square shows a different part of the stone. */
function StoneMaterial({ color, index }: { color: string; index: number }) {
  const offset: [number, number] = [((index * 37) % 10) / 10, ((index * 53) % 10) / 10]
  const maps = usePbr('Rock030', [0.35, 0.35], offset)
  return <meshStandardMaterial {...maps} color={color} roughness={1} normalScale={[1.2, 1.2]} />
}

const PLANKS = 3
/** Light square of the mine board: three wooden planks with small gaps and slightly uneven heights. */
function PlankSquare({ color, index, onClick }: { color: string; index: number; onClick: () => void }) {
  const along = index % 2 === 0
  const planks = Array.from({ length: PLANKS }, (_, i) => i)
  return (
    <group rotation-y={along ? 0 : Math.PI / 2}>
      {planks.map((i) => (
        <Plank key={i} i={i} color={color} seed={index * 3 + i} onClick={onClick} />
      ))}
    </group>
  )
}

function Plank({ i, color, seed, onClick }: { i: number; color: string; seed: number; onClick: () => void }) {
  const width = SQUARE / PLANKS
  const maps = usePbr('Wood098', [0.25, 1], [((seed * 37) % 10) / 10, ((seed * 53) % 10) / 10])
  const lift = (((seed * 29) % 10) / 10) * 0.025
  return (
    <mesh
      position={[(i - (PLANKS - 1) / 2) * width, 0.05 + lift, 0]}
      receiveShadow
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
    >
      <boxGeometry args={[width - 0.035, 0.1, SQUARE - 0.04]} />
      <meshStandardMaterial {...maps} color={color} normalScale={[1.3, 1.3]} />
    </mesh>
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
            {style === 'stone' && !dark ? (
              <PlankSquare color={color} index={ALL_SQUARES.indexOf(sq)} onClick={() => onSquareClick(sq)} />
            ) : (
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
                  <StoneMaterial color={color} index={ALL_SQUARES.indexOf(sq)} />
                ) : (
                  <meshStandardMaterial color={color} roughness={0.6} />
                )}
              </mesh>
            )}
            {isTarget && (
              <mesh position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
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
