import { asset } from '../../assetUrl'
import { useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { RepeatWrapping, SRGBColorSpace, type Texture } from 'three'

/**
 * Real photo-based textures (CC0, from ambientCG) in public/textures/<name>/:
 * colour, bumps (normal map) and shininess (roughness map).
 */
export type PbrName = 'Travertine009' | 'Marble006' | 'PavingStones142' | 'Rock030' | 'Ground068' | 'Wood098' | 'Metal064' | 'Rust009'

export type PbrMaps = { map: Texture; normalMap: Texture; roughnessMap: Texture }

const urls = (name: PbrName) => [asset(`/textures/${name}/color.jpg`), asset(`/textures/${name}/normal.jpg`), asset(`/textures/${name}/roughness.jpg`)]

/**
 * Loads a texture set and prepares a copy that repeats `repeat` times
 * (and is shifted by `offset`, so neighbouring squares don't look identical).
 */
export function usePbr(name: PbrName, repeat: [number, number] = [1, 1], offset: [number, number] = [0, 0]): PbrMaps {
  const [color, normal, rough] = useTexture(urls(name))
  return useMemo(() => {
    const prep = (t: Texture, srgb: boolean) => {
      const c = t.clone()
      c.wrapS = c.wrapT = RepeatWrapping
      c.repeat.set(repeat[0], repeat[1])
      c.offset.set(offset[0], offset[1])
      c.anisotropy = 8
      if (srgb) c.colorSpace = SRGBColorSpace
      c.needsUpdate = true
      return c
    }
    return { map: prep(color, true), normalMap: prep(normal, false), roughnessMap: prep(rough, false) }
  }, [color, normal, rough, repeat[0], repeat[1], offset[0], offset[1]])
}

usePbr.preload = (name: PbrName) => useTexture.preload(urls(name))
