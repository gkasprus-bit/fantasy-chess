import { AnimationClip, Matrix3, Object3D, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack } from 'three'

/**
 * Moving animations from one character to another ("retargeting").
 *
 * All our humanoid Meshy characters have a skeleton with the same bone names (Mixamo style), but
 * not the same resting pose: models made through the API stand in metres with the skeleton turned
 * differently, models made on the website use centimetres, and the bones point slightly differently
 * at rest. Copying the bone turns one to one would twist legs and arms. So every bone gets a fixed
 * correction computed from the two resting poses:
 *
 *   turn in target = (parent's rest, target)⁻¹ · (parent's rest, source) · turn in source · (rest, source)⁻¹ · (rest, target)
 *
 * (all "rest" turns measured in the model's own space). This makes each bone make the same movement
 * relative to its resting pose as in the original animation. Only the hips move (up/down, sideways),
 * scaled by the ratio of the hip heights, so a short dwarf doesn't jump like a tall elf.
 * Moves of other bones and changes of size are left out, so the target keeps its own proportions.
 */

const cache = new Map<string, AnimationClip[]>()

const restWorldQuaternion = (o: Object3D) => o.getWorldQuaternion(new Quaternion())

export function retargetClips(clips: AnimationClip[], source: Object3D, target: Object3D, key: string): AnimationClip[] {
  const cached = cache.get(key)
  if (cached) return cached
  source.updateMatrixWorld(true)
  target.updateMatrixWorld(true)

  const out = clips.map((clip) => {
    const tracks = []
    for (const track of clip.tracks) {
      const dot = track.name.lastIndexOf('.')
      const boneName = track.name.slice(0, dot)
      const property = track.name.slice(dot + 1)
      const s = source.getObjectByName(boneName)
      const t = target.getObjectByName(boneName)
      if (!s || !t || !s.parent || !t.parent) continue

      if (property === 'quaternion') {
        const left = restWorldQuaternion(t.parent).invert().multiply(restWorldQuaternion(s.parent))
        const right = restWorldQuaternion(s).invert().multiply(restWorldQuaternion(t))
        const values = new Float32Array(track.values.length)
        const q = new Quaternion()
        for (let i = 0; i < values.length; i += 4) {
          q.fromArray(track.values, i)
          q.premultiply(left).multiply(right)
          q.toArray(values, i)
        }
        tracks.push(new QuaternionKeyframeTrack(track.name, Array.from(track.times), Array.from(values)))
      } else if (property === 'position' && /hips$/i.test(boneName)) {
        // Hip movement: source parent space → world → target parent space, scaled to the target's size
        const sourceLinear = new Matrix3().setFromMatrix4(s.parent.matrixWorld)
        const targetInverse = new Matrix3().setFromMatrix4(t.parent.matrixWorld).invert()
        const sourceHeight = s.getWorldPosition(new Vector3()).y - source.position.y
        const targetHeight = t.getWorldPosition(new Vector3()).y - target.position.y
        const ratio = sourceHeight > 0 && targetHeight > 0 ? targetHeight / sourceHeight : 1
        const values = new Float32Array(track.values.length)
        const v = new Vector3()
        for (let i = 0; i < values.length; i += 3) {
          v.fromArray(track.values, i).sub(s.position).applyMatrix3(sourceLinear).multiplyScalar(ratio).applyMatrix3(targetInverse).add(t.position)
          v.toArray(values, i)
        }
        tracks.push(new VectorKeyframeTrack(track.name, Array.from(track.times), Array.from(values)))
      }
    }
    return new AnimationClip(clip.name, clip.duration, tracks)
  })
  cache.set(key, out)
  return out
}
