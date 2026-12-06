import type {
  ForeverEconomyReportItem,
  ForeverEconomyReportPayload
} from '~/requests/WoWForever/EconomyReports'
import { formatGoldText } from '~/utils/WoW/formatGold'
import {
  WOW_FOREVER_MARKETS,
  type WoWForeverRegion,
  type WoWForeverRuleset
} from '~/utils/WoWForever'
import {
  formatEconomyReportWindowCopy,
  type EconomyReportMode
} from '~/utils/economyReportDateRange'

export const ECONOMY_REPORTS_PATH = '/wow-forever/economy-reports'
export const TOP_MARKETS_LIMIT = 10
export const TOP_MOVERS_LIMIT = 5
export const ECONOMY_REPORT_MIN_SALES_PER_DAY = 100
export const ECONOMY_REPORT_HISTORY_DAYS = 14

/**
 * Active-market eligibility thresholds for Top 5 Crashing / Spiking lists so
 * 1-copper junk and low-velocity listings do not dominate % changes.
 */
export const MIN_MOVER_HISTORIC_PRICE_GOLD = 0.01
export const MIN_MOVER_SALES_PER_DAY = ECONOMY_REPORT_MIN_SALES_PER_DAY
/** Current daily gold earned floor (100g = 1,000,000 copper at 4dp gold). */
export const MIN_MOVER_DAILY_VOLUME_GOLD = 100

export type WoWForeverMarketFaction = 'alliance' | 'horde' | 'neutral'

export const WOW_FOREVER_REPORT_FACTIONS: {
  value: WoWForeverMarketFaction
  label: string
}[] = [
  { value: 'alliance', label: 'Alliance' },
  { value: 'horde', label: 'Horde' },
  { value: 'neutral', label: 'Neutral' }
]

const AUCTION_HOUSE_MATRIX: Record<
  WoWForeverRuleset,
  Record<WoWForeverMarketFaction, number>
> = {
  normal: { alliance: 111, horde: 114, neutral: 117 },
  pvp: { alliance: 110, horde: 113, neutral: 116 },
  rp: { alliance: 119, horde: 120, neutral: 121 },
  rp_pvp: { alliance: 123, horde: 124, neutral: 125 }
}

const AUCTION_HOUSE_META_BY_ID: Record<
  number,
  { ruleset: WoWForeverRuleset; faction: WoWForeverMarketFaction }
> = {
  111: { ruleset: 'normal', faction: 'alliance' },
  114: { ruleset: 'normal', faction: 'horde' },
  117: { ruleset: 'normal', faction: 'neutral' },
  110: { ruleset: 'pvp', faction: 'alliance' },
  113: { ruleset: 'pvp', faction: 'horde' },
  116: { ruleset: 'pvp', faction: 'neutral' },
  119: { ruleset: 'rp', faction: 'alliance' },
  120: { ruleset: 'rp', faction: 'horde' },
  121: { ruleset: 'rp', faction: 'neutral' },
  123: { ruleset: 'rp_pvp', faction: 'alliance' },
  124: { ruleset: 'rp_pvp', faction: 'horde' },
  125: { ruleset: 'rp_pvp', faction: 'neutral' }
}

export const getForeverAuctionHouseId = (
  ruleset: WoWForeverRuleset,
  faction: WoWForeverMarketFaction
): number => AUCTION_HOUSE_MATRIX[ruleset][faction]

export const parseForeverAuctionHouse = (
  auctionHouseId: number
): { ruleset: WoWForeverRuleset; faction: WoWForeverMarketFaction } =>
  AUCTION_HOUSE_META_BY_ID[auctionHouseId] ?? {
    ruleset: 'normal',
    faction: 'alliance'
  }

export const normalizeForeverRegion = (
  value: string | null
): WoWForeverRegion | null => {
  if (!value) return null
  const upper = value.trim().toUpperCase()
  if (upper === 'NA' || upper === 'US') return 'NA'
  if (upper === 'EU') return 'EU'
  return null
}

export const buildForeverEconomyReportPath = (
  region: WoWForeverRegion,
  auctionHouseId: number,
  dateRangeSlug?: string | null
): string => {
  const params = new URLSearchParams({
    region,
    auctionHouseId: String(auctionHouseId)
  })
  const basePath = dateRangeSlug
    ? `${ECONOMY_REPORTS_PATH}/${encodeURIComponent(dateRangeSlug)}`
    : ECONOMY_REPORTS_PATH
  return `${basePath}?${params.toString()}`
}

export const foreverAuctionHouseShortName = (
  auctionHouseId: number
): string => {
  const market = WOW_FOREVER_MARKETS.find(
    (entry) => entry.id === auctionHouseId
  )
  return market ? market.label : `House ${auctionHouseId}`
}

export type ForeverEconomyReport = ForeverEconomyReportPayload

const hasMinDailyMarketshare = (item: ForeverEconomyReportItem): boolean =>
  Number.isFinite(item.currentMarketValue) &&
  item.currentMarketValue >= MIN_MOVER_DAILY_VOLUME_GOLD

export const isEligiblePriceMover = (
  item: ForeverEconomyReportItem
): boolean => {
  if (
    !Number.isFinite(item.percentChange) ||
    !Number.isFinite(item.minPrice) ||
    !Number.isFinite(item.historicPrice) ||
    !Number.isFinite(item.salesPerDay) ||
    !Number.isFinite(item.currentMarketValue)
  ) {
    return false
  }

  return (
    item.minPrice > 0 &&
    item.historicPrice >= MIN_MOVER_HISTORIC_PRICE_GOLD &&
    item.salesPerDay >= MIN_MOVER_SALES_PER_DAY &&
    hasMinDailyMarketshare(item)
  )
}

export const isEligibleQuantityMover = (
  item: ForeverEconomyReportItem
): boolean => {
  if (
    !Number.isFinite(item.quantityPercentChange) ||
    !Number.isFinite(item.avgQuantity) ||
    !Number.isFinite(item.regionalQuantity) ||
    !Number.isFinite(item.salesPerDay) ||
    !Number.isFinite(item.historicPrice) ||
    !Number.isFinite(item.currentMarketValue)
  ) {
    return false
  }

  return (
    item.avgQuantity > 0 &&
    item.regionalQuantity >= 0 &&
    item.salesPerDay >= MIN_MOVER_SALES_PER_DAY &&
    item.historicPrice >= MIN_MOVER_HISTORIC_PRICE_GOLD &&
    hasMinDailyMarketshare(item)
  )
}

/**
 * Client-side assembly helper for tests/fixtures. Production reports come
 * pre-assembled from POST /api/wow/forever/economy-reports.
 */
export const buildForeverEconomyReport = (
  items: readonly ForeverEconomyReportItem[],
  options?: {
    historyDays?: number
  }
): ForeverEconomyReport => {
  const historyDays = options?.historyDays ?? ECONOMY_REPORT_HISTORY_DAYS

  const topMarkets = items
    .filter(hasMinDailyMarketshare)
    .sort(
      (a, b) =>
        b.currentMarketValue - a.currentMarketValue ||
        b.historicMarketValue - a.historicMarketValue ||
        b.salesPerDay - a.salesPerDay ||
        a.itemID - b.itemID
    )
    .slice(0, TOP_MARKETS_LIMIT)

  const eligiblePriceMovers = items.filter(isEligiblePriceMover)
  const eligibleQuantityMovers = items.filter(isEligibleQuantityMover)

  const topCrashing = eligiblePriceMovers
    .filter((item) => item.percentChange < 0)
    .sort(
      (a, b) =>
        a.percentChange - b.percentChange ||
        b.historicMarketValue - a.historicMarketValue ||
        b.salesPerDay - a.salesPerDay ||
        a.itemID - b.itemID
    )
    .slice(0, TOP_MOVERS_LIMIT)

  const topSpiking = eligiblePriceMovers
    .filter((item) => item.percentChange > 0)
    .sort(
      (a, b) =>
        b.percentChange - a.percentChange ||
        b.currentMarketValue - a.currentMarketValue ||
        b.salesPerDay - a.salesPerDay ||
        a.itemID - b.itemID
    )
    .slice(0, TOP_MOVERS_LIMIT)

  const topQuantitySurplus = eligibleQuantityMovers
    .filter((item) => item.quantityPercentChange > 0)
    .sort(
      (a, b) =>
        b.quantityPercentChange - a.quantityPercentChange ||
        b.regionalQuantity - a.regionalQuantity ||
        b.salesPerDay - a.salesPerDay ||
        a.itemID - b.itemID
    )
    .slice(0, TOP_MOVERS_LIMIT)

  const topQuantityShortage = eligibleQuantityMovers
    .filter((item) => item.quantityPercentChange < 0)
    .sort(
      (a, b) =>
        a.quantityPercentChange - b.quantityPercentChange ||
        b.avgQuantity - a.avgQuantity ||
        b.salesPerDay - a.salesPerDay ||
        a.itemID - b.itemID
    )
    .slice(0, TOP_MOVERS_LIMIT)

  return {
    historyDays,
    priceBaseline: 'blizzard_2w_regional_median',
    quantityBaseline: 'blizzard_2w_regional_quantity',
    topMarkets,
    topCrashing,
    topSpiking,
    topQuantitySurplus,
    topQuantityShortage,
    eligiblePriceMoverCount: eligiblePriceMovers.length,
    eligibleQuantityMoverCount: eligibleQuantityMovers.length,
    totalItemsEvaluated: items.length
  }
}

export const formatPercentChange = (percentChange: number): string => {
  if (!Number.isFinite(percentChange)) return '—'
  const rounded = Number(percentChange.toFixed(2))
  const prefix = rounded > 0 ? '+' : ''
  return `${prefix}${rounded.toLocaleString(undefined, {
    maximumFractionDigits: 2
  })}%`
}

export const formatSalesPerDay = (salesPerDay: number): string => {
  if (!Number.isFinite(salesPerDay)) return '—'
  return salesPerDay.toLocaleString(undefined, {
    maximumFractionDigits: salesPerDay >= 10 ? 1 : 2
  })
}

export const formatSaleRate = (saleRate: number): string => {
  if (!Number.isFinite(saleRate)) return '—'
  return saleRate.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 3
  })
}

export const formatQuantity = (quantity: number): string => {
  if (!Number.isFinite(quantity)) return '—'
  return Math.round(quantity).toLocaleString()
}

export const formatForeverEconomyReportSummary = ({
  region,
  auctionHouseId,
  report,
  shareUrl,
  mode = 'live',
  startDate = null,
  endDate = null
}: {
  region: WoWForeverRegion
  auctionHouseId: number
  report: ForeverEconomyReport
  shareUrl: string
  mode?: EconomyReportMode
  startDate?: string | null
  endDate?: string | null
}): string => {
  const houseName = foreverAuctionHouseShortName(auctionHouseId)
  const historyDays = report.historyDays || ECONOMY_REPORT_HISTORY_DAYS
  const windowCopy = formatEconomyReportWindowCopy({
    mode,
    startDate,
    endDate,
    historyDays,
    liveSuffix: 'Blizzard regional AH data'
  })
  const lines: string[] = [
    `WoW Forever Economy Report — ${region} Forever ${houseName}`,
    `Minimum ${ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day and ≥ ${MIN_MOVER_DAILY_VOLUME_GOLD}g current daily gold volume`,
    `Price & quantity vs ${windowCopy}`,
    ''
  ]

  if (report.topSpiking.length > 0) {
    lines.push(`Top 5 Spiking (vs ${historyDays}d Blizzard price):`)
    report.topSpiking.forEach((item, index) => {
      lines.push(
        `${index + 1}. ${item.itemName}: ${formatGoldText(
          item.historicPrice
        )} -> ${formatGoldText(item.minPrice)} (${formatPercentChange(
          item.percentChange
        )})`
      )
    })
    lines.push('')
  }

  if (report.topCrashing.length > 0) {
    lines.push(`Top 5 Crashing (vs ${historyDays}d Blizzard price):`)
    report.topCrashing.forEach((item, index) => {
      lines.push(
        `${index + 1}. ${item.itemName}: ${formatGoldText(
          item.historicPrice
        )} -> ${formatGoldText(item.minPrice)} (${formatPercentChange(
          item.percentChange
        )})`
      )
    })
    lines.push('')
  }

  if (report.topQuantitySurplus.length > 0) {
    lines.push(`Top 5 Quantity Surplus (vs ${historyDays}d Blizzard qty):`)
    report.topQuantitySurplus.forEach((item, index) => {
      lines.push(
        `${index + 1}. ${item.itemName}: ${formatQuantity(
          item.avgQuantity
        )} -> ${formatQuantity(item.regionalQuantity)} (${formatPercentChange(
          item.quantityPercentChange
        )})`
      )
    })
    lines.push('')
  }

  if (report.topQuantityShortage.length > 0) {
    lines.push(`Top 5 Quantity Shortage (vs ${historyDays}d Blizzard qty):`)
    report.topQuantityShortage.forEach((item, index) => {
      lines.push(
        `${index + 1}. ${item.itemName}: ${formatQuantity(
          item.avgQuantity
        )} -> ${formatQuantity(item.regionalQuantity)} (${formatPercentChange(
          item.quantityPercentChange
        )})`
      )
    })
    lines.push('')
  }

  if (report.topMarkets.length > 0) {
    lines.push('Top 10 Biggest Markets (Daily Gold Earned):')
    report.topMarkets.forEach((item, index) => {
      lines.push(
        `${index + 1}. ${item.itemName}: ${formatGoldText(
          item.currentMarketValue
        )}/day (${formatGoldText(item.minPrice)} vs ${formatGoldText(
          item.historicPrice
        )}, ${formatPercentChange(item.percentChange)})`
      )
    })
    lines.push('')
  }

  lines.push(`Full report (all regions, rulesets & factions): ${shareUrl}`)
  return lines.join('\n')
}
