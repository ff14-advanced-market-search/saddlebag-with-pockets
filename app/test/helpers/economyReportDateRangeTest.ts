import type { vi } from 'vitest'
import { expect } from 'vitest'

/** End-anchored report-date slug (preferred). */
export const HISTORICAL_DATE_RANGE_SLUG = '25-november-2026'
/** Legacy multi-day slug still accepted; end day becomes the report date. */
export const HISTORICAL_LEGACY_DATE_RANGE_SLUG = '18-25-november-2026'
export const HISTORICAL_REPORT_DATE = '2026-11-25'
export const HISTORICAL_START_DATE = '2026-11-12'
export const HISTORICAL_END_DATE = '2026-11-25'

export const withHistoricalDates = <T extends Record<string, unknown>>(
  report: T
): T & {
  mode: 'historical'
  historyDays: number
  startDate: string
  endDate: string
  dateRangeSlug: string
} => ({
  ...report,
  mode: 'historical',
  historyDays: 14,
  startDate: HISTORICAL_START_DATE,
  endDate: HISTORICAL_END_DATE,
  dateRangeSlug: HISTORICAL_DATE_RANGE_SLUG
})

export const expectHistoricalDateRangeRequest = (
  fetchMock: ReturnType<typeof vi.fn>
) => {
  expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({
    report_date: HISTORICAL_REPORT_DATE
  })
}
