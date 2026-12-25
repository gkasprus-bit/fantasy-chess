/**
 * Development only: all 24 figures with their weapons on one page, stopped at any moment of any animation.
 *   /narzedzia/podglad.html?races=orcs,elves&types=pawn letters&phase=attack&turn=degrees&zoom=1&attack=clip name
 * Scripts move the time with window.__advance(milliseconds); an attack lands at 1200 ms.
 */
import { Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import type { PieceSymbol } from 'chess.js'
import { GltfCharacter } from '../src/components/models/GltfCharacter'
import { PostEffects } from '../src/components/PostEffects'
import { bloodOf, CHARACTER_MODELS } from '../src/game/models'
import { ARMAMENTS } from '../src/game/weapons'
import type { RaceId } from '../src/game/races'
import type { Phase } from '../src/game/choreography'

const q = new URLSearchParams(location.search)
const races = (q.get('races') ?? 'dwarves,orcs,undead,elves').split(',') as RaceId[]
const types = (q.get('types') ?? 'prnbqk').split('') as PieceSymbol[]
const phase = (q.get('phase') ?? 'idle') as Phase
const turn = (Number(q.get('turn') ?? 25) * Math.PI) / 180
const hurt = q.get('hurt') ? 0 : undefined
const blow = phase === 'attack' ? { start: 0, hit: 1200, end: 1700 } : undefined
const W = 1.7
const H = 1.75

function Clock() {
  const advance = useThree((s) => s.advance)
  const w = window as unknown as { __clock: number; __advance: (ms: number) => void }
  w.__advance = (ms) => {
    const end = w.__clock + ms
    while (w.__clock < end) {
      w.__clock = Math.min(end, w.__clock + 1000 / 60)
      advance(w.__clock / 1000)
    }
  }
  return null
}

createRoot(document.getElementById('root')!).render(
  <Canvas
    frameloop="never"
    shadows
    dpr={1}
    orthographic
    camera={{ position: [0, 3.2, 10], zoom: Math.min(innerWidth / (types.length * W), innerHeight / (races.length * H)) * Number(q.get('zoom') ?? 1) }}
    onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
  >
    <color attach="background" args={['#5a5f70']} />
    <ambientLight intensity={0.85} color="#f0e2d2" />
    <hemisphereLight args={['#ffe8d0', '#6a5648', 1.5]} />
    <directionalLight position={[4, 9, 6]} intensity={2.2} />
    <Environment resolution={64}>
      <Lightformer form="rect" intensity={1.8} color="#ffc8a0" position={[0, 4, -10]} scale={[16, 6, 1]} />
      <Lightformer form="rect" intensity={1} color="#ffe0c0" position={[0, 8, 8]} scale={[10, 4, 1]} />
    </Environment>
    <Clock />
    {races.map((race, r) =>
      types.map((type, t) => {
        const m = CHARACTER_MODELS[race]![type]!
        return (
          <group key={race + type} position={[(t - (types.length - 1) / 2) * W, ((races.length - 1) / 2 - r) * H - 0.6, 0]} rotation-y={turn}>
            <Suspense fallback={null}>
              <GltfCharacter url={m.url} height={m.height} phase={phase} phaseSeconds={1.55} speed={1.15} tint={null} weapons={ARMAMENTS[race][type].weapons} chunky={m.chunky} blow={blow} borrow={m.borrow} hurtAt={hurt} blood={bloodOf(race, type)} />
            </Suspense>
          </group>
        )
      }),
    )}
    <PostEffects quality="high" />
  </Canvas>,
)
