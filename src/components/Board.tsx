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
}

type BoardStyle = 'wood' | 'stone'

/** Square colours per style. Stone squares are tinted on top of a painted stone texture. */
const COLORS: Record<BoardStyle, { light: string; dark: string; lastLight: string; lastDark: string; selected: string; check: string }> = {
  wood: { light: '#d9b98a', dark: '#6b4a2f', lastLight: '#d6c86a', lastDark: '#8a7a2a', selected: '#5f9e4a', check: '#b8332a' },
  stone: { light: '#a08c7a', dark: '#7a7482', lastLight: '#ffd27a', lastDark: '#c8a860', selected: '#9fe08a', check: '#ff6a58' },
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

const PLANKS = 3
const seeded = (n: number) => (n % 10) / 10

/** Light squares of the mine board: three planks each, with small gaps, uneven heights, alternating direction. */
function buildPlanks(squares: Square[]): Part {
  const width = SQUARE / PLANKS
  const m = new Matrix4()
  const r = new Matrix4()
  return glue(
    squares.flatMap((sq) => {
      const index = ALL_SQUARES.indexOf(sq)
      const [x, z] = squareToPosition(sq)
      return Array.from({ length: PLANKS }, (_, i) => {
        const seed = index * 3 + i
        const lift = seeded(seed * 29) * 0.025
        m.makeTranslation(x, 0, z).multiply(r.makeRotationY(index % 2 === 0 ? 0 : Math.PI / 2))
        m.multiply(r.makeTranslation((i - (PLANKS - 1) / 2) * width, 0.05 + lift, 0))
        const geometry = box(width - 0.035, 0.1, SQUARE - 0.04, m, [0.25, 1], [seeded(seed * 37), seeded(seed * 53)])
        return { square: sq, geometry }
      })
    }),
  )
}

/** Plain slabs, one per square (dark squares of the mine board, or every square of the wooden board). */
function buildSlabs(squares: Square[], textured: boolean): Part {
  const m = new Matrix4()
  return glue(
    squares.map((sq) => {
      const index = ALL_SQUARES.indexOf(sq)
      const [x, z] = squareToPosition(sq)
      m.makeTranslation(x, 0.05, z)
      const repeat: [number, number] = textured ? [0.35, 0.35] : [1, 1]
      return { square: sq, geometry: box(SQUARE, 0.1, SQUARE, m, repeat, [seeded(index * 37), seeded(index * 53)]) }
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

function StoneBoard({ colors }: { colors: Record<string, string> }) {
  const planks = useMemo(() => buildPlanks(ALL_SQUARES.filter((s) => !isDarkSquare(s))), [])
  const stones = useMemo(() => buildSlabs(ALL_SQUARES.filter(isDarkSquare), true), [])
  useSquareColors(planks, colors)
  useSquareColors(stones, colors)
  const wood = usePbr('Wood098')
  const rock = usePbr('Rock030')
  return (
    <>
      <mesh geometry={planks.geometry} receiveShadow>
        <meshStandardMaterial {...wood} vertexColors normalScale={[1.3, 1.3]} />
      </mesh>
      <mesh geometry={stones.geometry} receiveShadow>
        <meshStandardMaterial {...rock} vertexColors roughness={1} normalScale={[1.2, 1.2]} />
      </mesh>
    </>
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
function squareAt(x: number, z: number): Square | null {
  const file = Math.floor(x / SQUARE + 4)
  const rank = Math.floor(4 - z / SQUARE)
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return null
  return `${FILES[file]}${rank + 1}` as Square
}

/** The 64 squares, highlights and move hints. The surroundings (frame, table, cave) belong to the arena. */
export function Board({ selected, legalTargets, lastMove, checkedKingSquare, onSquareClick, style = 'wood' }: Props & { style?: BoardStyle }) {
  const c = COLORS[style]
  const colors = useMemo(() => {
    const out: Record<string, string> = {}
    for (const sq of ALL_SQUARES) {
      const dark = isDarkSquare(sq)
      let color = dark ? c.dark : c.light
      if (lastMove && (lastMove.from === sq || lastMove.to === sq)) color = dark ? c.lastDark : c.lastLight
      if (sq === selected) color = c.selected
      if (sq === checkedKingSquare) color = c.check
      out[sq] = color
    }
    return out
  }, [c, lastMove, selected, checkedKingSquare])

  return (
    <group>
      {style === 'stone' ? <StoneBoard colors={colors} /> : <WoodBoard colors={colors} />}
      <MoveDots targets={legalTargets} />
      {/* Invisible surface that catches taps on the board and works out which square was hit */}
      <mesh
        visible={false}
        position={[0, 0.13, 0]}
        rotation-x={-Math.PI / 2}
        onClick={(e) => {
          e.stopPropagation()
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
