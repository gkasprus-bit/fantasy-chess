import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Raycaster, Vector2, Vector3, type Group, type PerspectiveCamera } from 'three'
import type { Square } from 'chess.js'
import { squareToPosition } from '../game/coords'
import type { useChessGame } from '../game/useChessGame'
import { BOARD_CATCH, Board, TAP_SLOP, squareAt, type BoardStyle } from './Board'
import { Piece } from './Piece'
import { Effects } from './Effects'
import { PostEffects } from './PostEffects'
import { RACES, type RaceId } from '../game/races'
import { arenaFor } from '../game/arenas'
import { DefaultArena } from './arena/DefaultArena'
import { MineArena, MinePlatform } from './arena/MineArena'
import { GraveyardArena, GraveyardPlatform } from './arena/GraveyardArena'
import { OrcArena, OrcPlatform } from './arena/OrcArena'
import { ElfArena, ElfPlatform } from './arena/ElfArena'
import type { Color } from 'chess.js'
import { pixelRatio, type Quality } from '../game/quality'

type Game = ReturnType<typeof useChessGame>

/**
 * The board and the pieces, with touch handling made for fingers:
 * - a piece can be dragged to its square (the square under the finger lights up),
 * - turning the camera with a finger never counts as a tap,
 * - with a piece selected, a tap on a figure standing in front of a green dot goes to the dot behind it
 *   (tall characters hide the squares behind them).
 */
function PlayArea({ game, races, style }: { game: Game; races: Record<Color, RaceId>; style: BoardStyle }) {
  const { camera, gl, scene } = useThree()
  const controls = useThree((s) => s.controls) as unknown as {
    enabled: boolean
  } | null
  const [hover, setHover] = useState<Square | null>(null)
  const drag = useRef<{
    from: Square
    x: number
    y: number
    active: boolean
  } | null>(null)
  const gameRef = useRef(game)
  gameRef.current = game

  /** Which square is under a point of the screen */
  const squareUnder = useCallback(
    (clientX: number, clientY: number): Square | null => {
      const mesh = scene.getObjectByName(BOARD_CATCH)
      if (!mesh) return null
      const rect = gl.domElement.getBoundingClientRect()
      const ray = new Raycaster()
      ray.setFromCamera(new Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1), camera)
      const hit = ray.intersectObject(mesh, false)[0]
      if (!hit) return null
      // The board may sway (hanging in the mine), so use the board's own coordinates
      const p = mesh.parent ? mesh.parent.worldToLocal(hit.point.clone()) : hit.point
      return squareAt(p.x, p.z)
    },
    [camera, gl, scene],
  )

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current
      if (!d) return
      if (!d.active) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < TAP_SLOP) return
        d.active = true
        gameRef.current.pick(d.from)
      }
      setHover(squareUnder(e.clientX, e.clientY))
    }
    const up = (e: PointerEvent) => {
      const d = drag.current
      if (!d) return
      drag.current = null
      if (controls) controls.enabled = true
      setHover(null)
      if (!d.active || e.type === 'pointercancel') return
      const sq = squareUnder(e.clientX, e.clientY)
      // Dropped on a square it may go to: move. Anywhere else: the piece stays selected.
      if (sq && sq !== d.from && gameRef.current.legalTargets.includes(sq)) gameRef.current.onSquareClick(sq)
    }
    // A second finger (zooming) cancels the drag
    const down = () => {
      const d = drag.current
      if (d && !d.active) {
        drag.current = null
        if (controls) controls.enabled = true
      }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('pointerdown', down, true)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('pointerdown', down, true)
    }
  }, [controls, squareUnder])

  // Lets Claude's test scripts find where a square is on the screen (development only)
  if (import.meta.env.DEV)
    (window as unknown as { __screenOf: (sq: Square) => [number, number] }).__screenOf = (sq) => {
      const [x, z] = squareToPosition(sq)
      const mesh = scene.getObjectByName(BOARD_CATCH)
      const v = new Vector3(x, 0.13, z)
      if (mesh?.parent) mesh.parent.localToWorld(v)
      v.project(camera)
      const rect = gl.domElement.getBoundingClientRect()
      return [rect.left + ((v.x + 1) / 2) * rect.width, rect.top + ((1 - v.y) / 2) * rect.height]
    }

  const startDrag = (square: Square, e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (!gameRef.current.canPick(square)) return
    e.stopPropagation()
    drag.current = {
      from: square,
      x: e.nativeEvent.clientX,
      y: e.nativeEvent.clientY,
      active: false,
    }
    // The finger moves the piece now, not the camera
    if (controls) controls.enabled = false
  }

  const tapPiece = (square: Square, e: ThreeEvent<MouseEvent>) => {
    if (e.delta > TAP_SLOP) return
    const g = gameRef.current
    const behind = squareUnder(e.nativeEvent.clientX, e.nativeEvent.clientY)
    if (g.selected && behind && behind !== square && g.legalTargets.includes(behind)) g.onSquareClick(behind)
    else g.onSquareClick(square)
  }

  return (
    <>
      <Suspense fallback={null}>
        <Board
          selected={game.selected}
          legalTargets={game.legalTargets}
          lastMove={game.lastMove}
          checkedKingSquare={game.checkedKingSquare}
          onSquareClick={game.onSquareClick}
          hover={hover}
          style={style}
        />
      </Suspense>
      {game.pieces.map((p) => (
        <Piece
          key={p.id}
          piece={p}
          race={RACES[races[p.color]]}
          lifted={p.square === game.selected}
          onClick={(e) => tapPiece(p.square, e)}
          onPointerDown={(e) => startDrag(p.square, e)}
        />
      ))}
    </>
  )
}

/** Development only: ?cam=px,py,pz,tx,ty,tz puts the camera somewhere exact (for Claude's screenshots). */
function debugCamera(): {
  position: [number, number, number]
  target: [number, number, number]
} | null {
  if (!import.meta.env.DEV) return null
  const v = new URLSearchParams(window.location.search).get('cam')?.split(',').map(Number)
  return v && v.length === 6 ? { position: [v[0], v[1], v[2]], target: [v[3], v[4], v[5]] } : null
}
const debugCam = debugCamera()

/** Development only: exposes the renderer so Claude's scripts can read draw-call counts. */
function DevStats() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  if (import.meta.env.DEV) Object.assign(window, { __gl: gl, __scene: scene, __camera: camera })
  return null
}

/** Camera lens: a fairly narrow angle of view keeps the board from looking stretched. */
const FOV = 34

/** Camera sits behind White, like a player at a real table. */
function initialCamera(): [number, number, number] {
  if (debugCam) return debugCam.position
  return [0, 18, 18]
}

/**
 * Places the camera behind the given side when the game starts (the player can then turn it freely).
 * Upright phones get a higher, further camera so the whole board fits the narrow screen.
 */
function InitialCamera({ side }: { side: Color }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  useLayoutEffect(() => {
    if (debugCam) return
    const aspect = size.width / size.height
    const portrait = aspect < 1
    const elevation = ((portrait ? 60 : 42) * Math.PI) / 180
    // Upright phones: a wider lens, otherwise the camera would have to stand very far away.
    const fov = portrait ? 46 : FOV
    camera.fov = fov
    const vHalf = (fov * Math.PI) / 360
    const hHalf = Math.atan(Math.tan(vHalf) * aspect)
    const fitWidth = 6.6 / Math.tan(hHalf) + 2
    const fitHeight = ((6.3 * Math.sin(elevation) + 0.8) / Math.tan(vHalf)) * 1.12 + 2
    const distance = Math.max(fitWidth, fitHeight)
    // White sits on the +z side of the board, Black on the -z side
    const behind = side === 'w' ? 1 : -1
    camera.position.set(0, Math.sin(elevation) * distance, behind * Math.cos(elevation) * distance)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    // Only once, at the start: later the player decides where the camera is.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}

/**
 * The board hangs on chains, so it sways very slowly: a fraction of a degree and a few
 * millimetres up and down. Everything that hangs (platform, board, pieces, effects) is inside.
 */
function Sway({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const group = useRef<Group>(null)
  useFrame(({ clock }) => {
    const g = group.current
    if (!g || !enabled) return
    const t = clock.elapsedTime
    g.rotation.x = 0.006 * Math.sin(t * 0.55)
    g.rotation.z = 0.005 * Math.sin(t * 0.41 + 1.3)
    g.position.y = 0.035 * Math.sin(t * 0.7)
  })
  return <group ref={group}>{children}</group>
}

export function Scene({
  game,
  races,
  sound,
  quality,
  viewSide = 'w',
}: {
  game: Game
  races: Record<Color, RaceId>
  sound: boolean
  quality: Quality
  /** Behind whose pieces the camera starts (the player's side against the computer and online) */
  viewSide?: Color
}) {
  // The battle takes place in the home arena of the race playing White.
  const arena = arenaFor(races.w)
  return (
    <Canvas
      shadows
      dpr={pixelRatio(quality)}
      camera={{ position: initialCamera(), fov: debugCam ? 45 : FOV }}
      onPointerMissed={game.clearSelection}
    >
      {/* Textures load in the background; until then the arena simply isn't drawn */}
      <Suspense fallback={null}>
        {arena.id === 'mine' ? (
          <MineArena />
        ) : arena.id === 'graveyard' ? (
          <GraveyardArena />
        ) : arena.id === 'camp' ? (
          <OrcArena />
        ) : arena.id === 'castle' ? (
          <ElfArena />
        ) : (
          <DefaultArena />
        )}
      </Suspense>

      {/* What hangs on the chains (in the mine) sways together: platform, board, pieces, effects */}
      <Sway enabled={arena.id === 'mine'}>
        <Suspense fallback={null}>
          {arena.id === 'mine' && <MinePlatform />}
          {arena.id === 'graveyard' && <GraveyardPlatform />}
          {arena.id === 'camp' && <OrcPlatform />}
          {arena.id === 'castle' && <ElfPlatform />}
        </Suspense>
        <PlayArea game={game} races={races} style={arena.board} />
        <Effects events={game.effects} sound={sound} />
      </Sway>

      <DevStats />
      <PostEffects quality={quality} />
      <InitialCamera side={viewSide} />
      {/* The camera turns around the board (one finger) and zooms (two fingers), but can't move away from it */}
      <OrbitControls
        makeDefault
        enablePan={false}
        target={debugCam?.target ?? [0, 0, 0]}
        minDistance={debugCam ? 0.5 : 12}
        maxDistance={debugCam ? 100 : 40}
        minPolarAngle={debugCam ? 0 : 0.3}
        maxPolarAngle={debugCam ? Math.PI : 1.25}
      />
    </Canvas>
  )
}
