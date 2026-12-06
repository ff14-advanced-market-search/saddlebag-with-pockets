import type {
  RetailEconomyReportItem,
  RetailEconomyReportPayload
} from '~/requests/WoW/EconomyReports'
import type { WoWServerRegion } from '~/requests/WoW/types'
import {
  formatEconomyReportWindowCopy,
  type EconomyReportMode
} from '~/utils/economyReportDateRange'

export const RETAIL_ECONOMY_REPORTS_PATH = '/wow/economy-reports'
export const RETAIL_TOP_MARKETS_LIMIT = 10
export const RETAIL_TOP_MOVERS_LIMIT = 5
export const RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY = 100
export const RETAIL_ECONOMY_REPORT_HISTORY_DAYS = 14
export const RETAIL_ECONOMY_REPORT_HISTORY_HOURS = 336

/**
 * Active-commodity eligibility thresholds for Top 5 Crashing / Spiking lists so
 * sub-silver junk and tiny markets do not dominate % changes.
 */
export const MIN_RETAIL_MOVER_HISTORIC_PRICE_GOLD = 0.1
export const MIN_RETAIL_MOVER_SALES_PER_DAY =
  RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY
export const MIN_RETAIL_MOVER_DAILY_VOLUME_GOLD = 1_000_000

/**
 * Default regional connected realm IDs used for item-data deep links since
 * retail commodities are region-wide.
 */
export const DEFAULT_RETAIL_COMMODITY_REALM_ID: Record<
  WoWServerRegion,
  number
> = {
  NA: 3678,
  EU: 604
}

export type RetailEconomyReport = RetailEconomyReportPayload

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

/**
 * Latest-expansion filter defaults ON. Explicit opt-out values
 * (`0` / `false` / `off` / `no`) include all expansions; missing param = on.
 */
export const parseLatestExpansionOnlyParam = (
  value: string | null
): boolean => {
  if (value == null || value.trim() === '') return true
  const normalized = value.trim().toLowerCase()
  if (
    normalized === '0' ||
    normalized === 'false' ||
    normalized === 'no' ||
    normalized === 'off'
  ) {
    return false
  }
  if (
    normalized === '1' ||
    normalized === 'true' ||
    normalized === 'yes' ||
    normalized === 'on'
  ) {
    return true
  }
  return true
}

export const buildRetailEconomyReportPath = (
  region: WoWServerRegion,
  dateRangeSlug?: string | null,
  latestExpansionOnly = true
): string => {
  const params = new URLSearchParams({ region })
  // Default is latest-on; only persist the opt-out in the URL.
  if (!latestExpansionOnly) {
    params.set('latestExpansion', '0')
  }
  const basePath = dateRangeSlug
    ? `${RETAIL_ECONOMY_REPORTS_PATH}/${encodeURIComponent(dateRangeSlug)}`
    : RETAIL_ECONOMY_REPORTS_PATH
  return `${basePath}?${params.toString()}`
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

/** TSM sale rate (typically 0–1); matches Forever `formatSaleRate` display. */
export const formatRetailSaleRate = (
  saleRate: number | undefined
): string => {
  if (saleRate == null || !Number.isFinite(saleRate)) return '—'
  return saleRate.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 3
  })
}

export const formatRetailQuantity = (quantity: number): string => {
  if (!Number.isFinite(quantity)) return '—'
  return Math.round(quantity).toLocaleString('en-US')
}

const appendPriceMoverSummarySection = (
  lines: string[],
  heading: string,
  entries: readonly RetailEconomyReportItem[]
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

const appendQuantityMoverSummarySection = (
  lines: string[],
  heading: string,
  entries: readonly RetailEconomyReportItem[]
) => {
  if (entries.length === 0) return
  lines.push(heading)
  entries.forEach((entry, idx) => {
    lines.push(
      `${idx + 1}. ${entry.itemName}: qty ${formatRetailQuantity(
        entry.avgQuantity
      )} -> ${formatRetailQuantity(
        entry.regionalQuantity
      )} (${formatRetailPercentChange(entry.quantityPercentChange)})`
    )
  })
  lines.push('')
}

export const formatRetailEconomyReportSummary = ({
  region,
  report,
  shareUrl,
  mode = 'live',
  startDate = null,
  endDate = null
}: {
  region: WoWServerRegion
  report: RetailEconomyReport
  shareUrl: string
  mode?: EconomyReportMode
  startDate?: string | null
  endDate?: string | null
}): string => {
  const regionLabel = getRetailRegionLabel(region)
  const days = report.historyDays || RETAIL_ECONOMY_REPORT_HISTORY_DAYS
  const windowCopy = formatEconomyReportWindowCopy({
    mode,
    startDate,
    endDate,
    historyDays: days,
    liveSuffix: 'Blizzard commodity AH history (Shortage Futures series)'
  })
  const lines: string[] = [
    `WoW Retail Commodities Economy Report — ${regionLabel}`,
    `Minimum ${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day and ≥ ${formatRetailGold(
      MIN_RETAIL_MOVER_DAILY_VOLUME_GOLD
    )} current daily gold volume`,
    `Price & quantity vs ${windowCopy}`,
    ''
  ]

  appendPriceMoverSummarySection(lines, 'Top 5 Spiking:', report.topSpiking)
  appendPriceMoverSummarySection(lines, 'Top 5 Crashing:', report.topCrashing)
  appendQuantityMoverSummarySection(
    lines,
    'Top 5 Quantity Surplus:',
    report.topQuantitySurplus
  )
  appendQuantityMoverSummarySection(
    lines,
    'Top 5 Quantity Shortage:',
    report.topQuantityShortage
  )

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
