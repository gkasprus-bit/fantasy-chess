import { Suspense, useLayoutEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { PerspectiveCamera } from 'three'
import type { useChessGame } from '../game/useChessGame'
import { Board } from './Board'
import { Piece } from './Piece'
import { Effects } from './Effects'
import { PostEffects } from './PostEffects'
import { RACES, type RaceId } from '../game/races'
import { arenaFor } from '../game/arenas'
import { DefaultArena } from './arena/DefaultArena'
import { MineArena } from './arena/MineArena'
import type { Color } from 'chess.js'
import { pixelRatio, type Quality } from '../game/quality'

type Game = ReturnType<typeof useChessGame>

/** Development only: ?cam=px,py,pz,tx,ty,tz puts the camera somewhere exact (for Claude's screenshots). */
function debugCamera(): { position: [number, number, number]; target: [number, number, number] } | null {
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

/** Camera lens: a narrow angle of view keeps the board from looking distorted. */
const FOV = 28

/** Camera sits behind White, like a player at a real table. */
function initialCamera(): [number, number, number] {
  if (debugCam) return debugCam.position
  return [0, 18, 18]
}

/**
 * The camera stands still (no turning): the picture is always composed the same way, the
 * backdrop never shows a seam, and nothing behind the camera has to exist.
 * Upright phones get a higher, further camera so the whole board fits the narrow screen.
 */
function FixedCamera() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  useLayoutEffect(() => {
    const aspect = size.width / size.height
    const portrait = aspect < 1
    const elevation = ((portrait ? 64 : 45) * Math.PI) / 180
    // A narrow lens from further away (like a telephoto photo): the far edge of the board
    // stays almost as wide as the near one, so the board doesn't look tilted or stretched.
    camera.fov = FOV
    const vHalf = (FOV * Math.PI) / 360
    const hHalf = Math.atan(Math.tan(vHalf) * aspect)
    // Far enough for the board with its frame (about 12.5 wide) to fit the width...
    const fitWidth = 6.6 / Math.tan(hHalf) + 2
    // ...and its depth (seen at an angle) plus the pieces, with room for the buttons, the height.
    const fitHeight = ((6.3 * Math.sin(elevation) + 0.8) / Math.tan(vHalf)) * 1.15 + 2
    const distance = Math.max(fitWidth, fitHeight)
    camera.position.set(0, Math.sin(elevation) * distance, Math.cos(elevation) * distance)
    camera.lookAt(0, portrait ? 0 : -0.3, 0)
    camera.updateProjectionMatrix()
  }, [camera, size])
  return null
}

export function Scene({ game, races, sound, quality }: { game: Game; races: Record<Color, RaceId>; sound: boolean; quality: Quality }) {
  // The battle takes place in the home arena of the race playing White.
  const arena = arenaFor(races.w)
  return (
    <Canvas shadows dpr={pixelRatio(quality)} camera={{ position: initialCamera(), fov: debugCam ? 45 : FOV }} onPointerMissed={game.clearSelection}>
      {/* Textures load in the background; until then the arena simply isn't drawn */}
      <Suspense fallback={null}>
        {arena.id === 'mine' ? <MineArena /> : <DefaultArena />}

      <Board
        selected={game.selected}
        legalTargets={game.legalTargets}
        lastMove={game.lastMove}
        checkedKingSquare={game.checkedKingSquare}
        onSquareClick={game.onSquareClick}
        style={arena.board}
      />
      </Suspense>
      {game.pieces.map((p) => (
        <Piece key={p.id} piece={p} race={RACES[races[p.color]]} lifted={p.square === game.selected} onClick={() => game.onSquareClick(p.square)} />
      ))}

      <Effects events={game.effects} sound={sound} />
      <DevStats />
      <PostEffects quality={quality} />

      {debugCam ? (
        <OrbitControls enablePan={false} target={debugCam.target} minDistance={0.5} />
      ) : (
        <FixedCamera />
      )}
    </Canvas>
  )
}
