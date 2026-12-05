export const ECONOMY_REPORT_HISTORY_DAYS = 14

const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december'
] as const

export type EconomyReportMode = 'live' | 'historical'

export interface EconomyReportDateRange {
  reportDate: string
  startDate: string
  endDate: string
  slug: string
}

export interface EconomyReportWindowFields {
  mode: EconomyReportMode
  startDate: string | null
  endDate: string | null
  dateRangeSlug: string | null
}

const pad2 = (value: number): string => String(value).padStart(2, '0')

export const toIsoDateUtc = (date: Date): string =>
  `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(
    date.getUTCDate()
  )}`

export const parseIsoDateUtc = (value: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return date
}

const utcToday = (): Date => {
  const now = new Date()
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  )
}

const monthIndexFromName = (monthName: string): number =>
  (MONTH_NAMES as readonly string[]).indexOf(monthName)

const isMonthName = (value: string): value is (typeof MONTH_NAMES)[number] =>
  monthIndexFromName(value) >= 0

export const formatReportDateSlug = (day: Date): string =>
  `${day.getUTCDate()}-${
    MONTH_NAMES[day.getUTCMonth()]
  }-${day.getUTCFullYear()}`

/** @deprecated Prefer formatReportDateSlug for end-anchored report dates. */
export const formatDateRangeSlug = (start: Date, end: Date): string => {
  const startDay = start.getUTCDate()
  const endDay = end.getUTCDate()
  const startMonth = MONTH_NAMES[start.getUTCMonth()]
  const endMonth = MONTH_NAMES[end.getUTCMonth()]
  const startYear = start.getUTCFullYear()
  const endYear = end.getUTCFullYear()

  if (toIsoDateUtc(start) === toIsoDateUtc(end)) {
    return formatReportDateSlug(start)
  }

  if (startMonth === endMonth && startYear === endYear) {
    return `${startDay}-${endDay}-${startMonth}-${startYear}`
  }

  if (startYear === endYear) {
    return `${startDay}-${startMonth}-${endDay}-${endMonth}-${startYear}`
  }

  return `${startDay}-${startMonth}-${startYear}-${endDay}-${endMonth}-${endYear}`
}

const buildUtcDate = (
  day: number,
  monthName: string,
  year: number
): Date | null => {
  const month = monthIndexFromName(monthName)
  if (month < 0) return null
  const date = new Date(Date.UTC(year, month, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return date
}

const windowFromReportDate = (reportDay: Date): EconomyReportDateRange => {
  const start = new Date(
    reportDay.getTime() -
      (ECONOMY_REPORT_HISTORY_DAYS - 1) * 24 * 60 * 60 * 1000
  )
  return {
    reportDate: toIsoDateUtc(reportDay),
    startDate: toIsoDateUtc(start),
    endDate: toIsoDateUtc(reportDay),
    slug: formatReportDateSlug(reportDay)
  }
}

/**
 * Parse classicwowforever-style slugs. Multi-day slugs use the end day as the
 * report date and expand to a fixed ~2-week lookback. Single-day slugs are the
 * preferred end-anchored form (e.g. 25-november-2026).
 */
export const parseDateRangeSlug = (
  slug: string | null | undefined
): EconomyReportDateRange | null => {
  if (!slug || typeof slug !== 'string') return null
  const parts = slug.trim().toLowerCase().split('-').filter(Boolean)
  if (parts.length < 3) return null

  let end: Date | null = null

  if (
    parts.length === 6 &&
    /^\d{4}$/.test(parts[2]) &&
    /^\d{4}$/.test(parts[5])
  ) {
    // day-month-year-day-month-year → end is the second day
    end = buildUtcDate(Number(parts[3]), parts[4], Number(parts[5]))
  } else if (
    parts.length === 5 &&
    isMonthName(parts[1]) &&
    isMonthName(parts[3]) &&
    /^\d{4}$/.test(parts[4])
  ) {
    // day-month-day-month-year
    end = buildUtcDate(Number(parts[2]), parts[3], Number(parts[4]))
  } else if (
    parts.length === 4 &&
    /^\d+$/.test(parts[0]) &&
    /^\d+$/.test(parts[1]) &&
    isMonthName(parts[2]) &&
    /^\d{4}$/.test(parts[3])
  ) {
    // day-day-month-year
    end = buildUtcDate(Number(parts[1]), parts[2], Number(parts[3]))
  } else if (
    parts.length === 3 &&
    /^\d+$/.test(parts[0]) &&
    isMonthName(parts[1]) &&
    /^\d{4}$/.test(parts[2])
  ) {
    // day-month-year (preferred end-anchored report date)
    end = buildUtcDate(Number(parts[0]), parts[1], Number(parts[2]))
  }

  if (!end) return null

  const validationError = validateEconomyReportDate(end)
  if (validationError) return null

  return windowFromReportDate(end)
}

export const validateEconomyReportDate = (reportDay: Date): string | null => {
  const today = utcToday()
  // Match API: historical windows must be fully closed UTC days.
  if (reportDay.getTime() >= today.getTime()) {
    return 'Report date must be before today UTC for historical reports'
  }
  return null
}

export const buildEconomyReportFromReportDate = (
  reportDateIso: string
): { range: EconomyReportDateRange } | { error: string } => {
  const reportDay = parseIsoDateUtc(reportDateIso)
  if (!reportDay) {
    return { error: 'Report date must use YYYY-MM-DD format' }
  }
  const validationError = validateEconomyReportDate(reportDay)
  if (validationError) {
    return { error: validationError }
  }
  return { range: windowFromReportDate(reportDay) }
}

/** @deprecated Prefer buildEconomyReportFromReportDate. */
export const buildEconomyReportDateRange = (
  _startIso: string,
  endIso: string
): { range: EconomyReportDateRange } | { error: string } =>
  buildEconomyReportFromReportDate(endIso)

export const defaultHistoricalDraftReportDate = (): string => {
  const end = new Date(utcToday().getTime() - 24 * 60 * 60 * 1000)
  return toIsoDateUtc(end)
}

/** @deprecated Prefer defaultHistoricalDraftReportDate. */
export const defaultHistoricalDraftRange = (): {
  startDate: string
  endDate: string
} => {
  const endIso = defaultHistoricalDraftReportDate()
  const built = buildEconomyReportFromReportDate(endIso)
  if ('error' in built) {
    return { startDate: endIso, endDate: endIso }
  }
  return {
    startDate: built.range.startDate,
    endDate: built.range.endDate
  }
}

export const parseDateRangeRouteParam = (
  value: unknown
): {
  rawSlug: string | null
  parsedRange: EconomyReportDateRange | null
} => {
  const rawSlug = typeof value === 'string' ? value : null
  return {
    rawSlug,
    parsedRange: parseDateRangeSlug(rawSlug)
  }
}

export const buildEconomyReportWindowFields = ({
  parsedRange,
  apiMode,
  apiStartDate,
  apiEndDate,
  apiDateRangeSlug
}: {
  parsedRange: EconomyReportDateRange | null
  apiMode?: EconomyReportMode | null
  apiStartDate?: string | null
  apiEndDate?: string | null
  apiDateRangeSlug?: string | null
}): EconomyReportWindowFields => {
  const fallbackMode: EconomyReportMode = parsedRange ? 'historical' : 'live'
  return {
    mode:
      apiMode === 'live' || apiMode === 'historical' ? apiMode : fallbackMode,
    startDate: apiStartDate ?? parsedRange?.startDate ?? null,
    endDate: apiEndDate ?? parsedRange?.endDate ?? null,
    dateRangeSlug: apiDateRangeSlug ?? parsedRange?.slug ?? null
  }
}

export const formatEconomyReportWindowCopy = ({
  mode,
  startDate,
  endDate,
  historyDays,
  liveSuffix
}: {
  mode: EconomyReportMode
  startDate?: string | null
  endDate?: string | null
  historyDays: number
  liveSuffix: string
}): string => {
  if (mode === 'historical' && startDate && endDate) {
    return `report date ${endDate} UTC (window ${startDate} → ${endDate}, prices frozen at report date)`
  }
  return `the last ${historyDays} days of ${liveSuffix}`
}

export const appendEconomyReportDateRangeSlug = (
  livePath: string,
  slug: string
): string => {
  const encodedSlug = encodeURIComponent(slug)
  const queryIndex = livePath.indexOf('?')
  if (queryIndex < 0) {
    return `${livePath}/${encodedSlug}`
  }
  return `${livePath.slice(0, queryIndex)}/${encodedSlug}${livePath.slice(
    queryIndex
  )}`
}

export const isOptionalNullableString = (value: unknown): boolean =>
  value === undefined || value === null || typeof value === 'string'

export const isEconomyReportMode = (
  value: unknown
): value is EconomyReportMode => value === 'live' || value === 'historical'
