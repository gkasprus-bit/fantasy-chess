import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { BackSide, Color, LinearFilter, RepeatWrapping, SRGBColorSpace, type Mesh } from 'three'

type Props = {
  /** A 2:1 painted panorama from public/arenas/ (made with ChatGPT), horizon about the middle */
  url: string
  /** Where the painted horizon is in the picture, from the top (0..1) */
  horizonRow?: number
  /** How many degrees below eye level the painted horizon appears (the camera looks down at the board) */
  horizonDrop?: number
  /** How many times the picture goes around: 2 makes everything painted look half as big */
  copies?: number
  /** 1 = as painted, less = darker */
  brightness?: number
  /** Colour above the top of the picture and below its bottom */
  topColor?: string
  bottomColor?: string
}

/**
 * A painted panorama used as the sky: it is drawn first, behind everything, and moves with the camera,
 * so it looks endlessly far away. The horizon stays straight from every side and every height
 * (unlike a picture on a cylinder, which bends into an arc when seen from above).
 */
export function SkyPanorama({ url, horizonRow = 0.53, horizonDrop = 6, copies = 2, brightness = 1, topColor = '#070b22', bottomColor = '#0c2326' }: Props) {
  const picture = useTexture(url)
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
      topColor: { value: new Color(topColor) },
      bottomColor: { value: new Color(bottomColor) },
    }
  }, [picture, copies, horizonRow, horizonDrop, brightness, topColor, bottomColor])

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
          uniform float copies, horizonRow, drop, tall, brightness;
          uniform vec3 topColor, bottomColor;
          varying vec3 vDir;
          const float PI = 3.141592653589793;
          void main() {
            vec3 d = normalize(vDir);
            float u = atan(d.x, -d.z) / (2.0 * PI) * copies;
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
