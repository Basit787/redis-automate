export type CommandStat = {
  /** e.g. GET, CLIENT LIST */
  command: string
  calls: number
  usecTotal: number
  usecPerCall: number
  rejected: number
  failed: number
}

export type CommandStatsResult = {
  at: number
  stats: CommandStat[]
}

/** A command's stats plus its call rate since the previous poll. */
export type CommandStatRow = CommandStat & { perMinute: number | null }
