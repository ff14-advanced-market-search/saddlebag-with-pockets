import { describe, expect, it } from 'vitest'
import {
  buildRetailEconomyReport,
  buildRetailEconomyReportPath,
  buildRetailEconomyReportPdfFilename,
  buildRetailItemDataHref,
  buildRetailMarketshareHref,
  formatRetailEconomyReportSummary,
  formatRetailGold,
  formatRetailPercentChange,
  formatRetailSalesPerDay,
  getRetailCommodityRealmId,
  isEligibleRetailPriceMover,
  normalizeRetailRegion,
  parseRetailCommoditiesResponse,
  type RetailEconomyReportItem
} from './economyReports'

const makeItem = (
  overrides: Partial<RetailEconomyReportItem> & {
    itemID: number
    itemName: string
  }
): RetailEconomyReportItem => ({
  item_class: 7,
  item_subclass: 7,
  minPrice: 14.45,
  historicPrice: 12.0,
  salesPerDay: 2500,
  currentMarketValue: 36125,
  historicMarketValue: 30000,
  percentChange: 20.42,
  state: 'increasing',
  ...overrides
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

  it('selects Top 10 biggest markets, Top 5 crashing, and Top 5 spiking', () => {
    const items: Array<RetailEconomyReportItem> = [
      ...Array.from({ length: 12 }, (_, idx) =>
        makeItem({
          itemID: 1000 + idx,
          itemName: `Big Commodity ${idx + 1}`,
          currentMarketValue: 50000000 - idx * 1000000,
          historicMarketValue: 50000000 - idx * 1000000,
          percentChange: 0,
          state: 'stable'
        })
      ),
      // Below sales threshold item with huge daily value should NOT enter topMarkets
      makeItem({
        itemID: 1999,
        itemName: 'Low Velocity Whale Commodity',
        salesPerDay: 50,
        currentMarketValue: 99999999,
        historicMarketValue: 99999999,
        percentChange: 0,
        state: 'stable'
      }),
      // 6 crashing commodities
      makeItem({
        itemID: 201,
        itemName: 'Practically Pork',
        minPrice: 0.3,
        historicPrice: 0.92,
        salesPerDay: 5500181,
        currentMarketValue: 1650054,
        historicMarketValue: 5060166,
        percentChange: -67.39,
        state: 'crashing'
      }),
      makeItem({
        itemID: 202,
        itemName: 'Amphibious Scrap',
        minPrice: 0.88,
        historicPrice: 1.9,
        salesPerDay: 1252650,
        currentMarketValue: 1102332,
        historicMarketValue: 2380035,
        percentChange: -53.68,
        state: 'crashing'
      }),
      makeItem({
        itemID: 203,
        itemName: 'Shimmersiren',
        minPrice: 20.8,
        historicPrice: 39.54,
        salesPerDay: 62123,
        currentMarketValue: 1292158,
        historicMarketValue: 2456343,
        percentChange: -47.4,
        state: 'crashing'
      }),
      makeItem({
        itemID: 204,
        itemName: 'Royal Roast',
        minPrice: 3.98,
        historicPrice: 7.41,
        salesPerDay: 360250,
        currentMarketValue: 1433795,
        historicMarketValue: 2669452,
        percentChange: -46.29,
        state: 'crashing'
      }),
      makeItem({
        itemID: 205,
        itemName: 'Wildercloth',
        minPrice: 2,
        historicPrice: 3.65,
        salesPerDay: 792199,
        currentMarketValue: 1584398,
        historicMarketValue: 2891526,
        percentChange: -45.21,
        state: 'crashing'
      }),
      makeItem({
        itemID: 206,
        itemName: 'Bazaar Bites',
        minPrice: 269,
        historicPrice: 480,
        salesPerDay: 26026,
        currentMarketValue: 7000994,
        historicMarketValue: 12492480,
        percentChange: -43.96,
        state: 'crashing'
      }),
      // 6 spiking commodities
      makeItem({
        itemID: 301,
        itemName: 'Large Fang',
        minPrice: 197,
        historicPrice: 3.4,
        salesPerDay: 3470,
        currentMarketValue: 683590,
        historicMarketValue: 11798,
        percentChange: 5694.12,
        state: 'spiking'
      }),
      makeItem({
        itemID: 302,
        itemName: 'Machined Gear Assembly',
        minPrice: 41.37,
        historicPrice: 2.47,
        salesPerDay: 45913,
        currentMarketValue: 1899420,
        historicMarketValue: 113405,
        percentChange: 1574.9,
        state: 'spiking'
      }),
      makeItem({
        itemID: 303,
        itemName: 'Empty Soul Cage',
        minPrice: 626.7,
        historicPrice: 94.48,
        salesPerDay: 5711,
        currentMarketValue: 3579083,
        historicMarketValue: 539575,
        percentChange: 563.31,
        state: 'spiking'
      }),
      makeItem({
        itemID: 304,
        itemName: 'Ostentatious Onyx',
        minPrice: 42.12,
        historicPrice: 8.54,
        salesPerDay: 14875,
        currentMarketValue: 626535,
        historicMarketValue: 127032,
        percentChange: 393.21,
        state: 'spiking'
      }),
      makeItem({
        itemID: 305,
        itemName: 'Gromsblood',
        minPrice: 34.11,
        historicPrice: 7.22,
        salesPerDay: 29698,
        currentMarketValue: 1012998,
        historicMarketValue: 214419,
        percentChange: 372.44,
        state: 'spiking'
      }),
      makeItem({
        itemID: 306,
        itemName: 'Extravagant Emerald',
        minPrice: 31.87,
        historicPrice: 7.35,
        salesPerDay: 29432,
        currentMarketValue: 937997,
        historicMarketValue: 216325,
        percentChange: 333.61,
        state: 'spiking'
      })
    ]

    const report = buildRetailEconomyReport(items)

    expect(report.topMarkets).toHaveLength(10)
    expect(report.topMarkets[0].itemName).toBe('Big Commodity 1')
    expect(report.topMarkets[9].itemName).toBe('Big Commodity 10')
    expect(report.topMarkets.map((item) => item.itemID)).not.toContain(1999)

    expect(report.topCrashing.map((item) => item.itemName)).toEqual([
      'Practically Pork',
      'Amphibious Scrap',
      'Shimmersiren',
      'Royal Roast',
      'Wildercloth'
    ])

    expect(report.topSpiking.map((item) => item.itemName)).toEqual([
      'Large Fang',
      'Machined Gear Assembly',
      'Empty Soul Cage',
      'Ostentatious Onyx',
      'Gromsblood'
    ])
  })

  it('filters out sub-silver junk, low-velocity items, and low-volume outliers from movers', () => {
    const subSilverJunk = makeItem({
      itemID: 901,
      itemName: 'Sub Silver Dust',
      minPrice: 5,
      historicPrice: 0.05,
      salesPerDay: 500,
      currentMarketValue: 2500,
      historicMarketValue: 25,
      percentChange: 9900,
      state: 'spiking'
    })

    const belowSales = makeItem({
      itemID: 902,
      itemName: 'Slow Reagent',
      minPrice: 120,
      historicPrice: 12,
      salesPerDay: 99,
      currentMarketValue: 11880,
      historicMarketValue: 1188,
      percentChange: 900,
      state: 'spiking'
    })

    const lowVolume = makeItem({
      itemID: 903,
      itemName: 'Tiny Volume Herb',
      minPrice: 0.4,
      historicPrice: 0.8,
      salesPerDay: 110,
      currentMarketValue: 44,
      historicMarketValue: 88,
      percentChange: -50,
      state: 'crashing'
    })

    const genuineCrash = makeItem({
      itemID: 904,
      itemName: 'Hard Crash Commodity',
      minPrice: 0.3,
      historicPrice: 1.5,
      salesPerDay: 200,
      currentMarketValue: 60,
      historicMarketValue: 300,
      percentChange: -80,
      state: 'crashing'
    })

    expect(isEligibleRetailPriceMover(subSilverJunk)).toBe(false)
    expect(isEligibleRetailPriceMover(belowSales)).toBe(false)
    expect(isEligibleRetailPriceMover(lowVolume)).toBe(false)
    expect(isEligibleRetailPriceMover(genuineCrash)).toBe(true)

    const report = buildRetailEconomyReport([
      subSilverJunk,
      belowSales,
      lowVolume,
      genuineCrash
    ])
    expect(report.topSpiking).toEqual([])
    expect(report.topCrashing.map((item) => item.itemID)).toEqual([904])
  })

  it('formats retail gold, percent changes, sales/day, and plain summary without Reddit copy', () => {
    expect(formatRetailGold(25051372)).toBe('25,051,372g')
    expect(formatRetailGold(14.45)).toBe('14.45g')
    expect(formatRetailGold(0.47)).toBe('0.47g')
    expect(formatRetailGold(-0.0001)).toBe('0g')
    expect(formatRetailGold(Number.NaN)).toBe('—')

    expect(formatRetailPercentChange(5694.12)).toBe('+5,694.12%')
    expect(formatRetailPercentChange(-47.4)).toBe('-47.4%')
    expect(formatRetailPercentChange(-0.001)).toBe('0%')
    expect(formatRetailSalesPerDay(1733659)).toBe('1,733,659')

    const report = buildRetailEconomyReport([
      makeItem({
        itemID: 5637,
        itemName: 'Large Fang',
        minPrice: 197,
        historicPrice: 3.4,
        salesPerDay: 3470,
        currentMarketValue: 683590,
        historicMarketValue: 11798,
        percentChange: 5694.12,
        state: 'spiking'
      }),
      makeItem({
        itemID: 238378,
        itemName: 'Shimmersiren',
        minPrice: 20.8,
        historicPrice: 39.54,
        salesPerDay: 62123,
        currentMarketValue: 1292158,
        historicMarketValue: 2456343,
        percentChange: -47.4,
        state: 'crashing'
      })
    ])

    const summary = formatRetailEconomyReportSummary({
      region: 'EU',
      report,
      shareUrl: 'https://saddlebagexchange.com/wow/economy-reports?region=EU'
    })

    expect(summary).toContain(
      'WoW Retail Commodities Economy Report — EU Region'
    )
    expect(summary).toContain('Minimum 100+ est. sales/day')
    expect(summary).toContain('Large Fang: 3.4g -> 197g (+5,694.12%)')
    expect(summary).toContain('Shimmersiren: 39.54g -> 20.8g (-47.4%)')
    expect(summary).toContain('1,292,158g/day (20.8g vs 39.54g, -47.4%)')
    expect(summary).toContain(
      'https://saddlebagexchange.com/wow/economy-reports?region=EU'
    )
    expect(summary.toLowerCase()).not.toContain('reddit')
  })

  it('validates retail commodities responses safely', () => {
    expect(
      parseRetailCommoditiesResponse({ exception: 'API rate limited' })
    ).toEqual({
      exception: 'API rate limited'
    })
    expect(parseRetailCommoditiesResponse(null)).toEqual({
      exception: 'Invalid retail marketshare response'
    })
    expect(
      parseRetailCommoditiesResponse({
        data: [{ bad: true }]
      })
    ).toEqual({
      exception: 'Invalid retail marketshare item data'
    })

    const validItem = makeItem({ itemID: 152579, itemName: 'Storm Silver Ore' })
    expect(parseRetailCommoditiesResponse({ data: [validItem] })).toEqual({
      data: [validItem]
    })
  })
})
