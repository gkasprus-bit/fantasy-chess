import { useEffect, useMemo } from 'react'
import { createPortal, useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import type { Armed, Blow } from './arm'
import { now as gameNow } from '../../game/time'

/** One material for all streaks (StrikeWarmUp shows it to the graphics card before the first blow) */
export const TRAIL_MATERIAL = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, forceSinglePass: true, toneMapped: false })

const LENGTH = 16
/** How long the streak hangs in the air (game ms) */
const STAY = 130

/** The streak of light a blade leaves in the air while it swings. Only drawn during an attack. */
export function Trail({ armed, blow, color }: { armed: Armed; blow: Blow; color: string }) {
  const scene = useThree((s) => s.scene)
  const mesh = useMemo(() => {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(LENGTH * 2 * 3), 3).setUsage(DynamicDrawUsage))
    g.setAttribute('color', new BufferAttribute(new Float32Array(LENGTH * 2 * 3), 3).setUsage(DynamicDrawUsage))
    g.setIndex(Array.from({ length: LENGTH - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat())
    const m = new Mesh(g, TRAIL_MATERIAL)
    m.frustumCulled = false
    m.raycast = () => null
    m.renderOrder = 9
    return m
  }, [])
  useEffect(() => () => mesh.geometry.dispose(), [mesh])
  const past = useMemo<{ at: number; low: Vector3; high: Vector3 }[]>(() => [], [])
  const tint = useMemo(() => new Color(color), [color])

  useFrame(() => {
    const now = gameNow()
    armed.mesh.updateWorldMatrix(true, false)
    const [a, b] = armed.trail
    past.unshift({ at: now, low: armed.mesh.localToWorld(new Vector3(0, a + (b - a) * 0.35, 0)), high: armed.mesh.localToWorld(new Vector3(0, b, 0)) })
    past.length = Math.min(past.length, LENGTH)
    const p = mesh.geometry.attributes.position as BufferAttribute
    const c = mesh.geometry.attributes.color as BufferAttribute
    // Brightest around the blow itself, invisible while the weapon is only being raised
    const before = blow.hit - blow.start
    const strength = Math.min(1, Math.max(0, (now - blow.hit + before * 0.35) / (before * 0.15))) * Math.min(1, Math.max(0, 1 - (now - blow.hit - 150) / 200))
    for (let i = 0; i < LENGTH; i++) {
      const s = past[Math.min(i, past.length - 1)]
      p.setXYZ(i * 2, s.low.x, s.low.y, s.low.z)
      p.setXYZ(i * 2 + 1, s.high.x, s.high.y, s.high.z)
      const f = strength * Math.max(0, 1 - (now - s.at) / STAY) ** 1.5
      c.setXYZ(i * 2, 0, 0, 0)
      c.setXYZ(i * 2 + 1, tint.r * f, tint.g * f, tint.b * f)
    }
    p.needsUpdate = c.needsUpdate = true
  })
  return createPortal(<primitive object={mesh} />, scene)
}
