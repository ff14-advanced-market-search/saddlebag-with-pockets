import { describe, expect, it } from 'vitest'
import {
  buildEconomyHistoryAxisCategories,
  economyHistoryAxisLabelStep,
  formatEconomyHistoryAxisLabel,
  formatEconomyHistoryTimestamp,
  isHourlyEconomyHistorySeries,
  parseEconomyHistoryTimestamp
} from './economyHistoryChart'

describe('economyHistoryChart timestamps', () => {
  it('parses daily YYYYMMDD and YYYYMMDD00 without inventing hours for 8-digit keys', () => {
    expect(parseEconomyHistoryTimestamp(20261120)).toEqual({
      year: '2026',
      month: '11',
      day: '20',
      hour: null
    })
    expect(parseEconomyHistoryTimestamp(2026112000)).toEqual({
      year: '2026',
      month: '11',
      day: '20',
      hour: '00'
    })
  })

  it('parses hourly YYYYMMDDHH', () => {
    expect(parseEconomyHistoryTimestamp(2026112014)).toEqual({
      year: '2026',
      month: '11',
      day: '20',
      hour: '14'
    })
    expect(
      formatEconomyHistoryTimestamp(2026112014, { includeHour: true })
    ).toBe('2026-11-20 14:00')
    expect(formatEconomyHistoryTimestamp(2026112014)).toBe('2026-11-20')
  })

  it('detects hourly series by nonzero hours or repeated calendar days', () => {
    expect(
      isHourlyEconomyHistorySeries([
        { t: 2026112000 },
        { t: 2026112100 },
        { t: 2026112200 }
      ])
    ).toBe(false)

    expect(
      isHourlyEconomyHistorySeries([
        { t: 2026112012 },
        { t: 2026112013 },
        { t: 2026112014 },
        { t: 2026112112 }
      ])
    ).toBe(true)

    // Midnight-crossing sparse hourly pair must stay hourly.
    expect(
      isHourlyEconomyHistorySeries([{ t: 2026112023 }, { t: 2026112100 }])
    ).toBe(true)
  })

  it('uses denser day-scale axis labels for a full ~14d hourly window', () => {
    const startMs = Date.UTC(2026, 10, 20, 0)
    const hourlyPoints = Array.from({ length: 336 }, (_, index) => {
      const stamp = new Date(startMs + index * 3_600_000)
      const y = stamp.getUTCFullYear()
      const m = String(stamp.getUTCMonth() + 1).padStart(2, '0')
      const d = String(stamp.getUTCDate()).padStart(2, '0')
      const h = String(stamp.getUTCHours()).padStart(2, '0')
      return { t: Number(`${y}${m}${d}${h}`) }
    })

    expect(isHourlyEconomyHistorySeries(hourlyPoints)).toBe(true)
    expect(economyHistoryAxisLabelStep(hourlyPoints.length, true)).toBe(24)

    const { categories, labelStep, hourly } =
      buildEconomyHistoryAxisCategories(hourlyPoints)
    expect(hourly).toBe(true)
    expect(labelStep).toBe(24)
    expect(categories[0]).toBe('2026-11-20')
    expect(categories[24]).toBe('2026-11-21')
    expect(
      formatEconomyHistoryAxisLabel(hourlyPoints[0].t, {
        hourly: true,
        labelStep: 24
      })
    ).toBe('2026-11-20')
    expect(
      formatEconomyHistoryTimestamp(hourlyPoints[14].t, { includeHour: true })
    ).toBe('2026-11-20 14:00')
  })

  it('keeps daily Forever-style categories as YYYY-MM-DD', () => {
    const daily = [{ t: 2026112000 }, { t: 2026112700 }, { t: 2026120400 }]
    const { categories, labelStep, hourly } =
      buildEconomyHistoryAxisCategories(daily)
    expect(hourly).toBe(false)
    expect(labelStep).toBe(1)
    expect(categories).toEqual(['2026-11-20', '2026-11-27', '2026-12-04'])
  })
})
