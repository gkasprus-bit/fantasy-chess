import { useEffect, useState } from 'react'
import type { AnimSpeed } from './useChessGame'
import { defaultQuality, type Quality } from './quality'

/** Everything the player can set in "Ustawienia". Remembered on the device. */
export type Settings = {
  sound: boolean
  music: boolean
  /** 0 – 1 */
  soundVolume: number
  musicVolume: number
  anim: AnimSpeed
  quality: Quality
  showFps: boolean
}

const KEY = 'fc-settings'

function load(): Settings {
  const defaults: Settings = {
    // The switches saved by earlier versions of the game are kept
    sound: localStorage.getItem('fc-sound') !== 'off',
    music: localStorage.getItem('fc-music') !== 'off',
    soundVolume: 0.8,
    musicVolume: 0.6,
    anim: 'normal',
    quality: defaultQuality(),
    showFps: false,
  }
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return defaults
  }
}

/** The settings and a function to change some of them */
export function useSettings(): [Settings, (change: Partial<Settings>) => void] {
  const [settings, setSettings] = useState(load)
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(settings)), [settings])
  return [settings, (change) => setSettings((s) => ({ ...s, ...change }))]
}
