import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { BackSide, CanvasTexture, Color, LinearFilter, RepeatWrapping, SRGBColorSpace, type Mesh, type Texture } from 'three'

type Props = {
  /** A 2:1 painted panorama from public/arenas/ (made with ChatGPT), horizon about the middle */
  url: string
} & DomeProps

type DomeProps = {
  /** Where the painted horizon is in the picture, from the top (0..1) */
  horizonRow?: number
  /** How many degrees below eye level the painted horizon appears (the camera looks down at the board) */
  horizonDrop?: number
  /** How many times the picture goes around: 2 makes everything painted look half as big */
  copies?: number
  /** 1 = as painted, less = darker */
  brightness?: number
  /** Turn of the picture, in whole pictures: 0.5 puts its middle straight ahead (and the join to the sides) */
  offset?: number
  /** Colour above the top of the picture and below its bottom */
  topColor?: string
  bottomColor?: string
}

/**
 * A painted panorama used as the sky: it is drawn first, behind everything, and moves with the camera,
 * so it looks endlessly far away. The horizon stays straight from every side and every height
 * (unlike a picture on a cylinder, which bends into an arc when seen from above).
 */
export function SkyPanorama({ url, ...rest }: Props) {
  const picture = useTexture(url)
  return <SkyDome picture={picture} {...rest} />
}

/** The same sky with a picture made in code (until the painted one exists) */
export function SkyDome({
  picture,
  horizonRow = 0.53,
  horizonDrop = 6,
  copies = 2,
  brightness = 1,
  offset = 0,
  topColor = '#070b22',
  bottomColor = '#0c2326',
}: DomeProps & { picture: Texture }) {
  const mesh = useRef<Mesh>(null)
  const uniforms = useMemo(() => {
    const t = picture.clone()
    t.colorSpace = SRGBColorSpace
    t.wrapS = RepeatWrapping
    // No mipmaps: the left/right join of the picture would otherwise show as a thin line.
    t.generateMipmaps = false
    t.minFilter = LinearFilter
    t.needsUpdate = true
    // The painting covers 360/copies degrees across, so (being 2:1) 180/copies degrees from top to bottom.
    const degreesTall = 180 / copies
    return {
      map: { value: t },
      copies: { value: copies },
      horizonRow: { value: horizonRow },
      drop: { value: (horizonDrop * Math.PI) / 180 },
      tall: { value: (degreesTall * Math.PI) / 180 },
      brightness: { value: brightness },
      offset: { value: offset },
      topColor: { value: new Color(topColor) },
      bottomColor: { value: new Color(bottomColor) },
    }
  }, [picture, copies, horizonRow, horizonDrop, brightness, offset, topColor, bottomColor])

  // Always centred on the camera, so the sky never gets closer or further
  useFrame(({ camera }) => {
    mesh.current?.position.copy(camera.position)
  })

  return (
    <mesh ref={mesh} renderOrder={-1000} frustumCulled={false} raycast={() => null}>
      <sphereGeometry args={[50, 48, 24]} />
      <shaderMaterial
        uniforms={uniforms}
        side={BackSide}
        depthWrite={false}
        depthTest={false}
        vertexShader={`
          varying vec3 vDir;
          void main() {
            vDir = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform sampler2D map;
          uniform float copies, horizonRow, drop, tall, brightness, offset;
          uniform vec3 topColor, bottomColor;
          varying vec3 vDir;
          const float PI = 3.141592653589793;
          void main() {
            vec3 d = normalize(vDir);
            float u = atan(d.x, -d.z) / (2.0 * PI) * copies + offset;
            float elevation = asin(clamp(d.y, -1.0, 1.0));
            // Row in the picture (0 = top): the painted horizon sits 'drop' below eye level
            float row = horizonRow - (elevation + drop) / tall;
            vec3 color = texture2D(map, vec2(u, 1.0 - clamp(row, 0.002, 0.998))).rgb * brightness;
            // Past the picture's edges: plain sky above, plain mist below
            color = mix(color, topColor, smoothstep(0.02, -0.08, row));
            color = mix(color, bottomColor, smoothstep(0.96, 1.08, row));
            gl_FragColor = vec4(color, 1.0);
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  )
}

/** Repeatable "random" number 0..1 */
const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/**
 * A simple sky painted in code, used until the arena gets its painted panorama: colour bands,
 * a glow (sun or moon), stars and two rows of mountain silhouettes on the horizon (0.53 from the top).
 */
export function paintedSky(o: {
  sky: [string, string, string]
  glow: string
  glowAt: number
  moon?: string
  stars: number
  mountains: [string, string]
}): CanvasTexture {
  const w = 2048
  const h = 1024
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  const horizon = h * 0.53
  const bands = g.createLinearGradient(0, 0, 0, horizon)
  bands.addColorStop(0, o.sky[0])
  bands.addColorStop(0.6, o.sky[1])
  bands.addColorStop(1, o.sky[2])
  g.fillStyle = bands
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < o.stars; i++) {
    g.fillStyle = `rgba(255,255,255,${0.3 + rand(i * 3) * 0.7})`
    g.fillRect(rand(i) * w, rand(i * 7) * horizon * 0.8, 1 + rand(i * 5) * 1.6, 1 + rand(i * 5) * 1.6)
  }
  const gx = o.glowAt * w
  const glow = g.createRadialGradient(gx, horizon - 60, 0, gx, horizon - 60, 520)
  glow.addColorStop(0, o.glow)
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = glow
  g.fillRect(0, 0, w, h)
  if (o.moon) {
    g.fillStyle = o.moon
    g.shadowColor = o.moon
    g.shadowBlur = 60
    g.beginPath()
    g.arc(gx, horizon - 230, 60, 0, Math.PI * 2)
    g.fill()
    g.shadowBlur = 0
  }
  // Mountains: far (lighter) and near (darker), the same at both ends so the join doesn't show
  o.mountains.forEach((color, layer) => {
    g.fillStyle = color
    g.beginPath()
    g.moveTo(0, h)
    const steps = 64
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * w
      const k = i % steps
      const peak = (layer ? 50 : 110) * (0.4 + rand(k * 13 + layer * 101)) + (layer ? 0 : 40 * Math.sin((k / steps) * Math.PI * 6))
      g.lineTo(x, horizon - peak + layer * 25)
    }
    g.lineTo(w, h)
    g.closePath()
    g.fill()
  })
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}
