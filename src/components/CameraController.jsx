import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { STEM } from '../utils/petalCoordinates'

const DEG = Math.PI / 180

/**
 * Scripted cinematography while the flower grows (values tweened by the master timeline),
 * then hands over to mouse/touch orbit + zoom with a slow auto-orbit.
 */
export default function CameraController({ cam, uniforms, free }) {
  const { camera, size } = useThree()
  const controls = useRef()
  const target = useRef(new THREE.Vector3(0, 1, 0))
  const curve = useMemo(() => new THREE.CubicBezierCurve3(STEM.P0, STEM.P1, STEM.P2, STEM.P3), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const fixed = useMemo(() => new THREE.Vector3(), [])
  const offset = useMemo(() => new THREE.Vector3(), [])
  const eye = useMemo(() => new THREE.Vector3(), [])
  const stemEye = useMemo(() => new THREE.Vector3(), [])
  const stemLook = useMemo(() => new THREE.Vector3(), [])
  const axisX = useMemo(() => new THREE.Vector3(1, 0, 0), [])
  const axisZ = useMemo(() => new THREE.Vector3(0, 0, 1), [])
  const turnFrom = useMemo(() => new THREE.Quaternion(), [])
  const turnTo = useMemo(() => new THREE.Quaternion(), [])
  const swayRotation = useMemo(() => new THREE.Quaternion(), [])
  const tiltRotation = useMemo(() => new THREE.Quaternion(), [])

  const view = useMemo(() => {
    const values = new URLSearchParams(window.location.search).get('view')?.split(',').map(Number)
    return values?.length === 4 && values.every(Number.isFinite) && values[0] > 0 ? values : null
  }, [])

  useFrame(() => {
    if (free) return
    if (view) Object.assign(cam, { radius: view[0], az: view[1], el: view[2], tx: 0, ty: view[3], tz: 0, follow: 0, direct: 0, stemMode: 0 })
    // follow the bud as the stem lifts it; keep the whole sculpture in frame on any aspect
    curve.getPoint(uniforms.uGrow.value, tmp)
    tmp.y += 0.3 + 0.5 * uniforms.uBudScale.value
    fixed.set(cam.tx, cam.ty, cam.tz)
    const sw = cam.sway * uniforms.uSway.value
    const rz = sw * 0.028 * Math.sin(uniforms.uTime.value * 0.5)
    const rx = sw * 0.02 * Math.sin(uniforms.uTime.value * 0.37 + 1.3)
    fixed.applyAxisAngle(axisX, rx).applyAxisAngle(axisZ, rz)
    target.current.copy(fixed).lerp(tmp, cam.follow)
    const aspect = size.width / size.height
    // Keep the bloom inside narrow viewports without shrinking the entire stem excessively.
    const fit = Math.max(1, (0.65 + 0.3 * cam.macro) / aspect)
    const r = cam.radius * fit
    const az = cam.az * DEG, el = cam.el * DEG
    offset.set(r * Math.cos(el) * Math.sin(az), r * Math.sin(el), r * Math.cos(el) * Math.cos(az))
    offset.applyAxisAngle(axisX, rx).applyAxisAngle(axisZ, rz)
    camera.position.copy(target.current).add(offset)
    // Direct world-space travel crosses the petals instead of taking a long
    // spherical detour around the flower between the two featured sentences.
    eye.set(cam.ex, cam.ey, cam.ez).applyAxisAngle(axisX, rx).applyAxisAngle(axisZ, rz)
    eye.sub(target.current).multiplyScalar(fit).add(target.current)
    camera.position.lerp(eye, cam.direct)
    if (cam.stemMode > 0) {
      // Distance along the curve keeps the rise even through its curved base.
      curve.getPointAt(cam.stemT, stemEye)
      curve.getPointAt(Math.min(1, cam.stemT + cam.stemLook), stemLook)
      // Follow the same local sway as the stem lettering.
      for (const p of [stemEye, stemLook]) {
        const w = Math.min(1.3, p.y / STEM.P3.y) * uniforms.uSway.value
        p.applyAxisAngle(axisX, w * 0.02 * Math.sin(uniforms.uTime.value * 0.37 + 1.3))
          .applyAxisAngle(axisZ, w * 0.028 * Math.sin(uniforms.uTime.value * 0.5))
      }
      const orbit = cam.stemAz * DEG
      stemEye.x += Math.sin(orbit) * cam.stemRadius
      stemEye.z += Math.cos(orbit) * cam.stemRadius
      stemEye.y -= 0.12
      camera.position.lerp(stemEye, cam.stemMode)
      target.current.lerp(stemLook, cam.stemMode)
    }
    camera.position.y = Math.max(0.25, camera.position.y)
    camera.up.set(0, 1, 0).applyAxisAngle(axisX, rx).applyAxisAngle(axisZ, rz)
    camera.lookAt(target.current)
    camera.rotateZ(cam.roll * DEG)
    if (cam.turnProgress >= 0) {
      const applySway = (result, rotation, amount) => {
        const weight = amount * uniforms.uSway.value
        tiltRotation.setFromAxisAngle(axisX, weight * 0.02 * Math.sin(uniforms.uTime.value * 0.37 + 1.3))
        swayRotation.setFromAxisAngle(axisZ, weight * 0.028 * Math.sin(uniforms.uTime.value * 0.5))
          .multiply(tiltRotation)
        result.copy(rotation).premultiply(swayRotation)
      }
      applySway(turnFrom, cam.turnFrom, cam.turnFromSway)
      applySway(turnTo, cam.turnTo, cam.turnToSway)
      camera.quaternion.slerpQuaternions(turnFrom, turnTo, cam.turnProgress)
    }
  })

  useEffect(() => {
    if (free && controls.current) {
      controls.current.target.copy(target.current)
      controls.current.update()
    }
  }, [free])

  return (
    <OrbitControls
      ref={controls}
      enabled={free}
      enableDamping={false}
      autoRotate={free}
      autoRotateSpeed={-0.35}
      minDistance={2.5}
      maxDistance={30}
      maxPolarAngle={Math.PI / 2 - 0.04}
      enablePan={false}
    />
  )
}
