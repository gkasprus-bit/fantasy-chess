/**
 * Graphics quality. "high" has every effect; "low" drops the costliest ones so the game
 * runs smoothly on weaker phones. (Measured: the shading in corners (ambient occlusion)
 * and drawing at full screen sharpness cost the most; the backdrop picture costs almost nothing.)
 */
export type Quality = 'high' | 'low'

/** Phones (touch screens) start on low, computers on high. */
export function defaultQuality(): Quality {
  return window.matchMedia('(pointer: coarse)').matches ? 'low' : 'high'
}

/**
 * How many pixels per screen point to draw. Phone screens have 3; drawing that many is
 * 4 times the work of 1.5, and the eye barely sees the difference in a moving 3D scene.
 */
export function pixelRatio(q: Quality): number {
  return Math.min(window.devicePixelRatio, q === 'high' ? 1.5 : 1)
}
