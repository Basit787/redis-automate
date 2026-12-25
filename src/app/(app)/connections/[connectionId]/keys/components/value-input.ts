/** Lines of a textarea as typed, without empty lines or Windows line endings. */
export const splitLines = (text: string) =>
  text.split(/\r?\n/).filter((line) => line !== '')

/** `field=value` lines for streams. Null when a line has no field name. */
export const parsePairs = (text: string): [string, string][] | null => {
  const pairs: [string, string][] = []
  for (const line of splitLines(text)) {
    const at = line.indexOf('=')
    if (at <= 0) return null
    pairs.push([line.slice(0, at), line.slice(at + 1)])
  }
  return pairs.length > 0 ? pairs : null
}

export const isJson = (text: string) => {
  try {
    JSON.parse(text)
    return true
  } catch {
    return false
  }
}
