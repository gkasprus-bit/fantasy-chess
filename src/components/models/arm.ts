import { Bone, Color, Matrix4, Mesh, MeshStandardMaterial, Quaternion, SkinnedMesh, Vector3, type Object3D } from 'three'
import type { WeaponSpec } from '../../game/weapons'
import { brushTexture } from '../arena/painted'
import { weaponShape } from './weaponShapes'

/** Exact moments of the attack (game ms): when it begins, when it lands (or the spell leaves the staff), when it's over */
export type Blow = { start: number; hit: number; end: number }

/** One weapon carried by a figure */
export type Armed = {
  mesh: Mesh
  /** From where to where along the weapon it leaves a trail (0, 0 = none) */
  trail: [number, number]
  /** Weapons that are not simply stuck to the hand (staffs, a rider's lance) are placed anew every frame */
  update?: (now: number, blow: Blow | undefined, falling: boolean) => void
}

const materials = new Map<string, MeshStandardMaterial>()

/** One material for all weapons. The fourth number of a corner's colour says how much it glows. */
function weaponMaterial(tint: string | null): MeshStandardMaterial {
  const key = tint ?? ''
  const known = materials.get(key)
  if (known) return known
  const m = new MeshStandardMaterial({ map: brushTexture(), vertexColors: true, roughness: 0.6, metalness: 0.1, envMapIntensity: 0.6 })
  if (tint) m.color = new Color(tint)
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vColor.a * 1.5 + diffuseColor.rgb * 0.1;',
    )
  }
  materials.set(key, m)
  return m
}

type Part = { center: Vector3; /** Extent along the arm and across it */ size: number }
const parts = new Map<string, Part>()

/** The bone that holds vertex i the strongest */
function mainBone(mesh: SkinnedMesh, i: number): Object3D {
  const { skinIndex, skinWeight } = mesh.geometry.attributes
  let best = 0
  for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, best)) best = k
  return mesh.skeleton.bones[skinIndex.getComponent(i, best)]
}

function eachVertex(object: Object3D, visit: (mesh: Mesh, i: number, at: Vector3) => void) {
  const v = new Vector3()
  object.traverse((child) => {
    const mesh = child as Mesh
    if (!mesh.isMesh) return
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) visit(mesh, i, mesh.localToWorld(mesh.getVertexPosition(i, v)))
  })
}

/** Where the middle of the hand is and how big it is, measured on the model itself (resting pose) */
function measureHand(object: Object3D, bone: Object3D, key: string): Part {
  const known = parts.get(key)
  if (known) return known
  const mine = new Set<Object3D>()
  bone.traverse((b) => void ((b as Bone).isBone && mine.add(b)))
  const all: Vector3[] = []
  eachVertex(object, (mesh, i, at) => {
    if ((mesh as SkinnedMesh).isSkinnedMesh && mine.has(mainBone(mesh as SkinnedMesh, i))) all.push(at.clone())
  })
  const center = new Vector3()
  if (all.length) all.forEach((p) => center.addScaledVector(p, 1 / all.length))
  else bone.getWorldPosition(center)
  const far = all.map((p) => p.distanceTo(center)).sort((a, b) => a - b)
  const part = { center, size: far.length ? far[Math.floor(far.length * 0.9)] * 2 : 0 }
  parts.set(key, part)
  return part
}

const UP = new Vector3(0, 1, 0)
const FORWARD = new Vector3(0, 0, 1)
const RIGHT = new Vector3(1, 0, 0)
const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}

/** A turn that points the weapon's head along `up` and its edge as close to `edge` as possible */
function aim(up: Vector3, edge: Vector3): Quaternion {
  const y = up.clone().normalize()
  const z = edge.clone().addScaledVector(y, -edge.dot(y)).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3().crossVectors(y, z), y, z))
}

/** How far the figure is into its attack: drawing back, striking, coming back (each 0–1) */
function stages(now: number, blow: Blow | undefined) {
  if (!blow || now < blow.start || now > blow.end) return { back: 0, strike: 0, home: 0 }
  const before = blow.hit - blow.start
  return {
    back: smooth((now - blow.start) / (before * 0.7)),
    strike: smooth((now - (blow.hit - before * 0.22)) / (before * 0.24)),
    home: smooth((now - blow.hit - (blow.end - blow.hit) * 0.35) / ((blow.end - blow.hit) * 0.65)),
  }
}

/**
 * Puts the weapons into a figure's hands. Call it while the copy still stands in its resting pose
 * (arms spread, facing +z), outside of the scene: all places are computed from that pose, so the same
 * weapon sits right on every skeleton, whatever units it uses. `feet` is the point on the ground it stands on.
 */
export function armFigure(object: Object3D, height: number, feet: Vector3, weapons: WeaponSpec[], tint: string | null, key: string): Armed[] {
  return weapons.flatMap((spec): Armed[] => {
    const { geometry, trail } = weaponShape(spec.kind)
    const mesh = new Mesh(geometry, weaponMaterial(tint))
    mesh.castShadow = true
    mesh.raycast = () => null
    let scale = height * (spec.size ?? 1)
    const tilt = ((spec.tilt ?? 0) * Math.PI) / 180

    /** Fixes the mesh to a bone so that right now (resting pose) it is exactly here */
    const stick = (bone: Object3D, at: Vector3, turn: Quaternion) => {
      const local = new Matrix4().compose(at, turn, new Vector3(scale, scale, scale)).premultiply(bone.matrixWorld.clone().invert())
      local.decompose(mesh.position, mesh.quaternion, mesh.scale)
      bone.add(mesh)
    }

    /** Placed every frame: `holder` carries the grip, the turn is set in the figure's own space */
    const follow = (holder: Object3D, at: Vector3, pose: (now: number, blow: Blow | undefined, p: Vector3) => number): Armed => {
      const grip = holder.worldToLocal(at.clone())
      const p = new Vector3()
      mesh.scale.setScalar(scale)
      object.add(mesh)
      let dropped = false
      return {
        mesh,
        trail,
        update(now, blow, falling) {
          // The dead no longer hold it straight: from now on it falls together with the hand
          if (falling !== dropped) {
            dropped = falling
            if (falling && holder !== object) holder.attach(mesh)
            else if (!falling) {
              object.add(mesh)
              mesh.scale.setScalar(scale)
            }
          }
          if (falling) return
          holder.updateWorldMatrix(true, false)
          object.worldToLocal(holder.localToWorld(p.copy(grip)))
          mesh.quaternion.setFromAxisAngle(RIGHT, pose(now, blow, p))
          mesh.position.copy(p)
        },
      }
    }

    if (spec.hold === 'rider' || spec.hold === 'claw') {
      const [x, y, z] = spec.anchor ?? [0, 0.6, 0]
      const at = new Vector3(x, y, z).multiplyScalar(height).add(feet)
      // The bone of the nearest spot on the body carries it (a model without a skeleton: the whole figure)
      let bone: Object3D = object
      let nearest = Infinity
      eachVertex(object, (m, i, v) => {
        const d = v.distanceToSquared(at)
        if (d >= nearest || !(m as SkinnedMesh).isSkinnedMesh) return
        nearest = d
        bone = mainBone(m as SkinnedMesh, i)
      })
      if (spec.hold === 'claw') {
        stick(bone, at, aim(new Vector3(0, Math.sin(tilt), Math.cos(tilt)), UP))
        return [{ mesh, trail }]
      }
      const slash = spec.kind === 'scythe'
      return [
        follow(bone, at, (now, blow, p) => {
          const s = stages(now, blow)
          if (slash) return tilt + (-0.7 * s.back + 2.5 * s.strike) * (1 - s.home)
          // Lowered like a knight's lance, then pushed into the enemy
          p.z += height * (-0.16 * s.back + 0.4 * s.strike) * (1 - s.home)
          return tilt + (1.5 - tilt) * s.back * (1 - s.home)
        }),
      ]
    }

    const side = spec.side ?? 'Right'
    const hand = object.getObjectByName(`mixamorig${side}Hand`)
    const fore = object.getObjectByName(`mixamorig${side}ForeArm`)
    if (!hand || !fore) return []
    const wrist = hand.getWorldPosition(new Vector3())
    const elbow = fore.getWorldPosition(new Vector3())
    const along = wrist.clone().sub(elbow).normalize()
    /** The back of the hand (and the outer side of the forearm): up, when the arms are spread */
    const back = UP.clone().addScaledVector(along, -UP.dot(along)).normalize()

    if (spec.hold === 'arm') {
      const at = elbow.clone().lerp(wrist, 0.6).addScaledVector(back, height * 0.085)
      stick(fore, at, aim(FORWARD, back))
      return [{ mesh, trail }]
    }
    const palm = measureHand(object, hand, `${key}:${side}`)
    if (spec.hold === 'fist') {
      // Big enough to cover this very fist
      scale = Math.max(height * 0.9, palm.size / 0.2) * (spec.size ?? 1)
      stick(hand, palm.center, aim(along, back))
      return [{ mesh, trail }]
    }
    const at = palm.center.clone().addScaledVector(back, -height * 0.01)
    if (spec.hold === 'staff') {
      return [
        follow(hand, at, (now, blow, p) => {
          const s = stages(now, blow)
          // Its foot never sinks into the floor
          p.y = Math.max(p.y, feet.y + 0.44 * scale)
          return (-0.3 * s.back + 1.0 * s.strike) * (1 - s.home)
        }),
      ]
    }
    const up = FORWARD.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(along, -Math.sin(tilt))
    stick(hand, at, aim(up, along))
    return [{ mesh, trail }]
  })
}
