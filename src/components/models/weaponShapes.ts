import { BufferAttribute, Color, CylinderGeometry, ExtrudeGeometry, OctahedronGeometry, Shape, SphereGeometry, TorusGeometry, type BufferGeometry, type Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { WeaponKind } from '../../game/weapons'
import { rand, Sculpt, v3, type Paint, type V3 } from '../arena/sculpt'

/**
 * Every figure's weapon, sculpted in code with the same tools as the arenas, so they all share one look.
 * Sizes are fractions of the bearer's height. The grip is at the origin, the head points up (+Y) and the
 * cutting edge or striking face looks along +Z. Fists: +Y runs along the fingers, +Z is the back of the hand.
 * Shields face +Z.
 */
export type WeaponShape = { geometry: BufferGeometry; /** From where to where along Y the weapon leaves a trail in the air */ trail: [number, number] }

const STEEL: [string, string] = ['#66727e', '#e2eaf0']
const GOLD: [string, string] = ['#8a5a1e', '#f0bc54']
const LEATHER = '#6a3a22'
const IRON: [string, string] = ['#4a4042', '#b0a096']
const BONE: [string, string, string] = ['#8a7450', '#d8c89c', '#f6ecc8']
const BRONZE: [string, string] = ['#3e4a40', '#a0a47c']
const SILVER: [string, string] = ['#70709a', '#f0f2ff']
const THORN: [string, string, string] = ['#4a4470', '#a8a8cc', '#f0f2ff']

type Point = [z: number, y: number]

/** A flat blade cut from an outline of [z, y] points: dark at the back, bright along the edge */
function blade(s: Sculpt, points: Point[], colors: [string, string], thick = 0.022, x = 0) {
  const o = new Shape()
  points.forEach(([z, y], i) => (i ? o.lineTo(z, y) : o.moveTo(z, y)))
  const g = new ExtrudeGeometry(o, { depth: thick * 0.4, bevelEnabled: true, bevelSize: thick * 0.55, bevelThickness: thick * 0.3, bevelSegments: 1, curveSegments: 1 })
  g.translate(0, 0, -thick * 0.2)
  const [a, b] = colors.map((c) => new Color(c))
  const [low, high] = [Math.min(...points.map((p) => p[0])), Math.max(...points.map((p) => p[0]))]
  // The bevel catches the light: the edge looks ground sharp
  const paint: Paint = (p: Vector3, n: Vector3) => a.clone().lerp(b, Math.min(1, 0.25 + 0.6 * ((p.x - low) / (high - low || 1)) + (Math.abs(n.z) < 0.9 ? 0.35 : 0)))
  s.add(g, paint, 'metal', [x, 0, 0], [0, -Math.PI / 2, 0])
}

function haft(s: Sculpt, from: number, to: number, r: number, color = '#7a4c2c') {
  s.log(v3(0, from, 0), v3(0, to, 0), r, { color, sides: 7 })
}
/** Leather wound around the grip */
const wrap = (s: Sculpt, y: number, r: number, turns = 4, colors: [string, string] = ['#5a2e1a', '#7a4428']) => s.coil(v3(0, y, 0), v3(0, 1, 0), r, turns, 0.011, colors, 7)
const gem = (g: Sculpt, at: V3, r: number, colors: [string, string]) => g.add(new OctahedronGeometry(r, 0).scale(0.8, 1.4, 0.8), colors, 'plain', at)
const band = (s: Sculpt, y: number, r: number, h: number, colors: Paint) => s.add(new CylinderGeometry(r, r, h, 8), colors, 'metal', [0, y, 0])
/** The same thing on both sides of the YZ plane's axis */
const both = (make: (e: -1 | 1) => void) => ([-1, 1] as const).forEach(make)

type Maker = (s: Sculpt, glow: Sculpt) => [number, number]

const MAKERS: Record<WeaponKind, Maker> = {
  // ——— Dwarves: steel and gold ———
  axe(s) {
    haft(s, -0.16, 0.42, 0.024)
    wrap(s, -0.06, 0.028)
    blade(s, [[0.01, 0.24], [0.1, 0.2], [0.2, 0.1], [0.245, 0.2], [0.25, 0.34], [0.21, 0.45], [0.1, 0.38], [0.01, 0.38]], STEEL, 0.034)
    s.block([0.07, 0.17, 0.09], [0, 0.31, 0], GOLD, { grain: 'metal', bevel: 0.016, crooked: 0 })
    s.horn(v3(0, 0.31, -0.03), v3(0, 0.32, -0.1), v3(0, 0.28, -0.15), 0.03, { rings: 4, sides: 5, colors: ['#66727e', '#a8b4be', '#e2eaf0'], ridges: false })
    band(s, -0.15, 0.034, 0.04, GOLD)
    return [0.12, 0.44]
  },
  shield(s) {
    s.add(new CylinderGeometry(0.25, 0.25, 0.035, 14), ['#7a2a1c', '#a8402a'], 'wood', [0, 0, 0], [Math.PI / 2, 0, 0])
    s.add(new TorusGeometry(0.245, 0.026, 6, 16), STEEL, 'metal', [0, 0, 0.01])
    both((e) => {
      s.block([0.44, 0.05, 0.03], [0, 0, 0.02], GOLD, { grain: 'metal', turn: [0, 0, (e * Math.PI) / 4], bevel: 0.01, crooked: 0 })
    })
    s.add(new SphereGeometry(0.075, 9, 7), GOLD, 'metal', [0, 0, 0.03])
    for (let i = 0; i < 8; i++) s.add(new SphereGeometry(0.018, 5, 4), '#ffe09a', 'plain', [Math.cos(i * 0.785 + 0.39) * 0.2, Math.sin(i * 0.785 + 0.39) * 0.2, 0.025])
    return [0, 0]
  },
  greatsword(s, glow) {
    blade(s, [[-0.055, 0.12], [0.055, 0.12], [0.07, 0.3], [0.06, 0.72], [0, 0.86], [-0.06, 0.72], [-0.07, 0.3]], STEEL, 0.036)
    both((e) => {
      s.block([0.012, 0.5, 0.022], [e * 0.018, 0.4, 0], GOLD, { grain: 'metal', bevel: 0.005, crooked: 0 })
      s.horn(v3(0, 0.1, e * 0.02), v3(0, 0.08, e * 0.17), v3(0, 0.16, e * 0.2), 0.036, { rings: 5, sides: 6, colors: ['#8a5a1e', '#d89c3c', '#ffd884'], ridges: false })
    })
    s.block([0.07, 0.08, 0.1], [0, 0.1, 0], GOLD, { grain: 'metal', bevel: 0.018, crooked: 0 })
    haft(s, -0.18, 0.08, 0.024, LEATHER)
    wrap(s, -0.14, 0.027, 8)
    s.add(new SphereGeometry(0.042, 8, 6), GOLD, 'metal', [0, -0.2, 0])
    both((e) => gem(glow, [e * 0.036, 0.1, 0], 0.02, ['#c23a10', '#ffb050']))
    return [0.2, 0.86]
  },
  hammer(s, glow) {
    haft(s, -0.26, 0.5, 0.027)
    wrap(s, -0.06, 0.031, 6)
    s.block([0.15, 0.15, 0.32], [0, 0.48, 0], STEEL, { grain: 'metal', bevel: 0.028, crooked: 0.004 })
    both((e) => s.block([0.18, 0.18, 0.06], [0, 0.48, e * 0.15], GOLD, { grain: 'metal', bevel: 0.022, crooked: 0.003 }))
    s.block([0.06, 0.07, 0.06], [0, 0.59, 0], GOLD, { grain: 'metal', bevel: 0.015, crooked: 0 })
    both((e) => glow.block([0.012, 0.075, 0.075], [e * 0.077, 0.48, 0], ['#ff7a1c', '#ffd070'], { grain: 'plain', turn: [Math.PI / 4, 0, 0], wear: 1, bevel: 0.004, crooked: 0 }))
    band(s, -0.25, 0.04, 0.05, GOLD)
    return [0.32, 0.56]
  },
  runestaff(s, glow) {
    haft(s, -0.42, 0.55, 0.024, '#5e3a24')
    for (const y of [-0.4, 0.12, 0.42]) band(s, y, 0.034, 0.04, GOLD)
    // An angular golden ring around a rune stone
    s.add(new TorusGeometry(0.115, 0.022, 5, 8), GOLD, 'metal', [0, 0.68, 0], [0, 0, Math.PI / 8])
    s.block([0.07, 0.07, 0.07], [0, 0.56, 0], STEEL, { grain: 'metal', bevel: 0.015, crooked: 0 })
    glow.add(new OctahedronGeometry(0.066, 0).scale(1, 1.3, 1), ['#1c6cd0', '#a8e4ff'], 'plain', [0, 0.68, 0])
    return [0.5, 0.8]
  },
  runefist(s, glow) {
    s.block([0.2, 0.2, 0.17], [0, 0.03, 0], ['#6c6056', '#b0a08e'], { bevel: 0.035, crooked: 0.008 })
    s.block([0.215, 0.05, 0.185], [0, -0.05, 0], GOLD, { grain: 'metal', bevel: 0.015, crooked: 0 })
    for (let i = -1; i <= 1; i++) s.block([0.058, 0.07, 0.15], [i * 0.066, 0.13, 0.005], STEEL, { grain: 'metal', bevel: 0.016, crooked: 0.004 })
    glow.block([0.09, 0.09, 0.02], [0, 0.03, 0.085], ['#ff6a14', '#ffd070'], { grain: 'plain', turn: [0, 0, Math.PI / 4], wear: 1, bevel: 0.006, crooked: 0 })
    return [0, 0]
  },
  lance(s) {
    haft(s, -0.34, 0.62, 0.02)
    s.add(new CylinderGeometry(0.022, 0.085, 0.13, 8), STEEL, 'metal', [0, 0.1, 0])
    s.add(new CylinderGeometry(0.03, 0.034, 0.05, 8), GOLD, 'metal', [0, 0.6, 0])
    blade(s, [[0, 0.6], [0.05, 0.66], [0, 0.86], [-0.05, 0.66]], STEEL, 0.03)
    // A little red pennant
    s.block([0.012, 0.09, 0.15], [0, 0.52, -0.09], ['#7a1c14', '#c8402c'], { grain: 'plain', bevel: 0.004, crooked: 0.012, turn: [0.1, 0, 0] })
    return [0.5, 0.86]
  },
  // ——— Orcs: rough iron, bone, leather ———
  cleaver(s) {
    haft(s, -0.18, 0.3, 0.028, '#5e3a24')
    wrap(s, -0.1, 0.033, 6)
    blade(s, [[-0.03, 0.16], [0.06, 0.13], [0.19, 0.2], [0.22, 0.36], [0.17, 0.4], [0.2, 0.47], [0.08, 0.56], [-0.03, 0.48]], IRON, 0.036)
    s.horn(v3(0, 0.44, -0.02), v3(0, 0.46, -0.11), v3(0, 0.55, -0.13), 0.028, { rings: 5, sides: 5, colors: BONE })
    for (const y of [0.22, 0.36]) both((e) => s.add(new SphereGeometry(0.018, 5, 4), '#d8c8b8', 'plain', [e * 0.02, y, 0.02]))
    s.skull([0, -0.2, 0], 0.08)
    return [0.16, 0.56]
  },
  scimitar(s) {
    haft(s, -0.09, 0.08, 0.023, LEATHER)
    wrap(s, -0.07, 0.026, 6)
    s.block([0.05, 0.035, 0.15], [0, 0.09, 0.01], IRON, { grain: 'metal', bevel: 0.012, crooked: 0.004 })
    blade(s, [[-0.025, 0.1], [0.03, 0.1], [0.06, 0.26], [0.14, 0.42], [0.12, 0.6], [0.02, 0.68], [0.045, 0.56], [0.01, 0.42], [-0.035, 0.26]], IRON, 0.026)
    s.horn(v3(0, -0.08, 0), v3(0, -0.15, 0), v3(0, -0.17, 0.05), 0.026, { rings: 4, sides: 5, colors: BONE })
    return [0.14, 0.66]
  },
  maul(s) {
    haft(s, -0.32, 0.5, 0.032, '#5e3a24')
    wrap(s, -0.06, 0.037, 6)
    s.block([0.22, 0.2, 0.36], [0, 0.5, 0], ['#4a3e40', '#988a84'], { bevel: 0.04, crooked: 0.014 })
    both((e) => {
      s.block([0.24, 0.06, 0.05], [0, 0.5, e * 0.1], IRON, { grain: 'metal', bevel: 0.012, crooked: 0.003, turn: [Math.PI / 2, 0, 0] })
      for (const [x, y] of [[-0.06, -0.05], [0.06, -0.05], [0, 0.055]]) s.horn(v3(x, 0.5 + y, e * 0.17), v3(x, 0.5 + y, e * 0.21), v3(x, 0.5 + y, e * 0.265), 0.03, { rings: 3, sides: 5, colors: BONE, ridges: false })
    })
    s.coil(v3(0, 0.34, 0), v3(0, 1, 0), 0.04, 3, 0.014)
    return [0.36, 0.62]
  },
  bonestaff(s, glow) {
    s.branch([v3(0, -0.42, 0), v3(0.012, -0.1, 0), v3(-0.012, 0.2, 0.01), v3(0, 0.52, 0)], 0.022, 0.028, ['#5e3a24', '#8a5a38'])
    wrap(s, -0.03, 0.03, 4)
    s.skull([0, 0.6, 0.02], 0.2, { horns: 0.95 })
    glow.add(new SphereGeometry(0.022, 6, 5), '#ff9a30', 'plain', [-0.032, 0.61, 0.094])
    glow.add(new SphereGeometry(0.022, 6, 5), '#ff9a30', 'plain', [0.032, 0.61, 0.094])
    both((e) => {
      s.bar(v3(e * 0.03, 0.47, 0), v3(e * 0.07, 0.36, 0.01), 0.005, 0.005, '#c8a878', 4, 'plain')
      s.block([0.035, 0.12, 0.01], [e * 0.075, 0.31, 0.01], e > 0 ? ['#e8dcc0', '#a8281c'] : ['#d87a2a', '#6a1c14'], { grain: 'plain', bevel: 0.004, turn: [0, 0, e * 0.2] })
    })
    return [0.5, 0.75]
  },
  spikefist(s) {
    s.block([0.17, 0.16, 0.14], [0, 0.02, 0], IRON, { grain: 'metal', bevel: 0.03, crooked: 0.008 })
    s.block([0.185, 0.05, 0.155], [0, -0.06, 0], LEATHER, { grain: 'plain', bevel: 0.015 })
    for (let i = -1; i <= 1; i++) {
      s.horn(v3(i * 0.055, 0.08, 0.01), v3(i * 0.06, 0.13, 0.015), v3(i * 0.07, 0.19, 0.02), 0.03, { rings: 4, sides: 5, colors: BONE, ridges: false })
      s.horn(v3(i * 0.055, 0.02, 0.06), v3(i * 0.06, 0.03, 0.1), v3(i * 0.065, 0.06, 0.14), 0.024, { rings: 3, sides: 5, colors: BONE, ridges: false })
    }
    return [0, 0]
  },
  boarspear(s) {
    haft(s, -0.36, 0.6, 0.022, '#6a4026')
    s.coil(v3(0, 0.52, 0), v3(0, 1, 0), 0.027, 4, 0.012)
    blade(s, [[-0.02, 0.6], [0.02, 0.6], [0.075, 0.68], [0.045, 0.72], [0, 0.88], [-0.045, 0.72], [-0.075, 0.68]], IRON, 0.032)
    both((e) => s.horn(v3(0, 0.57, e * 0.015), v3(0, 0.56, e * 0.1), v3(0, 0.65, e * 0.13), 0.022, { rings: 5, sides: 5, colors: BONE }))
    both((e) => s.block([0.03, 0.11, 0.01], [e * 0.03, 0.44, 0], e > 0 ? '#a8281c' : '#d87a2a', { grain: 'plain', bevel: 0.004, turn: [0, 0, e * 0.25] }))
    return [0.5, 0.88]
  },
  // ——— Undead: green bronze, bone, ghost light ———
  boneclaw(s, glow) {
    for (let i = -1; i <= 1; i++) s.horn(v3(i * 0.05, 0, 0), v3(i * 0.07, 0.16, 0.05), v3(i * 0.075, 0.33, -0.03), 0.036, { rings: 6, sides: 5, colors: ['#4a5a3c', '#a8a880', '#eef0d0'], ridges: false })
    s.block([0.17, 0.06, 0.08], [0, -0.01, 0], BRONZE, { grain: 'metal', bevel: 0.016 })
    gem(glow, [0, 0, 0.045], 0.02, ['#1f9a50', '#a8ffc8'])
    return [0.08, 0.3]
  },
  sickle(s, glow) {
    haft(s, -0.1, 0.12, 0.022, '#3a3040')
    wrap(s, -0.07, 0.025, 5, ['#2e2638', '#544664'])
    blade(s, [[-0.02, 0.12], [0.03, 0.1], [0.05, 0.24], [0.14, 0.33], [0.29, 0.3], [0.2, 0.42], [0.06, 0.43], [-0.02, 0.32]], ['#46564c', '#ccdcc0'], 0.024)
    s.skull([0, 0.1, 0.025], 0.07, { colors: ['#7a7a60', '#dcdcc0'] })
    gem(glow, [0, -0.13, 0], 0.022, ['#1f9a50', '#a8ffc8'])
    return [0.14, 0.4]
  },
  skullmace(s, glow) {
    haft(s, -0.28, 0.46, 0.027, '#3e363c')
    wrap(s, -0.05, 0.031, 6, ['#2e2638', '#544664'])
    s.add(new SphereGeometry(0.115, 10, 8), BRONZE, 'metal', [0, 0.52, 0])
    s.skull([0, 0.53, 0.05], 0.23, { colors: ['#7a7a60', '#e4e4cc'] })
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.2 + (i / 6) * 1.6)
      s.horn(v3(Math.sin(a) * 0.09, 0.52, Math.cos(a) * 0.09), v3(Math.sin(a) * 0.15, 0.54, Math.cos(a) * 0.15), v3(Math.sin(a) * 0.2, 0.58, Math.cos(a) * 0.2), 0.03, { rings: 3, sides: 5, colors: ['#3e4a40', '#808a6c', '#d0d4b0'], ridges: false })
    }
    s.horn(v3(0, 0.6, 0), v3(0, 0.68, 0), v3(0, 0.76, 0), 0.04, { rings: 3, sides: 5, colors: ['#3e4a40', '#808a6c', '#d0d4b0'], ridges: false })
    both((e) => glow.add(new SphereGeometry(0.026, 6, 5), '#7dffb0', 'plain', [e * 0.037, 0.54, 0.135]))
    return [0.36, 0.72]
  },
  soulstaff(s, glow) {
    s.branch([v3(0, -0.42, 0), v3(-0.012, -0.05, 0), v3(0.01, 0.3, 0), v3(0, 0.6, -0.02), v3(0, 0.74, 0.05), v3(0, 0.72, 0.15)], 0.024, 0.013, ['#3a323a', '#8a7c7a'])
    wrap(s, -0.03, 0.03, 4, ['#2e2638', '#544664'])
    s.bar(v3(0, 0.72, 0.15), v3(0, 0.64, 0.15), 0.006, 0.006, '#808a6c', 4, 'metal')
    // The lantern of souls
    s.add(new CylinderGeometry(0.015, 0.07, 0.05, 6), BRONZE, 'metal', [0, 0.62, 0.15])
    s.add(new CylinderGeometry(0.06, 0.04, 0.03, 6), BRONZE, 'metal', [0, 0.46, 0.15])
    for (let i = 0; i < 6; i++) s.bar(v3(Math.cos(i * 1.047) * 0.056, 0.47, 0.15 + Math.sin(i * 1.047) * 0.056), v3(Math.cos(i * 1.047) * 0.056, 0.6, 0.15 + Math.sin(i * 1.047) * 0.056), 0.007, 0.007, '#808a6c', 4, 'metal')
    glow.add(new SphereGeometry(0.043, 8, 7).scale(1, 1.3, 1), ['#1fae66', '#d0ffe4'], 'plain', [0, 0.535, 0.15])
    return [0.4, 0.75]
  },
  gravefist(s, glow) {
    // A broken gravestone strapped to the fist
    s.block([0.21, 0.27, 0.1], [0, 0.06, 0.04], ['#4a5854', '#a0aca2'], { bevel: 0.03, crooked: 0.014 })
    s.block([0.23, 0.05, 0.14], [0, 0, 0.02], BRONZE, { grain: 'metal', bevel: 0.012 })
    s.stone(0.05, [0.08, 0.16, 0.05], ['#2e4a2a', '#6f9a4e'])
    glow.block([0.025, 0.12, 0.015], [0, 0.1, 0.093], '#5fe89a', { grain: 'plain', wear: 1, bevel: 0.004, crooked: 0 })
    glow.block([0.075, 0.025, 0.015], [0, 0.115, 0.093], '#5fe89a', { grain: 'plain', wear: 1, bevel: 0.004, crooked: 0 })
    return [0, 0]
  },
  scythe(s, glow) {
    s.branch([v3(0, -0.4, 0), v3(0, -0.05, 0.02), v3(0, 0.3, -0.01), v3(0, 0.62, 0)], 0.022, 0.024, ['#3a323a', '#7a6c6a'])
    blade(s, [[-0.03, 0.56], [0.05, 0.56], [0.2, 0.55], [0.38, 0.4], [0.3, 0.58], [0.14, 0.68], [-0.03, 0.67]], ['#46564c', '#d4e4c8'], 0.028)
    s.skull([0, 0.62, 0.02], 0.1, { colors: ['#7a7a60', '#dcdcc0'] })
    gem(glow, [0, 0.72, 0], 0.026, ['#1f9a50', '#a8ffc8'])
    return [0.4, 0.68]
  },
  // ——— Dark elves: silver, violet crystal ———
  bow(s, glow) {
    haft(s, -0.06, 0.06, 0.02, '#4a2a6a')
    both((e) => {
      s.branch([v3(0, e * 0.05, 0), v3(0, e * 0.16, 0.05), v3(0, e * 0.28, 0.03), v3(0, e * 0.38, -0.06), v3(0, e * 0.42, -0.05)], 0.022, 0.008, SILVER, 6, 'metal')
      s.horn(v3(0, e * 0.12, 0.05), v3(0, e * 0.16, 0.11), v3(0, e * 0.22, 0.12), 0.014, { rings: 4, sides: 5, colors: THORN, ridges: false })
      s.bar(v3(0, e * 0.4, -0.055), v3(0, 0, -0.06), 0.003, 0.003, '#e8e0ff', 3, 'plain')
    })
    gem(glow, [0, 0, 0.025], 0.02, ['#6a24c8', '#ecc8ff'])
    return [0, 0]
  },
  glaive(s, glow) {
    haft(s, -0.38, 0.56, 0.018, '#3a2a5a')
    blade(s, [[-0.02, 0.54], [0.03, 0.54], [0.08, 0.66], [0.06, 0.8], [-0.02, 0.94], [0, 0.78], [-0.03, 0.66]], SILVER, 0.024)
    both((e) => s.horn(v3(0, 0.55, 0), v3(0, 0.56, e * 0.08), v3(0, 0.64, e * 0.1), 0.017, { rings: 4, sides: 5, colors: THORN, ridges: false }))
    gem(glow, [0, 0.54, 0], 0.03, ['#6a24c8', '#ecc8ff'])
    return [0.52, 0.92]
  },
  crystalstaff(s, glow) {
    haft(s, -0.42, 0.5, 0.019, '#3a2a5a')
    for (const y of [-0.4, 0.1, 0.46]) band(s, y, 0.027, 0.03, SILVER)
    for (let i = 0; i < 4; i++) {
      const [c, n] = [Math.cos(i * 1.571 + 0.785), Math.sin(i * 1.571 + 0.785)]
      s.horn(v3(c * 0.02, 0.48, n * 0.02), v3(c * 0.13, 0.56, n * 0.13), v3(c * 0.05, 0.74, n * 0.05), 0.02, { rings: 5, sides: 5, colors: THORN, ridges: false })
    }
    glow.crystal(v3(0, 0.53, 0), v3(0, 1, 0), 0.24, 0.045, ['#6a24c8', '#ecc8ff'])
    return [0.5, 0.78]
  },
  sabre(s, glow) {
    haft(s, -0.08, 0.07, 0.018, '#4a2a6a')
    blade(s, [[-0.02, 0.08], [0.02, 0.08], [0.045, 0.3], [0.03, 0.52], [-0.05, 0.72], [-0.02, 0.5], [-0.01, 0.3]], SILVER, 0.02)
    s.horn(v3(0, 0.08, 0), v3(0, 0.05, 0.09), v3(0, -0.05, 0.08), 0.017, { rings: 5, sides: 5, colors: THORN, ridges: false })
    s.horn(v3(0, 0.08, 0), v3(0, 0.08, -0.06), v3(0, 0.14, -0.08), 0.015, { rings: 4, sides: 5, colors: THORN, ridges: false })
    gem(glow, [0, -0.1, 0], 0.02, ['#6a24c8', '#ecc8ff'])
    return [0.12, 0.72]
  },
  dagger(s, glow) {
    haft(s, -0.07, 0.05, 0.017, '#4a2a6a')
    blade(s, [[-0.02, 0.06], [0.02, 0.06], [0.035, 0.18], [0, 0.36], [-0.02, 0.2]], SILVER, 0.018)
    both((e) => s.horn(v3(0, 0.06, 0), v3(0, 0.05, e * 0.06), v3(0, 0.1, e * 0.075), 0.014, { rings: 3, sides: 5, colors: THORN, ridges: false }))
    gem(glow, [0, -0.085, 0], 0.016, ['#6a24c8', '#ecc8ff'])
    return [0.06, 0.36]
  },
  moonsword(s, glow) {
    blade(s, [[-0.04, 0.12], [0.04, 0.12], [0.05, 0.3], [0.085, 0.36], [0.05, 0.42], [0.045, 0.74], [0, 0.92], [-0.045, 0.74], [-0.05, 0.42], [-0.085, 0.36], [-0.05, 0.3]], SILVER, 0.03)
    both((e) => {
      // A crescent for a guard
      s.horn(v3(0, 0.08, 0), v3(0, 0.05, e * 0.16), v3(0, 0.2, e * 0.17), 0.03, { rings: 6, sides: 6, colors: THORN, ridges: false })
      glow.block([0.006, 0.42, 0.012], [e * 0.016, 0.5, 0], ['#7a30e0', '#d8a8ff'], { grain: 'plain', wear: 1, bevel: 0.002, crooked: 0 })
      gem(glow, [e * 0.024, 0.1, 0], 0.022, ['#6a24c8', '#ecc8ff'])
    })
    haft(s, -0.18, 0.08, 0.02, '#4a2a6a')
    wrap(s, -0.14, 0.023, 7, ['#2e1c4a', '#5a3c8a'])
    s.horn(v3(0, -0.17, 0), v3(0, -0.22, 0), v3(0, -0.27, 0), 0.026, { rings: 3, sides: 6, colors: THORN, ridges: false })
    return [0.2, 0.92]
  },
  crystalfist(s, glow) {
    s.block([0.15, 0.15, 0.12], [0, 0.02, 0], ['#2a2044', '#6a5a94'], { bevel: 0.028, crooked: 0.006 })
    s.block([0.165, 0.035, 0.135], [0, -0.05, 0], SILVER, { grain: 'metal', bevel: 0.01, crooked: 0 })
    for (let i = -1; i <= 1; i++) glow.crystal(v3(i * 0.045, 0.06, 0.02), v3(i * 0.22, 1, 0.2 + rand(i + 3) * 0.2), i ? 0.17 : 0.23, 0.026, ['#5a1cb0', '#dca8ff'])
    return [0, 0]
  },
}

const shapes = new Map<WeaponKind, WeaponShape>()

/** The weapon's shape (built once). How much a corner glows by itself is stored next to its colour. */
export function weaponShape(kind: WeaponKind): WeaponShape {
  const known = shapes.get(kind)
  if (known) return known
  const s = new Sculpt()
  const glow = new Sculpt()
  const trail = MAKERS[kind](s, glow)
  const parts = [withGlow(s.build(), 0)]
  if (!glow.empty) parts.push(withGlow(glow.build(), 1))
  const shape = { geometry: mergeGeometries(parts)!, trail }
  shapes.set(kind, shape)
  return shape
}

function withGlow(g: BufferGeometry, glow: number) {
  const c = g.attributes.color
  const out = new Float32Array(c.count * 4)
  for (let i = 0; i < c.count; i++) out.set([c.getX(i), c.getY(i), c.getZ(i), glow], i * 4)
  return g.setAttribute('color', new BufferAttribute(out, 4))
}
