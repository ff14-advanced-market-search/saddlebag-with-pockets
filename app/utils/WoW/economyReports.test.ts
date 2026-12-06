import { describe, expect, it } from 'vitest'
import type { RetailEconomyReportItem } from '~/requests/WoW/EconomyReports'
import {
  buildRetailEconomyReportPath,
  buildRetailEconomyReportPdfFilename,
  buildRetailItemDataHref,
  buildRetailMarketshareHref,
  formatRetailEconomyReportSummary,
  formatRetailGold,
  formatRetailPercentChange,
  formatRetailQuantity,
  formatRetailSaleRate,
  formatRetailSalesPerDay,
  getRetailCommodityRealmId,
  normalizeRetailRegion,
  type RetailEconomyReport
} from './economyReports'

const makeItem = (
  overrides: {
    itemID: number
    itemName: string
  } & Partial<Omit<RetailEconomyReportItem, 'itemID' | 'itemName'>>
): RetailEconomyReportItem => ({
  item_class: 7,
  item_subclass: 9,
  minPrice: 2,
  historicPrice: 1,
  saleRate: 0.5,
  salesPerDay: 120,
  currentQuantity: 240,
  regionalQuantity: 240,
  avgQuantity: 200,
  quantityPercentChange: 20,
  quantityState: 'increasing',
  currentMarketValue: 240,
  historicMarketValue: 120,
  percentChange: 100,
  state: 'spiking',
  history: [
    { t: 2026112012, p: 1, q: 200, delta: 0 },
    { t: 2026112013, p: 1.2, q: 210, delta: 20 },
    { t: 2026112112, p: 2, q: 240, delta: 66.67 }
  ],
  historyDays: 14,
  link: `https://saddlebagexchange.com/wow/item-data/${overrides.itemID}`,
  priceBaseline: 'blizzard_2w_commodity_min_price',
  quantityBaseline: 'blizzard_2w_commodity_quantity',
  ...overrides
})

const sampleReport = (): RetailEconomyReport => ({
  historyDays: 14,
  historyHours: 336,
  priceBaseline: 'blizzard_2w_commodity_min_price',
  quantityBaseline: 'blizzard_2w_commodity_quantity',
  topMarkets: [
    makeItem({
      itemID: 1,
      itemName: 'Big Market',
      currentMarketValue: 5000,
      historicMarketValue: 4000,
      minPrice: 5,
      historicPrice: 4,
      percentChange: 25,
      state: 'increasing'
    })
  ],
  topSpiking: [
    makeItem({
      itemID: 2,
      itemName: 'Spike Herb',
      minPrice: 3,
      historicPrice: 1,
      percentChange: 200,
      state: 'spiking'
    })
  ],
  topCrashing: [
    makeItem({
      itemID: 3,
      itemName: 'Crash Ore',
      minPrice: 1,
      historicPrice: 4,
      percentChange: -75,
      state: 'crashing',
      currentMarketValue: 120,
      historicMarketValue: 480
    })
  ],
  topQuantitySurplus: [
    makeItem({
      itemID: 4,
      itemName: 'Surplus Cloth',
      avgQuantity: 100,
      regionalQuantity: 300,
      quantityPercentChange: 200,
      quantityState: 'spiking'
    })
  ],
  topQuantityShortage: [
    makeItem({
      itemID: 5,
      itemName: 'Shortage Leather',
      avgQuantity: 400,
      regionalQuantity: 100,
      quantityPercentChange: -75,
      quantityState: 'crashing'
    })
  ],
  eligiblePriceMoverCount: 2,
  eligibleQuantityMoverCount: 2,
  totalItemsEvaluated: 5
})

describe('Retail WoW commodities economy reports helpers', () => {
  it('normalizes regions and builds shareable, marketshare, item, and PDF paths', () => {
    expect(normalizeRetailRegion('us')).toBe('NA')
    expect(normalizeRetailRegion('NA')).toBe('NA')
    expect(normalizeRetailRegion('eu')).toBe('EU')
    expect(normalizeRetailRegion('KR')).toBeNull()
    expect(normalizeRetailRegion(null)).toBeNull()

    expect(getRetailCommodityRealmId('NA')).toBe(3678)
    expect(getRetailCommodityRealmId('EU')).toBe(604)

    expect(buildRetailEconomyReportPath('EU')).toBe(
      '/wow/economy-reports?region=EU'
    )
    expect(buildRetailEconomyReportPath('EU', '18-25-november-2026')).toBe(
      '/wow/economy-reports/18-25-november-2026?region=EU'
    )
    expect(buildRetailEconomyReportPath('EU', '18-25-november-2026#x')).toBe(
      '/wow/economy-reports/18-25-november-2026%23x?region=EU'
    )
    expect(buildRetailMarketshareHref('NA')).toBe(
      '/wow/marketshare?region=NA&commodity=on&desiredSalesPerDay=100'
    )
    expect(buildRetailItemDataHref(152579, 'EU')).toBe(
      '/wow/item-data/152579?region=EU&homeRealmId=604'
    )
    expect(
      buildRetailEconomyReportPdfFilename(
        'EU',
        new Date('2026-12-03T18:00:00Z')
      )
    ).toBe('wow-retail-commodities-economy-report-eu-2026-12-03.pdf')
  })

  it('formats gold, percents, sales, sale rate, and quantity', () => {
    expect(formatRetailGold(14.456)).toBe('14.46g')
    expect(formatRetailPercentChange(12.5)).toBe('+12.5%')
    expect(formatRetailPercentChange(-7.84)).toBe('-7.84%')
    expect(formatRetailSalesPerDay(1733659)).toBe('1,733,659')
    expect(formatRetailSaleRate(0.822)).toBe('0.822')
    expect(formatRetailSaleRate(0.5)).toBe('0.50')
    expect(formatRetailSaleRate(undefined)).toBe('—')
    expect(formatRetailQuantity(12345.6)).toBe('12,346')
  })

  it('formats clipboard summary with price and quantity movers vs Blizzard history', () => {
    const summary = formatRetailEconomyReportSummary({
      region: 'NA',
      report: sampleReport(),
      shareUrl: 'https://saddlebagexchange.com/wow/economy-reports'
    })

    expect(summary).toContain(
      'WoW Retail Commodities Economy Report — NA Region'
    )
    expect(summary).toContain(
      'last 14 days of Blizzard commodity AH history (Shortage Futures series)'
    )
    expect(summary).toContain('Top 5 Spiking:')
    expect(summary).toContain('Spike Herb: 1g -> 3g (+200%)')
    expect(summary).toContain('Top 5 Crashing:')
    expect(summary).toContain('Crash Ore: 4g -> 1g (-75%)')
    expect(summary).toContain('Top 5 Quantity Surplus:')
    expect(summary).toContain('Surplus Cloth: qty 100 -> 300 (+200%)')
    expect(summary).toContain('Top 5 Quantity Shortage:')
    expect(summary).toContain('Shortage Leather: qty 400 -> 100 (-75%)')
    expect(summary).toContain('Top 10 Biggest Markets')
    expect(summary).toContain('Big Market: 5,000g/day')
  })

  it('formats historical clipboard summary with selected date boundaries', () => {
    const summary = formatRetailEconomyReportSummary({
      region: 'NA',
      report: { ...sampleReport(), historyDays: 14 },
      shareUrl:
        'https://saddlebagexchange.com/wow/economy-reports/25-november-2026',
      mode: 'historical',
      startDate: '2026-11-12',
      endDate: '2026-11-25'
    })

    expect(summary).toContain(
      'report date 2026-11-25 UTC (window 2026-11-12 → 2026-11-25, prices frozen at report date)'
    )
    expect(summary).not.toContain('last 14 days')
  })
})
