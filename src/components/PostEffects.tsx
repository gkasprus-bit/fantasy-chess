import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'

/**
 * Effects applied to the whole picture, like a camera filter:
 * - shadows in corners and where things touch (ambient occlusion),
 * - glow around bright lights: lanterns, runes, crystals, sparks (bloom),
 * - a little more colour and contrast, darker picture edges (vignette),
 * - film-like handling of bright and dark tones (tone mapping), smooth edges.
 */
export function PostEffects() {
  return (
    <EffectComposer multisampling={4}>
      <N8AO aoRadius={0.7} distanceFalloff={0.8} intensity={2.2} halfRes />
      <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={0.9} radius={0.75} />
      <HueSaturation saturation={0.1} />
      <BrightnessContrast brightness={0.02} contrast={0.1} />
      <Vignette offset={0.28} darkness={0.75} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}
