import { describe, expect, it } from 'vitest'
import type { ForeverEconomyReportItem } from '~/requests/WoWForever/EconomyReports'
import { WOW_FOREVER_MARKETS } from '~/utils/WoWForever'
import {
  buildForeverEconomyReport,
  buildForeverEconomyReportPath,
  formatForeverEconomyReportSummary,
  formatPercentChange,
  formatSaleRate,
  getForeverAuctionHouseId,
  isEligiblePriceMover,
  isEligibleQuantityMover,
  normalizeForeverRegion,
  parseForeverAuctionHouse
} from './economyReports'

const makeItem = (
  overrides: {
    itemID: number
    itemName: string
  } & Partial<Omit<ForeverEconomyReportItem, 'itemID' | 'itemName'>>
): ForeverEconomyReportItem => ({
  item_type: 'commodity',
  item_class: 7,
  item_subclass: 9,
  minPrice: 1.25,
  historicPrice: 1.0,
  saleRate: 0.5,
  salesPerDay: 120,
  currentQuantity: 240,
  regionalQuantity: 240,
  avgQuantity: 200,
  quantityPercentChange: 20,
  quantityState: 'increasing',
  currentMarketValue: 150,
  historicMarketValue: 120,
  percentChange: 25,
  state: 'increasing',
  history: [
    { t: 2026112000, p: 1.0, q: 200, delta: 0 },
    { t: 2026112100, p: 1.25, q: 240, delta: 25 }
  ],
  historyDays: 14,
  link: `https://saddlebagexchange.com/wow-forever/item-data/${overrides.itemID}`,
  auctionHouseId: 111,
  auctionHouseName: 'Alliance Auction House',
  faction: 'alliance',
  gameType: 'normal',
  priceBaseline: 'blizzard_2w_regional_median',
  ...overrides
})

describe('WoW Forever economy reports helpers', () => {
  it('maps every enabled Forever auction house id bidirectionally', () => {
    for (const market of WOW_FOREVER_MARKETS) {
      const { ruleset, faction } = parseForeverAuctionHouse(market.id)
      expect(getForeverAuctionHouseId(ruleset, faction)).toBe(market.id)
    }
  })

  it('normalizes region params and builds shareable paths', () => {
    expect(normalizeForeverRegion('us')).toBe('NA')
    expect(normalizeForeverRegion('NA')).toBe('NA')
    expect(normalizeForeverRegion('eu')).toBe('EU')
    expect(normalizeForeverRegion('KR')).toBeNull()
    expect(normalizeForeverRegion(null)).toBeNull()

    expect(buildForeverEconomyReportPath('EU', 110)).toBe(
      '/wow-forever/economy-reports?region=EU&auctionHouseId=110'
    )
    expect(
      buildForeverEconomyReportPath('EU', 110, '18-25-november-2026')
    ).toBe(
      '/wow-forever/economy-reports/18-25-november-2026?region=EU&auctionHouseId=110'
    )
    expect(
      buildForeverEconomyReportPath('EU', 110, '18-25-november-2026#x')
    ).toBe(
      '/wow-forever/economy-reports/18-25-november-2026%23x?region=EU&auctionHouseId=110'
    )
  })

  it('selects Top 10 biggest markets, Top 5 crashing/spiking, and quantity movers', () => {
    const items: ForeverEconomyReportItem[] = [
      ...Array.from({ length: 12 }, (_, idx) =>
        makeItem({
          itemID: 100 + idx,
          itemName: `Big Market ${idx + 1}`,
          currentMarketValue: 2000 - idx * 50,
          historicMarketValue: 2000 - idx * 50,
          percentChange: 0,
          quantityPercentChange: 0,
          state: 'stable',
          quantityState: 'stable'
        })
      ),
      makeItem({
        itemID: 201,
        itemName: 'Righteous Orb',
        minPrice: 7.0025,
        historicPrice: 20.0,
        salesPerDay: 105,
        currentMarketValue: 735.2625,
        historicMarketValue: 2100.0,
        percentChange: -64.99,
        state: 'crashing'
      }),
      makeItem({
        itemID: 202,
        itemName: 'Black Dragonscale',
        minPrice: 0.36,
        historicPrice: 1.05,
        salesPerDay: 350,
        currentMarketValue: 126,
        historicMarketValue: 367.5,
        percentChange: -65.71,
        state: 'crashing'
      }),
      makeItem({
        itemID: 203,
        itemName: 'Warbear Leather',
        minPrice: 0.45,
        historicPrice: 1.2,
        salesPerDay: 250,
        currentMarketValue: 112.5,
        historicMarketValue: 300.0,
        percentChange: -62.5,
        state: 'crashing'
      }),
      makeItem({
        itemID: 204,
        itemName: 'Devilsaur Leather',
        minPrice: 2.1,
        historicPrice: 5.0,
        salesPerDay: 101,
        currentMarketValue: 212.1,
        historicMarketValue: 505.0,
        percentChange: -58,
        state: 'crashing'
      }),
      makeItem({
        itemID: 205,
        itemName: 'Essence of Air',
        minPrice: 3.0,
        historicPrice: 8.0,
        salesPerDay: 130,
        currentMarketValue: 390,
        historicMarketValue: 1040,
        percentChange: -62.5,
        state: 'crashing'
      }),
      makeItem({
        itemID: 206,
        itemName: 'Arcane Crystal',
        minPrice: 4.0,
        historicPrice: 9.0,
        salesPerDay: 125,
        currentMarketValue: 500,
        historicMarketValue: 1125,
        percentChange: -55.56,
        state: 'crashing'
      }),
      makeItem({
        itemID: 301,
        itemName: 'Grave Moss',
        minPrice: 0.85,
        historicPrice: 0.2,
        salesPerDay: 150,
        currentMarketValue: 127.5,
        historicMarketValue: 30,
        percentChange: 325,
        state: 'spiking'
      }),
      makeItem({
        itemID: 302,
        itemName: 'Fadeleaf',
        minPrice: 1.5,
        historicPrice: 0.4,
        salesPerDay: 160,
        currentMarketValue: 240,
        historicMarketValue: 64,
        percentChange: 275,
        state: 'spiking'
      }),
      makeItem({
        itemID: 303,
        itemName: 'Khadgars Whisker',
        minPrice: 2.0,
        historicPrice: 0.6,
        salesPerDay: 140,
        currentMarketValue: 280,
        historicMarketValue: 84,
        percentChange: 233.33,
        state: 'spiking'
      }),
      makeItem({
        itemID: 304,
        itemName: 'Firebloom',
        minPrice: 1.1,
        historicPrice: 0.35,
        salesPerDay: 170,
        currentMarketValue: 187,
        historicMarketValue: 59.5,
        percentChange: 214.29,
        state: 'spiking'
      }),
      makeItem({
        itemID: 305,
        itemName: 'Purple Lotus',
        minPrice: 0.9,
        historicPrice: 0.3,
        salesPerDay: 155,
        currentMarketValue: 139.5,
        historicMarketValue: 46.5,
        percentChange: 200,
        state: 'spiking'
      }),
      makeItem({
        itemID: 306,
        itemName: 'Sungrass',
        minPrice: 0.7,
        historicPrice: 0.25,
        salesPerDay: 180,
        currentMarketValue: 126,
        historicMarketValue: 45,
        percentChange: 180,
        state: 'spiking'
      }),
      makeItem({
        itemID: 401,
        itemName: 'Peacebloom Surplus',
        avgQuantity: 1000,
        regionalQuantity: 3000,
        quantityPercentChange: 200,
        quantityState: 'spiking'
      }),
      makeItem({
        itemID: 402,
        itemName: 'Silverleaf Shortage',
        avgQuantity: 5000,
        regionalQuantity: 1000,
        quantityPercentChange: -80,
        quantityState: 'crashing'
      })
    ]

    const report = buildForeverEconomyReport(items)
    expect(report.topMarkets).toHaveLength(10)
    expect(report.topMarkets[0].itemID).toBe(100)
    expect(report.topCrashing).toHaveLength(5)
    expect(report.topCrashing[0].itemID).toBe(202)
    expect(report.topSpiking).toHaveLength(5)
    expect(report.topSpiking[0].itemID).toBe(301)
    expect(report.topQuantitySurplus.map((item) => item.itemID)).toContain(401)
    expect(report.topQuantityShortage.map((item) => item.itemID)).toContain(402)
    expect(report.priceBaseline).toBe('blizzard_2w_regional_median')
  })

  it('filters ineligible price and quantity movers', () => {
    expect(
      isEligiblePriceMover(
        makeItem({
          itemID: 1,
          itemName: 'Cheap',
          historicPrice: 0.001,
          salesPerDay: 120,
          currentMarketValue: 0.1,
          historicMarketValue: 0.1
        })
      )
    ).toBe(false)

    expect(
      isEligiblePriceMover(
        makeItem({
          itemID: 3,
          itemName: 'Historic Only Volume',
          historicPrice: 20,
          salesPerDay: 120,
          currentMarketValue: 55,
          historicMarketValue: 2400
        })
      )
    ).toBe(false)

    expect(
      isEligibleQuantityMover(
        makeItem({
          itemID: 2,
          itemName: 'No Qty',
          avgQuantity: 0,
          regionalQuantity: 0,
          quantityPercentChange: 0
        })
      )
    ).toBe(false)

    expect(
      isEligibleQuantityMover(
        makeItem({
          itemID: 4,
          itemName: 'Tiny Current Volume',
          avgQuantity: 1000,
          regionalQuantity: 3000,
          quantityPercentChange: 200,
          currentMarketValue: 40,
          historicMarketValue: 500
        })
      )
    ).toBe(false)
  })

  it('formats summary with blizzard baseline and quantity sections', () => {
    const report = buildForeverEconomyReport([
      makeItem({
        itemID: 301,
        itemName: 'Grave Moss',
        percentChange: 325,
        state: 'spiking'
      }),
      makeItem({
        itemID: 201,
        itemName: 'Righteous Orb',
        minPrice: 7,
        historicPrice: 20,
        percentChange: -65,
        state: 'crashing',
        currentMarketValue: 700,
        historicMarketValue: 2000
      }),
      makeItem({
        itemID: 401,
        itemName: 'Peacebloom Surplus',
        avgQuantity: 1000,
        regionalQuantity: 3000,
        quantityPercentChange: 200
      }),
      makeItem({
        itemID: 402,
        itemName: 'Silverleaf Shortage',
        avgQuantity: 5000,
        regionalQuantity: 1000,
        quantityPercentChange: -80
      })
    ])

    const summary = formatForeverEconomyReportSummary({
      region: 'NA',
      auctionHouseId: 111,
      report,
      shareUrl: 'https://saddlebagexchange.com/wow-forever/economy-reports'
    })

    expect(summary).toContain('last 14 days of Blizzard regional AH data')
    expect(summary).toContain('Top 5 Spiking (vs 14d Blizzard price)')
    expect(summary).toContain('Top 5 Quantity Surplus')
    expect(summary).toContain('Top 5 Quantity Shortage')
    expect(formatPercentChange(12.345)).toBe('+12.35%')
    expect(formatSaleRate(0.822)).toBe('0.822')
    expect(formatSaleRate(0.5)).toBe('0.50')
    expect(formatSaleRate(Number.NaN)).toBe('—')

    const historicalSummary = formatForeverEconomyReportSummary({
      region: 'NA',
      auctionHouseId: 111,
      report: { ...report, historyDays: 14 },
      shareUrl:
        'https://saddlebagexchange.com/wow-forever/economy-reports/25-november-2026',
      mode: 'historical',
      startDate: '2026-11-12',
      endDate: '2026-11-25'
    })
    expect(historicalSummary).toContain(
      'report date 2026-11-25 UTC (window 2026-11-12 → 2026-11-25, prices frozen at report date)'
    )
    expect(historicalSummary).not.toContain('last 14 days')
  })
})
