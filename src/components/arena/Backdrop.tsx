import { useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { BackSide, CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

/**
 * The picture's left and right edges show different things, so where they meet there would be
 * a hard line. This blends the right edge into a mirrored copy of the left edge, so the two
 * edges continue smoothly into each other.
 */
function blendSeam(image: HTMLImageElement): HTMLCanvasElement {
  const w = image.width
  const h = image.height
  const band = Math.round(w * 0.1)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const g = canvas.getContext('2d')!
  g.drawImage(image, 0, 0)
  const strip = document.createElement('canvas')
  strip.width = band
  strip.height = h
  const sg = strip.getContext('2d')!
  sg.translate(band, 0)
  sg.scale(-1, 1)
  sg.drawImage(image, 0, 0, band, h, 0, 0, band, h)
  sg.setTransform(1, 0, 0, 1, 0, 0)
  const fade = sg.createLinearGradient(0, 0, band, 0)
  fade.addColorStop(0, 'rgba(0,0,0,0)')
  fade.addColorStop(1, 'rgba(0,0,0,1)')
  sg.globalCompositeOperation = 'destination-in'
  sg.fillStyle = fade
  sg.fillRect(0, 0, band, h)
  g.drawImage(strip, w - band, 0)
  return canvas
}

type Props = {
  /** A 2:1 painted panorama from public/arenas/ (made with ChatGPT) */
  url: string
  /** Distance from the middle of the arena to the picture */
  radius: number
  /** Height of the middle of the picture */
  y: number
  /** 1 = the picture as painted, less = darker */
  brightness?: number
  /** Turns the picture around the arena (radians), e.g. to put the moon in view */
  turn?: number
  /**
   * How many times the picture goes around. With 2 every copy covers half the circle, so
   * everything painted looks half as big and far away (the copies are never both in view).
   */
  copies?: number
}

/** A painted panorama all around the arena, on the inside of a huge open cylinder. Fog does not touch it. */
export function Backdrop({ url, radius, y, brightness = 1, turn = 0, copies = 1 }: Props) {
  const picture = useTexture(url)
  const texture = useMemo(() => {
    const t = new CanvasTexture(blendSeam(picture.image as HTMLImageElement))
    t.colorSpace = SRGBColorSpace
    t.wrapS = RepeatWrapping
    // Seen from inside the cylinder the picture would be flipped; -1 turns it the right way round.
    t.repeat.set(-copies, 1)
    t.needsUpdate = true
    return t
  }, [picture, copies])
  // Keep the picture's 2:1 shape: the part of the circle one copy covers = 2 x height.
  const height = (Math.PI * radius) / copies
  return (
    <mesh position={[0, y, 0]} rotation-y={turn} raycast={() => null}>
      <cylinderGeometry args={[radius, radius, height, 96, 1, true]} />
      <meshBasicMaterial map={texture} side={BackSide} fog={false} toneMapped={false} color={[brightness, brightness, brightness]} />
    </mesh>
  )
}
