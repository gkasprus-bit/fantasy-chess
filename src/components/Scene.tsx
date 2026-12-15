import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import type { useChessGame } from '../game/useChessGame'
import { Board } from './Board'
import { Piece } from './Piece'
import { Effects } from './Effects'
import { SQUARE } from '../game/coords'
import { RACES, type RaceId } from '../game/races'
import type { Color } from 'chess.js'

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

export function Scene({ game, races, sound }: { game: Game; races: Record<Color, RaceId>; sound: boolean }) {
  return (
    <Canvas shadows camera={{ position: initialCamera(), fov: 45 }} onPointerMissed={game.clearSelection}>
      <color attach="background" args={['#1b1712']} />
      <fog attach="fog" args={['#1b1712', 18 * SQUARE, 40 * SQUARE]} />

      {/* Warm "torch" light plus a soft fill light */}
      <ambientLight intensity={0.35} color="#ffe6c4" />
      <hemisphereLight args={['#ffd9a0', '#2a1a10', 0.5]} />
      <directionalLight
        position={[5, 12, 6]}
        intensity={2.2}
        color="#ffe2b8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7 * SQUARE}
        shadow-camera-right={7 * SQUARE}
        shadow-camera-top={7 * SQUARE}
        shadow-camera-bottom={-7 * SQUARE}
      />
      {/* Soft surroundings for metal to reflect (built in code, nothing downloaded) */}
      <Environment resolution={256} environmentIntensity={0.6}>
        <Lightformer form="rect" intensity={3} color="#ffd9a8" position={[0, 6, 6]} scale={[12, 4, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#ffb070" position={[-8, 3, 0]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#9a80ff" position={[8, 3, -4]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="circle" intensity={2} color="#fff2dd" position={[0, 10, 0]} rotation-x={Math.PI / 2} scale={4} />
      </Environment>
      <pointLight position={[-6, 4, -6]} intensity={30} color="#8a6cff" distance={20} />

      <Board
        selected={game.selected}
        legalTargets={game.legalTargets}
        lastMove={game.lastMove}
        checkedKingSquare={game.checkedKingSquare}
        onSquareClick={game.onSquareClick}
      />
      {game.pieces.map((p) => (
        <Piece key={p.id} piece={p} race={RACES[races[p.color]]} lifted={p.square === game.selected} onClick={() => game.onSquareClick(p.square)} />
      ))}

      <Effects events={game.effects} sound={sound} />

      <OrbitControls
        enablePan={false}
        maxDistance={22 * SQUARE}
        minPolarAngle={0.2}
        maxPolarAngle={1.3}
        target={debugCam?.target ?? [0, 0, 0]}
        minDistance={debugCam ? 0.5 : 6}
      />
    </Canvas>
  )
}
