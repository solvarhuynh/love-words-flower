import gsap from 'gsap'
import * as THREE from 'three'
import { STEM } from '../utils/petalCoordinates'

export const DURATION = 38.4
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
    stemMode: 0, stemT: 0.035, stemLook: 0, stemAz: shots.english.az, stemRadius: 1.05 })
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
  move(10, 10, { radius: 7.8, az: 48, el: 52 })
  const DEG = Math.PI / 180
  const eyeAt = (shot, radius = shot.radius) => ({
    ex: shot.tx + radius * Math.cos(shot.el * DEG) * Math.sin(shot.az * DEG),
    ey: shot.ty + radius * Math.sin(shot.el * DEG),
    ez: shot.tz + radius * Math.cos(shot.el * DEG) * Math.cos(shot.az * DEG),
  })
  const vietnamese = { ...shots.vietnamese, radius: shots.vietnamese.radius * 1.3 }
  // Seed the direct path at the exact end of the opening orbit. This branch is
  // blended in continuously, so acquiring a phrase does not cut the camera.
  Object.assign(cam, eyeAt({ tx: u.uHeadBase.value.x, ty: u.uHeadBase.value.y + 0.8,
    tz: u.uHeadBase.value.z, az: 48, el: 52, radius: 7.8 }))
  move(20, 1.8, { ...vietnamese, ...eyeAt(vietnamese), direct: 1,
    follow: 0, macro: 1 })
  // One short reading beat per sentence; travel straight through the petal to
  // the leaf without a separate retreat, staging shot or extra search pause.
  move(22.7, 2.1, { ...shots.english, ...eyeAt(shots.english), macro: 1 })
  // A deliberate edit from the leaf to the base, requested instead of a descent.
  tl.set(cam, { stemMode: 1, roll: 0, macro: 0, sway: 0 }, 25.8)
  // stemAz deliberately bypasses nearestAngle: a full 450-degree rising spiral.
  move(26, 6, { stemT: 0.82, stemAz: shots.english.az + 450, stemRadius: 1.05 })
  move(26, 1.2, { stemLook: 0.14 })
  const curve = new THREE.CubicBezierCurve3(STEM.P0, STEM.P1, STEM.P2, STEM.P3)
  const top = curve.getPoint(0.82)
  const endAz = (shots.english.az + 450) * DEG
  // Prepare the hidden direct branch during the spiral so the exit starts at
  // the receptacle, rather than returning towards the previous leaf shot.
  const neck = curve.getPoint(0.96)
  move(26, 6, { ex: top.x + Math.sin(endAz) * 1.05, ey: top.y - 0.12,
    ez: top.z + Math.cos(endAz) * 1.05, tx: neck.x, ty: neck.y, tz: neck.z })
  const wide = { tx: 0, ty: 3.4, tz: 0, radius: 15.8,
    az: shots.english.az + 485, el: 19 }
  move(32, 4.4, { ...wide, ...eyeAt(wide), stemMode: 0, macro: 0 })
  move(36.4, 2, eyeAt({ ...wide, az: wide.az + 4.2 }), 'none')

  tl.to(u.uFocusVietnamese, { value: 1, duration: 0.45, ease: 'sine.inOut' }, 21.35)
    .to(u.uFocusVietnamese, { value: 0, duration: 0.4, ease: 'sine.inOut' }, 22.7)
    .to(u.uFocusEnglish, { value: 1, duration: 0.45, ease: 'sine.inOut' }, 24.35)
    .to(u.uFocusEnglish, { value: 0, duration: 0.4, ease: 'sine.inOut' }, 25.8)
    .to(u.uReflection, { value: 1, duration: 2.4, ease: 'sine.inOut' }, 34)
    .to(caption, { opacity: 1, duration: 1.6, ease: 'sine.out',
      onUpdate: () => { if (quote?.current) quote.current.style.opacity = String(caption.opacity) } }, 36.8)
  return tl
}
