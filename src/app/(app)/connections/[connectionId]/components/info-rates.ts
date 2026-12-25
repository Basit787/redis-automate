import type { StripPoint } from '@/components/charts/strip-chart'
import type { InfoSnapshot } from '../types/api.types'

type Counter = (sample: InfoSnapshot) => number

/** Per-minute rate of a cumulative counter for each polling interval. Resets (counter went down) are skipped. */
export const rateSeries = (
  history: InfoSnapshot[],
  counter: Counter,
): StripPoint[] =>
  history.slice(1).flatMap((sample, index) => {
    const previous = history[index]
    const delta = counter(sample) - counter(previous)
    const elapsed = sample.at - previous.at
    return delta >= 0 && elapsed > 0
      ? [{ t: sample.at, v: (delta / elapsed) * 60_000 }]
      : []
  })

/** Per-minute rate over the last `windowMs`, smoother than a single interval. */
export const recentRate = (
  history: InfoSnapshot[],
  counter: Counter,
  windowMs = 30_000,
): number | null => {
  const latest = history.at(-1)
  if (!latest) return null
  const reference = history.find((sample) => sample.at >= latest.at - windowMs)
  if (!reference || reference === latest) return null
  const delta = counter(latest) - counter(reference)
  return delta >= 0 ? (delta / (latest.at - reference.at)) * 60_000 : null
}
