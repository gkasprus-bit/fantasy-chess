import type { Material } from 'three'

/** Brightest colour a character may output (1 = white; a little above lets bloom still pick up shine). */
const MAX = 4.0

/**
 * Meshy models sometimes have a few tiny spots (e.g. in hair or a beard) that reflect light
 * with almost infinite brightness. The glow effect (bloom) then blows each such pixel up into
 * a big white ball. This caps the brightness of every pixel of the material.
 */
export function limitBrightness(material: Material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `#include <dithering_fragment>
      gl_FragColor.rgb = clamp(gl_FragColor.rgb, 0.0, ${MAX.toFixed(1)});`,
    )
  }
  material.needsUpdate = true
}
