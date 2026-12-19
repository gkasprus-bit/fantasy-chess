import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { Square } from 'chess.js'
import { BoxGeometry, BufferAttribute, Color, InstancedMesh, Matrix4, Object3D, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ALL_SQUARES, FILES, SQUARE, isDarkSquare, squareToPosition } from '../game/coords'
import { usePbr } from './arena/pbr'

type Props = {
  selected: Square | null
  legalTargets: Square[]
  lastMove: { from: Square; to: Square } | null
  checkedKingSquare: Square | null
  onSquareClick: (square: Square) => void
  /** The square under the finger while a piece is being dragged */
  hover?: Square | null
}

/** A tap that moved more than this many pixels was a camera turn, not a tap */
export const TAP_SLOP = 10
/** Name of the invisible surface that catches taps (dragging looks for it) */
export const BOARD_CATCH = 'board-catch'

export type BoardStyle = 'wood' | 'stone' | 'plank' | 'marble'

/** Square colours per style. Stone squares are tinted on top of a painted stone texture. */
const COLORS: Record<BoardStyle, { light: string; dark: string; lastLight: string; lastDark: string; selected: string; check: string }> = {
  wood: { light: '#d9b98a', dark: '#6b4a2f', lastLight: '#d6c86a', lastDark: '#8a7a2a', selected: '#5f9e4a', check: '#b8332a' },
  stone: { light: '#d8c7aa', dark: '#5e5964', lastLight: '#ffd98a', lastDark: '#c8a860', selected: '#a6e890', check: '#ff6a58' },
  // Orc war camp: rough pale planks and charred dark ones
  plank: { light: '#e0b98a', dark: '#5a3a26', lastLight: '#ffd27a', lastDark: '#a8783a', selected: '#9fd870', check: '#ff5a40' },
  // Dark elves: white marble with silver veins and black marble with a violet sheen
  marble: { light: '#f4f0fa', dark: '#3a3050', lastLight: '#f0d0ff', lastDark: '#8a62c0', selected: '#c4a0ff', check: '#ff5a7a' },
}

/**
 * Speed: the board is drawn as a few big shapes instead of 128 small ones.
 * All planks are glued into one shape, all stone slabs into another (each part keeps its own
 * piece of the texture). A square's colour (highlights) is stored in its corners' colours.
 */
type Part = { geometry: BufferGeometry; ranges: { square: Square; start: number; count: number }[] }

/** A box, moved into place, with its texture coordinates scaled and shifted. */
function box(w: number, h: number, d: number, matrix: Matrix4, repeat: [number, number], offset: [number, number]) {
  const g = new BoxGeometry(w, h, d)
  const uv = g.getAttribute('uv') as BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * repeat[0] + offset[0], uv.getY(i) * repeat[1] + offset[1])
  g.applyMatrix4(matrix)
  return g
}

function glue(pieces: { square: Square; geometry: BufferGeometry }[]): Part {
  const ranges: Part['ranges'] = []
  let start = 0
  for (const p of pieces) {
    const count = p.geometry.getAttribute('position').count
    ranges.push({ square: p.square, start, count })
    start += count
  }
  const geometry = mergeGeometries(pieces.map((p) => p.geometry))!
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(start * 3).fill(1), 3))
  pieces.forEach((p) => p.geometry.dispose())
  return { geometry, ranges }
}

const seeded = (n: number) => (n % 10) / 10

/**
 * Slabs, one per square. `gap` leaves a narrow groove between squares (the carved board in
 * the mine: the rock shows through the grooves).
 */
function buildSlabs(squares: Square[], textured: boolean, gap = 0): Part {
  const m = new Matrix4()
  return glue(
    squares.map((sq) => {
      const index = ALL_SQUARES.indexOf(sq)
      const [x, z] = squareToPosition(sq)
      m.makeTranslation(x, 0.05, z)
      const repeat: [number, number] = textured ? [0.35, 0.35] : [1, 1]
      return { square: sq, geometry: box(SQUARE - gap, 0.1, SQUARE - gap, m, repeat, [seeded(index * 37), seeded(index * 53)]) }
    }),
  )
}

/** Writes each square's colour into the corners of its part of the shape. */
function useSquareColors(part: Part, colors: Record<string, string>) {
  useEffect(() => {
    const attr = part.geometry.getAttribute('color') as BufferAttribute
    const c = new Color()
    for (const r of part.ranges) {
      c.set(colors[r.square])
      for (let i = r.start; i < r.start + r.count; i++) attr.setXYZ(i, c.r, c.g, c.b)
    }
    attr.needsUpdate = true
  }, [part, colors])
}

/** The board carved into the floating rock: light squares of pale stone, dark ones of slate, grooves between. */
function StoneBoard({ colors }: { colors: Record<string, string> }) {
  const light = useMemo(() => buildSlabs(ALL_SQUARES.filter((s) => !isDarkSquare(s)), true, 0.07), [])
  const dark = useMemo(() => buildSlabs(ALL_SQUARES.filter(isDarkSquare), true, 0.07), [])
  useSquareColors(light, colors)
  useSquareColors(dark, colors)
  const pale = usePbr('Rock030')
  const slate = usePbr('Rock030')
  return (
    <>
      <mesh geometry={light.geometry} receiveShadow>
        {/* Pale stone: only the rock's bumps and roughness, its own light colour (the rock photo is too dark) */}
        <meshStandardMaterial normalMap={pale.normalMap} roughnessMap={pale.roughnessMap} vertexColors normalScale={[1.4, 1.4]} />
      </mesh>
      <mesh geometry={dark.geometry} receiveShadow>
        <meshStandardMaterial {...slate} vertexColors roughness={1} normalScale={[1.2, 1.2]} />
      </mesh>
    </>
  )
}

/** Orc war camp: each square three rough planks' worth of wood, with narrow gaps between squares */
function PlankBoard({ colors }: { colors: Record<string, string> }) {
  const slabs = useMemo(() => buildSlabs(ALL_SQUARES, true, 0.05), [])
  useSquareColors(slabs, colors)
  const wood = usePbr('Wood098')
  return (
    <mesh geometry={slabs.geometry} receiveShadow>
      <meshStandardMaterial map={wood.map} normalMap={wood.normalMap} roughnessMap={wood.roughnessMap} vertexColors normalScale={[1.3, 1.3]} />
    </mesh>
  )
}

/**
 * Dark elves: polished, slightly shiny stone squares, white and violet-black. A pale veined stone is used
 * for both and tinted (a black marble photo would make the highlights of dark squares invisible).
 */
function MarbleBoard({ colors }: { colors: Record<string, string> }) {
  const slabs = useMemo(() => buildSlabs(ALL_SQUARES, true, 0.03), [])
  useSquareColors(slabs, colors)
  const stone = usePbr('Travertine009')
  return (
    <mesh geometry={slabs.geometry} receiveShadow>
      <meshStandardMaterial map={stone.map} normalMap={stone.normalMap} vertexColors roughness={0.3} metalness={0.05} envMapIntensity={1.1} />
    </mesh>
  )
}

function WoodBoard({ colors }: { colors: Record<string, string> }) {
  const slabs = useMemo(() => buildSlabs(ALL_SQUARES, false), [])
  useSquareColors(slabs, colors)
  return (
    <mesh geometry={slabs.geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.6} />
    </mesh>
  )
}

/** Green dots on the squares a selected piece can move to: one shape repeated, drawn in one go. */
function MoveDots({ targets }: { targets: Square[] }) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = mesh.current
    if (!m) return
    const o = new Object3D()
    targets.forEach((sq, i) => {
      const [x, z] = squareToPosition(sq)
      o.position.set(x, 0.14, z)
      o.rotation.set(-Math.PI / 2, 0, 0)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.count = targets.length
    m.instanceMatrix.needsUpdate = true
  }, [targets])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, 64]} raycast={() => null} frustumCulled={false}>
      <circleGeometry args={[0.16 * SQUARE, 24]} />
      <meshBasicMaterial color="#7fe07a" transparent opacity={0.85} />
    </instancedMesh>
  )
}

/** Which square is at a point on the board (or null outside it). */
export function squareAt(x: number, z: number): Square | null {
  const file = Math.floor(x / SQUARE + 4)
  const rank = Math.floor(4 - z / SQUARE)
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return null
  return `${FILES[file]}${rank + 1}` as Square
}

/** The 64 squares, highlights and move hints. The surroundings (frame, table, cave) belong to the arena. */
export function Board({ selected, legalTargets, lastMove, checkedKingSquare, onSquareClick, hover = null, style = 'wood' }: Props & { style?: BoardStyle }) {
  const c = COLORS[style]
  const colors = useMemo(() => {
    const out: Record<string, string> = {}
    for (const sq of ALL_SQUARES) {
      const dark = isDarkSquare(sq)
      let color = dark ? c.dark : c.light
      if (lastMove && (lastMove.from === sq || lastMove.to === sq)) color = dark ? c.lastDark : c.lastLight
      if (sq === selected) color = c.selected
      if (sq === checkedKingSquare) color = c.check
      if (sq === hover) color = c.selected
      out[sq] = color
    }
    return out
  }, [c, lastMove, selected, checkedKingSquare, hover])

  return (
    <group>
      {style === 'stone' ? (
        <StoneBoard colors={colors} />
      ) : style === 'plank' ? (
        <PlankBoard colors={colors} />
      ) : style === 'marble' ? (
        <MarbleBoard colors={colors} />
      ) : (
        <WoodBoard colors={colors} />
      )}
      <MoveDots targets={legalTargets} />
      {/* Invisible surface that catches taps on the board and works out which square was hit */}
      <mesh
        name={BOARD_CATCH}
        visible={false}
        position={[0, 0.13, 0]}
        rotation-x={-Math.PI / 2}
        onClick={(e) => {
          e.stopPropagation()
          if (e.delta > TAP_SLOP) return
          // The board may sway (hanging in the mine), so turn the hit point into board coordinates.
          const p = e.object.parent ? e.object.parent.worldToLocal(e.point.clone()) : e.point
          const sq = squareAt(p.x, p.z)
          if (sq) onSquareClick(sq)
        }}
      >
        <planeGeometry args={[8 * SQUARE, 8 * SQUARE]} />
      </mesh>
    </group>
  )
}
