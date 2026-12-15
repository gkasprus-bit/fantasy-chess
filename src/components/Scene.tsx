import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { useChessGame } from '../game/useChessGame'
import { Board } from './Board'
import { Piece } from './Piece'
import { Effects } from './Effects'
import { PostEffects } from './PostEffects'
import { SQUARE } from '../game/coords'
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

/** Camera sits behind White, like a player at a real table. Portrait phones need it further back. */
function initialCamera(): [number, number, number] {
  if (debugCam) return debugCam.position
  const portrait = window.innerHeight > window.innerWidth
  return portrait ? [0, 13 * SQUARE, 12 * SQUARE] : [0, 8.5 * SQUARE, 9.5 * SQUARE]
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
      <PostEffects quality={quality} />

      <OrbitControls
        enablePan={false}
        maxDistance={arena.maxCameraDistance}
        minPolarAngle={0.2}
        maxPolarAngle={1.3}
        target={debugCam?.target ?? [0, 0, 0]}
        minDistance={debugCam ? 0.5 : 6}
      />
    </Canvas>
  )
}
