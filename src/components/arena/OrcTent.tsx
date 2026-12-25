import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  FrontSide,
  IcosahedronGeometry,
  InstancedMesh,
  Object3D,
  Quaternion,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * The orcs' war tents, matching the ones painted on the camp's sky: round, chunky, red canvas with a
 * roof that sweeps up to a point, a ragged hem over the walls, huge tusks at the doorway and horns on
 * top. The canvas is "hand-painted" in code (big soft strokes, thick stitches, leather patches).
 * In the tent's own directions the doorway looks along +X; a = 0 is the middle of the doorway.
 */

const PANELS = 9
const AROUND = PANELS * 8
const EAVE_Y = 1.3
const TOP_Y = 3.05
/** Half the doorway's width (radians) = half a panel, so the ridges run down to the door tusks */
const DOOR = Math.PI / PANELS
/** Parts of the picture (v): walls at the bottom, the hem, then the roof */
const V_WALL = 0.3
const V_HEM = 0.4

const rand = (n: number) => {
  const x = Math.sin(n * 91.7 + 47.3) * 24634.6345
  return x - Math.floor(x)
}

/** 0 on a ridge (where a pole holds the canvas up), 1 halfway between two ridges */
const sag = (a: number) => Math.abs(Math.cos((a * PANELS) / 2))
/** 1 above the doorway, falling to 0 at its sides: the roof reaches out there like a porch */
const porch = (a: number) => Math.exp(-((a / 0.42) ** 2))

/** A point of the roof: t = 0 at the eave, 1 at the top */
function roofPoint(a: number, t: number): [number, number, number] {
  const s = sag(a)
  const p = porch(a)
  // Steep at the top, flattening out towards the eave
  let r = 0.17 + 1.93 * (1 - t) ** 1.75
  r *= 1 - 0.055 * s * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.25))
  r += 0.3 * p * (1 - t) ** 3
  let y = EAVE_Y + (TOP_Y - EAVE_Y) * t
  y -= 0.12 * s * (1 - t) ** 2 * (1 - p)
  // The eave curls up a little; higher over the door
  y += 0.1 * (1 - t) ** 8 + 0.2 * p * (1 - t) ** 2
  return [Math.cos(a) * r, y, Math.sin(a) * r]
}

/** The canvas: walls, roof and the hanging hem (three smooth sheets with sharp folds between them) */
function canvasGeometry(): BufferGeometry {
  const sheet = (rows: number, point: (a: number, t: number) => [number, number, number], v0: number, v1: number, skip?: (a: number) => boolean) => {
    const pos: number[] = []
    const uv: number[] = []
    const index: number[] = []
    for (let row = 0; row <= rows; row++)
      for (let c = 0; c <= AROUND; c++) {
        const a = (c / AROUND - 0.5) * Math.PI * 2
        pos.push(...point(a, row / rows))
        uv.push(c / AROUND, v0 + ((v1 - v0) * row) / rows)
      }
    const w = AROUND + 1
    for (let row = 0; row < rows; row++)
      for (let c = 0; c < AROUND; c++) {
        if (skip?.(((c + 0.5) / AROUND - 0.5) * Math.PI * 2)) continue
        const i = row * w + c
        index.push(i, i + w, i + 1, i + 1, i + w, i + w + 1)
      }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
    g.setIndex(index)
    g.computeVertexNormals()
    // The sheet's two ends meet at the back: give them the same shading, so no line shows there
    const n = g.attributes.normal
    for (let row = 0; row <= rows; row++) {
      const v = new Vector3().fromBufferAttribute(n, row * w).add(new Vector3().fromBufferAttribute(n, row * w + AROUND)).normalize()
      n.setXYZ(row * w, v.x, v.y, v.z)
      n.setXYZ(row * w + AROUND, v.x, v.y, v.z)
    }
    return g
  }
  const walls = sheet(
    5,
    (a, t) => {
      // Belly out softly, with folds that are deepest at the ground
      const r = 1.72 - 0.16 * t + 0.09 * Math.sin(Math.PI * t) + 0.045 * Math.sin(a * 18) * (1 - 0.6 * t)
      return [Math.cos(a) * r, (EAVE_Y + 0.12) * t, Math.sin(a) * r]
    },
    0,
    V_WALL,
    (a) => Math.abs(a) < DOOR,
  )
  const roof = sheet(12, roofPoint, V_HEM, 1)
  const hem = sheet(
    2,
    (a, t) => {
      const [x, y, z] = roofPoint(a, 0)
      // Rounded tongues, three to a panel, each of a slightly different length
      const tongue = Math.abs(Math.sin((a * PANELS * 3) / 2))
      const length = (0.13 + 0.17 * tongue ** 0.6 + 0.05 * rand(Math.floor(((a / Math.PI + 1) * PANELS * 3) / 2))) * (1 - 0.35 * porch(a))
      const k = 1 - 0.03 * (1 - t)
      return [x * k, y - length * (1 - t), z * k]
    },
    V_WALL,
    V_HEM,
  )
  return mergeGeometries([walls, roof, hem])
}

/** The same canvas seen from inside: firelight on the back wall, dark under the roof */
function insideGeometry(canvas: BufferGeometry): BufferGeometry {
  const g = canvas.clone()
  const p = g.attributes.position
  const colors = new Float32Array(p.count * 3)
  const c = new Color()
  const dark = new Color('#1c0b07')
  const fire = new Color('#d9540f')
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const r = Math.hypot(p.getX(i), p.getZ(i))
    const glow = r < 1.85 ? Math.max(0, 1 - y / 1.35) ** 1.5 : 0
    c.copy(dark).lerp(fire, glow * 0.75)
    colors.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new BufferAttribute(colors, 3))
  return g
}

/** Everything solid (tusks, horns, ropes, pegs, skull, stones), glued into one shape coloured at its corners */
function solidsGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = []
  const up = new Vector3(0, 1, 0)
  /** Paints a part with a colour that may change from point to point, and adds it */
  const add = (g: BufferGeometry, paint: (p: Vector3) => Color) => {
    // Every part needs the same attributes to be glued together
    const s = g.index ? g : mergeVertices(g)
    s.deleteAttribute('uv')
    const p = s.attributes.position
    const colors = new Float32Array(p.count * 3)
    const v = new Vector3()
    for (let i = 0; i < p.count; i++) {
      const c = paint(v.fromBufferAttribute(p, i))
      colors.set([c.r, c.g, c.b], i * 3)
    }
    s.setAttribute('color', new BufferAttribute(colors, 3))
    parts.push(s)
  }
  const plain = (hex: string) => {
    const c = new Color(hex)
    return () => c
  }

  /** A curved tusk or horn: thick at p0, bending towards p1, sharp at p2; brown at the root, ivory further up */
  const horn = (p0: Vector3, p1: Vector3, p2: Vector3, radius: number, rings = 9, sides = 8) => {
    const pos: number[] = []
    const colors: number[] = []
    const index: number[] = []
    const root = new Color('#4a301c')
    const ivory = new Color('#cbb283')
    const tip = new Color('#ecdcb4')
    const c = new Color()
    // The curve lies in one plane, so the plane's normal is a steady "sideways" for every ring (no twisting)
    const side = p1.clone().sub(p0).cross(p2.clone().sub(p1)).normalize()
    const other = new Vector3()
    for (let i = 0; i <= rings; i++) {
      const t = i / rings
      const at = p0.clone().multiplyScalar((1 - t) ** 2).addScaledVector(p1, 2 * t * (1 - t)).addScaledVector(p2, t * t)
      const dir = p1.clone().sub(p0).multiplyScalar(1 - t).addScaledVector(p2.clone().sub(p1), t).normalize()
      other.crossVectors(dir, side)
      // Growth rings: every other ring is a touch thinner
      const r = radius * (1 - t) ** 0.7 * (i % 2 ? 0.95 : 1.03)
      if (t < 0.35) c.copy(root).lerp(ivory, t / 0.35)
      else c.copy(ivory).lerp(tip, (t - 0.35) / 0.65)
      if (i % 2) c.multiplyScalar(0.86)
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2
        const v = at.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(other, Math.sin(a) * r)
        pos.push(v.x, v.y, v.z)
        colors.push(c.r, c.g, c.b)
      }
    }
    for (let i = 0; i < rings; i++)
      for (let k = 0; k < sides; k++) {
        const a = i * sides + k
        const b = i * sides + ((k + 1) % sides)
        index.push(a, b, a + sides, b, b + sides, a + sides)
      }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
    g.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
    g.setIndex(index)
    g.computeVertexNormals()
    parts.push(g)
  }
  /** A straight round bar between two points */
  const bar = (from: Vector3, to: Vector3, r0: number, r1: number, color: string, sides = 6) => {
    const dir = to.clone().sub(from)
    const g = new CylinderGeometry(r1, r0, dir.length(), sides)
    g.applyQuaternion(new Quaternion().setFromUnitVectors(up, dir.clone().normalize()))
    g.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2)
    add(g, plain(color))
  }
  /** A thick coil of rope around something standing at `at` */
  const coil = (at: Vector3, dir: Vector3, r: number, turns: number, thick = 0.035) => {
    for (let i = 0; i < turns; i++) {
      const g = new TorusGeometry(r, thick, 4, 10)
      g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), dir))
      const p = at.clone().addScaledVector(dir, i * thick * 1.7)
      g.translate(p.x, p.y, p.z)
      add(g, plain(i % 2 ? '#86643c' : '#9a764a'))
    }
  }
  const polar = (a: number, r: number, y: number) => new Vector3(Math.cos(a) * r, y, Math.sin(a) * r)

  // Two huge tusks frame the doorway: they lean out, then curve in over it
  for (const s of [-1, 1]) {
    const foot = new Vector3(1.78, -0.1, s * 0.78)
    const bend = new Vector3(2.55, 1.15, s * 1.35)
    const tip = new Vector3(2.3, 2.35, s * 0.62)
    horn(foot, bend, tip, 0.21, 12, 10)
    const dir = bend.clone().sub(foot).normalize()
    coil(foot.clone().addScaledVector(dir, 0.38), dir, 0.2, 4, 0.04)
    // Tied-back door curtains: a gathered bundle of canvas on each side
    const curtain = new CylinderGeometry(0.13, 0.2, 1.3, 9, 6)
    const p = curtain.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      const pinch = 1 - 0.5 * Math.exp(-(((y + 0.1) / 0.16) ** 2))
      p.setXYZ(i, p.getX(i) * pinch, y, p.getZ(i) * pinch)
    }
    curtain.computeVertexNormals()
    curtain.translate(1.62, 0.65, s * 0.56)
    add(curtain, (v) => new Color('#3a0d0e').lerp(new Color('#7a2620'), Math.min(1, v.y / 1.2)))
    coil(new Vector3(1.62, 0.52, s * 0.56), up, 0.1, 2, 0.03)
  }

  // Skull with little horns above the doorway
  const bone = (v: Vector3) => new Color('#8a7048').lerp(new Color('#dccaa0'), Math.min(1, Math.max(0, (v.y - 1.45) / 0.5)))
  const head = new SphereGeometry(0.22, 12, 9)
  head.scale(0.9, 1, 1)
  head.translate(2.42, 1.72, 0)
  add(head, bone)
  const jaw = new CylinderGeometry(0.14, 0.1, 0.18, 8)
  jaw.translate(2.5, 1.51, 0)
  add(jaw, bone)
  for (const s of [-1, 1]) {
    const eye = new SphereGeometry(0.075, 8, 6)
    eye.scale(0.8, 0.75, 1.1)
    eye.rotateX(s * 0.5)
    eye.translate(2.6, 1.72, s * 0.09)
    add(eye, plain('#160805'))
    horn(new Vector3(2.4, 1.82, s * 0.15), new Vector3(2.42, 1.9, s * 0.5), new Vector3(2.5, 2.22, s * 0.5), 0.07, 6, 6)
  }

  // On top: a thick wooden collar wound with rope, a pole, and a crown of horns curving outwards
  const collar = new CylinderGeometry(0.19, 0.25, 0.22, 10)
  collar.translate(0, TOP_Y - 0.02, 0)
  add(collar, plain('#5a3820'))
  coil(new Vector3(0, TOP_Y - 0.1, 0), up, 0.24, 3, 0.04)
  bar(new Vector3(0, TOP_Y, 0), new Vector3(0.03, TOP_Y + 0.75, 0.02), 0.07, 0.045, '#6b4426', 7)
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * (Math.PI / 2)
    horn(polar(a, 0.12, TOP_Y + 0.02), polar(a, 0.62, TOP_Y + 0.06), polar(a, 0.52, TOP_Y + 0.62), 0.085, 7, 7)
  }

  // Round the eave: a short horn and a rope to a fat peg on the ridges beside and behind the door
  for (let k = 0; k < PANELS; k++) {
    const a = (k + 0.5) * ((Math.PI * 2) / PANELS)
    if (k === 0 || k === PANELS - 1) continue
    const [x, y, z] = roofPoint(a, 0)
    const eave = new Vector3(x, y, z)
    horn(polar(a, 1.96, y - 0.02), polar(a, 2.34, y - 0.02), polar(a, 2.42, y + 0.36), 0.075, 6, 6)
    const peg = polar(a, 2.45, 0.16)
    bar(eave, peg, 0.018, 0.018, '#86643c', 4)
    bar(polar(a, 2.36, -0.1), polar(a, 2.52, 0.3), 0.05, 0.065, '#6b4426')
  }

  // Rounded stones holding the canvas down
  for (let i = 0; i < 9; i++) {
    const a = 0.62 + (i / 8) * (Math.PI * 2 - 1.24) + (rand(i) - 0.5) * 0.2
    const size = 0.15 + rand(i + 20) * 0.11
    const stone = new IcosahedronGeometry(size, 1)
    stone.scale(1.25, 0.75, 1)
    stone.rotateY(rand(i + 40) * 6)
    const at = polar(a, 1.98, size * 0.35)
    stone.translate(at.x, at.y, at.z)
    stone.deleteAttribute('normal')
    stone.deleteAttribute('uv')
    const smooth = mergeVertices(stone)
    smooth.computeVertexNormals()
    add(smooth, (v) => new Color('#4c4350').lerp(new Color('#9a8c94'), Math.min(1, Math.max(0, v.y / 0.25))))
  }
  return mergeGeometries(parts)
}

/** The clan's black mark, `s` = its size (1 = about 270 points tall) */
export function clanMark(g: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  const diamond = (rx: number, ry: number) => {
    g.beginPath()
    g.moveTo(cx, cy - ry * s)
    g.lineTo(cx + rx * s, cy)
    g.lineTo(cx, cy + ry * s)
    g.lineTo(cx - rx * s, cy)
    g.closePath()
  }
  g.strokeStyle = 'rgba(28,6,10,0.88)'
  g.fillStyle = 'rgba(28,6,10,0.88)'
  g.lineWidth = 15 * s
  diamond(50, 78)
  g.stroke()
  diamond(15, 24)
  g.fill()
  for (const [dx, dy] of [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ]) {
    const bx = cx + dx * 66 * s
    const by = cy + dy * 96 * s
    g.beginPath()
    g.moveTo(bx - dy * 13 * s, by - dx * 13 * s)
    g.lineTo(bx + dy * 13 * s, by + dx * 13 * s)
    g.lineTo(bx + dx * 30 * s, by + dy * 40 * s)
    g.closePath()
    g.fill()
  }
}

/** The canvas "painted by hand": warm reds with long soft strokes, light ridges, big stitches, patches and a trimmed hem */
function canvasTexture() {
  const W = 2048
  const H = 1024
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')!
  const yOf = (v: number) => (1 - v) * H
  const roofBottom = yOf(V_HEM)
  const wallTop = yOf(V_WALL)
  const pw = W / PANELS
  g.lineCap = 'round'
  g.lineJoin = 'round'

  // Roof: dark wine at the top, glowing red at the eave
  const roof = g.createLinearGradient(0, 0, 0, roofBottom)
  roof.addColorStop(0, '#2a0b10')
  roof.addColorStop(0.35, '#54161a')
  roof.addColorStop(0.8, '#7c2620')
  roof.addColorStop(1, '#8c3224')
  g.fillStyle = roof
  g.fillRect(0, 0, W, roofBottom)
  // Walls: tanned hide, lighter at the top, muddy at the ground
  const wall = g.createLinearGradient(0, wallTop, 0, H)
  wall.addColorStop(0, '#3a1a12')
  wall.addColorStop(0.3, '#7c4a2c')
  wall.addColorStop(0.7, '#64381f')
  wall.addColorStop(1, '#24130d')
  g.fillStyle = wall
  g.fillRect(0, wallTop, W, H - wallTop)

  // Brush strokes: long, soft, along the canvas
  const strokes = (y0: number, y1: number, count: number, light: string, dark: string, seed: number) => {
    for (let i = 0; i < count; i++) {
      const x = rand(seed + i) * W
      const y = y0 + rand(seed + i + 0.31) * (y1 - y0)
      const len = 40 + rand(seed + i + 0.57) * 150
      g.strokeStyle = rand(seed + i + 0.73) > 0.5 ? light : dark
      g.lineWidth = 5 + rand(seed + i + 0.91) * 15
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x + (rand(seed + i + 0.13) - 0.5) * 34, y + len / 2, x + (rand(seed + i + 0.17) - 0.5) * 24, y + len)
      g.stroke()
    }
  }
  g.save()
  g.beginPath()
  g.rect(0, 0, W, roofBottom)
  g.clip()
  strokes(-60, roofBottom, 420, 'rgba(255,130,70,0.1)', 'rgba(60,4,18,0.13)', 100)
  // Every panel: shadow in the sag, light along the ridges (the ridges are at the panels' edges)
  for (let p = -1; p <= PANELS; p++) {
    // u = 0.5 (the door) is the middle of a panel, so the panels start at whole multiples of pw
    const x = p * pw
    const shade = g.createLinearGradient(x, 0, x + pw, 0)
    shade.addColorStop(0, 'rgba(255,170,110,0.24)')
    shade.addColorStop(0.1, 'rgba(255,140,80,0.06)')
    shade.addColorStop(0.5, 'rgba(50,0,14,0.3)')
    shade.addColorStop(0.9, 'rgba(255,140,80,0.06)')
    shade.addColorStop(1, 'rgba(255,170,110,0.24)')
    g.fillStyle = shade
    g.fillRect(x, 0, pw, roofBottom)
    // The seam on the ridge with fat cross stitches
    g.strokeStyle = 'rgba(40,6,10,0.8)'
    g.lineWidth = 7
    g.beginPath()
    g.moveTo(x, 0)
    g.lineTo(x, roofBottom)
    g.stroke()
    for (let y = 60; y < roofBottom - 50; y += 44) {
      g.strokeStyle = 'rgba(40,6,10,0.7)'
      g.lineWidth = 11
      g.beginPath()
      g.moveTo(x - 17, y + 8)
      g.lineTo(x + 17, y - 4)
      g.stroke()
      g.strokeStyle = '#a98658'
      g.lineWidth = 6
      g.beginPath()
      g.moveTo(x - 16, y + 5)
      g.lineTo(x + 16, y - 7)
      g.stroke()
    }
  }
  g.restore()

  // Weather: big dark stains running down from the top, dust along the eave
  for (let i = 0; i < 26; i++) {
    const x = rand(700 + i) * W
    const y = rand(730 + i) * roofBottom
    const r = 50 + rand(760 + i) * 110
    const stain = g.createRadialGradient(x, y, 0, x, y, r)
    stain.addColorStop(0, i % 3 ? 'rgba(22,6,10,0.34)' : 'rgba(170,110,70,0.2)')
    stain.addColorStop(1, 'rgba(22,6,10,0)')
    g.fillStyle = stain
    g.fillRect(x - r, Math.max(0, y - r), r * 2, Math.min(r * 2, roofBottom - y + r))
  }

  // Sewn-on leather patches: uneven rounded shapes with a light upper edge and stitches around
  const patch = (cx: number, cy: number, size: number, color: string, seed: number) => {
    const pts = Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2
      const r = size * (0.8 + rand(seed + i) * 0.4)
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85]
    })
    const outline = (k: number) => {
      g.beginPath()
      for (let i = 0; i <= 7; i++) {
        const [ax, ay] = pts[i % 7]
        const [bx, by] = pts[(i + 1) % 7]
        const mx = cx + ((ax + bx) / 2 - cx) * k
        const my = cy + ((ay + by) / 2 - cy) * k
        if (i === 0) g.moveTo(mx, my)
        else g.quadraticCurveTo(cx + (ax - cx) * k, cy + (ay - cy) * k, mx, my)
      }
      g.closePath()
    }
    outline(1.08)
    g.fillStyle = 'rgba(30,6,8,0.6)'
    g.fill()
    outline(1)
    const fill = g.createLinearGradient(0, cy - size, 0, cy + size)
    fill.addColorStop(0, '#a06a3e')
    fill.addColorStop(0.25, color)
    fill.addColorStop(1, '#4c2618')
    g.fillStyle = fill
    g.fill()
    outline(0.84)
    g.setLineDash([12, 13])
    g.strokeStyle = '#b89564'
    g.lineWidth = 5
    g.stroke()
    g.setLineDash([])
  }
  patch(pw * 0.55, roofBottom - 150, 58, '#6e4226', 1)
  patch(pw * 2.4, roofBottom - 250, 46, '#5a3420', 9)
  patch(pw * 5.62, roofBottom - 130, 52, '#6e4226', 17)
  patch(pw * 7.4, roofBottom - 210, 56, '#5a3420', 25)

  // The clan's black mark on the panels beside the doorway and at the back: a diamond with an eye and spikes
  for (const p of [1, 3, 5, 8]) clanMark(g, (p + 0.5) * pw, roofBottom - (p === 5 ? 290 : 190), p === 5 ? 0.6 : 1)

  // The hem: dark red tongues with a golden band where it is sewn to the roof
  const hem = g.createLinearGradient(0, roofBottom, 0, wallTop)
  hem.addColorStop(0, '#5a1618')
  hem.addColorStop(1, '#380c12')
  g.fillStyle = hem
  g.fillRect(0, roofBottom, W, wallTop - roofBottom)
  g.fillStyle = '#8e6330'
  g.fillRect(0, wallTop - 20, W, 20)
  g.fillStyle = 'rgba(30,6,8,0.65)'
  g.fillRect(0, roofBottom - 30, W, 34)
  g.fillStyle = '#8e6330'
  g.fillRect(0, roofBottom - 26, W, 20)
  g.fillStyle = '#c79a5a'
  g.fillRect(0, roofBottom - 26, W, 6)
  for (let x = 20; x < W; x += 38) {
    g.fillStyle = '#6a3a14'
    g.beginPath()
    g.arc(x, roofBottom - 15, 6, 0, Math.PI * 2)
    g.fill()
  }

  // Walls: folds, strokes and one row of thick stitches
  g.save()
  g.beginPath()
  g.rect(0, wallTop, W, H - wallTop)
  g.clip()
  strokes(wallTop, H, 160, 'rgba(255,190,120,0.12)', 'rgba(40,14,8,0.16)', 900)
  for (let i = 0; i < 18; i++) {
    const x = (i / 18) * W
    const fold = g.createLinearGradient(x, 0, x + W / 18, 0)
    fold.addColorStop(0, 'rgba(30,8,4,0.42)')
    fold.addColorStop(0.5, 'rgba(255,190,120,0.16)')
    fold.addColorStop(1, 'rgba(30,8,4,0.42)')
    g.fillStyle = fold
    g.fillRect(x, wallTop, W / 18 + 1, H - wallTop)
  }
  g.restore()
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

export type TentSpot = { x: number; z: number; s: number; turn: number }

/** All tents of the camp at once: three draws (canvas, its lit inside, everything solid) */
export function OrcTents({ spots, ground }: { spots: TentSpot[]; ground: number }) {
  const outside = useRef<InstancedMesh>(null)
  const inside = useRef<InstancedMesh>(null)
  const solids = useRef<InstancedMesh>(null)
  const cloth = useMemo(canvasGeometry, [])
  const lining = useMemo(() => insideGeometry(cloth), [cloth])
  const props = useMemo(solidsGeometry, [])
  const paint = useMemo(canvasTexture, [])
  useLayoutEffect(() => {
    const o = new Object3D()
    const tint = new Color()
    const tints = ['#ffffff', '#ffe4d0', '#f0d8d8', '#ffeedd']
    spots.forEach((s, i) => {
      o.position.set(s.x, ground, s.z)
      // The doorway (+X) towards the board, give or take a little
      o.rotation.set(0, -Math.atan2(-s.z, -s.x) + s.turn, 0)
      o.scale.setScalar(s.s)
      o.updateMatrix()
      for (const m of [outside, inside, solids]) m.current?.setMatrixAt(i, o.matrix)
      outside.current?.setColorAt(i, tint.set(tints[i % tints.length]))
    })
    for (const m of [outside, inside, solids]) {
      if (!m.current) continue
      m.current.instanceMatrix.needsUpdate = true
      m.current.computeBoundingSphere()
    }
    if (outside.current?.instanceColor) outside.current.instanceColor.needsUpdate = true
  }, [spots, ground])
  return (
    <>
      <instancedMesh ref={outside} args={[cloth, undefined, spots.length]} castShadow receiveShadow raycast={() => null}>
        {/* A little of its own light keeps the painted colours readable on the side away from the sunset */}
        <meshStandardMaterial map={paint} emissiveMap={paint} emissive="#ffffff" emissiveIntensity={0.05} roughness={0.95} envMapIntensity={0.35} side={FrontSide} />
      </instancedMesh>
      <instancedMesh ref={inside} args={[lining, undefined, spots.length]} raycast={() => null}>
        <meshBasicMaterial vertexColors side={BackSide} />
      </instancedMesh>
      <instancedMesh ref={solids} args={[props, undefined, spots.length]} castShadow receiveShadow raycast={() => null}>
        <meshStandardMaterial vertexColors roughness={0.75} envMapIntensity={0.4} />
      </instancedMesh>
    </>
  )
}
