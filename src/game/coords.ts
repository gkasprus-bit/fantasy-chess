import type { Square } from 'chess.js'

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const

/** Width of one square in the 3D world. Characters keep their size, so bigger squares = more room. */
export const SQUARE = 1.3

/** Position of a square's centre in the 3D world. White sits on the camera side (rank 1 nearest). */
export function squareToPosition(square: Square): [number, number] {
  const file = FILES.indexOf(square[0] as (typeof FILES)[number])
  const rank = Number(square[1]) - 1
  return [(file - 3.5) * SQUARE, (3.5 - rank) * SQUARE]
}

export const ALL_SQUARES: Square[] = FILES.flatMap((f) =>
  [1, 2, 3, 4, 5, 6, 7, 8].map((r) => `${f}${r}` as Square),
)

export function isDarkSquare(square: Square): boolean {
  const file = FILES.indexOf(square[0] as (typeof FILES)[number])
  const rank = Number(square[1]) - 1
  return (file + rank) % 2 === 0
}
