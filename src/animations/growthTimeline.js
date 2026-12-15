import gsap from 'gsap'
import * as THREE from 'three'
import { STEM } from '../utils/petalCoordinates'
import { sampleCameraPath } from './cameraPath'

export const DURATION = 35.2
export const WORD_APPROACH_START = 17.05 // ~70% bloom; exact timeline precision.
const nearestAngle = (value, previous) => previous + ((value - previous + 540) % 360) - 180

/** Keep the opening, compress the final petals, then follow the featured words. */
export function createGrowthTimeline(u, cam, { onComplete, quote, shots } = {}) {
  const initial = {
    uGrow: 0.06, uAssemble: 0, uBudScale: 0.08, uBloom: 0, uLeaf: 0,
    uLeafOpen: 0, uSway: 0, uDust: 0, uFocusEnglish: 0, uFocusVietnamese: 0,
    uReflection: 0, uEnergy: 0,
  }
  for (const [k, value] of Object.entries(initial)) u[k].value = value
  Object.assign(cam, { radius: 3.5, az: 12, el: 8, roll: 0, macro: 0, sway: 0,
    follow: 1, tx: 0, ty: 1.2, tz: 0, direct: 0, ex: 0, ey: 0, ez: 0,
    stemMode: 0, stemT: 0.065, stemLook: 0.14, stemAz: shots.english.az, stemRadius: 1.05,
    turnProgress: -1 })
  if (quote?.current) quote.current.style.opacity = '0'
  const caption = { opacity: 0 }
  // Advance on the scene render clock, immediately before camera and materials.
  const tl = gsap.timeline({ paused: true, defaults: { lazy: false }, onComplete })
  tl.to(u.uDust, { value: 1, duration: 4, ease: 'sine.out' }, 0)
    .to(u.uAssemble, { value: 1, duration: 19.6, ease: 'none' }, 0.4)
    .to(u.uBudScale, { value: 1, duration: 19.6, ease: 'none' }, 0.4)
    .to(u.uGrow, { value: 1, duration: 13.5, ease: 'sine.inOut' }, 1)
    .to(u.uLeaf, { value: 1, duration: 8.5, ease: 'sine.inOut' }, 4.5)
    .to(u.uLeafOpen, { value: 1, duration: 7.5, ease: 'sine.inOut' }, 8.5)
    .to(u.uBloom, { value: 0.874255, duration: 10, ease: 'sine.inOut' }, 10)
    .to(u.uBloom, { value: 1, duration: 0.65, ease: 'sine.out' }, 20)
    .to(u.uSway, { value: 1, duration: 3, ease: 'sine.inOut' }, 19)
    .to(u.uEnergy, { value: 1, duration: 0.8, ease: 'sine.out' }, 0)
    .to(u.uEnergy, { value: 0, duration: 3.5, ease: 'sine.inOut' }, 6.5)

  let az = cam.az, roll = cam.roll
  const move = (at, duration, values, ease = 'sine.inOut') => {
    const next = { ...values }
    if (next.az !== undefined) { next.az = nearestAngle(next.az, az); az = next.az }
    if (next.roll !== undefined) { next.roll = nearestAngle(next.roll, roll); roll = next.roll }
    tl.to(cam, { ...next, duration, ease }, at)
  }
  move(0, 10, { radius: 6.8, az: 18, el: 12 })
  const orbitEase = (t) => t * t * (2 - t)
  const openingDuration = WORD_APPROACH_START - 10
  move(10, openingDuration, { radius: 7.8, az: 48, el: 52 }, orbitEase)
  const DEG = Math.PI / 180
  const eyeAt = (shot, radius = shot.radius) => ({
    ex: shot.tx + radius * Math.cos(shot.el * DEG) * Math.sin(shot.az * DEG),
    ey: shot.ty + radius * Math.sin(shot.el * DEG),
    ez: shot.tz + radius * Math.cos(shot.el * DEG) * Math.cos(shot.az * DEG),
  })
  const railValues = (shot, radius, roll = shot.roll) => ({
    ...eyeAt(shot, radius), tx: shot.tx, ty: shot.ty, tz: shot.tz,
    roll, macro: 1, sway: shot.sway,
  })
  const pushVelocity = (shot, speed) => {
    const near = eyeAt(shot, 0), far = eyeAt(shot, speed)
    return { ex: near.ex - far.ex, ey: near.ey - far.ey, ez: near.ez - far.ez }
  }
  const openingAt = (time) => {
    const f = orbitEase((time - 10) / openingDuration)
    return { tx: u.uHeadBase.value.x, tz: u.uHeadBase.value.z,
      ty: u.uHeadBase.value.y + 0.3 + 0.5 * (0.08 + 0.92 * (time - 0.4) / 19.6),
      radius: 6.8 + f, az: 18 + 30 * f, el: 12 + 40 * f }
  }
  const opening = openingAt(WORD_APPROACH_START)
  const seed = { ...railValues(opening, opening.radius, 0), macro: 0, sway: 0 }
  const before = railValues(openingAt(WORD_APPROACH_START - 0.01), openingAt(WORD_APPROACH_START - 0.01).radius, 0)
  const after = railValues(openingAt(WORD_APPROACH_START + 0.01), openingAt(WORD_APPROACH_START + 0.01).radius, 0)
  const openingVelocity = Object.fromEntries(['ex', 'ey', 'ez', 'tx', 'ty', 'tz']
    .map((key) => [key, (after[key] - before[key]) / 0.02]))
  const openingAcceleration = Object.fromEntries(['ex', 'ey', 'ez', 'tx', 'ty', 'tz']
    .map((key) => [key, (after[key] - 2 * seed[key] + before[key]) / 0.0001]))
  const viRoll = nearestAngle(shots.vietnamese.roll, 0)
  const enRoll = nearestAngle(shots.english.roll, viRoll)
  // Approach at 70% bloom, then keep a gentle push during both reading beats.
  // One world-space path avoids the old spherical/direct blend and stop/restart.
  const phrases = [
    { time: WORD_APPROACH_START, values: seed, velocity: openingVelocity, acceleration: openingAcceleration },
    { time: 20.1, values: railValues(shots.vietnamese, shots.vietnamese.radius * 1.3, viRoll),
      velocity: pushVelocity(shots.vietnamese, 0.3) },
    { time: 20.65, values: railValues(shots.vietnamese, shots.vietnamese.radius * 1.3 - 0.165, viRoll),
      velocity: pushVelocity(shots.vietnamese, 0.3) },
    { time: 22.45, values: railValues(shots.english, shots.english.radius * 1.04, enRoll),
      velocity: pushVelocity(shots.english, 0.3) },
    { time: 23.1, values: railValues(shots.english, shots.english.radius * 1.04 - 0.195, enRoll),
      velocity: pushVelocity(shots.english, 0.3) },
  ]
  Object.assign(cam, seed)
  // Only the hidden direct eye is seeded before the approach; retain opening follow.
  Object.assign(cam, { tx: 0, ty: 1.2, tz: 0, macro: 0, sway: 0 })
  tl.set(cam, { direct: 1, follow: 0 }, WORD_APPROACH_START)
  // The petal-to-leaf path crosses its interpolated look target. A lookAt there
  // flips almost 180 degrees in one frame; interpolate the endpoint rotations
  // along their shortest quaternion arc instead.
  const orientation = (shot, roll) => {
    const eye = eyeAt(shot)
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(
      new THREE.Vector3(eye.ex, eye.ey, eye.ez), new THREE.Vector3(shot.tx, shot.ty, shot.tz),
      new THREE.Vector3(0, 1, 0)))
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll * DEG))
  }
  Object.assign(cam, { turnFrom: orientation(shots.vietnamese, viRoll),
    turnTo: orientation(shots.english, enRoll),
    turnFromSway: shots.vietnamese.sway, turnToSway: shots.english.sway })
  tl.set(cam, { turnProgress: 0 }, 20.65)
    .to(cam, { turnProgress: 1, duration: 1.8, ease: t => t * t * t * (10 + t * (-15 + 6 * t)) }, 20.65)
    .set(cam, { turnProgress: -1 }, 22.45)
  // Cut straight into a moving spiral: no base hold, ease-in or ground clamp.
  tl.set(cam, { stemMode: 1, roll: 0, macro: 0, sway: 0 }, 23.1)
  move(23.1, 5.7, { stemT: 0.82, stemAz: shots.english.az + 450 }, 'none')
  const curve = new THREE.CubicBezierCurve3(STEM.P0, STEM.P1, STEM.P2, STEM.P3)
  const top = curve.getPointAt(0.82)
  const endAz = (shots.english.az + 450) * DEG
  const neck = curve.getPointAt(0.96)
  const wide = { tx: 0, ty: 3.4, tz: 0, radius: 15.8,
    az: shots.english.az + 485, el: 19 }
  const wideValues = (angle) => ({ ...railValues({ ...wide, az: angle }, wide.radius, 0), macro: 0, sway: 0 })
  const wideVelocity = (angle) => {
    const radians = angle * DEG, speed = 2.1 * DEG
    return { ex: wide.radius * Math.cos(wide.el * DEG) * Math.cos(radians) * speed,
      ey: 0, ez: -wide.radius * Math.cos(wide.el * DEG) * Math.sin(radians) * speed }
  }
  const exit = [
    { time: 28.8, values: { ex: top.x + Math.sin(endAz) * 1.05, ey: top.y - 0.12,
      ez: top.z + Math.cos(endAz) * 1.05, tx: neck.x, ty: neck.y, tz: neck.z,
      roll: 0, macro: 0, sway: 0 } },
    { time: 33.2, values: wideValues(wide.az), velocity: wideVelocity(wide.az) },
    { time: DURATION, values: wideValues(wide.az + 4.2), velocity: wideVelocity(wide.az + 4.2) },
  ]
  // Keep ascending/turning while the wide branch fades in, instead of braking
  // at the neck. The final rail matches the free orbit's angular velocity.
  move(28.8, 1.9, { stemT: 0.98, stemAz: shots.english.az + 545 }, 'sine.out')
  move(28.8, 4.4, { stemMode: 0 })
  tl.eventCallback('onUpdate', () => {
    const time = tl.time()
    if (time >= WORD_APPROACH_START && time < 23.1) sampleCameraPath(phrases, time, cam)
    if (time >= 28.8) sampleCameraPath(exit, time, cam)
  })

  tl.to(u.uFocusVietnamese, { value: 1, duration: 0.4, ease: 'sine.inOut' }, 19.7)
    .to(u.uFocusVietnamese, { value: 0, duration: 0.35, ease: 'sine.inOut' }, 20.65)
    .to(u.uFocusEnglish, { value: 1, duration: 0.4, ease: 'sine.inOut' }, 22.05)
    .to(u.uFocusEnglish, { value: 0, duration: 0.3, ease: 'sine.inOut' }, 23.1)
    .to(u.uReflection, { value: 1, duration: 2.4, ease: 'sine.inOut' }, 30.8)
    .to(caption, { opacity: 1, duration: 1.6, ease: 'sine.out',
      onUpdate: () => { if (quote?.current) quote.current.style.opacity = String(caption.opacity) } }, 33.6)
  return tl
}
