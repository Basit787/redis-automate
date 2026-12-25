import type { KeySummary } from './api.types'

/** A key as listed, with the time its TTL was read so it can count down. */
export type KeyRow = KeySummary & { readAt: number }

/** Keys waiting on a confirm or TTL dialog. */
export type KeyTarget = {
  keys: string[]
  /** Called after the action succeeds, e.g. to clear the table selection. */
  onDone?: () => void
}

/** A key type the app can filter by and create. `value` is what TYPE returns. */
export type KeyTypeOption = {
  value: string
  label: string
  /** Heading when the list is filtered to this type, e.g. "Hashes". */
  plural: string
}
