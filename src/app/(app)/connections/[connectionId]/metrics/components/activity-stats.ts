import type { RAStat, RAStatDelta } from '@/components/common'
import {
  formatBytes,
  formatCompact,
  formatNumber,
  formatPercent,
} from '@/lib/format'
import { recentRate } from '../../components/info-rates'
import { memoryUsage } from '../../components/memory-meter'
import type { InfoSnapshot } from '../../types/api.types'

const MINUTE = 60_000

/** The sample closest to `ago` ms before the latest, or null while history is shorter. */
const sampleAgo = (history: InfoSnapshot[], ago: number) => {
  const latest = history.at(-1)
  if (!latest) return null
  const reference = history.find((sample) => sample.at >= latest.at - ago)
  return reference && latest.at - reference.at >= ago * 0.5 ? reference : null
}

/** Per-minute rate of a counter between two samples. */
const rateBetween = (
  from: InfoSnapshot,
  to: InfoSnapshot,
  counter: (sample: InfoSnapshot) => number,
) => {
  const delta = counter(to) - counter(from)
  const elapsed = to.at - from.at
  return delta >= 0 && elapsed > 0 ? (delta / elapsed) * MINUTE : null
}

const countDelta = (
  now: number,
  before: number | undefined,
  sentimentWhenUp: RAStatDelta['sentiment'] = 'neutral',
): RAStatDelta | undefined => {
  if (before === undefined) return undefined
  const diff = now - before
  if (diff === 0) return { label: 'No change', direction: 'flat' }
  const up = diff > 0
  return {
    label: `${up ? '+' : '−'}${formatNumber(Math.abs(diff))}`,
    direction: up ? 'up' : 'down',
    sentiment:
      sentimentWhenUp === 'neutral'
        ? 'neutral'
        : up === (sentimentWhenUp === 'good')
          ? 'good'
          : 'bad',
  }
}

export const memoryStat = (
  history: InfoSnapshot[],
  latest: InfoSnapshot,
): RAStat => {
  const usage = memoryUsage(latest.memory)
  const before = sampleAgo(history, MINUTE)
  let delta: RAStatDelta | undefined
  if (before) {
    const diff = latest.memory.usedBytes - before.memory.usedBytes
    const flat = Math.abs(diff) < latest.memory.usedBytes * 0.005
    delta = flat
      ? { label: 'Steady', direction: 'flat' }
      : {
          label: `${diff > 0 ? '+' : '−'}${formatBytes(Math.abs(diff))}`,
          direction: diff > 0 ? 'up' : 'down',
          sentiment: diff > 0 ? 'bad' : 'good',
        }
  }
  return {
    id: 'memory',
    label: usage.source === 'system' ? 'Memory (of server RAM)' : 'Memory used',
    value:
      usage.ratio === null
        ? formatBytes(latest.memory.usedBytes)
        : formatPercent(usage.ratio),
    delta,
    hint:
      usage.source === 'none'
        ? 'No limit set'
        : `${formatBytes(latest.memory.usedBytes)} of ${formatBytes(usage.ceilingBytes)}`,
    tone:
      usage.level === 'critical'
        ? 'critical'
        : usage.level === 'warn'
          ? 'warn'
          : 'default',
  }
}

export const requestsStat = (
  history: InfoSnapshot[],
  latest: InfoSnapshot,
): RAStat => {
  const current = recentRate(history, (s) => s.stats.totalCommands)
  const minuteAgo = sampleAgo(history, MINUTE)
  const halfAgo = sampleAgo(history, MINUTE / 2)
  const previous =
    minuteAgo && halfAgo && minuteAgo !== halfAgo
      ? rateBetween(minuteAgo, halfAgo, (s) => s.stats.totalCommands)
      : null
  let delta: RAStatDelta | undefined
  if (current !== null && previous !== null && previous > 0) {
    const change = (current - previous) / previous
    delta =
      Math.abs(change) < 0.01
        ? { label: 'Steady', direction: 'flat' }
        : {
            label: `${formatPercent(Math.abs(change))}`,
            direction: change > 0 ? 'up' : 'down',
          }
  }
  return {
    id: 'requests',
    label: 'Requests per minute',
    value: current === null ? '–' : formatNumber(Math.round(current)),
    delta,
    hint: `${formatNumber(latest.stats.opsPerSec)} per second now`,
  }
}

export const keysStat = (
  history: InfoSnapshot[],
  latest: InfoSnapshot,
): RAStat => {
  const total = (sample: InfoSnapshot) =>
    sample.keyspace.reduce((sum, entry) => sum + entry.keys, 0)
  const withTtl = latest.keyspace.reduce((sum, entry) => sum + entry.expires, 0)
  const before = sampleAgo(history, MINUTE)
  return {
    id: 'keys',
    label: 'Keys',
    value: formatNumber(total(latest)),
    delta: countDelta(total(latest), before ? total(before) : undefined),
    hint: `${formatNumber(withTtl)} with a TTL`,
  }
}

export const hitRateStat = (
  history: InfoSnapshot[],
  latest: InfoSnapshot,
): RAStat => {
  const lookups = latest.stats.hits + latest.stats.misses
  const before = sampleAgo(history, MINUTE)
  const recentHits = before ? latest.stats.hits - before.stats.hits : 0
  const recentLookups = before
    ? recentHits + latest.stats.misses - before.stats.misses
    : 0
  return {
    id: 'hitRate',
    label: 'Cache hit rate',
    value: lookups > 0 ? formatPercent(latest.stats.hits / lookups) : '–',
    hint:
      recentLookups > 0
        ? `${formatPercent(recentHits / recentLookups)} in the last minute`
        : lookups > 0
          ? `${formatCompact(lookups)} lookups since start`
          : 'No key lookups yet',
  }
}

export const clientsStat = (
  history: InfoSnapshot[],
  latest: InfoSnapshot,
): RAStat => {
  const before = sampleAgo(history, MINUTE)
  return {
    id: 'clients',
    label: 'Connected clients',
    value: formatNumber(latest.clients.connected),
    delta: countDelta(latest.clients.connected, before?.clients.connected),
    hint:
      latest.clients.blocked > 0
        ? `${formatNumber(latest.clients.blocked)} blocked`
        : 'None blocked',
  }
}

export const evictedStat = (
  history: InfoSnapshot[],
  latest: InfoSnapshot,
): RAStat => {
  const rate = recentRate(history, (s) => s.stats.evictedKeys, MINUTE)
  return {
    id: 'evicted',
    label: 'Evicted per minute',
    value: rate === null ? '–' : formatNumber(Math.round(rate)),
    hint:
      latest.stats.evictedKeys > 0
        ? `${formatCompact(latest.stats.evictedKeys)} since start`
        : 'None since start',
    tone: rate !== null && rate > 0 ? 'warn' : 'default',
  }
}
