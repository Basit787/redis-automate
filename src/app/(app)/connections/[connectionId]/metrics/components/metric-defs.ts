import type { ChartPoint } from '@/components/charts/area-chart'
import {
  formatBytes,
  formatCompact,
  formatNumber,
  formatPercent,
} from '@/lib/format'
import { rateSeries } from '../../components/info-rates'
import { memoryUsage } from '../../components/memory-meter'
import type { InfoSnapshot } from '../../types/api.types'

export type MetricId =
  | 'requests'
  | 'memory'
  | 'clients'
  | 'hitRate'
  | 'networkIn'
  | 'networkOut'
  | 'expired'
  | 'evicted'

export type MetricDef = {
  id: MetricId
  /** Tab label. */
  label: string
  /** Chart legend and accessible name. */
  title: string
  series: (history: InfoSnapshot[]) => ChartPoint[]
  format: (value: number) => string
  /** One line of context under the headline number. */
  caption: (latest: InfoSnapshot) => string
  /** Marks the caption as a warning. */
  isWarning?: (latest: InfoSnapshot) => boolean
  limit?: (latest: InfoSnapshot) => { value: number; label: string } | undefined
}

const wholeNumber = (value: number) => formatNumber(Math.round(value))
const kbps = (value: number) => `${value.toFixed(1)} KB/s`

/** Hit rate per polling interval from the change in hits and misses; quiet intervals are skipped. */
export const hitRateSeries = (history: InfoSnapshot[]): ChartPoint[] =>
  history.slice(1).flatMap((sample, index) => {
    const previous = history[index]
    const hits = sample.stats.hits - previous.stats.hits
    const misses = sample.stats.misses - previous.stats.misses
    return hits + misses > 0
      ? [{ t: sample.at, v: (hits / (hits + misses)) * 100 }]
      : []
  })

export const METRICS: Record<MetricId, MetricDef> = {
  requests: {
    id: 'requests',
    label: 'Requests',
    title: 'Requests per minute',
    series: (history) => rateSeries(history, (s) => s.stats.totalCommands),
    format: wholeNumber,
    caption: (latest) =>
      `${formatNumber(latest.stats.opsPerSec)} per second right now, ${formatCompact(latest.stats.totalCommands)} since the server started`,
  },
  memory: {
    id: 'memory',
    label: 'Memory',
    title: 'Memory used',
    series: (history) =>
      history.map((s) => ({ t: s.at, v: s.memory.usedBytes })),
    format: formatBytes,
    caption: (latest) => {
      const usage = memoryUsage(latest.memory)
      return usage.source === 'limit'
        ? `${formatPercent(usage.ratio ?? 0)} of the ${formatBytes(latest.memory.maxBytes)} limit, evicts by ${latest.memory.policy}`
        : `No limit set. Peak ${formatBytes(latest.memory.peakBytes)}`
    },
    isWarning: (latest) => memoryUsage(latest.memory).level !== 'ok',
    limit: (latest) =>
      latest.memory.maxBytes > 0
        ? {
            value: latest.memory.maxBytes,
            label: `Limit ${formatBytes(latest.memory.maxBytes)}`,
          }
        : undefined,
  },
  clients: {
    id: 'clients',
    label: 'Clients',
    title: 'Connected clients',
    series: (history) =>
      history.map((s) => ({ t: s.at, v: s.clients.connected })),
    format: wholeNumber,
    caption: (latest) =>
      latest.clients.blocked > 0
        ? `${formatNumber(latest.clients.blocked)} blocked on a list or stream`
        : 'None blocked',
  },
  hitRate: {
    id: 'hitRate',
    label: 'Hit rate',
    title: 'Cache hit rate',
    series: hitRateSeries,
    format: (value) => `${value.toFixed(1)}%`,
    caption: (latest) =>
      latest.stats.hits + latest.stats.misses > 0
        ? `${formatCompact(latest.stats.hits)} hits and ${formatCompact(latest.stats.misses)} misses since start`
        : 'No key lookups yet',
  },
  networkIn: {
    id: 'networkIn',
    label: 'Network in',
    title: 'Network in',
    series: (history) =>
      history.map((s) => ({ t: s.at, v: s.stats.inputKbps })),
    format: kbps,
    caption: () => 'Data clients send to Redis',
  },
  networkOut: {
    id: 'networkOut',
    label: 'Network out',
    title: 'Network out',
    series: (history) =>
      history.map((s) => ({ t: s.at, v: s.stats.outputKbps })),
    format: kbps,
    caption: () => 'Data Redis sends back',
  },
  expired: {
    id: 'expired',
    label: 'Expired',
    title: 'Keys expired per minute',
    series: (history) => rateSeries(history, (s) => s.stats.expiredKeys),
    format: wholeNumber,
    caption: (latest) =>
      `${formatCompact(latest.stats.expiredKeys)} expired since start`,
  },
  evicted: {
    id: 'evicted',
    label: 'Evicted',
    title: 'Keys evicted per minute',
    series: (history) => rateSeries(history, (s) => s.stats.evictedKeys),
    format: wholeNumber,
    caption: (latest) =>
      latest.stats.evictedKeys > 0
        ? `${formatCompact(latest.stats.evictedKeys)} keys removed to stay under the memory limit since start`
        : 'None evicted since start',
    isWarning: (latest) => latest.stats.evictedKeys > 0,
  },
}
