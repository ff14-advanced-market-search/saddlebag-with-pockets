import type { WoWMarketState, WoWServerRegion } from '~/requests/WoW/types'

export const RETAIL_ECONOMY_REPORTS_PATH = '/wow/economy-reports'
export const RETAIL_TOP_MARKETS_LIMIT = 10
export const RETAIL_TOP_MOVERS_LIMIT = 5
export const RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY = 100

/**
 * Active-commodity eligibility thresholds for Top 5 Crashing / Spiking lists so
 * sub-silver junk and low-volume outliers do not dominate % changes.
 */
export const MIN_RETAIL_MOVER_HISTORIC_PRICE_GOLD = 0.1
export const MIN_RETAIL_MOVER_SALES_PER_DAY =
  RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY
export const MIN_RETAIL_MOVER_DAILY_VOLUME_GOLD = 100

/**
 * Default regional connected realm IDs passed alongside `commodity: true`
 * since retail commodities are region-wide.
 */
export const DEFAULT_RETAIL_COMMODITY_REALM_ID: Record<
  WoWServerRegion,
  number
> = {
  NA: 3678,
  EU: 604
}

export interface RetailEconomyReportItem {
  itemID: number
  itemName: string
  minPrice: number
  historicPrice: number
  salesPerDay: number
  currentMarketValue: number
  historicMarketValue: number
  percentChange: number
  state: WoWMarketState
  item_class: number
  item_subclass: number
  avgQuantity?: number
  currentQuantity?: number
  currentVsAvgQuantityPercent?: number
  quantityState?: WoWMarketState
}

export interface RetailEconomyReport {
  topMarkets: Array<RetailEconomyReportItem>
  topCrashing: Array<RetailEconomyReportItem>
  topSpiking: Array<RetailEconomyReportItem>
  eligibleMoverCount: number
}

export type RetailCommoditiesParsedResponse =
  | { data: Array<RetailEconomyReportItem> }
  | { exception: string }

const VALID_MARKET_STATES = new Set<WoWMarketState>([
  'spiking',
  'increasing',
  'stable',
  'decreasing',
  'crashing'
])

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isMarketState = (value: unknown): value is WoWMarketState =>
  typeof value === 'string' && VALID_MARKET_STATES.has(value as WoWMarketState)

const isRetailEconomyReportItem = (
  value: unknown
): value is RetailEconomyReportItem => {
  if (!isRecord(value)) return false
  return (
    typeof value.itemID === 'number' &&
    typeof value.itemName === 'string' &&
    typeof value.minPrice === 'number' &&
    typeof value.historicPrice === 'number' &&
    typeof value.salesPerDay === 'number' &&
    typeof value.currentMarketValue === 'number' &&
    typeof value.historicMarketValue === 'number' &&
    typeof value.percentChange === 'number' &&
    isMarketState(value.state) &&
    typeof value.item_class === 'number' &&
    typeof value.item_subclass === 'number'
  )
}

export const parseRetailCommoditiesResponse = (
  body: unknown
): RetailCommoditiesParsedResponse => {
  if (!isRecord(body)) {
    return { exception: 'Invalid retail marketshare response' }
  }
  if ('exception' in body && typeof body.exception === 'string') {
    const trimmed = body.exception.trim()
    return {
      exception:
        trimmed.length > 0
          ? trimmed
          : 'Unable to load retail WoW commodity market data.'
    }
  }
  if ('data' in body && Array.isArray(body.data)) {
    const validItems = body.data.filter(isRetailEconomyReportItem)
    if (validItems.length === 0 && body.data.length > 0) {
      return { exception: 'Invalid retail marketshare item data' }
    }
    return { data: validItems }
  }
  return { exception: 'Invalid retail marketshare response' }
}

export const normalizeRetailRegion = (
  value: string | null
): WoWServerRegion | null => {
  if (!value) return null
  const upper = value.trim().toUpperCase()
  if (upper === 'NA' || upper === 'US') return 'NA'
  if (upper === 'EU') return 'EU'
  return null
}

export const getRetailCommodityRealmId = (region: WoWServerRegion): number =>
  DEFAULT_RETAIL_COMMODITY_REALM_ID[region]

export const getRetailRegionLabel = (region: WoWServerRegion): string =>
  region === 'EU' ? 'EU Region' : 'NA Region'

export const buildRetailEconomyReportPath = (
  region: WoWServerRegion
): string => {
  const params = new URLSearchParams({ region })
  return `${RETAIL_ECONOMY_REPORTS_PATH}?${params.toString()}`
}

export const buildRetailMarketshareHref = (region: WoWServerRegion): string =>
  `/wow/marketshare?region=${region}&commodity=on&desiredSalesPerDay=${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}`

export const buildRetailItemDataHref = (
  itemID: number,
  region: WoWServerRegion
): string =>
  `/wow/item-data/${itemID}?region=${region}&homeRealmId=${getRetailCommodityRealmId(
    region
  )}`

export const buildRetailEconomyReportPdfFilename = (
  region: WoWServerRegion,
  date: Date = new Date()
): string => {
  const isoDate = Number.isNaN(date.getTime())
    ? 'report'
    : date.toISOString().slice(0, 10)
  return `wow-retail-commodities-economy-report-${region.toLowerCase()}-${isoDate}.pdf`
}

export const isEligibleRetailPriceMover = (
  item: RetailEconomyReportItem
): boolean => {
  if (
    !Number.isFinite(item.percentChange) ||
    !Number.isFinite(item.minPrice) ||
    !Number.isFinite(item.historicPrice) ||
    !Number.isFinite(item.salesPerDay) ||
    !Number.isFinite(item.currentMarketValue) ||
    !Number.isFinite(item.historicMarketValue)
  ) {
    return false
  }

  return (
    item.minPrice > 0 &&
    item.historicPrice >= MIN_RETAIL_MOVER_HISTORIC_PRICE_GOLD &&
    item.salesPerDay >= MIN_RETAIL_MOVER_SALES_PER_DAY &&
    Math.max(item.currentMarketValue, item.historicMarketValue) >=
      MIN_RETAIL_MOVER_DAILY_VOLUME_GOLD
  )
}

const rankRetailMovers = (
  eligible: ReadonlyArray<RetailEconomyReportItem>,
  direction: 'up' | 'down'
): Array<RetailEconomyReportItem> => {
  const isUp = direction === 'up'
  return eligible
    .filter((entry) =>
      isUp ? entry.percentChange > 0 : entry.percentChange < 0
    )
    .sort((a, b) => {
      const pctDiff = isUp
        ? b.percentChange - a.percentChange
        : a.percentChange - b.percentChange
      if (pctDiff !== 0) return pctDiff
      const volumeDiff = isUp
        ? b.currentMarketValue - a.currentMarketValue
        : b.historicMarketValue - a.historicMarketValue
      return volumeDiff || b.salesPerDay - a.salesPerDay || a.itemID - b.itemID
    })
    .slice(0, RETAIL_TOP_MOVERS_LIMIT)
}

export const buildRetailEconomyReport = (
  items: ReadonlyArray<RetailEconomyReportItem>
): RetailEconomyReport => {
  const topMarkets = items
    .filter(
      (entry) =>
        Number.isFinite(entry.currentMarketValue) &&
        entry.currentMarketValue > 0 &&
        Number.isFinite(entry.salesPerDay) &&
        entry.salesPerDay >= RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY
    )
    .sort(
      (a, b) =>
        b.currentMarketValue - a.currentMarketValue ||
        b.historicMarketValue - a.historicMarketValue ||
        b.salesPerDay - a.salesPerDay ||
        a.itemID - b.itemID
    )
    .slice(0, RETAIL_TOP_MARKETS_LIMIT)

  const eligibleMovers = items.filter(isEligibleRetailPriceMover)

  return {
    topMarkets,
    topCrashing: rankRetailMovers(eligibleMovers, 'down'),
    topSpiking: rankRetailMovers(eligibleMovers, 'up'),
    eligibleMoverCount: eligibleMovers.length
  }
}

export const formatRetailGold = (goldAmount: number): string => {
  if (!Number.isFinite(goldAmount)) return '—'
  const rounded = Math.round(goldAmount * 100) / 100
  const normalized = Object.is(rounded, -0) ? 0 : rounded
  return `${normalized.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  })}g`
}

export const formatRetailPercentChange = (percentChange: number): string => {
  if (!Number.isFinite(percentChange)) return '—'
  const rounded = Number(percentChange.toFixed(2))
  const normalized = Object.is(rounded, -0) ? 0 : rounded
  const prefix = normalized > 0 ? '+' : ''
  return `${prefix}${normalized.toLocaleString('en-US', {
    maximumFractionDigits: 2
  })}%`
}

export const formatRetailSalesPerDay = (salesPerDay: number): string => {
  if (!Number.isFinite(salesPerDay)) return '—'
  return salesPerDay.toLocaleString('en-US', {
    maximumFractionDigits: salesPerDay >= 10 ? 1 : 2
  })
}

const appendMoverSummarySection = (
  lines: Array<string>,
  heading: string,
  entries: ReadonlyArray<RetailEconomyReportItem>
) => {
  if (entries.length === 0) return
  lines.push(heading)
  entries.forEach((entry, idx) => {
    lines.push(
      `${idx + 1}. ${entry.itemName}: ${formatRetailGold(
        entry.historicPrice
      )} -> ${formatRetailGold(entry.minPrice)} (${formatRetailPercentChange(
        entry.percentChange
      )})`
    )
  })
  lines.push('')
}

export const formatRetailEconomyReportSummary = ({
  region,
  report,
  shareUrl
}: {
  region: WoWServerRegion
  report: RetailEconomyReport
  shareUrl: string
}): string => {
  const regionLabel = getRetailRegionLabel(region)
  const lines: Array<string> = [
    `WoW Retail Commodities Economy Report — ${regionLabel}`,
    `Minimum ${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day`,
    ''
  ]

  appendMoverSummarySection(lines, 'Top 5 Spiking:', report.topSpiking)
  appendMoverSummarySection(lines, 'Top 5 Crashing:', report.topCrashing)

  if (report.topMarkets.length > 0) {
    lines.push('Top 10 Biggest Markets (Daily Gold Earned):')
    report.topMarkets.forEach((entry, idx) => {
      lines.push(
        `${idx + 1}. ${entry.itemName}: ${formatRetailGold(
          entry.currentMarketValue
        )}/day (${formatRetailGold(entry.minPrice)} vs ${formatRetailGold(
          entry.historicPrice
        )}, ${formatRetailPercentChange(entry.percentChange)})`
      )
    })
    lines.push('')
  }

  lines.push(`Full report (NA & EU commodities): ${shareUrl}`)
  return lines.join('\n')
}
