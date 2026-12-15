// Quintic Hermite interpolation shares position, velocity AND acceleration
// across shots. Matching velocity alone still produces a visible braking jerk.
export function sampleCameraPath(nodes, time, camera) {
  let index = 0
  while (index < nodes.length - 2 && time > nodes[index + 1].time) index++
  const a = nodes[index], b = nodes[index + 1]
  const duration = b.time - a.time
  const t = Math.max(0, Math.min(1, (time - a.time) / duration))
  const t2 = t * t, t3 = t2 * t, t4 = t3 * t, t5 = t4 * t
  const h00 = 1 - 10 * t3 + 15 * t4 - 6 * t5
  const h10 = t - 6 * t3 + 8 * t4 - 3 * t5
  const h20 = (t2 - 3 * t3 + 3 * t4 - t5) / 2
  const h01 = 10 * t3 - 15 * t4 + 6 * t5
  const h11 = -4 * t3 + 7 * t4 - 3 * t5
  const h21 = (t3 - 2 * t4 + t5) / 2
  for (const key of Object.keys(a.values)) {
    camera[key] = h00 * a.values[key] + h10 * duration * (a.velocity?.[key] ?? 0)
      + h01 * b.values[key] + h11 * duration * (b.velocity?.[key] ?? 0)
      + duration * duration * (h20 * (a.acceleration?.[key] ?? 0)
        + h21 * (b.acceleration?.[key] ?? 0))
  }
}
