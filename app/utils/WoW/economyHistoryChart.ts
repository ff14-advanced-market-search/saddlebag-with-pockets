export interface EconomyHistoryTimestampParts {
  year: string
  month: string
  day: string
  /** Two-digit hour when `t` is YYYYMMDDHH; null for YYYYMMDD. */
  hour: string | null
}

export interface EconomyHistoryTimestampPoint {
  t: number
}

/**
 * Parse economy-report chart timestamps.
 * Accepts daily `YYYYMMDD` / `YYYYMMDD00` and hourly `YYYYMMDDHH`.
 */
export const parseEconomyHistoryTimestamp = (
  timestamp: number
): EconomyHistoryTimestampParts | null => {
  if (!Number.isFinite(timestamp)) {
    return null
  }
  const raw = String(Math.trunc(timestamp))
  if (!/^\d{8,}$/.test(raw)) {
    return null
  }

  const year = raw.slice(0, 4)
  const month = raw.slice(4, 6)
  const day = raw.slice(6, 8)
  const hour = raw.length >= 10 ? raw.slice(8, 10) : null

  const yearNum = Number.parseInt(year, 10)
  const monthNum = Number.parseInt(month, 10)
  const dayNum = Number.parseInt(day, 10)
  if (
    yearNum < 1970 ||
    monthNum < 1 ||
    monthNum > 12 ||
    dayNum < 1 ||
    dayNum > 31
  ) {
    return null
  }
  if (hour != null) {
    const hourNum = Number.parseInt(hour, 10)
    if (hourNum < 0 || hourNum > 23) {
      return null
    }
  }

  return { year, month, day, hour }
}

/** True when any sample carries a non-midnight hour (YYYYMMDDHH with HH≠00). */
const hasNonMidnightHour = (
  points: readonly EconomyHistoryTimestampPoint[]
): boolean => {
  for (const point of points) {
    const parts = parseEconomyHistoryTimestamp(point.t)
    if (parts?.hour != null && parts.hour !== '00') {
      return true
    }
  }
  return false
}

/**
 * True for hourly Blizzard series. Prefers nonzero HH digits so a 23:00 →
 * next-day 00:00 pair stays hourly; falls back to repeated calendar days.
 * Daily collapsed `YYYYMMDD00` stays date-only.
 */
export const isHourlyEconomyHistorySeries = (
  points: readonly EconomyHistoryTimestampPoint[]
): boolean => {
  if (points.length === 0) {
    return false
  }
  if (hasNonMidnightHour(points)) {
    return true
  }
  if (points.length < 2) {
    return false
  }

  const days = new Set<string>()
  for (const point of points) {
    const raw = String(Math.trunc(point.t))
    if (raw.length < 8) {
      continue
    }
    days.add(raw.slice(0, 8))
  }
  return days.size > 0 && points.length > days.size
}

export const formatEconomyHistoryTimestamp = (
  timestamp: number,
  options?: { includeHour?: boolean }
): string => {
  const parts = parseEconomyHistoryTimestamp(timestamp)
  if (!parts) {
    return String(timestamp)
  }
  const date = `${parts.year}-${parts.month}-${parts.day}`
  if (options?.includeHour && parts.hour != null) {
    return `${date} ${parts.hour}:00`
  }
  return date
}

/**
 * Aim for roughly a day-scale set of labels on a ~14d hourly window
 * (~336 points → step 24), without overcrowding shorter series.
 */
export const economyHistoryAxisLabelStep = (
  pointCount: number,
  hourly: boolean
): number => {
  if (!hourly || pointCount <= 24) {
    return 1
  }
  return Math.max(1, Math.ceil(pointCount / 14))
}

export const formatEconomyHistoryAxisLabel = (
  timestamp: number,
  options: { hourly: boolean; labelStep: number }
): string => {
  if (!options.hourly) {
    return formatEconomyHistoryTimestamp(timestamp, { includeHour: false })
  }
  // Day-scale ticks stay readable; tooltips keep the full hour.
  if (options.labelStep >= 12) {
    return formatEconomyHistoryTimestamp(timestamp, { includeHour: false })
  }
  return formatEconomyHistoryTimestamp(timestamp, { includeHour: true })
}

export const buildEconomyHistoryAxisCategories = (
  points: readonly EconomyHistoryTimestampPoint[],
  hourly = isHourlyEconomyHistorySeries(points)
): { categories: string[]; labelStep: number; hourly: boolean } => {
  const labelStep = economyHistoryAxisLabelStep(points.length, hourly)
  const categories = points.map((point) =>
    formatEconomyHistoryAxisLabel(point.t, { hourly, labelStep })
  )
  return { categories, labelStep, hourly }
}
