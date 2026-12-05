import { describe, expect, test } from 'vitest'
import {
  appendEconomyReportDateRangeSlug,
  buildEconomyReportDateRange,
  formatDateRangeSlug,
  parseDateRangeSlug,
  parseIsoDateUtc,
  toIsoDateUtc
} from '~/utils/economyReportDateRange'

describe('economyReportDateRange', () => {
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

  test('parses same-month and cross-month slugs', () => {
    expect(parseDateRangeSlug('18-25-november-2026')).toEqual({
      startDate: '2026-11-18',
      endDate: '2026-11-25',
      slug: '18-25-november-2026'
    })
    expect(parseDateRangeSlug('25-november-2-december-2026')).toEqual({
      startDate: '2026-11-25',
      endDate: '2026-12-02',
      slug: '25-november-2-december-2026'
    })
  })

  test('rejects invalid and too-short ranges', () => {
    expect(parseDateRangeSlug('not-a-slug')).toBeNull()
    expect(parseDateRangeSlug('18-november-2026')).toBeNull()
    expect(buildEconomyReportDateRange('2026-11-25', '2026-11-18')).toEqual({
      error: 'End date must be on or after start date'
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
        '18-25-november-2026'
      )
    ).toBe('/wow/economy-reports/18-25-november-2026?region=NA')
    expect(
      appendEconomyReportDateRangeSlug(
        '/wow-forever/economy-reports',
        '18-25-november-2026'
      )
    ).toBe('/wow-forever/economy-reports/18-25-november-2026')
    expect(
      appendEconomyReportDateRangeSlug(
        '/wow/economy-reports?region=NA',
        '18-25-november-2026#x'
      )
    ).toBe('/wow/economy-reports/18-25-november-2026%23x?region=NA')
  })
})
