import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { Square } from 'chess.js'
import { BoxGeometry, BufferAttribute, Color, InstancedMesh, Matrix4, Object3D, PlaneGeometry, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ALL_SQUARES, FILES, SQUARE, isDarkSquare, squareToPosition } from '../game/coords'
import { rand } from './arena/sculpt'
import { glyphPicture, tilePicture, type TileStyle } from './arena/tiles'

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

export type BoardStyle = 'wood' | TileStyle

/**
 * Square colours per style. The painted styles carry their own colours in the picture (arena/tiles.ts), so for
 * them only the highlights are used; `ink` is the colour of the letters and digits on light and dark squares.
 */
const COLORS: Record<BoardStyle, { light: string; dark: string; lastLight: string; lastDark: string; selected: string; check: string; ink: [string, string] }> = {
  wood: { light: '#d9b98a', dark: '#6b4a2f', lastLight: '#d6c86a', lastDark: '#8a7a2a', selected: '#5f9e4a', check: '#b8332a', ink: ['#5a3c22', '#d9b98a'] },
  stone: { light: '', dark: '', lastLight: '#ffc94a', lastDark: '#c08a28', selected: '#7fdc62', check: '#ff4a38', ink: ['#6e4a26', '#e0b058'] },
  grave: { light: '', dark: '', lastLight: '#e8c22c', lastDark: '#a08a1c', selected: '#34c45e', check: '#ff4a38', ink: ['#3e4c48', '#a8bcb6'] },
  // Orc war camp: rough pale planks and charred dark ones
  plank: { light: '', dark: '', lastLight: '#ffb83a', lastDark: '#b87420', selected: '#8fd850', check: '#ff3a24', ink: ['#5a2c14', '#d89a5c'] },
  // Dark elves: white marble and midnight marble with silver inlays
  marble: { light: '', dark: '', lastLight: '#c05cf4', lastDark: '#a040e8', selected: '#2fcf9c', check: '#ff4a70', ink: ['#5e4896', '#cfc2f4'] },
}

/**
 * Speed: the board is drawn as a few big shapes instead of 128 small ones.
 * All squares are glued into one shape (each keeps its own piece of the painted picture).
 * A square's colour (highlights) is stored in its corners' colours.
 */
type Part = { geometry: BufferGeometry; ranges: { square: Square; start: number; count: number }[] }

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

/** Plain slabs, one per square (the training hall) */
function buildSlabs(): Part {
  const m = new Matrix4()
  return glue(
    ALL_SQUARES.map((sq) => {
      const [x, z] = squareToPosition(sq)
      return { square: sq, geometry: new BoxGeometry(SQUARE, 0.1, SQUARE).applyMatrix4(m.makeTranslation(x, 0.05, z)) }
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

/** Widest gap between squares in each style, and how rounded their edges are */
const TILE_SHAPE: Record<TileStyle, { gap: number; bevel: number; shine: number }> = {
  stone: { gap: 0.055, bevel: 0.035, shine: 0.75 },
  grave: { gap: 0.07, bevel: 0.04, shine: 0.85 },
  plank: { gap: 0.045, bevel: 0.028, shine: 0.85 },
  marble: { gap: 0.03, bevel: 0.022, shine: 0.42 },
}

/** A block with rounded edges whose painted picture is laid on it from above (`cell`: column and row in the picture) */
function paintedBlock(w: number, d: number, bevel: number, cell: [number, number], part: (u: number, v: number) => [number, number]) {
  const g = new RoundedBoxGeometry(w, 0.1, d, 1, bevel)
  const p = g.attributes.position
  const uv = g.attributes.uv as BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const [u, v] = part(p.getX(i) / w + 0.5, p.getZ(i) / d + 0.5)
    uv.setXY(i, (cell[0] + 0.006 + 0.988 * u) / 4, 1 - (cell[1] + 0.006 + 0.988 * v) / 2)
  }
  return g
}

/** Every square as its own painted slab (planks: three boards), a hair higher or lower than its neighbours */
function buildPaintedTiles(style: TileStyle): Part {
  const { gap, bevel } = TILE_SHAPE[style]
  const size = SQUARE - gap
  const part = glue(
    ALL_SQUARES.flatMap((square, i) => {
      const [x, z] = squareToPosition(square)
      const dark = isDarkSquare(square)
      const cell: [number, number] = [Math.floor(rand(i * 1.9) * 4), dark ? 1 : 0]
      if (style === 'plank') {
        // Boards of the dark squares run across, of the light ones along, like a woven floor
        const third = size / 3
        return [0, 1, 2].map((k) => {
          const geometry = paintedBlock(size, third - 0.012, bevel, cell, (u, v) => [u, (k + v) / 3])
          geometry.translate(0, 0.05 - rand(i * 3 + k) * 0.008, (k - 1) * third)
          if (!dark) geometry.rotateY(Math.PI / 2)
          return { square, geometry: geometry.translate(x, 0, z) }
        })
      }
      const geometry = paintedBlock(size, size, bevel, cell, (u, v) => [u, v])
      const tilt = style === 'grave' ? 0.006 : 0
      geometry.rotateX((rand(i * 5) - 0.5) * tilt).rotateZ((rand(i * 7) - 0.5) * tilt)
      if (style !== 'marble') geometry.rotateY((Math.floor(rand(i * 11) * 4) * Math.PI) / 2)
      return [{ square, geometry: geometry.translate(x, 0.05 - (style === 'marble' ? 0 : rand(i * 13) * 0.006), z) }]
    }),
  )
  part.geometry.setAttribute('color', new BufferAttribute(new Float32Array(part.geometry.attributes.position.count * 4), 4))
  return part
}

/**
 * The squares of an arena: painted slabs with worn, rounded edges. A highlight (last move, selected, check)
 * dyes the whole square but keeps its painted cracks and grain: the corner colours hold the dye and its strength.
 */
function PaintedBoard({ style, highlights }: { style: TileStyle; highlights: Record<string, string> }) {
  const tiles = useMemo(() => buildPaintedTiles(style), [style])
  useEffect(() => {
    const attr = tiles.geometry.getAttribute('color') as BufferAttribute
    const c = new Color()
    for (const r of tiles.ranges) {
      const dye = highlights[r.square]
      c.set(dye || '#000000')
      for (let i = r.start; i < r.start + r.count; i++) attr.setXYZW(i, c.r, c.g, c.b, dye ? 0.82 : 0)
    }
    attr.needsUpdate = true
  }, [tiles, highlights])
  return (
    <mesh geometry={tiles.geometry} receiveShadow>
      <meshStandardMaterial map={tilePicture(style)} vertexColors roughness={TILE_SHAPE[style].shine} envMapIntensity={style === 'marble' ? 0.8 : 0.4} onBeforeCompile={dyeSquares} />
    </mesh>
  )
}

function dyeSquares(shader: { fragmentShader: string }) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <color_fragment>',
    `float paint = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
     diffuseColor.rgb = mix(diffuseColor.rgb, vColor.rgb * (0.5 + 0.9 * paint), vColor.a);`,
  )
}

/**
 * Letters and digits painted in the corners of the edge squares, readable from both sides of the board:
 * letters along each player's first row, digits up the left-hand side.
 */
function Coordinates({ ink }: { ink: [string, string] }) {
  const geometry = useMemo(() => {
    const parts: BufferGeometry[] = []
    const c = new Color()
    const add = (square: Square, cell: [number, number], corner: [number, number], turned: boolean) => {
      const g = new PlaneGeometry(0.2, 0.2)
      const uv = g.attributes.uv as BufferAttribute
      for (let i = 0; i < 4; i++) uv.setXY(i, (cell[0] + uv.getX(i)) / 8, (1 - cell[1] + uv.getY(i)) / 2)
      c.set(ink[isDarkSquare(square) ? 1 : 0])
      g.setAttribute('color', new BufferAttribute(new Float32Array([0, 1, 2, 3].flatMap(() => [c.r, c.g, c.b])), 3))
      g.rotateX(-Math.PI / 2).translate(corner[0], 0, corner[1])
      if (turned) g.rotateY(Math.PI)
      const [x, z] = squareToPosition(square)
      parts.push(g.translate(x, 0.108, z))
    }
    const o = SQUARE / 2 - 0.235
    for (let i = 0; i < 8; i++) {
      const j = 7 - i
      add(`${FILES[i]}1` as Square, [i, 0], [o, o], false)
      add(`${FILES[i]}8` as Square, [i, 0], [o, o], true)
      add(`a${j + 1}` as Square, [j, 1], [-o, -o], false)
      add(`h${j + 1}` as Square, [j, 1], [-o, -o], true)
    }
    return mergeGeometries(parts)!
  }, [ink])
  return (
    <mesh geometry={geometry} receiveShadow raycast={() => null}>
      <meshStandardMaterial map={glyphPicture()} vertexColors transparent depthWrite={false} roughness={0.8} polygonOffset polygonOffsetFactor={-1} />
    </mesh>
  )
}

function WoodBoard({ colors }: { colors: Record<string, string> }) {
  const slabs = useMemo(buildSlabs, [])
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
      <meshBasicMaterial color="#35b833" transparent opacity={0.88} />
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
      {style === 'wood' ? <WoodBoard colors={colors} /> : <PaintedBoard style={style} highlights={colors} />}
      <Coordinates ink={c.ink} />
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
