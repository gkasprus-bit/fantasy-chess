import { BufferAttribute, BufferGeometry } from 'three'

/** Repeatable "random" number in -1..1 for a seed and two indices (same input, same rock). */
function noise(seed: number, a: number, b: number) {
  const x = Math.sin(seed * 127.1 + a * 311.7 + b * 74.7) * 43758.5453
  return (x - Math.floor(x)) * 2 - 1
}

/** A point on a rounded square ("squircle") of half-size r at angle a. */
function squircle(a: number, r: number): [number, number] {
  const c = Math.cos(a)
  const s = Math.sin(a)
  const n = 4
  return [Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * r, Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * r]
}

/**
 * A floating chunk of rock: a flat top (a rounded square of half-size `half`) and a rough,
 * jagged underside narrowing to a point `depth` below. Drawn with flat facets for a
 * hand-made, chunky look. `seed` makes every rock different.
 */
export function makeRock(seed: number, half: number, depth: number, segments = 48): BufferGeometry {
  // Rings from the top edge down to the tip: height (fraction of depth), size (fraction of half), roughness
  const rings: [number, number, number][] = [
    [0, 1.0, 0.03],
    [0.03, 1.05, 0.14],
    [0.09, 1.0, 0.3],
    [0.18, 0.9, 0.42],
    [0.3, 0.78, 0.5],
    [0.44, 0.62, 0.55],
    [0.58, 0.46, 0.5],
    [0.72, 0.3, 0.42],
    [0.86, 0.15, 0.3],
  ]
  const positions: number[] = []
  const uvs: number[] = []
  const index: number[] = []

  // Sides
  rings.forEach(([h, size, rough], k) => {
    for (let i = 0; i <= segments; i++) {
      const a = ((i % segments) / segments) * Math.PI * 2
      const r = half * size + noise(seed, k, i % segments) * rough * half * 0.25
      const [x, z] = squircle(a, r)
      const y = -h * depth + (k > 0 ? noise(seed + 7, k, i % segments) * 0.05 * depth : 0)
      positions.push(x, y, z)
      uvs.push((i / segments) * 8, y * 0.35)
    }
  })
  const row = segments + 1
  for (let k = 0; k < rings.length - 1; k++) {
    for (let i = 0; i < segments; i++) {
      const a = k * row + i
      const b = a + row
      index.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  // Tip
  const tip = positions.length / 3
  positions.push(noise(seed, 99, 1) * half * 0.1, -depth, noise(seed, 99, 2) * half * 0.1)
  uvs.push(0.5, -depth * 0.35)
  const last = (rings.length - 1) * row
  for (let i = 0; i < segments; i++) index.push(last + i, tip, last + i + 1)

  // Flat top (its own copy of the top edge, so the texture lies flat on it)
  const centre = positions.length / 3
  positions.push(0, 0, 0)
  uvs.push(0, 0)
  const topStart = positions.length / 3
  for (let i = 0; i < segments; i++) {
    const x = positions[i * 3]
    const z = positions[i * 3 + 2]
    positions.push(x, 0, z)
    uvs.push(x * 0.15, z * 0.15)
  }
  for (let i = 0; i < segments; i++) index.push(centre, topStart + ((i + 1) % segments), topStart + i)

  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
