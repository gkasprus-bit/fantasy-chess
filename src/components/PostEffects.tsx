import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import type { Quality } from '../game/quality'

/**
 * Effects applied to the whole picture, like a camera filter:
 * - shadows in corners and where things touch (ambient occlusion),
 * - glow around bright lights: lanterns, runes, crystals, sparks (bloom),
 * - darker picture edges (vignette),
 * - film-like handling of bright and dark tones (tone mapping), smooth edges.
 * (Saturation and contrast filters were removed: together they turned bright spots black on real GPUs.)
 * On low quality the corner shadows (the costliest effect) and edge smoothing are skipped.
 */
export function PostEffects({ quality }: { quality: Quality }) {
  const high = quality === 'high'
  return (
    <EffectComposer multisampling={high ? 4 : 0} key={quality}>
      {high ? <N8AO aoRadius={0.7} distanceFalloff={0.8} intensity={2.2} halfRes /> : <></>}
      <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={0.9} radius={0.75} />
      <Vignette offset={0.28} darkness={0.75} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}
