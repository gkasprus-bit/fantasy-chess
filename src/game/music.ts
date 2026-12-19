import { audio, hallReverb } from './sound'

/**
 * Background music made from scratch with the browser's Web Audio, like the sound effects:
 * no music files, so it is entirely our own and needs no licence. A small "composer" plays
 * slow chords (strings or a choir), harp arpeggios, a sparse melody, drums and bells, choosing
 * the melody notes at random within the key, so it never repeats exactly.
 * Each place has its own mood (theme).
 */

export type MusicTheme = 'menu' | 'mine' | 'graveyard' | 'default' | 'camp' | 'castle'

type Theme = {
  bpm: number
  /** How many beats each chord lasts */
  beatsPerChord: number
  /** Chords as MIDI note numbers (60 = middle C); the first note is the bass */
  chords: number[][]
  /** Notes the melody may use */
  scale: number[]
  pad: 'strings' | 'choir'
  padLevel: number
  /** Harp notes per beat (0 = no harp) */
  arp: number
  melody: { sound: 'flute' | 'harp' | 'horn'; chance: number } | null
  /** Drum hits within a bar of 4 beats, with their strength */
  drums: [number, number][]
  /** Chance of a bell at each chord change */
  bells: number
}

const THEMES: Record<MusicTheme, Theme> = {
  // Main menu: a solemn, heroic theme in D minor (Dm – B♭ – F – C)
  menu: {
    bpm: 70,
    beatsPerChord: 8,
    chords: [
      [38, 57, 62, 65],
      [34, 58, 62, 65],
      [41, 57, 60, 65],
      [36, 55, 60, 64],
    ],
    scale: [62, 64, 65, 67, 69, 70, 72, 74, 76, 77],
    pad: 'strings',
    padLevel: 1,
    arp: 1,
    melody: { sound: 'flute', chance: 0.4 },
    drums: [[0, 0.5]],
    bells: 0,
  },
  // Dwarven mine: deep drums, a low drone and anvil-like clinks (A minor: Am – F – G – Am)
  mine: {
    bpm: 66,
    beatsPerChord: 8,
    chords: [
      [33, 57, 60, 64],
      [29, 57, 60, 65],
      [31, 55, 59, 62],
      [33, 57, 60, 64],
    ],
    scale: [57, 59, 60, 62, 64, 65, 67, 69],
    pad: 'strings',
    padLevel: 0.8,
    arp: 0.5,
    melody: { sound: 'horn', chance: 0.22 },
    drums: [
      [0, 1],
      [1.5, 0.55],
      [2, 0.8],
    ],
    bells: 0.5,
  },
  // Graveyard: slow, eerie choir and tolling bells (E harmonic minor: Em – C – Am – B)
  graveyard: {
    bpm: 54,
    beatsPerChord: 8,
    chords: [
      [40, 59, 64, 67],
      [36, 60, 64, 67],
      [33, 60, 64, 69],
      [35, 59, 63, 66],
    ],
    scale: [64, 66, 67, 69, 71, 72, 75, 76],
    pad: 'choir',
    padLevel: 1,
    arp: 0,
    melody: { sound: 'harp', chance: 0.25 },
    drums: [],
    bells: 0.7,
  },
  // Orc war camp: heavy war drums and a rough horn (D minor, Dm – C – B♭ – A)
  camp: {
    bpm: 84,
    beatsPerChord: 8,
    chords: [
      [38, 57, 62, 65],
      [36, 55, 60, 64],
      [34, 58, 62, 65],
      [33, 57, 61, 64],
    ],
    scale: [57, 60, 62, 64, 65, 67, 69],
    pad: 'strings',
    padLevel: 0.6,
    arp: 0,
    melody: { sound: 'horn', chance: 0.35 },
    drums: [
      [0, 1],
      [0.5, 0.45],
      [1, 0.7],
      [2, 1],
      [2.5, 0.45],
      [3, 0.6],
      [3.5, 0.5],
    ],
    bells: 0,
  },
  // Dark elves' castle: a cold, mysterious choir and harp under the moon (C♯ minor: C♯m – A – F♯m – G♯)
  castle: {
    bpm: 60,
    beatsPerChord: 8,
    chords: [
      [37, 56, 61, 64],
      [33, 57, 61, 64],
      [42, 57, 61, 66],
      [44, 56, 60, 63],
    ],
    scale: [61, 63, 64, 66, 68, 69, 72, 73],
    pad: 'choir',
    padLevel: 0.8,
    arp: 1,
    melody: { sound: 'flute', chance: 0.3 },
    drums: [],
    bells: 0.35,
  },
  // Training hall: lighter, with a flowing harp (Am – F – C – G)
  default: {
    bpm: 78,
    beatsPerChord: 8,
    chords: [
      [45, 60, 64, 69],
      [41, 60, 65, 69],
      [36, 60, 64, 67],
      [43, 59, 62, 67],
    ],
    scale: [64, 65, 67, 69, 71, 72, 74, 76],
    pad: 'strings',
    padLevel: 0.7,
    arp: 2,
    melody: { sound: 'flute', chance: 0.3 },
    drums: [[0, 0.4]],
    bells: 0,
  },
}

const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

/** Volume shape of one note: rise, hold, fade */
function shape(c: BaseAudioContext, out: AudioNode, at: number, peak: number, attack: number, hold: number, release: number): GainNode {
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(peak, at + attack)
  g.gain.setValueAtTime(peak, at + attack + hold)
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + release)
  g.connect(out)
  return g
}

function osc(c: BaseAudioContext, type: OscillatorType, f: number, at: number, end: number, out: AudioNode, detune = 0): OscillatorNode {
  const o = c.createOscillator()
  o.type = type
  o.frequency.value = f
  o.detune.value = detune
  o.connect(out)
  o.start(at)
  o.stop(end)
  return o
}

function lowpass(c: BaseAudioContext, f: number, out: AudioNode, q = 0.7): BiquadFilterNode {
  const b = c.createBiquadFilter()
  b.type = 'lowpass'
  b.frequency.value = f
  b.Q.value = q
  b.connect(out)
  return b
}

/** Soft strings or a choir holding a chord */
function pad(c: BaseAudioContext, out: AudioNode, notes: number[], at: number, dur: number, kind: 'strings' | 'choir', level: number) {
  for (const n of notes) {
    const env = shape(c, out, at, 0.022 * level, 1.6, Math.max(0.1, dur - 1.6), 2.2)
    if (kind === 'strings') {
      const lp = lowpass(c, 900, env)
      for (const d of [-8, 8]) osc(c, 'sawtooth', freq(n), at, at + dur + 2.4, lp, d)
    } else {
      // "Aah": a buzzing tone shaped by the two resonances of an open mouth
      for (const [f, q, g] of [[700, 6, 1], [1150, 8, 0.6]]) {
        const bp = c.createBiquadFilter()
        bp.type = 'bandpass'
        bp.frequency.value = f
        bp.Q.value = q
        const gain = c.createGain()
        gain.gain.value = g * 2.2
        bp.connect(gain).connect(env)
        for (const d of [-12, 0, 12]) osc(c, 'sawtooth', freq(n), at, at + dur + 2.4, bp, d)
      }
    }
  }
}

/** A deep, quiet bass note under the chord */
function drone(c: BaseAudioContext, out: AudioNode, note: number, at: number, dur: number) {
  const env = shape(c, out, at, 0.06, 1.2, Math.max(0.1, dur - 1.2), 1.5)
  osc(c, 'sine', freq(note), at, at + dur + 1.8, env)
  osc(c, 'triangle', freq(note + 12), at, at + dur + 1.8, shape(c, out, at, 0.015, 1.2, Math.max(0.1, dur - 1.2), 1.5))
}

function harp(c: BaseAudioContext, out: AudioNode, note: number, at: number, level = 1) {
  const env = shape(c, out, at, 0.06 * level, 0.004, 0, 1.6)
  const lp = lowpass(c, 2800, env)
  osc(c, 'triangle', freq(note), at, at + 1.8, lp)
  osc(c, 'sine', freq(note + 12), at, at + 1.8, shape(c, out, at, 0.015 * level, 0.004, 0, 0.8))
}

function flute(c: BaseAudioContext, out: AudioNode, note: number, at: number, dur: number) {
  const env = shape(c, out, at, 0.05, 0.09, dur * 0.6, dur * 0.5)
  const o = osc(c, 'sine', freq(note), at, at + dur * 1.3, env)
  // A gentle wobble of the pitch (vibrato), like a real player's breath
  const lfo = c.createOscillator()
  const depth = c.createGain()
  lfo.frequency.value = 5
  depth.gain.value = freq(note) * 0.006
  lfo.connect(depth).connect(o.frequency)
  lfo.start(at)
  lfo.stop(at + dur * 1.3)
  osc(c, 'triangle', freq(note + 12), at, at + dur * 1.3, shape(c, out, at, 0.008, 0.09, dur * 0.6, dur * 0.5))
}

function horn(c: BaseAudioContext, out: AudioNode, note: number, at: number, dur: number, level = 1) {
  const env = shape(c, out, at, 0.05 * level, 0.12, dur * 0.6, dur * 0.5)
  const lp = lowpass(c, 300, env)
  lp.frequency.setValueAtTime(300, at)
  lp.frequency.linearRampToValueAtTime(1400, at + 0.2)
  lp.frequency.linearRampToValueAtTime(800, at + dur)
  for (const d of [-6, 6]) osc(c, 'sawtooth', freq(note), at, at + dur * 1.2, lp, d)
}

function drum(c: BaseAudioContext, out: AudioNode, at: number, strength: number) {
  const o = c.createOscillator()
  o.frequency.setValueAtTime(95, at)
  o.frequency.exponentialRampToValueAtTime(38, at + 0.35)
  o.connect(shape(c, out, at, 0.35 * strength, 0.004, 0, 0.7))
  o.start(at)
  o.stop(at + 0.8)
}

/** A bell or an anvil: tones that don't fit a scale, ringing for a long time */
function bell(c: BaseAudioContext, out: AudioNode, note: number, at: number, ring = 4) {
  for (const [ratio, level] of [[1, 0.05], [2.76, 0.025], [5.4, 0.012], [0.5, 0.02]]) {
    osc(c, 'sine', freq(note) * ratio, at, at + ring + 0.1, shape(c, out, at, level, 0.003, 0, ring / ratio ** 0.5))
  }
}

/**
 * Plays one theme from `start` until stopped, writing the notes a little ahead of time.
 * Works with a real AudioContext (the game) and an OfflineAudioContext (Claude's loudness check).
 */
export function compose(c: BaseAudioContext, theme: MusicTheme, out: AudioNode, start: number, until = Infinity) {
  const t = THEMES[theme]
  const beat = 60 / t.bpm
  let next = start
  let n = 0
  let last = t.scale[Math.floor(t.scale.length / 2)]
  const write = (horizon: number) => {
    while (next < horizon && next < until) {
      const chordIndex = Math.floor(n / t.beatsPerChord) % t.chords.length
      const [bass, ...upper] = t.chords[chordIndex]
      const inChord = n % t.beatsPerChord
      if (inChord === 0) {
        const dur = beat * t.beatsPerChord
        pad(c, out, upper, next, dur, t.pad, t.padLevel)
        drone(c, out, bass, next, dur)
        if (Math.random() < t.bells) bell(c, out, upper[upper.length - 1] + (theme === 'mine' ? 24 : 12), next + beat * 2, theme === 'mine' ? 1.6 : 5)
      }
      // Harp: chord notes going up and down
      for (let k = 0; k < t.arp; k++) {
        if (t.arp < 1 && n % Math.round(1 / t.arp) !== 0) break
        const i = (inChord * Math.max(1, t.arp) + k) % (upper.length * 2 - 2)
        const note = i < upper.length ? upper[i] : upper[upper.length * 2 - 2 - i]
        harp(c, out, note + 12, next + (k * beat) / Math.max(1, t.arp), 0.8)
      }
      for (const [at, strength] of t.drums) if (n % 4 === Math.floor(at)) drum(c, out, next + (at % 1) * beat, strength)
      // Melody: a calm walk up and down the scale, resting now and then
      if (t.melody && n % 2 === 0 && Math.random() < t.melody.chance) {
        const i = t.scale.indexOf(last)
        const step = [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]
        last = t.scale[Math.min(t.scale.length - 1, Math.max(0, i + step))]
        const len = beat * (Math.random() < 0.5 ? 2 : 3)
        if (t.melody.sound === 'flute') flute(c, out, last + 12, next, len)
        else if (t.melody.sound === 'horn') horn(c, out, last - 12, next, len)
        else harp(c, out, last + 12, next, 1.2)
      }
      next += beat
      n++
    }
  }
  return write
}

/** The music now playing: its volume knob and the timer that keeps writing notes */
let current: { theme: MusicTheme; gain: GainNode; timer: number } | null = null
const VOLUME = 0.85
/** The player's music volume from the settings (0 – 1) */
let playerVolume = 0.6

/** Sets the loudness of the music (0 – 1) */
export function setMusicVolume(v: number) {
  playerVolume = v
  const c = audio()
  if (c && current) {
    current.gain.gain.cancelScheduledValues(c.currentTime)
    current.gain.gain.setTargetAtTime(VOLUME * v * 1.6, c.currentTime, 0.1)
  }
}

/** Starts (or switches to) a theme with a soft cross-fade; null = silence */
export function playMusic(theme: MusicTheme | null) {
  const c = audio()
  if (!c) return
  if (current?.theme === theme) return
  if (current) {
    const old = current
    old.gain.gain.cancelScheduledValues(c.currentTime)
    old.gain.gain.setValueAtTime(old.gain.gain.value, c.currentTime)
    old.gain.gain.linearRampToValueAtTime(0, c.currentTime + 1.5)
    clearInterval(old.timer)
    window.setTimeout(() => old.gain.disconnect(), 4500)
    current = null
  }
  if (!theme) return
  const gain = c.createGain()
  gain.gain.setValueAtTime(0, c.currentTime)
  // 0.6 on the slider (the default) = the loudness measured and checked by Claude
  gain.gain.linearRampToValueAtTime(VOLUME * playerVolume * 1.6, c.currentTime + 3)
  // Mostly the direct sound, plus some echo of the hall
  const dry = c.createGain()
  dry.gain.value = 0.7
  const wet = c.createGain()
  wet.gain.value = 0.5
  gain.connect(dry).connect(c.destination)
  gain.connect(wet).connect(hallReverb(c))
  const write = compose(c, theme, gain, c.currentTime + 0.1)
  write(c.currentTime + 1)
  const timer = window.setInterval(() => write(c.currentTime + 1), 250)
  current = { theme, gain, timer }
}
