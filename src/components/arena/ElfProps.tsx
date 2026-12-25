import { useMemo } from 'react'
import { CanvasTexture, Color, CylinderGeometry, OctahedronGeometry, Quaternion, RepeatWrapping, SphereGeometry, SRGBColorSpace, TorusGeometry, type BufferGeometry, type Vector3 } from 'three'
import { PORTALS } from '../../game/choreography'
import { robe } from './GraveyardProps'
import { GlowPools, Glowing, HangingCloth, Painted, Scatter, type Spot } from './painted'
import { rand, Sculpt, v3, type V3 } from './sculpt'

/** What fills the elves' terrace: statues, a fountain, violet trees, lamps, crystals, flower beds, banners */

const FLOOR = PORTALS.ground

/** Painted colours: night marble, pale marble, silver */
export const NIGHT: [string, string] = ['#2a2044', '#6a5a94']
export const PALE: [string, string] = ['#8a80ac', '#e4def4']
export const SILVER: [string, string] = ['#6a6a90', '#e6e8fa']
export const THORN: [string, string, string] = ['#4a4470', '#a8a8cc', '#f0f2ff']
export const GEM: [string, string] = ['#5a1cb0', '#dca8ff']

/** A silver crescent moon standing upright, points up, about `r` wide */
export function crescent(s: Sculpt, at: V3, r: number) {
  for (const e of [-1, 1]) s.horn(v3(at[0], at[1] - r, at[2]), v3(at[0] + e * r * 1.35, at[1] - r, at[2]), v3(at[0] + e * r * 0.62, at[1] + r * 0.75, at[2]), r * 0.24, { rings: 8, sides: 6, colors: THORN, ridges: false })
}

type Place = [x: number, z: number]
const STATUES: Place[] = [[-4.7, -10.2], [4.7, -10.2]]
const FOUNTAIN: Place = [0, -10.8]
const TREES: Place[] = [[-14.2, -11.2], [14.2, -11.2], [-14.2, 0], [14.2, 0], [-14, 11.6], [14, 11.6], [-8.4, 13.6], [8.4, 13.6]]
const LAMPS: Place[] = [[-10.2, -10.2], [10.2, -10.2], [-10.2, -1.6], [10.2, -1.6], [-6.8, -8.4], [6.8, -8.4], [-7.8, 8.4], [7.8, 8.4], [-10.2, 2.4], [10.2, 3]]
const CRYSTALS: Place[] = [[-15.3, -6.4], [15.3, -6.4], [-15.4, 5.4], [15.4, 5.4], [-11.8, 9.4], [11.8, 9.4], [-1.9, -14.6], [2, -14.8], [-15.2, -15], [15.2, -15]]
const BEDS: Place[] = [[-3.4, 9.4], [3.4, 9.4], [-12.4, 3.2], [12.4, 3.2], [-12.4, -3.4], [12.4, -3.4]]
const BANNERS: Place[] = [[-12.4, -15.6], [12.4, -15.6], [-15.6, -3.2], [15.6, -3.2], [-15.6, 8.6], [15.6, 8.6]]

const toBoard = ([x, z]: Place) => Math.atan2(-x, -z)
const place = (p: Place, scale = 1): Spot => ({ at: [p[0], FLOOR, p[1]], turn: [0, toBoard(p), 0], scale })

/** An elven guardian in a flowing robe, hands on a great sword, a crescent behind the crowned head */
function statueGeometries() {
  const s = new Sculpt()
  const glow = new Sculpt()
  s.block([1.9, 0.36, 1.9], [0, 0.14, 0], NIGHT, { bevel: 0.08, crooked: 0.01 })
  s.block([1.4, 0.85, 1.4], [0, 0.72, 0], NIGHT, { bevel: 0.08, crooked: 0.01 })
  s.block([1.66, 0.2, 1.66], [0, 1.2, 0], PALE, { bevel: 0.06, crooked: 0.01 })
  glow.add(new OctahedronGeometry(0.24, 0), GEM, 'plain', [0, 0.74, 0.72])
  s.add(new TorusGeometry(0.32, 0.05, 5, 4), SILVER, 'metal', [0, 0.74, 0.72])
  s.within([0, 1.3, 0], 0, 1, () => {
    s.add(robe([[0.68, 0], [0.5, 0.4], [0.36, 1], [0.27, 1.45], [0.36, 1.85], [0.26, 2.12], [0.1, 2.24]], 8, 0.16), PALE, 'stone')
    s.add(new TorusGeometry(0.29, 0.05, 5, 14), SILVER, 'metal', [0, 1.42, 0], [Math.PI / 2, 0, 0])
    const head = new SphereGeometry(0.22, 12, 9)
    head.scale(0.85, 1.15, 0.95)
    s.add(head, ['#b0a6cc', '#efeaf8'], 'plain', [0, 2.46, 0.02])
    // Long hair down the back, crown thorns, pointed ears
    s.branch([v3(0, 2.6, -0.06), v3(0, 2.3, -0.2), v3(0, 1.7, -0.32), v3(0, 1.1, -0.36)], 0.2, 0.08, ['#e8e2f6', '#9a90ba'], 8, 'stone')
    for (const e of [-1, 0, 1]) s.horn(v3(e * 0.13, 2.6, 0.1), v3(e * 0.2, 2.8, 0.14), v3(e * 0.24, e ? 2.98 : 3.14, 0.06), 0.055, { rings: 4, sides: 5, colors: THORN, ridges: false })
    glow.add(new OctahedronGeometry(0.06, 0), GEM, 'plain', [0, 3.96, 0.24])
    for (const e of [-1, 1]) {
      s.horn(v3(e * 0.17, 2.46, 0), v3(e * 0.3, 2.52, -0.04), v3(e * 0.44, 2.68, -0.1), 0.05, { rings: 4, sides: 5, colors: ['#b0a6cc', '#dcd4ee', '#efeaf8'], ridges: false })
      // Winged shoulder plates and wide sleeves
      s.horn(v3(e * 0.24, 1.96, 0), v3(e * 0.72, 1.96, 0), v3(e * 0.78, 2.36, -0.08), 0.17, { rings: 6, sides: 7, colors: THORN, ridges: false })
      s.branch([v3(e * 0.36, 1.85, 0), v3(e * 0.52, 1.5, 0.22), v3(e * 0.12, 1.42, 0.5)], 0.15, 0.11, PALE, 7, 'stone')
    }
    // The great sword, point down
    s.block([0.15, 1.35, 0.05], [0, 0.66, 0.56], ['#e6e8fa', '#8a8ab0'], { grain: 'metal', bevel: 0.022, crooked: 0 })
    s.block([0.62, 0.09, 0.12], [0, 1.36, 0.56], SILVER, { grain: 'metal', crooked: 0 })
    s.bar(v3(0, 1.38, 0.56), v3(0, 1.72, 0.56), 0.045, 0.045, '#5a3c8a', 6, 'plain')
    glow.add(new OctahedronGeometry(0.075, 0), GEM, 'plain', [0, 3.08, 0.56])
    crescent(s, [0, 2.55, -0.3], 0.72)
  })
  return { stone: s.build(), glow: glow.build() }
}

/** A two-storey fountain: glowing violet water in marble basins, a crescent with a crystal on top */
function fountainGeometries() {
  const s = new Sculpt()
  const glow = new Sculpt()
  const water = (p: Vector3) => new Color('#e6c4ff').lerp(new Color('#6a24d0'), Math.min(1, Math.hypot(p.x, p.z) / 1.5))
  for (let i = 0; i < 14; i++) {
    const a = ((i + 0.5) / 14) * Math.PI * 2
    const [c, n] = [Math.cos(a), Math.sin(a)]
    s.block([0.4, 0.62, 0.84], [c * 1.75, 0.28, n * 1.75], i % 2 ? NIGHT : ['#332a54', '#7a6aa8'], { turn: [0, -a, 0], bevel: 0.06, crooked: 0.01 })
    s.block([0.52, 0.12, 0.88], [c * 1.75, 0.63, n * 1.75], PALE, { turn: [0, -a, 0], bevel: 0.04, crooked: 0.006 })
    // Streams falling from the upper bowl
    if (i % 2) glow.branch([v3(c * 0.72, 1.52, n * 0.72), v3(c * 0.98, 1.38, n * 0.98), v3(c * 1.08, 0.9, n * 1.08), v3(c * 1.1, 0.48, n * 1.1)], 0.045, 0.075, ['#d8a8ff', '#a45cf4'], 5, 'plain')
  }
  glow.add(new CylinderGeometry(1.6, 1.6, 0.05, 20), water, 'plain', [0, 0.46, 0])
  s.branch([v3(0, 0, 0), v3(0, 0.5, 0), v3(0, 0.95, 0)], 0.42, 0.2, NIGHT, 10, 'stone')
  s.branch([v3(0, 0.95, 0), v3(0, 1.2, 0), v3(0, 1.45, 0)], 0.2, 0.86, PALE, 14, 'stone')
  s.add(new TorusGeometry(0.85, 0.06, 5, 18), SILVER, 'metal', [0, 1.46, 0], [Math.PI / 2, 0, 0])
  glow.add(new CylinderGeometry(0.8, 0.8, 0.04, 16), water, 'plain', [0, 1.46, 0])
  s.branch([v3(0, 1.4, 0), v3(0, 1.7, 0), v3(0, 2, 0)], 0.2, 0.1, SILVER, 8, 'metal')
  crescent(s, [0, 2.6, 0], 0.62)
  glow.crystal(v3(0, 2.15, 0), v3(0, 1, 0), 0.95, 0.2, GEM)
  return { stone: s.build(), glow: glow.build() }
}

/** A tree with a silver-white winding trunk and clouds of violet blossom, in a round marble bed */
function treeGeometry(kind: number): BufferGeometry {
  const s = new Sculpt()
  const r = (n: number) => rand(n + kind * 57)
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10) * Math.PI * 2
    s.block([0.32, 0.44, 0.76], [Math.cos(a) * 1.12, 0.18, Math.sin(a) * 1.12], i % 2 ? NIGHT : ['#3a3060', '#8274b4'], { turn: [0, -a, 0], bevel: 0.05, crooked: 0.01 })
  }
  s.add(new CylinderGeometry(1.02, 1.02, 0.3, 12), '#2c1c3e', 'stone', [0, 0.2, 0])
  const bark: [string, string] = ['#6a5e8c', '#cfc6e4']
  const trunk = [0, 0.2, 0.45, 0.7, 1].map((k) => v3(Math.sin(k * 4 + kind) * 0.34 * k, 0.2 + k * 2.9, Math.cos(k * 3 + kind * 2) * 0.28 * k))
  s.branch(trunk, 0.34, 0.15, bark, 8)
  // A dark round heart with leaves sticking out of it all around, lighter towards the top
  const blossom = (at: Vector3, size: number, i: number) => {
    const pink = i % 3 === 0
    s.stone(size * 0.78, [at.x, at.y, at.z], pink ? ['#4c1670', '#9a48b4'] : ['#32106a', '#7434b8'])
    const count = Math.round(26 + size * 16)
    for (let n = 0; n < count; n++) {
      const up = 1 - ((n + 0.5) / count) * 1.75
      const a = n * 2.4 + i
      const flat = Math.sqrt(Math.max(0, 1 - up * up))
      const dir = v3(Math.cos(a) * flat, up, Math.sin(a) * flat)
      const leaf = new OctahedronGeometry(1, 0)
      leaf.scale(0.17, 0.34, 0.07)
      leaf.applyQuaternion(new Quaternion().setFromUnitVectors(v3(0, 1, 0), dir.clone().add(v3(0, -0.45, 0)).normalize()))
      const d = size * (0.74 + r(n + i * 30) * 0.16)
      const light = Math.min(1, Math.max(0, up * 0.5 + 0.35 + r(n + i * 13) * 0.3))
      const color = `#${new Color(pink ? '#6a2090' : '#481a92').lerp(new Color(pink ? '#ffb0ee' : '#c88aff'), light).getHexString()}`
      s.add(leaf, color, 'plain', [at.x + dir.x * d * 1.2, at.y + dir.y * d * 0.8, at.z + dir.z * d])
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + r(i)
    const from = trunk[2 + (i % 3)]
    const out = 1.15 + r(i + 7) * 0.55
    const end = v3(from.x + Math.cos(a) * out, from.y + 0.85 + r(i + 9) * 0.5, from.z + Math.sin(a) * out)
    s.branch([from.clone(), from.clone().lerp(end, 0.5).add(v3(0, -0.12, 0)), end], 0.12, 0.05, bark, 6)
    blossom(end, 0.72 + r(i + 12) * 0.26, i)
    blossom(end.clone().add(v3((r(i + 20) - 0.5) * 0.9, 0.38, (r(i + 24) - 0.5) * 0.9)), 0.52, i + 1)
  }
  blossom(trunk[4].clone().add(v3(0, 0.75, 0)), 1.05, 0)
  blossom(trunk[4].clone().add(v3(0.45, 1.25, 0.2)), 0.66, 1)
  // Fallen petals
  for (let i = 0; i < 12; i++) {
    const a = r(i + 31) * 6.3
    const d = 0.4 + r(i + 41) * 1.9
    s.stone(0.07, [Math.cos(a) * d, d < 1 ? 0.37 : 0.02, Math.sin(a) * d], ['#b468f0', '#f0b4f4'])
  }
  return s.build()
}

/** A tall silver lamp: a crescent hook holding a faceted lantern */
function lampGeometries() {
  const s = new Sculpt()
  const glow = new Sculpt()
  s.block([0.62, 0.24, 0.62], [0, 0.1, 0], NIGHT, { bevel: 0.06, crooked: 0.01 })
  s.block([0.4, 0.3, 0.4], [0, 0.34, 0], NIGHT, { bevel: 0.06, crooked: 0.01 })
  s.branch([v3(0, 0.4, 0), v3(0, 1.4, 0), v3(0, 2.75, 0)], 0.09, 0.055, SILVER, 7, 'metal')
  s.coil(v3(0, 1.5, 0), v3(0, 1, 0), 0.085, 2, 0.035, [SILVER[1], SILVER[1]], 8)
  s.horn(v3(0, 2.6, 0), v3(-0.15, 3.35, 0), v3(0.62, 3.28, 0), 0.075, { rings: 8, sides: 6, colors: THORN, ridges: false })
  s.horn(v3(0, 2.6, 0), v3(-0.35, 2.7, 0), v3(-0.42, 3.05, 0), 0.055, { rings: 5, sides: 5, colors: THORN, ridges: false })
  s.bar(v3(0.55, 3.27, 0), v3(0.55, 3, 0), 0.016, 0.016, SILVER[1], 4, 'metal')
  s.add(new CylinderGeometry(0.05, 0.22, 0.18, 6), SILVER, 'metal', [0.55, 2.94, 0])
  s.add(new CylinderGeometry(0.16, 0.04, 0.16, 6), SILVER, 'metal', [0.55, 2.38, 0])
  glow.add(new CylinderGeometry(0.18, 0.14, 0.4, 6), ['#b060ff', '#f6e4ff'], 'plain', [0.55, 2.65, 0])
  return { metal: s.build(), glow: glow.build() }
}

/** Crystals bursting out of the floor */
function crystalGeometries() {
  const s = new Sculpt()
  const glow = new Sculpt()
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4
    const lean = i ? 0.35 + rand(i) * 0.5 : 0.06
    const h = i ? 0.7 + rand(i + 5) * 0.75 : 2.1
    glow.crystal(v3(Math.cos(a) * 0.3 * (i ? 1 : 0), -0.08, Math.sin(a) * 0.3 * (i ? 1 : 0)), v3(Math.cos(a) * lean, 1, Math.sin(a) * lean), h, h * 0.16, i % 3 ? ['#4a14a8', '#c47cff'] : ['#7a1c9c', '#ff9af0'])
    s.block([0.46, 0.2, 0.4], [Math.cos(a) * 0.72, 0.04, Math.sin(a) * 0.72], NIGHT, { turn: [0.3 * Math.sin(a), a, 0.3], crooked: 0.04 })
  }
  return { stone: s.build(), glow: glow.build() }
}

/** A long marble bed with glowing night flowers */
function bedGeometries() {
  const s = new Sculpt()
  const glow = new Sculpt()
  s.block([2.3, 0.42, 0.85], [0, 0.17, 0], NIGHT, { bevel: 0.08, crooked: 0.01 })
  s.block([2.4, 0.1, 0.95], [0, 0.4, 0], PALE, { bevel: 0.04, crooked: 0.006 })
  s.block([2.1, 0.1, 0.65], [0, 0.44, 0], '#20142e', { wear: 1 })
  for (let i = 0; i < 15; i++) {
    const [x, z] = [-0.92 + (i / 14) * 1.84, (rand(i) - 0.5) * 0.46]
    const h = 0.26 + rand(i + 3) * 0.32
    const top = v3(x + (rand(i + 6) - 0.5) * 0.16, 0.48 + h, z)
    s.branch([v3(x, 0.46, z), top], 0.025, 0.018, ['#2a4a5a', '#5a8aa0'], 4, 'plain')
    s.horn(v3(x, 0.48, z), v3(x + 0.16, 0.62, z), v3(x + 0.26, 0.56, z + 0.06), 0.045, { rings: 3, sides: 4, colors: ['#1e3a4a', '#3a6a80', '#5a8aa0'], ridges: false })
    glow.add(new OctahedronGeometry(0.095, 0), i % 3 ? ['#8a3cf0', '#ecc8ff'] : ['#3c7cf0', '#c8ecff'], 'plain', [top.x, top.y + 0.05, top.z])
  }
  return { stone: s.build(), glow: glow.build() }
}

/** Violet cloth with a silver crescent and star, pointed at the bottom */
function bannerTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 512
  const g = canvas.getContext('2d')!
  const outline = (inset: number) => {
    g.beginPath()
    g.moveTo(inset, inset)
    g.lineTo(256 - inset, inset)
    g.lineTo(256 - inset, 400)
    g.lineTo(128, 508 - inset * 1.3)
    g.lineTo(inset, 400)
    g.closePath()
  }
  outline(0)
  g.clip()
  const base = g.createLinearGradient(0, 0, 0, 512)
  base.addColorStop(0, '#3c1a7a')
  base.addColorStop(0.5, '#6a34b8')
  base.addColorStop(1, '#2a1058')
  g.fillStyle = base
  g.fillRect(0, 0, 256, 512)
  g.lineCap = 'round'
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = rand(i) > 0.5 ? 'rgba(200,150,255,0.14)' : 'rgba(16,2,44,0.22)'
    g.lineWidth = 5 + rand(i + 0.3) * 14
    const [x, y] = [rand(i + 0.6) * 256, rand(i + 0.8) * 440]
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + (rand(i + 0.9) - 0.5) * 14, y + 50 + rand(i + 0.1) * 110)
    g.stroke()
  }
  outline(11)
  g.strokeStyle = '#c8cae8'
  g.lineWidth = 9
  g.stroke()
  g.fillStyle = '#e4e6fa'
  g.beginPath()
  g.arc(128, 215, 66, -0.35, Math.PI + 0.35)
  g.quadraticCurveTo(128, 290, 128 + Math.cos(-0.35) * 66, 215 + Math.sin(-0.35) * 66)
  g.fill()
  g.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2
    const r = i % 2 ? 9 : 34
    g.lineTo(128 + Math.cos(a) * r, 178 + Math.sin(a) * r)
  }
  g.fill()
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function Banners() {
  const cloth = useMemo(bannerTexture, [])
  const pole = useMemo(() => {
    const s = new Sculpt()
    s.block([0.7, 0.3, 0.7], [0, 0.12, 0], NIGHT, { bevel: 0.07 })
    s.branch([v3(0, 0.2, 0), v3(0, 2.4, 0), v3(0, 4.7, 0)], 0.09, 0.06, SILVER, 7, 'metal')
    s.bar(v3(-0.85, 4.4, 0.1), v3(0.85, 4.4, 0.1), 0.05, 0.05, SILVER, 6, 'metal')
    for (const e of [-1, 1]) s.horn(v3(e * 0.8, 4.4, 0.1), v3(e * 1.2, 4.4, 0.1), v3(e * 1.15, 4.8, 0.1), 0.07, { rings: 5, sides: 6, colors: THORN, ridges: false })
    crescent(s, [0, 5.1, 0], 0.36)
    return s.build()
  }, [])
  const spots = useMemo(() => BANNERS.map((p) => place(p)), [])
  return (
    <>
      <Scatter geometry={pole} spots={spots} />
      {spots.map((s, i) => (
        <group key={i} position={s.at} rotation={s.turn}>
          <HangingCloth map={cloth} size={[1.4, 2.8]} position={[0, 4.38, 0.14]} seed={i * 1.7} />
        </group>
      ))}
    </>
  )
}

/**
 * The terrace floor: big violet marble tiles in two tones with worn light edges, thin silver lines and
 * diamonds where they meet. The picture covers 2 x 2 tiles and repeats.
 */
export function floorTexture(repeat: number) {
  const S = 1024
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = S
  const g = canvas.getContext('2d')!
  const T = S / 2
  g.lineCap = 'round'
  for (let k = 0; k < 4; k++) {
    const [x, y] = [(k % 2) * T, Math.floor(k / 2) * T]
    const light = k === 0 || k === 3
    g.save()
    g.beginPath()
    g.rect(x, y, T, T)
    g.clip()
    const base = g.createRadialGradient(x + T * 0.4, y + T * 0.35, 20, x + T / 2, y + T / 2, T * 0.8)
    base.addColorStop(0, light ? '#8272b0' : '#5a4c88')
    base.addColorStop(1, light ? '#65578f' : '#43376b')
    g.fillStyle = base
    g.fillRect(x, y, T, T)
    for (let i = 0; i < 46; i++) {
      g.strokeStyle = rand(i + k * 50) > 0.5 ? 'rgba(210,190,255,0.1)' : 'rgba(26,14,60,0.13)'
      g.lineWidth = 8 + rand(i + k * 50 + 0.3) * 26
      const [a, b] = [x + rand(i + k * 50 + 0.5) * T, y + rand(i + k * 50 + 0.7) * T]
      g.beginPath()
      g.moveTo(a, b)
      g.quadraticCurveTo(a + 40, b + 10, a + 90, b + 70 * (rand(i) - 0.3))
      g.stroke()
    }
    // Silver veins
    for (let i = 0; i < 4; i++) {
      g.strokeStyle = 'rgba(226,220,250,0.3)'
      g.lineWidth = 2.5
      let [a, b] = [x + rand(i * 3 + k) * T, y + rand(i * 5 + k) * T]
      g.beginPath()
      g.moveTo(a, b)
      for (let n = 0; n < 5; n++) g.lineTo((a += 30 + rand(i + n + k) * 40), (b += (rand(i * 7 + n + k) - 0.4) * 80))
      g.stroke()
    }
    g.strokeStyle = 'rgba(26,14,56,0.85)'
    g.lineWidth = 16
    g.strokeRect(x, y, T, T)
    g.strokeStyle = 'rgba(200,184,240,0.5)'
    g.lineWidth = 5
    g.strokeRect(x + 12, y + 12, T - 24, T - 24)
    g.restore()
  }
  for (const [cx, cy] of [0, T, S].flatMap((a) => [0, T, S].map((b) => [a, b])))
    for (const [r, color] of [
      [58, '#1e1440'],
      [48, '#c4c4e2'],
      [34, '#7a44c8'],
    ] as [number, string][]) {
      g.fillStyle = color
      g.beginPath()
      g.moveTo(cx, cy - r)
      g.lineTo(cx + r, cy)
      g.lineTo(cx, cy + r)
      g.lineTo(cx - r, cy)
      g.fill()
    }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.repeat.set(repeat, repeat)
  tex.anisotropy = 8
  return tex
}

export function ElfProps() {
  const g = useMemo(
    () => ({ statue: statueGeometries(), fountain: fountainGeometries(), trees: [treeGeometry(0), treeGeometry(1)], lamp: lampGeometries(), crystal: crystalGeometries(), bed: bedGeometries() }),
    [],
  )
  const spots = useMemo(
    () => ({
      statues: STATUES.map((p) => place(p)),
      trees: [0, 1].map((k) => TREES.filter((_, i) => i % 2 === k).map(([x, z], i): Spot => ({ at: [x, FLOOR, z], turn: [0, i * 1.9, 0], scale: 1.05 + rand(i + k) * 0.2 }))),
      // The lamps reach towards the middle
      lamps: LAMPS.map(([x, z]): Spot => ({ at: [x, FLOOR, z], turn: [0, x < 0 ? 0 : Math.PI, 0] })),
      crystals: CRYSTALS.map(([x, z], i): Spot => ({ at: [x, FLOOR, z], turn: [0, i * 1.3, 0], scale: 0.75 + rand(i) * 0.45 })),
      beds: BEDS.map(([x, z]): Spot => ({ at: [x, FLOOR, z], turn: [0, Math.abs(x) > 8 ? Math.PI / 2 : 0, 0] })),
      pools: [
        ...LAMPS.map(([x, z]): V3 => [x + (x < 0 ? 0.55 : -0.55), z, 6]),
        ...CRYSTALS.map(([x, z]): V3 => [x, z, 4.5]),
        ...BEDS.map(([x, z]): V3 => [x, z, 4]),
        [FOUNTAIN[0], FOUNTAIN[1], 8] as V3,
      ],
    }),
    [],
  )
  const fountainAt: V3 = [FOUNTAIN[0], FLOOR, FOUNTAIN[1]]
  return (
    <>
      <Scatter geometry={g.statue.stone} spots={spots.statues} />
      <Scatter geometry={g.statue.glow} spots={spots.statues} glow={1.5} />
      <Painted geometry={g.fountain.stone} position={fountainAt} />
      <Glowing geometry={g.fountain.glow} position={fountainAt} strength={1.2} />
      {g.trees.map((t, i) => (
        <Scatter key={i} geometry={t} spots={spots.trees[i]} />
      ))}
      <Scatter geometry={g.lamp.metal} spots={spots.lamps} />
      <Scatter geometry={g.lamp.glow} spots={spots.lamps} glow={1.7} />
      <Scatter geometry={g.crystal.stone} spots={spots.crystals} shadow={false} />
      <Scatter geometry={g.crystal.glow} spots={spots.crystals} glow={1.3} />
      <Scatter geometry={g.bed.stone} spots={spots.beds} />
      <Scatter geometry={g.bed.glow} spots={spots.beds} glow={1.4} />
      <Banners />
      <GlowPools spots={spots.pools} y={FLOOR + 0.03} color={[0.42, 0.2, 0.75]} />
    </>
  )
}
