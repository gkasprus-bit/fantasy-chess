import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { useChessGame } from '../game/useChessGame'
import { Board } from './Board'
import { Piece } from './Piece'

type Game = ReturnType<typeof useChessGame>

/** Camera sits behind White, like a player at a real table. Portrait phones need it further back. */
function initialCamera(): [number, number, number] {
  const portrait = window.innerHeight > window.innerWidth
  return portrait ? [0, 13, 12] : [0, 8.5, 9.5]
}

export function Scene({ game }: { game: Game }) {
  return (
    <Canvas shadows camera={{ position: initialCamera(), fov: 45 }} onPointerMissed={game.clearSelection}>
      <color attach="background" args={['#1b1712']} />
      <fog attach="fog" args={['#1b1712', 18, 40]} />

      {/* Warm "torch" light plus a soft fill light */}
      <ambientLight intensity={0.35} color="#ffe6c4" />
      <hemisphereLight args={['#ffd9a0', '#2a1a10', 0.5]} />
      <directionalLight
        position={[5, 12, 6]}
        intensity={2.2}
        color="#ffe2b8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />
      <pointLight position={[-6, 4, -6]} intensity={30} color="#8a6cff" distance={20} />

      <Board
        selected={game.selected}
        legalTargets={game.legalTargets}
        lastMove={game.lastMove}
        checkedKingSquare={game.checkedKingSquare}
        onSquareClick={game.onSquareClick}
      />
      {game.pieces.map((p) => (
        <Piece key={p.id} piece={p} lifted={p.square === game.selected} onClick={() => game.onSquareClick(p.square)} />
      ))}

      <OrbitControls
        enablePan={false}
        minDistance={7}
        maxDistance={22}
        minPolarAngle={0.2}
        maxPolarAngle={1.3}
        target={[0, 0, 0]}
      />
    </Canvas>
  )
}
