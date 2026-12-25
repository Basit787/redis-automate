type Point = { x: number; y: number }

/**
 * Smooth line through the points that never overshoots between samples
 * (monotone cubic, Fritsch–Carlson), so a curve can't dip below zero.
 */
export const monotonePath = (points: Point[]) => {
  const n = points.length
  if (n === 0) return ''
  const fmt = (value: number) => value.toFixed(1)
  if (n < 3) {
    return points
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${fmt(p.x)},${fmt(p.y)}`)
      .join('')
  }

  const dx: number[] = []
  const slope: number[] = []
  for (let i = 0; i < n - 1; i++) {
    dx[i] = points[i + 1].x - points[i].x
    slope[i] = dx[i] === 0 ? 0 : (points[i + 1].y - points[i].y) / dx[i]
  }

  const tangent: number[] = [slope[0]]
  for (let i = 1; i < n - 1; i++) {
    const a = slope[i - 1]
    const b = slope[i]
    tangent[i] =
      a * b <= 0
        ? 0
        : (3 * (dx[i - 1] + dx[i])) /
          ((2 * dx[i] + dx[i - 1]) / a + (dx[i] + 2 * dx[i - 1]) / b)
  }
  tangent[n - 1] = slope[n - 2]

  let d = `M${fmt(points[0].x)},${fmt(points[0].y)}`
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3
    const p0 = points[i]
    const p1 = points[i + 1]
    d += `C${fmt(p0.x + h)},${fmt(p0.y + h * tangent[i])},${fmt(p1.x - h)},${fmt(p1.y - h * tangent[i + 1])},${fmt(p1.x)},${fmt(p1.y)}`
  }
  return d
}

/** Rounds a max up to 1, 2, 2.5 or 5 × 10^n so gridlines read cleanly. */
export const niceMax = (value: number) => {
  if (value <= 0) return 1
  const magnitude = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 2.5, 5, 10].find((s) => s * magnitude >= value) ?? 10
  return step * magnitude
}
