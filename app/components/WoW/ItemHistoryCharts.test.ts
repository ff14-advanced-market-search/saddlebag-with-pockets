import { describe, expect, it } from 'vitest'
import { format, subHours } from 'date-fns'
import { buildItemHistoryCategories } from './ItemHistoryCharts'

describe('buildItemHistoryCategories', () => {
  const now = new Date('2026-12-05T18:00:00.000Z')
  const label = (hoursAgo: number) =>
    format(subHours(now, hoursAgo), 'MM/dd h aaaa')

  it('uses 1 hour per index by default on the hourly path', () => {
    const categories = buildItemHistoryCategories('hourly', 3, now)
    expect(categories).toEqual([label(3), label(2), label(1)])
  })

  it('uses 2 hours per index for Retail every-other-hour series', () => {
    const length = 168
    const categories = buildItemHistoryCategories('hourly', length, now, 2)
    expect(categories).toHaveLength(length)
    expect(categories[0]).toBe(label(length * 2))
    expect(categories[length - 1]).toBe(label(2))
  })

  it('keeps Forever daily axis independent of hoursPerPoint', () => {
    const withDefault = buildItemHistoryCategories('daily', 14, now)
    const withTwo = buildItemHistoryCategories('daily', 14, now, 2)
    expect(withTwo).toEqual(withDefault)
    expect(withDefault).toHaveLength(14)
  })
})
