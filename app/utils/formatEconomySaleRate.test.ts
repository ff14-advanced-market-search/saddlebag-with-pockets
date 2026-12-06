import { describe, expect, it } from 'vitest'
import { formatEconomySaleRate } from './formatEconomySaleRate'

describe('formatEconomySaleRate', () => {
  it('formats TSM rates like Forever/Retail economy tables', () => {
    expect(formatEconomySaleRate(0.822)).toBe('0.822')
    expect(formatEconomySaleRate(0.5)).toBe('0.50')
    expect(formatEconomySaleRate(undefined)).toBe('—')
    expect(formatEconomySaleRate(Number.NaN)).toBe('—')
  })
})
