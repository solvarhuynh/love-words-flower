import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'

function useShadowTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const g = c.getContext('2d')
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    grd.addColorStop(0, 'rgba(0,0,0,0.85)')
    grd.addColorStop(0.35, 'rgba(0,0,0,0.45)')
    grd.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, 256, 256)
    return new THREE.CanvasTexture(c)
  }, [])
}

/** A low-resolution soft mirror, rendered only when it is visible in the final shot. */
export default function ReflectiveFloor({ uniforms }) {
  const shadow = useShadowTexture()
  const mirror = useMemo(() => {
    const shader = Reflector.ReflectorShader
    const reflector = new Reflector(new THREE.PlaneGeometry(400, 400), {
      textureWidth: 512, textureHeight: 512, clipBias: 0.003, color: '#8f7884',
      shader: {
        ...shader,
        uniforms: { ...shader.uniforms, uFade: { value: 0 } },
        fragmentShader: shader.fragmentShader
          .replace('uniform vec3 color;', 'uniform vec3 color; uniform float uFade;')
          .replace('vec4 base = texture2DProj( tDiffuse, vUv );', `
            vec2 uv = vUv.xy / vUv.w;
            vec2 d = vec2(1.2 / 512.0);
            vec4 base = texture2D(tDiffuse, uv) * 0.4
              + texture2D(tDiffuse, uv + vec2(d.x, 0.0)) * 0.15
              + texture2D(tDiffuse, uv - vec2(d.x, 0.0)) * 0.15
              + texture2D(tDiffuse, uv + vec2(0.0, d.y)) * 0.15
              + texture2D(tDiffuse, uv - vec2(0.0, d.y)) * 0.15;
          `)
          .replace('blendOverlay( base.rgb, color )', 'blendOverlay( base.rgb, color ) * uFade'),
      },
    })
    reflector.material.uniforms.uFade = uniforms.uReflection
    reflector.visible = false
    return reflector
  }, [uniforms])
  useFrame(() => { mirror.visible = uniforms.uReflection.value > 0.001 })
  useEffect(() => () => {
    mirror.dispose()
    mirror.geometry.dispose()
  }, [mirror])
  useEffect(() => () => shadow.dispose(), [shadow])

  return (
    <group>
      <primitive object={mirror} rotation-x={-Math.PI / 2} />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, 0]}>
        <planeGeometry args={[1.6, 1.6]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0.05, 0.003, 0.1]}>
        <planeGeometry args={[7, 7]} />
        <meshBasicMaterial map={shadow} transparent opacity={0.45} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}
