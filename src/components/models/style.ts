import { Color, type BufferGeometry, type MeshStandardMaterial, type Texture } from 'three'

/**
 * One painter for all figures. The models come from different sources: some are bright and clean, some almost
 * black, some covered with tiny photographic detail. Here every one gets the same treatment:
 * - brightness and strength of colours are measured on the model and moved towards common values,
 * - fine detail is smoothed out, so big painted shapes are left (as on the weapons and arenas),
 * - no pure black: the darkest places turn a deep shade of the figure's own main colour, as painters do,
 * - lighter towards the head, darker at the feet, and a soft light along the outline,
 * - metal shines softly instead of mirroring.
 */

/** Average brightness and saturation every figure should come close to */
const TARGET = { light: 0.085, color: 0.56 }

type Levels = { light: number; color: number; /** Main colour, brightness 1 */ hue: Color }
const measured = new WeakMap<Texture, Levels>()

/** Average brightness (linear) and saturation of the picture, only where the model really uses it */
function measure(map: Texture, geometry: BufferGeometry): Levels {
  const known = measured.get(map)
  if (known) return known
  let out: Levels = { light: TARGET.light, color: TARGET.color, hue: new Color(1, 0.8, 1.6) }
  try {
    const S = 128
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = S
    const g = canvas.getContext('2d', { willReadFrequently: true })!
    g.drawImage(map.image as CanvasImageSource, 0, 0, S, S)
    const data = g.getImageData(0, 0, S, S).data
    const uv = geometry.attributes.uv
    const c = new Color()
    const hue = new Color(0, 0, 0)
    let [light, color, n] = [0, 0, 0]
    for (let i = 0; i < uv.count; i += 3) {
      const x = Math.min(S - 1, Math.floor((((uv.getX(i) % 1) + 1) % 1) * S))
      const y = Math.min(S - 1, Math.floor((((uv.getY(i) % 1) + 1) % 1) * S))
      const k = (y * S + x) * 4
      const [r, gr, b] = [data[k] / 255, data[k + 1] / 255, data[k + 2] / 255]
      const high = Math.max(r, gr, b)
      const vivid = high > 0.02 ? (high - Math.min(r, gr, b)) / high : 0
      color += vivid
      c.setRGB(r, gr, b, 'srgb')
      // The average of logarithms: a few white hairs or silver edges don't make a black figure "bright"
      const value = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722
      light += Math.log(value + 0.008)
      hue.add(c.multiplyScalar(vivid ** 2 / (value + 0.03)))
      n++
    }
    const total = hue.r * 0.2126 + hue.g * 0.7152 + hue.b * 0.0722
    if (n && total > 0) out = { light: Math.exp(light / n), color: color / n, hue: hue.multiplyScalar(1 / total) }
  } catch {
    // The picture can't be read: leave its colours as they are
  }
  measured.set(map, out)
  return out
}

/** Call it after limitBrightness and before addWounds (blood goes on top of the paint) */
export function paintAlike(material: MeshStandardMaterial, geometry: BufferGeometry) {
  if (!material.map) return
  const { light, color, hue } = measure(material.map, geometry)
  // Move most of the way towards the common values, but keep some of each race's own mood
  const gain = Math.min(3, Math.max(0.8, (TARGET.light / Math.max(light, 0.01)) ** 0.7))
  const vivid = Math.min(1.85, Math.max(0.85, (TARGET.color / Math.max(color, 0.05)) ** 0.6))
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox!
  // The darker the figure, the more colour its shadows get
  const shade = hue.clone().lerp(new Color(1, 0.8, 1.7), 0.35).multiplyScalar(0.014 + 0.036 * Math.min(1, Math.max(0, gain - 1)))
  const before = material.onBeforeCompile
  material.normalScale.multiplyScalar(0.7)
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    Object.assign(shader.uniforms, { uPaint: { value: [gain, vivid] }, uPaintShade: { value: shade }, uPaintY: { value: [min.y, 1 / Math.max(1e-6, max.y - min.y)] } })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vPaintY;\nuniform vec2 uPaintY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaintY = (position.y - uPaintY.x) * uPaintY.y;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPaintY;\nuniform vec2 uPaint;\nuniform vec3 uPaintShade;')
      .replace(
        '#include <map_fragment>',
        `
        // Fine noise out, big shapes a little stronger
        vec3 near = texture2D(map, vMapUv, 0.9).rgb;
        vec3 broad = texture2D(map, vMapUv, 3.2).rgb;
        vec3 paint = max(vec3(0.0), broad + (near - broad) * 1.12);
        // Dark figures are lifted mostly in their dark and middle tones, bright spots stay
        float value = dot(paint, vec3(0.2126, 0.7152, 0.0722));
        paint *= mix(uPaint.x, 1.0, smoothstep(0.1, 0.6, value));
        value = dot(paint, vec3(0.2126, 0.7152, 0.0722));
        paint = max(vec3(0.0), mix(vec3(value), paint, uPaint.y));
        paint += uPaintShade * (1.0 - smoothstep(0.0, 0.12, value));
        paint *= mix(0.78, 1.14, smoothstep(0.0, 0.95, vPaintY));
        diffuseColor.rgb *= paint;`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor, 0.45, 0.9);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 0.45;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // A soft light along the outline, stronger from above
        float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
        totalEmissiveRadiance += (diffuseColor.rgb * 0.75 + vec3(0.035, 0.032, 0.045)) * rim * (0.45 + 0.55 * saturate(normal.y));`,
      )
  }
}
