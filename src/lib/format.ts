const numberFormat = new Intl.NumberFormat('en-US')
const compactFormat = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

export const formatNumber = (value: number) => numberFormat.format(value)

/** "1 key", "1,204 keys". Pass the plural for irregular words: plural(n, 'entry', 'entries'). */
export const plural = (count: number, word: string, pluralWord = `${word}s`) =>
  `${formatNumber(count)} ${count === 1 ? word : pluralWord}`

export const formatCompact = (value: number) => compactFormat.format(value)

export const formatBytes = (bytes: number | null | undefined) => {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes))
    return '–'
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value.toFixed(value >= 100 ? 0 : 1)} ${units[unit]}`
}

/** 93784 s -> "1d 2h", 125 s -> "2m 5s". Two largest units only. */
export const formatDuration = (totalSeconds: number) => {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const parts: [number, string][] = [
    [Math.floor(seconds / 86_400), 'd'],
    [Math.floor((seconds % 86_400) / 3_600), 'h'],
    [Math.floor((seconds % 3_600) / 60), 'm'],
    [seconds % 60, 's'],
  ]
  const first = parts.findIndex(([value]) => value > 0)
  if (first === -1) return '0s'
  return parts
    .slice(first, first + 2)
    .filter(([value]) => value > 0)
    .map(([value, unit]) => `${value}${unit}`)
    .join(' ')
}

export const formatMicros = (micros: number) =>
  micros >= 1_000_000
    ? `${(micros / 1_000_000).toFixed(2)} s`
    : micros >= 1_000
      ? `${(micros / 1_000).toFixed(1)} ms`
      : `${micros} µs`

export const formatPercent = (ratio: number) =>
  Number.isFinite(ratio) ? `${(ratio * 100).toFixed(1)}%` : '–'

const timeFormat = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})
const dateTimeFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

export const formatClock = (ms: number) => timeFormat.format(ms)

/** 14:03:22.481, for command timestamps. */
export const formatClockMs = (ms: number) =>
  `${timeFormat.format(ms)}.${String(Math.floor(ms % 1000)).padStart(3, '0')}`

export const formatDateTime = (value: number | string) =>
  dateTimeFormat.format(typeof value === 'string' ? new Date(value) : value)

const relative = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' })

export const formatRelative = (value: string | number) => {
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000)
  const abs = Math.abs(seconds)
  if (abs < 60) return relative.format(seconds, 'second')
  if (abs < 3_600) return relative.format(Math.round(seconds / 60), 'minute')
  if (abs < 86_400) return relative.format(Math.round(seconds / 3_600), 'hour')
  return relative.format(Math.round(seconds / 86_400), 'day')
}

/** Pretty-prints JSON when the string is JSON; returns null otherwise. */
export const tryFormatJson = (value: string) => {
  const trimmed = value.trim()
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return null
  try {
    return JSON.stringify(JSON.parse(trimmed), null, 2)
  } catch {
    return null
  }
}
