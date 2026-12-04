import { describe, expect, it } from 'vitest'
import type { ForeverMarketshareItem } from '~/requests/WoWForever/Marketshare'
import { WOW_FOREVER_MARKETS } from '~/utils/WoWForever'
import {
  buildForeverEconomyReport,
  buildForeverEconomyReportPath,
  formatForeverEconomyReportSummary,
  formatPercentChange,
  getForeverAuctionHouseId,
  isEligiblePriceMover,
  normalizeForeverRegion,
  parseForeverAuctionHouse
} from './economyReports'

const makeItem = (
  overrides: Partial<ForeverMarketshareItem> & {
    itemID: number
    itemName: string
  }
): ForeverMarketshareItem => ({
  item_type: 'commodity',
  item_class: 7,
  item_subclass: 9,
  minPrice: 1.25,
  historicPrice: 1.0,
  saleRate: 0.5,
  salesPerDay: 120,
  currentQuantity: 240,
  currentMarketValue: 150,
  historicMarketValue: 120,
  percentChange: 25,
  state: 'increasing',
  link: `https://saddlebagexchange.com/wow-forever/item-data/${overrides.itemID}`,
  auctionHouseId: 111,
  auctionHouseName: 'Alliance Auction House',
  faction: 'alliance',
  gameType: 'normal',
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
  })

  it('selects Top 10 biggest markets, Top 5 crashing, and Top 5 spiking', () => {
    const items: Array<ForeverMarketshareItem> = [
      // 12 big markets (descending currentMarketValue)
      ...Array.from({ length: 12 }, (_, idx) =>
        makeItem({
          itemID: 100 + idx,
          itemName: `Big Market ${idx + 1}`,
          currentMarketValue: 2000 - idx * 50,
          historicMarketValue: 2000 - idx * 50,
          percentChange: 0,
          state: 'stable'
        })
      ),
      // 6 crashing active items (all meeting >= 100 sales/day)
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
        salesPerDay: 140,
        currentMarketValue: 50.4,
        historicMarketValue: 147.0,
        percentChange: -65.71,
        state: 'crashing'
      }),
      makeItem({
        itemID: 203,
        itemName: 'Warbear Leather',
        minPrice: 0.45,
        historicPrice: 0.9,
        salesPerDay: 120,
        currentMarketValue: 54.0,
        historicMarketValue: 108.0,
        percentChange: -50,
        state: 'crashing'
      }),
      makeItem({
        itemID: 204,
        itemName: 'Crash Item 4',
        minPrice: 0.6,
        historicPrice: 1.0,
        salesPerDay: 150,
        currentMarketValue: 90,
        historicMarketValue: 150,
        percentChange: -40,
        state: 'crashing'
      }),
      makeItem({
        itemID: 205,
        itemName: 'Crash Item 5',
        minPrice: 0.7,
        historicPrice: 1.0,
        salesPerDay: 130,
        currentMarketValue: 91,
        historicMarketValue: 130,
        percentChange: -30,
        state: 'decreasing'
      }),
      makeItem({
        itemID: 206,
        itemName: 'Crash Item 6',
        minPrice: 0.85,
        historicPrice: 1.0,
        salesPerDay: 110,
        currentMarketValue: 93.5,
        historicMarketValue: 110,
        percentChange: -15,
        state: 'decreasing'
      }),
      // 6 spiking active items (including Classic silver-priced herbs like Grave Moss)
      makeItem({
        itemID: 301,
        itemName: 'Grave Moss',
        minPrice: 0.0925,
        historicPrice: 0.03,
        salesPerDay: 180,
        currentMarketValue: 16.65,
        historicMarketValue: 5.4,
        percentChange: 208.33,
        state: 'spiking'
      }),
      makeItem({
        itemID: 302,
        itemName: 'Small Flame Sac',
        minPrice: 0.39,
        historicPrice: 0.14,
        salesPerDay: 160,
        currentMarketValue: 62.4,
        historicMarketValue: 22.4,
        percentChange: 178.57,
        state: 'spiking'
      }),
      makeItem({
        itemID: 303,
        itemName: 'Elemental Fire',
        minPrice: 4.5,
        historicPrice: 2.25,
        salesPerDay: 125,
        currentMarketValue: 562.5,
        historicMarketValue: 281.25,
        percentChange: 100,
        state: 'spiking'
      }),
      makeItem({
        itemID: 304,
        itemName: 'Dreamfoil',
        minPrice: 1.8,
        historicPrice: 0.95,
        salesPerDay: 200,
        currentMarketValue: 360,
        historicMarketValue: 190,
        percentChange: 89.47,
        state: 'spiking'
      }),
      makeItem({
        itemID: 305,
        itemName: 'Gold Bar',
        minPrice: 0.25,
        historicPrice: 0.15,
        salesPerDay: 130,
        currentMarketValue: 32.5,
        historicMarketValue: 19.5,
        percentChange: 66.67,
        state: 'spiking'
      }),
      makeItem({
        itemID: 306,
        itemName: 'Spike Item 6',
        minPrice: 1.4,
        historicPrice: 1.0,
        salesPerDay: 110,
        currentMarketValue: 154,
        historicMarketValue: 110,
        percentChange: 40,
        state: 'increasing'
      })
    ]

    const report = buildForeverEconomyReport(items)

    expect(report.topMarkets).toHaveLength(10)
    expect(report.topMarkets[0].itemName).toBe('Big Market 1')
    expect(report.topMarkets[9].itemName).toBe('Big Market 10')

    expect(report.topCrashing.map((item) => item.itemName)).toEqual([
      'Black Dragonscale',
      'Righteous Orb',
      'Warbear Leather',
      'Crash Item 4',
      'Crash Item 5'
    ])

    expect(report.topSpiking.map((item) => item.itemName)).toEqual([
      'Grave Moss',
      'Small Flame Sac',
      'Elemental Fire',
      'Dreamfoil',
      'Gold Bar'
    ])
  })

  it('filters out 1-copper junk and below-threshold velocity outliers from movers while keeping genuine crashes', () => {
    const oneCopperJunk = makeItem({
      itemID: 901,
      itemName: 'One Copper Junk',
      minPrice: 0.05,
      historicPrice: 0.0001,
      salesPerDay: 200,
      currentMarketValue: 10,
      historicMarketValue: 0.02,
      percentChange: 49900,
      state: 'spiking'
    })

    const belowSalesThreshold = makeItem({
      itemID: 902,
      itemName: 'Low Velocity BoE',
      minPrice: 500,
      historicPrice: 50,
      salesPerDay: 99,
      currentMarketValue: 49500,
      historicMarketValue: 4950,
      percentChange: 900,
      state: 'spiking'
    })

    const tinyVolume = makeItem({
      itemID: 903,
      itemName: 'Tiny Volume Herb',
      minPrice: 0.005,
      historicPrice: 0.01,
      salesPerDay: 100,
      currentMarketValue: 0.5,
      historicMarketValue: 0.9,
      percentChange: -50,
      state: 'crashing'
    })

    const genuineHardCrash = makeItem({
      itemID: 904,
      itemName: 'Hard Crash Item',
      minPrice: 0.2,
      historicPrice: 4.0,
      salesPerDay: 100,
      currentMarketValue: 20,
      historicMarketValue: 400,
      percentChange: -95,
      state: 'crashing'
    })

    expect(isEligiblePriceMover(oneCopperJunk)).toBe(false)
    expect(isEligiblePriceMover(belowSalesThreshold)).toBe(false)
    expect(isEligiblePriceMover(tinyVolume)).toBe(false)
    expect(isEligiblePriceMover(genuineHardCrash)).toBe(true)

    const report = buildForeverEconomyReport([
      oneCopperJunk,
      belowSalesThreshold,
      tinyVolume,
      genuineHardCrash
    ])
    expect(report.topSpiking).toEqual([])
    expect(report.topCrashing.map((item) => item.itemID)).toEqual([904])
  })

  it('formats percent changes and preserves full copper precision in Reddit summary', () => {
    expect(formatPercentChange(178.57)).toBe('+178.57%')
    expect(formatPercentChange(-64.99)).toBe('-64.99%')
    expect(formatPercentChange(0)).toBe('0%')

    const report = buildForeverEconomyReport([
      makeItem({
        itemID: 301,
        itemName: 'Grave Moss',
        minPrice: 0.0925,
        historicPrice: 0.0312,
        salesPerDay: 180,
        currentMarketValue: 16.6505,
        historicMarketValue: 5.616,
        percentChange: 196.47,
        state: 'spiking'
      }),
      makeItem({
        itemID: 201,
        itemName: 'Righteous Orb',
        minPrice: 7.0025,
        historicPrice: 20.0504,
        salesPerDay: 105,
        currentMarketValue: 735.2625,
        historicMarketValue: 2105.292,
        percentChange: -65.08,
        state: 'crashing'
      })
    ])

    const summary = formatForeverEconomyReportSummary({
      region: 'EU',
      auctionHouseId: 110,
      report,
      shareUrl:
        'https://saddlebagexchange.com/wow-forever/economy-reports?region=EU&auctionHouseId=110'
    })

    expect(summary).toContain(
      'WoW Forever Economy Report — EU Forever PvP Alliance'
    )
    expect(summary).toContain('Minimum 100+ est. sales/day')
    expect(summary).toContain('Grave Moss: 0g 3s 12c -> 0g 9s 25c (+196.47%)')
    expect(summary).toContain('Righteous Orb: 20g 5s 4c -> 7g 0s 25c (-65.08%)')
    expect(summary).toContain('735g 26s 25c/day')
    expect(summary).toContain(
      'https://saddlebagexchange.com/wow-forever/economy-reports?region=EU&auctionHouseId=110'
    )
  })
})
