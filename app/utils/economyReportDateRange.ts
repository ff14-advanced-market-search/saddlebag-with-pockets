export const ECONOMY_REPORT_MIN_RANGE_DAYS = 2
export const ECONOMY_REPORT_MAX_RANGE_DAYS = 31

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

export const formatDateRangeSlug = (start: Date, end: Date): string => {
  const startDay = start.getUTCDate()
  const endDay = end.getUTCDate()
  const startMonth = MONTH_NAMES[start.getUTCMonth()]
  const endMonth = MONTH_NAMES[end.getUTCMonth()]
  const startYear = start.getUTCFullYear()
  const endYear = end.getUTCFullYear()

  if (toIsoDateUtc(start) === toIsoDateUtc(end)) {
    return `${startDay}-${startMonth}-${startYear}`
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

/**
 * Parse classicwowforever-style slugs such as:
 * - 18-25-november-2026
 * - 25-november-2-december-2026
 * - 25-november-2026-2-january-2027
 */
export const parseDateRangeSlug = (
  slug: string | null | undefined
): EconomyReportDateRange | null => {
  if (!slug || typeof slug !== 'string') return null
  const parts = slug.trim().toLowerCase().split('-').filter(Boolean)
  if (parts.length < 3) return null

  let start: Date | null = null
  let end: Date | null = null

  if (
    parts.length === 6 &&
    /^\d{4}$/.test(parts[2]) &&
    /^\d{4}$/.test(parts[5])
  ) {
    // day-month-year-day-month-year
    start = buildUtcDate(Number(parts[0]), parts[1], Number(parts[2]))
    end = buildUtcDate(Number(parts[3]), parts[4], Number(parts[5]))
  } else if (
    parts.length === 5 &&
    isMonthName(parts[1]) &&
    isMonthName(parts[3]) &&
    /^\d{4}$/.test(parts[4])
  ) {
    // day-month-day-month-year
    start = buildUtcDate(Number(parts[0]), parts[1], Number(parts[4]))
    end = buildUtcDate(Number(parts[2]), parts[3], Number(parts[4]))
  } else if (
    parts.length === 4 &&
    /^\d+$/.test(parts[0]) &&
    /^\d+$/.test(parts[1]) &&
    isMonthName(parts[2]) &&
    /^\d{4}$/.test(parts[3])
  ) {
    // day-day-month-year
    start = buildUtcDate(Number(parts[0]), parts[2], Number(parts[3]))
    end = buildUtcDate(Number(parts[1]), parts[2], Number(parts[3]))
  } else if (
    parts.length === 3 &&
    /^\d+$/.test(parts[0]) &&
    isMonthName(parts[1]) &&
    /^\d{4}$/.test(parts[2])
  ) {
    // day-month-year
    start = buildUtcDate(Number(parts[0]), parts[1], Number(parts[2]))
    end = start
  }

  if (!start || !end) return null

  const validationError = validateEconomyReportDateRange(start, end)
  if (validationError) return null

  return {
    startDate: toIsoDateUtc(start),
    endDate: toIsoDateUtc(end),
    slug: formatDateRangeSlug(start, end)
  }
}

export const validateEconomyReportDateRange = (
  start: Date,
  end: Date
): string | null => {
  if (end.getTime() < start.getTime()) {
    return 'End date must be on or after start date'
  }
  const today = utcToday()
  // Match API: historical windows must be fully closed UTC days.
  if (end.getTime() >= today.getTime()) {
    return 'End date must be before today UTC for historical reports'
  }
  const spanDays =
    Math.floor((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1
  if (spanDays < ECONOMY_REPORT_MIN_RANGE_DAYS) {
    return `Date range must cover at least ${ECONOMY_REPORT_MIN_RANGE_DAYS} UTC days`
  }
  if (spanDays > ECONOMY_REPORT_MAX_RANGE_DAYS) {
    return `Date range cannot exceed ${ECONOMY_REPORT_MAX_RANGE_DAYS} UTC days`
  }
  return null
}

export const buildEconomyReportDateRange = (
  startIso: string,
  endIso: string
): { range: EconomyReportDateRange } | { error: string } => {
  const start = parseIsoDateUtc(startIso)
  const end = parseIsoDateUtc(endIso)
  if (!start || !end) {
    return { error: 'Dates must use YYYY-MM-DD format' }
  }
  const validationError = validateEconomyReportDateRange(start, end)
  if (validationError) {
    return { error: validationError }
  }
  return {
    range: {
      startDate: toIsoDateUtc(start),
      endDate: toIsoDateUtc(end),
      slug: formatDateRangeSlug(start, end)
    }
  }
}

export const defaultHistoricalDraftRange = (): {
  startDate: string
  endDate: string
} => {
  const end = new Date(utcToday().getTime() - 24 * 60 * 60 * 1000)
  const start = new Date(end.getTime() - 6 * 24 * 60 * 60 * 1000)
  return {
    startDate: toIsoDateUtc(start),
    endDate: toIsoDateUtc(end)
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
    return `historical window ${startDate} → ${endDate} UTC (prices frozen at end of range)`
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
