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

/** Camera sits behind White, like a player at a real table. */
function initialCamera(): [number, number, number] {
  if (debugCam) return debugCam.position
  return [0, 11, 12.4]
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
    const elevation = ((portrait ? 64 : 42) * Math.PI) / 180
    // Far enough for the board with its frame (about 12.5 wide) to fit the screen's width.
    const halfFov = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * aspect)
    const distance = Math.max(16.6, 6.6 / Math.tan(halfFov) + 2)
    camera.position.set(0, Math.sin(elevation) * distance, Math.cos(elevation) * distance)
    camera.lookAt(0, portrait ? 0 : -0.4, 0)
    camera.updateProjectionMatrix()
  }, [camera, size])
  return null
}

export function Scene({ game, races, sound, quality }: { game: Game; races: Record<Color, RaceId>; sound: boolean; quality: Quality }) {
  // The battle takes place in the home arena of the race playing White.
  const arena = arenaFor(races.w)
  return (
    <Canvas shadows dpr={pixelRatio(quality)} camera={{ position: initialCamera(), fov: 45 }} onPointerMissed={game.clearSelection}>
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
