import { Color, Vector3, type BufferGeometry, type Material } from 'three'

/** Shared by all materials of one figure: how bloody it is (0–1), the blood's colour and how much it glows */
export type Wounds = {
  /** 0 cut, 1 crushed, 2 pierced, 3 burnt with magic */
  kind: { value: number }
  power: { value: number }
  spell: { value: Color }
  amount: { value: number }; color: { value: Color }; glow: { value: number } }

export const noWounds = (): Wounds => ({ kind: { value: 0 }, power: { value: 1 }, spell: { value: new Color() }, amount: { value: 0 }, color: { value: new Color() }, glow: { value: 0 } })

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
    Object.assign(shader.uniforms, { uWound: wounds.amount, uWoundKind: wounds.kind, uWoundPower: wounds.power, uWoundSpell: wounds.spell, uWoundColor: wounds.color, uWoundGlow: wounds.glow, uWoundCenter: { value: center }, uWoundScale: { value: scale } })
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
        uniform float uWoundKind;
        uniform float uWoundPower;
        uniform vec3 uWoundSpell;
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
        float woundEmber = 0.0;
        if (uWound > 0.0) {
          float fine = woundNoise(vWound * 26.0 + 40.0);
          float n = woundNoise(vWound * 9.0 + 20.0) * 0.7 + fine * 0.3;
          // 1 on the chest, 0 far away: the wound is where the blow landed
          float chest = 1.0 - smoothstep(0.12, 0.62, length(vWound - vec3(0.0, 0.12, 0.0)));
          vec3 shade = uWoundColor * (0.45 + n * 0.7);
          float edge = 1.0;
          if (uWoundKind < 0.5) {
            // Three gashes across the body, blood running down from them
            float line = vWound.y * 0.8 + vWound.x * 0.6 - 0.1 + (fine - 0.5) * 0.03;
            float gash = 1.0;
            for (int i = -1; i <= 1; i++) {
              float d = line + float(i) * 0.15;
              gash = min(gash, d < 0.0 ? -d * mix(1.0, 0.16, smoothstep(0.35, 0.75, woundNoise(vec3(vWound.x * 34.0, 3.0, vWound.z * 34.0)))) : d);
            }
            float width = 0.03 * uWoundPower * uWound;
            wound = (1.0 - smoothstep(width * 0.75, width, gash)) * step(0.02, chest);
            shade *= mix(0.25, 1.1, smoothstep(0.0, width * 0.6, gash));
            edge = mix(1.02, 0.72, uWound);
          } else if (uWoundKind < 1.5) {
            // Crushed: big dark blotches and cracks
            edge = mix(1.0, 0.62 - 0.1 * uWoundPower, uWound * (0.35 + 0.65 * chest));
            shade *= 0.75;
          } else if (uWoundKind < 2.5) {
            // One deep hole and a trickle down the body
            vec2 p = vec2(vWound.x + (fine - 0.5) * 0.02, vWound.y - 0.12);
            float hole = min(length(p), p.y < 0.0 ? abs(p.x) * 1.5 + max(0.0, -p.y - 0.42 * uWound) : 1.0);
            float width = 0.055 * uWoundPower;
            wound = 1.0 - smoothstep(width * 0.75, width, hole);
            shade *= mix(0.2, 1.1, smoothstep(0.0, width * 0.7, length(p)));
            edge = mix(1.02, 0.78, uWound);
          } else {
            // Scorched black, with the spell still smouldering at the edges
            float burn = n * 0.6 + chest * 0.55 - mix(0.9, 0.42, uWound);
            wound = smoothstep(0.0, 0.05, burn);
            woundEmber = wound * (1.0 - smoothstep(0.02, 0.13, burn)) + wound * step(0.72, fine) * 0.6;
            shade = vec3(0.025, 0.02, 0.03);
          }
          if (uWoundKind < 2.5) wound = max(wound, smoothstep(edge, edge + 0.05, n));
          diffuseColor.rgb = mix(diffuseColor.rgb, shade, wound * 0.92);
        }`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.3, wound);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - wound;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uWoundColor * wound * uWoundGlow * step(uWoundKind, 2.5) + uWoundSpell * woundEmber * 1.6;')
  }
}
