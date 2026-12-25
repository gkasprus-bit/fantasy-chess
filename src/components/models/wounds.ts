import { Color, Vector3, type BufferGeometry, type Material } from 'three'

/** Shared by all materials of one figure: how bloody it is (0–1), the blood's colour and how much it glows */
export type Wounds = { amount: { value: number }; color: { value: Color }; glow: { value: number } }

export const noWounds = (): Wounds => ({ amount: { value: 0 }, color: { value: new Color() }, glow: { value: 0 } })

/**
 * Lets blood stains appear on the figure itself. The stains are computed by the graphics card in the model's
 * own shape (before the skeleton bends it), so they stick to the body while it falls.
 * Call it after limitBrightness: it adds to whatever that one changes.
 */
export function addWounds(material: Material, geometry: BufferGeometry, wounds: Wounds) {
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  const center = geometry.boundingBox!.getCenter(new Vector3())
  const size = geometry.boundingBox!.getSize(new Vector3())
  const scale = 1 / Math.max(size.x, size.y, size.z, 1e-6)
  const before = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    Object.assign(shader.uniforms, { uWound: wounds.amount, uWoundColor: wounds.color, uWoundGlow: wounds.glow, uWoundCenter: { value: center }, uWoundScale: { value: scale } })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWound;\nuniform vec3 uWoundCenter;\nuniform float uWoundScale;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWound = (position - uWoundCenter) * uWoundScale;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWound;
        uniform float uWound;
        uniform vec3 uWoundColor;
        uniform float uWoundGlow;
        float woundHash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float woundNoise(vec3 x) {
          vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(woundHash(i), woundHash(i + vec3(1, 0, 0)), f.x), mix(woundHash(i + vec3(0, 1, 0)), woundHash(i + vec3(1, 1, 0)), f.x), f.y),
                     mix(mix(woundHash(i + vec3(0, 0, 1)), woundHash(i + vec3(1, 0, 1)), f.x), mix(woundHash(i + vec3(0, 1, 1)), woundHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float wound = 0.0;
        if (uWound > 0.0) {
          float n = woundNoise(vWound * 9.0 + 20.0) * 0.7 + woundNoise(vWound * 26.0 + 40.0) * 0.3;
          float edge = mix(0.95, 0.52, uWound);
          wound = smoothstep(edge, edge + 0.05, n);
          diffuseColor.rgb = mix(diffuseColor.rgb, uWoundColor * (0.45 + n * 0.7), wound * 0.92);
        }`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.3, wound);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - wound;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uWoundColor * wound * uWoundGlow;')
  }
}
