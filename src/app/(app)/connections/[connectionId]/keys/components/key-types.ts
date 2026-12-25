import type { KeyTypeOption } from '../types/keys.types'

/** Types in the filter and the "New key" form, in that order. */
export const KEY_TYPES: KeyTypeOption[] = [
  { value: 'string', label: 'String', plural: 'Strings' },
  { value: 'hash', label: 'Hash', plural: 'Hashes' },
  { value: 'list', label: 'List', plural: 'Lists' },
  { value: 'set', label: 'Set', plural: 'Sets' },
  { value: 'zset', label: 'Sorted set', plural: 'Sorted sets' },
  { value: 'stream', label: 'Stream', plural: 'Streams' },
  { value: 'ReJSON-RL', label: 'JSON', plural: 'JSON documents' },
]

export const findKeyType = (value: string | null) =>
  KEY_TYPES.find((type) => type.value === value) ?? null
