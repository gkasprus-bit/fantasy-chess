import type { EffectKind } from './effects'

/**
 * Sounds made from scratch with the browser's Web Audio (no sound files):
 * a metal clang, a swing whoosh, a body thud, a dust puff and footsteps.
 */

let ctx: AudioContext | null = null
/** All sound effects go through these two volume knobs (straight, and into the hall echo) */
let fxDry: GainNode | null = null
let fxWet: GainNode | null = null
let fxVolume = 0.8

/** Sets the loudness of the sound effects (0 – 1) */
export function setSoundVolume(v: number) {
  fxVolume = v
  if (fxDry) fxDry.gain.value = v
  if (fxWet) fxWet.gain.value = v * 0.6
}

/** Where sound effects are played into */
function fxOut(c: AudioContext): { dry: GainNode; wet: GainNode } {
  if (!fxDry || !fxWet) {
    fxDry = c.createGain()
    fxDry.gain.value = fxVolume
    fxDry.connect(c.destination)
    fxWet = c.createGain()
    fxWet.gain.value = fxVolume * 0.6
    fxWet.connect(hallReverb(c))
  }
  return { dry: fxDry, wet: fxWet }
}
let noise: AudioBuffer | null = null

/** The one sound engine of the game (shared with the music) */
export function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Browsers only allow sound after the player has touched the page; call this on the first tap. */
export function unlockAudio() {
  audio()
}

// Silence while the game is in the background (another app or tab), and back when it returns
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    if (document.hidden) void ctx.suspend()
    else void ctx.resume()
  })
}

function noiseBuffer(c: AudioContext): AudioBuffer {
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  return noise
}

/** A volume curve: quick rise, then fading away. */
function envelope(c: AudioContext, peak: number, attack: number, decay: number, out: AudioNode): GainNode {
  const g = c.createGain()
  const t = c.currentTime
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
  g.connect(out)
  return g
}

function noiseSource(c: AudioContext, seconds: number): AudioBufferSourceNode {
  const src = c.createBufferSource()
  src.buffer = noiseBuffer(c)
  src.start(c.currentTime, Math.random() * 0.5, seconds)
  return src
}

function filter(c: AudioContext, type: BiquadFilterType, freq: number, q = 1): BiquadFilterNode {
  const f = c.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  return f
}

function clang(c: AudioContext, out: AudioNode, pitch = 480) {
  // Several "bell" tones that don't fit a musical scale sound like struck metal.
  const base = pitch * (1 + Math.random() * 0.16)
  for (const [ratio, level, decay] of [[1, 0.22, 0.7], [2.71, 0.12, 0.45], [4.13, 0.08, 0.3], [6.9, 0.05, 0.2]]) {
    const osc = c.createOscillator()
    osc.type = 'triangle'
    osc.frequency.value = base * ratio
    osc.connect(envelope(c, level, 0.003, decay, out))
    osc.start()
    osc.stop(c.currentTime + decay + 0.05)
  }
  const hiss = noiseSource(c, 0.08)
  const hp = filter(c, 'highpass', 3000)
  hiss.connect(hp).connect(envelope(c, 0.25, 0.002, 0.06, out))
}

/** A blade: a high ringing scrape that slides down into the cut */
function cut(c: AudioContext, out: AudioNode, power: number) {
  clang(c, out, 760 - power * 180)
  const src = noiseSource(c, 0.3)
  const bp = filter(c, 'bandpass', 6500, 3)
  bp.frequency.exponentialRampToValueAtTime(900, c.currentTime + 0.2)
  src.connect(bp).connect(envelope(c, 0.5, 0.004, 0.22, out))
}

/** Something heavy: a deep boom, a crack and rattling bits of stone */
function smash(c: AudioContext, out: AudioNode, power: number) {
  const osc = c.createOscillator()
  osc.frequency.setValueAtTime(150 / power, c.currentTime)
  osc.frequency.exponentialRampToValueAtTime(34, c.currentTime + 0.4)
  osc.connect(envelope(c, 0.85, 0.004, 0.5, out))
  osc.start()
  osc.stop(c.currentTime + 0.6)
  noiseSource(c, 0.12).connect(filter(c, 'lowpass', 2400)).connect(envelope(c, 0.6, 0.002, 0.1, out))
  noiseSource(c, 0.5).connect(filter(c, 'bandpass', 420, 0.8)).connect(envelope(c, 0.35, 0.02, 0.4, out))
  for (let i = 0; i < 5; i++) tick(c, out, 0.15 + i * 0.08 + Math.random() * 0.06, 900 + Math.random() * 1300, 0.07)
}

/** One short click, a moment from now */
function tick(c: AudioContext, out: AudioNode, wait: number, pitch: number, level: number) {
  const at = c.currentTime + wait
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(pitch, at)
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.6, at + 0.04)
  g.gain.setValueAtTime(0.0001, c.currentTime)
  g.gain.setValueAtTime(level, at)
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05)
  osc.connect(g).connect(out)
  osc.start(at)
  osc.stop(at + 0.06)
}

/** A point going in: a quick hiss and a dull knock */
function stab(c: AudioContext, out: AudioNode) {
  const src = noiseSource(c, 0.12)
  const hp = filter(c, 'highpass', 2500)
  src.connect(hp).connect(envelope(c, 0.4, 0.002, 0.07, out))
  const osc = c.createOscillator()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(320, c.currentTime)
  osc.frequency.exponentialRampToValueAtTime(80, c.currentTime + 0.1)
  osc.connect(envelope(c, 0.6, 0.002, 0.14, out))
  osc.start()
  osc.stop(c.currentTime + 0.2)
}

/** A gliding tone with a shimmer: spells being gathered, thrown (rising) and bursting (falling) */
function spell(c: AudioContext, out: AudioNode, from: number, to: number, seconds: number, level: number) {
  for (const [ratio, part] of [[1, 1], [1.5, 0.5], [2.02, 0.35], [3.01, 0.2]]) {
    const osc = c.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(from * ratio, c.currentTime)
    osc.frequency.exponentialRampToValueAtTime(to * ratio, c.currentTime + seconds)
    osc.connect(envelope(c, level * part, seconds * 0.25, seconds * 0.75, out))
    osc.start()
    osc.stop(c.currentTime + seconds + 0.05)
  }
  const src = noiseSource(c, Math.min(1, seconds))
  const bp = filter(c, 'bandpass', from * 6, 4)
  bp.frequency.exponentialRampToValueAtTime(to * 6, c.currentTime + seconds)
  src.connect(bp).connect(envelope(c, level * 1.4, seconds * 0.2, seconds * 0.7, out))
}

function whoosh(c: AudioContext, out: AudioNode) {
  const src = noiseSource(c, 0.35)
  const bp = filter(c, 'bandpass', 400, 1.5)
  bp.frequency.exponentialRampToValueAtTime(2200, c.currentTime + 0.25)
  src.connect(bp).connect(envelope(c, 0.18, 0.12, 0.18, out))
}

function thud(c: AudioContext, out: AudioNode) {
  const osc = c.createOscillator()
  osc.frequency.setValueAtTime(130, c.currentTime)
  osc.frequency.exponentialRampToValueAtTime(45, c.currentTime + 0.25)
  osc.connect(envelope(c, 0.5, 0.005, 0.3, out))
  osc.start()
  osc.stop(c.currentTime + 0.4)
  const src = noiseSource(c, 0.2)
  src.connect(filter(c, 'lowpass', 350)).connect(envelope(c, 0.3, 0.005, 0.15, out))
}

function poof(c: AudioContext, out: AudioNode) {
  const src = noiseSource(c, 0.6)
  const lp = filter(c, 'lowpass', 900)
  lp.frequency.exponentialRampToValueAtTime(180, c.currentTime + 0.5)
  src.connect(lp).connect(envelope(c, 0.16, 0.05, 0.45, out))
}

function step(c: AudioContext, out: AudioNode, level = 1) {
  const src = noiseSource(c, 0.08)
  src.connect(filter(c, 'bandpass', 700 + Math.random() * 300, 2)).connect(envelope(c, 0.14 * level, 0.003, 0.06, out))
  const osc = c.createOscillator()
  osc.frequency.value = 160
  osc.connect(envelope(c, 0.12 * level, 0.003, 0.07, out))
  osc.start()
  osc.stop(c.currentTime + 0.1)
}

/** A wet splash: a short low squelch and a few drops hitting the stone */
function splash(c: AudioContext, out: AudioNode) {
  const src = noiseSource(c, 0.3)
  const lp = filter(c, 'lowpass', 1500, 4)
  lp.frequency.exponentialRampToValueAtTime(260, c.currentTime + 0.2)
  src.connect(lp).connect(envelope(c, 0.3, 0.008, 0.2, out))
  for (let i = 0; i < 4; i++) {
    const at = c.currentTime + 0.28 + i * 0.07 + Math.random() * 0.05
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.frequency.setValueAtTime(420 + Math.random() * 300, at)
    osc.frequency.exponentialRampToValueAtTime(900 + Math.random() * 400, at + 0.04)
    g.gain.setValueAtTime(0.0001, c.currentTime)
    g.gain.setValueAtTime(0.035, at)
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05)
    osc.connect(g).connect(out)
    osc.start(at)
    osc.stop(at + 0.06)
  }
}

/** `power`: how strong the blow is (about 0.8 for a pawn, 1.5 for a king): stronger ones are louder and deeper */
export function playSound(kind: EffectKind, power = 1) {
  const c = audio()
  if (!c) return
  const out = c.createGain()
  out.gain.value = 0.55 + 0.45 * power
  out.connect(fxOut(c).dry)
  switch (kind) {
    case 'slash':
      return cut(c, out, power)
    case 'crush':
      return smash(c, out, power)
    case 'pierce':
      return stab(c, out)
    case 'charge':
      return spell(c, out, 180, 520, 0.8, 0.07)
    case 'bolt':
      return spell(c, out, 420, 1100, 0.4, 0.12)
    case 'magic':
      smash(c, out, power * 0.8)
      return spell(c, out, 900, 140, 0.8, 0.16)
    case 'whoosh':
      return whoosh(c, out)
    case 'dust':
      return thud(c, out)
    case 'poof':
      return poof(c, out)
    case 'step':
      return step(c, out)
    case 'landing':
      return step(c, out, 2)
    case 'blood':
      return splash(c, out)
  }
}

/** A long, soft echo (reverb) made from fading noise, so everything sounds like a big hall */
let reverb: ConvolverNode | null = null
export function hallReverb(c: BaseAudioContext): ConvolverNode {
  if (reverb && reverb.context === c) return reverb
  const seconds = 3.2
  const len = Math.floor(c.sampleRate * seconds)
  const impulse = c.createBuffer(2, len, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch)
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3
  }
  reverb = c.createConvolver()
  reverb.buffer = impulse
  reverb.connect(c.destination)
  return reverb
}

/** A war horn: rises, holds and fades, with a slight wobble like a real player's breath */
function warHorn(c: AudioContext, out: AudioNode, notes: number[], at: number, dur: number, level: number) {
  for (const f of notes) {
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(level, at + 0.12)
    g.gain.setValueAtTime(level, at + dur * 0.7)
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    g.connect(out)
    const lp = c.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(250, at)
    lp.frequency.linearRampToValueAtTime(1800, at + 0.25)
    lp.frequency.linearRampToValueAtTime(900, at + dur)
    lp.connect(g)
    const lfo = c.createOscillator()
    const depth = c.createGain()
    lfo.frequency.value = 5.5
    depth.gain.value = f * 0.008
    lfo.start(at)
    lfo.stop(at + dur)
    for (const d of [-7, 7]) {
      const o = c.createOscillator()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(f * 0.94, at)
      o.frequency.exponentialRampToValueAtTime(f, at + 0.15)
      o.detune.value = d
      lfo.connect(depth).connect(o.frequency)
      o.connect(lp)
      o.start(at)
      o.stop(at + dur + 0.05)
    }
  }
}

/** A big gong: a deep metal tone that rings for a long time */
function gong(c: AudioContext, out: AudioNode, at: number) {
  for (const [ratio, level, ring] of [[1, 0.2, 5], [1.48, 0.1, 4], [2.13, 0.08, 3], [2.94, 0.05, 2.2], [4.1, 0.03, 1.5]]) {
    const o = c.createOscillator()
    o.frequency.value = 82 * ratio
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(level, at + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, at + ring)
    o.connect(g).connect(out)
    o.start(at)
    o.stop(at + ring + 0.1)
  }
}

/** The output for big sounds: straight to the speakers plus the echo of a hall */
function hall(c: AudioContext): AudioNode {
  const g = c.createGain()
  const { dry, wet } = fxOut(c)
  g.connect(dry)
  g.connect(wet)
  return g
}

/** Check: a short call of a war horn. Checkmate: a long, low horn chord and a gong. */
export function playCheck(mate: boolean) {
  const c = audio()
  if (!c) return
  const out = hall(c)
  const at = c.currentTime + 0.02
  if (mate) {
    warHorn(c, out, [73.4, 110, 146.8], at, 2.4, 0.07)
    gong(c, out, at)
    thud(c, out)
  } else {
    warHorn(c, out, [110, 164.8], at, 0.55, 0.08)
    warHorn(c, out, [130.8, 196], at + 0.6, 0.9, 0.08)
  }
}
