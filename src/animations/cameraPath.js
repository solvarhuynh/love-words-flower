// Time-based cubic Hermite interpolation. Adjacent shots share their endpoint
// velocities, so a reading beat can slow down without stopping the camera.
export function sampleCameraPath(nodes, time, camera) {
  let index = 0
  while (index < nodes.length - 2 && time > nodes[index + 1].time) index++
  const a = nodes[index], b = nodes[index + 1]
  const duration = b.time - a.time
  const t = Math.max(0, Math.min(1, (time - a.time) / duration))
  const t2 = t * t, t3 = t2 * t
  const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t
  const h01 = -2 * t3 + 3 * t2, h11 = t3 - t2
  for (const key of Object.keys(a.values)) {
    camera[key] = h00 * a.values[key] + h10 * duration * (a.velocity?.[key] ?? 0)
      + h01 * b.values[key] + h11 * duration * (b.velocity?.[key] ?? 0)
  }
}
