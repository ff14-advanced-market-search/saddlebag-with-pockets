import { describe, expect, test } from 'vitest'
import {
  appendEconomyReportDateRangeSlug,
  buildEconomyReportFromReportDate,
  formatDateRangeSlug,
  formatReportDateSlug,
  parseDateRangeSlug,
  parseIsoDateUtc,
  toIsoDateUtc
} from '~/utils/economyReportDateRange'

describe('economyReportDateRange', () => {
  test('formats end-anchored report-date slug', () => {
    const day = parseIsoDateUtc('2026-11-25')
    expect(day && formatReportDateSlug(day)).toBe('25-november-2026')
  })

  test('formats same-month classicwowforever-style slug', () => {
    const start = parseIsoDateUtc('2026-11-18')
    const end = parseIsoDateUtc('2026-11-25')
    expect(start && end && formatDateRangeSlug(start, end)).toBe(
      '18-25-november-2026'
    )
  })

  test('formats cross-month same-year slug', () => {
    const start = parseIsoDateUtc('2026-11-25')
    const end = parseIsoDateUtc('2026-12-02')
    expect(start && end && formatDateRangeSlug(start, end)).toBe(
      '25-november-2-december-2026'
    )
  })

  test('parses single-day slug as report date with 14-day lookback', () => {
    expect(parseDateRangeSlug('25-november-2026')).toEqual({
      reportDate: '2026-11-25',
      startDate: '2026-11-12',
      endDate: '2026-11-25',
      slug: '25-november-2026'
    })
  })

  test('parses legacy multi-day slugs using end as report date', () => {
    expect(parseDateRangeSlug('18-25-november-2026')).toEqual({
      reportDate: '2026-11-25',
      startDate: '2026-11-12',
      endDate: '2026-11-25',
      slug: '25-november-2026'
    })
    expect(parseDateRangeSlug('25-november-2-december-2026')).toEqual({
      reportDate: '2026-12-02',
      startDate: '2026-11-19',
      endDate: '2026-12-02',
      slug: '2-december-2026'
    })
  })

  test('rejects invalid report dates', () => {
    expect(parseDateRangeSlug('not-a-slug')).toBeNull()
    expect(buildEconomyReportFromReportDate('2026-11-25').range.slug).toBe(
      '25-november-2026'
    )
    expect(buildEconomyReportFromReportDate('not-a-date')).toEqual({
      error: 'Report date must use YYYY-MM-DD format'
    })
  })

  test('round-trips iso dates in UTC', () => {
    const iso = '2026-03-09'
    const parsed = parseIsoDateUtc(iso)
    expect(parsed && toIsoDateUtc(parsed)).toBe(iso)
  })

  test('appends date-range slug before live query string', () => {
    expect(
      appendEconomyReportDateRangeSlug(
        '/wow/economy-reports?region=NA',
        '25-november-2026'
      )
    ).toBe('/wow/economy-reports/25-november-2026?region=NA')
    expect(
      appendEconomyReportDateRangeSlug(
        '/wow-forever/economy-reports',
        '25-november-2026'
      )
    ).toBe('/wow-forever/economy-reports/25-november-2026')
  })
})
