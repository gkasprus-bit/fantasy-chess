import type { EffectKind } from './effects'

/**
 * Sounds made from scratch with the browser's Web Audio (no sound files):
 * a metal clang, a swing whoosh, a body thud, a dust puff and footsteps.
 */

let ctx: AudioContext | null = null
let noise: AudioBuffer | null = null

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Browsers only allow sound after the player has touched the page; call this on the first tap. */
export function unlockAudio() {
  audio()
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

function clang(c: AudioContext, out: AudioNode) {
  // Several "bell" tones that don't fit a musical scale sound like struck metal.
  const base = 480 + Math.random() * 80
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

export function playSound(kind: EffectKind) {
  const c = audio()
  if (!c) return
  const out = c.destination
  switch (kind) {
    case 'sparks':
      return clang(c, out)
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
  }
}
