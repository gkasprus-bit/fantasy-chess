import { Suspense, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { Group, PerspectiveCamera } from 'three'
import type { useChessGame } from '../game/useChessGame'
import { Board } from './Board'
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
    <Canvas shadows dpr={pixelRatio(quality)} camera={{ position: initialCamera(), fov: debugCam ? 45 : FOV }} onPointerMissed={game.clearSelection}>
      {/* Textures load in the background; until then the arena simply isn't drawn */}
      <Suspense fallback={null}>
        {arena.id === 'mine' ? <MineArena /> : arena.id === 'graveyard' ? <GraveyardArena /> : arena.id === 'camp' ? <OrcArena /> : arena.id === 'castle' ? <ElfArena /> : <DefaultArena />}
      </Suspense>

      {/* What hangs on the chains (in the mine) sways together: platform, board, pieces, effects */}
      <Sway enabled={arena.id === 'mine'}>
        <Suspense fallback={null}>
          {arena.id === 'mine' && <MinePlatform />}
          {arena.id === 'graveyard' && <GraveyardPlatform />}
          {arena.id === 'camp' && <OrcPlatform />}
          {arena.id === 'castle' && <ElfPlatform />}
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
