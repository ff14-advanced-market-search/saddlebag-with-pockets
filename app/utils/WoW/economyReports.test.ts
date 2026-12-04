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

type CompactItemRow = readonly [
  itemID: number,
  itemName: string,
  minPrice: number,
  historicPrice: number,
  salesPerDay: number,
  currentMarketValue: number,
  historicMarketValue: number,
  percentChange: number,
  state: RetailEconomyReportItem['state']
]

const fromRow = ([
  itemID,
  itemName,
  minPrice,
  historicPrice,
  salesPerDay,
  currentMarketValue,
  historicMarketValue,
  percentChange,
  state
]: CompactItemRow): RetailEconomyReportItem => ({
  itemID,
  itemName,
  item_class: 7,
  item_subclass: 7,
  minPrice,
  historicPrice,
  salesPerDay,
  currentMarketValue,
  historicMarketValue,
  percentChange,
  state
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
    const bigMarkets: Array<CompactItemRow> = Array.from(
      { length: 12 },
      (_, idx) => [
        1000 + idx,
        `Big Commodity ${idx + 1}`,
        14.45,
        14.45,
        2500,
        50000000 - idx * 1000000,
        50000000 - idx * 1000000,
        0,
        'stable'
      ]
    )

    const fixtures: Array<CompactItemRow> = [
      ...bigMarkets,
      // Below sales threshold item with huge daily value should NOT enter topMarkets
      [
        1999,
        'Low Velocity Whale Commodity',
        14.45,
        14.45,
        50,
        99999999,
        99999999,
        0,
        'stable'
      ],
      // 6 crashing commodities
      [
        201,
        'Practically Pork',
        0.3,
        0.92,
        5500181,
        1650054,
        5060166,
        -67.39,
        'crashing'
      ],
      [
        202,
        'Amphibious Scrap',
        0.88,
        1.9,
        1252650,
        1102332,
        2380035,
        -53.68,
        'crashing'
      ],
      [
        203,
        'Shimmersiren',
        20.8,
        39.54,
        62123,
        1292158,
        2456343,
        -47.4,
        'crashing'
      ],
      [
        204,
        'Royal Roast',
        3.98,
        7.41,
        360250,
        1433795,
        2669452,
        -46.29,
        'crashing'
      ],
      [
        205,
        'Wildercloth',
        2,
        3.65,
        792199,
        1584398,
        2891526,
        -45.21,
        'crashing'
      ],
      [
        206,
        'Bazaar Bites',
        269,
        480,
        26026,
        7000994,
        12492480,
        -43.96,
        'crashing'
      ],
      // 6 spiking commodities
      [301, 'Large Fang', 197, 3.4, 3470, 683590, 11798, 5694.12, 'spiking'],
      [
        302,
        'Machined Gear Assembly',
        41.37,
        2.47,
        45913,
        1899420,
        113405,
        1574.9,
        'spiking'
      ],
      [
        303,
        'Empty Soul Cage',
        626.7,
        94.48,
        5711,
        3579083,
        539575,
        563.31,
        'spiking'
      ],
      [
        304,
        'Ostentatious Onyx',
        42.12,
        8.54,
        14875,
        626535,
        127032,
        393.21,
        'spiking'
      ],
      [
        305,
        'Gromsblood',
        34.11,
        7.22,
        29698,
        1012998,
        214419,
        372.44,
        'spiking'
      ],
      [
        306,
        'Extravagant Emerald',
        31.87,
        7.35,
        29432,
        937997,
        216325,
        333.61,
        'spiking'
      ]
    ]

    const report = buildRetailEconomyReport(fixtures.map(fromRow))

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
    const subSilverJunk = fromRow([
      901,
      'Sub Silver Dust',
      5,
      0.05,
      500,
      2500,
      25,
      9900,
      'spiking'
    ])
    const belowSales = fromRow([
      902,
      'Slow Reagent',
      120,
      12,
      99,
      11880,
      1188,
      900,
      'spiking'
    ])
    const lowVolume = fromRow([
      903,
      'Tiny Volume Herb',
      0.4,
      0.8,
      110,
      44,
      88,
      -50,
      'crashing'
    ])
    const genuineCrash = fromRow([
      904,
      'Hard Crash Commodity',
      0.3,
      1.5,
      200,
      60,
      300,
      -80,
      'crashing'
    ])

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
      fromRow([
        5637,
        'Large Fang',
        197,
        3.4,
        3470,
        683590,
        11798,
        5694.12,
        'spiking'
      ]),
      fromRow([
        238378,
        'Shimmersiren',
        20.8,
        39.54,
        62123,
        1292158,
        2456343,
        -47.4,
        'crashing'
      ])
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

  it('validates retail commodities responses safely including empty exceptions', () => {
    expect(
      parseRetailCommoditiesResponse({ exception: 'API rate limited' })
    ).toEqual({
      exception: 'API rate limited'
    })
    expect(parseRetailCommoditiesResponse({ exception: '' })).toEqual({
      exception: 'Unable to load retail WoW commodity market data.'
    })
    expect(parseRetailCommoditiesResponse({ exception: '   ' })).toEqual({
      exception: 'Unable to load retail WoW commodity market data.'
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

    const validItem = fromRow([
      152579,
      'Storm Silver Ore',
      14.45,
      15.68,
      1733659,
      25051372,
      27183773,
      -7.84,
      'stable'
    ])
    expect(parseRetailCommoditiesResponse({ data: [validItem] })).toEqual({
      data: [validItem]
    })
  })
})
