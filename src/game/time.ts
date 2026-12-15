/**
 * The game's clock. Normally it is just the browser's clock.
 * Development only: adding ?slow=10 to the address plays everything 10× slower
 * (handy for checking animations and effects frame by frame).
 */
const slow = import.meta.env.DEV ? Number(new URLSearchParams(window.location.search).get('slow')) || 1 : 1

/** Multiply real seconds by this to get game seconds (1 = normal speed). */
export const TIME_SCALE = 1 / slow

/** Current game time in milliseconds. */
export const now = () => performance.now() * TIME_SCALE
