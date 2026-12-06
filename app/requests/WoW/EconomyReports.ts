import { address, UserAgent } from '../client/config'
import { WOW_DISCORD_CONSENT } from '../../constants/wowDiscordConsent'
import {
  isEconomyHistoryPoint,
  isMarketState,
  isNullableNumber,
  isRecord
} from '~/requests/economyReportGuards'
import {
  isEconomyReportMode,
  isOptionalNullableString
} from '~/utils/economyReportDateRange'
import type { WoWMarketState, WoWServerRegion } from './types'

/** Hourly Blizzard commodity sample; `t` is YYYYMMDDHH (not daily-collapsed). */
export interface RetailEconomyHistoryPoint {
  t: number
  p: number
  q: number
  delta: number
}

export interface RetailEconomyReportItem {
  itemID: number
  itemName: string
  item_class: number | null
  item_subclass: number | null
  minPrice: number
  historicPrice: number
  /**
   * TSM sale rate 0–1 (8dp from API); 0 when TSM raw row missing.
   * Optional until Aetheryte #450 is deployed everywhere.
   */
  saleRate?: number
  salesPerDay: number
  currentQuantity: number
  regionalQuantity: number
  avgQuantity: number
  quantityPercentChange: number
  quantityState: WoWMarketState
  currentMarketValue: number
  historicMarketValue: number
  percentChange: number
  state: WoWMarketState
  history: RetailEconomyHistoryPoint[]
  historyDays: number
  link: string
  priceBaseline: string
  quantityBaseline: string
}

export interface RetailEconomyReportPayload {
  historyDays: number
  historyHours?: number
  priceBaseline: string
  quantityBaseline: string
  mode?: 'live' | 'historical'
  startDate?: string | null
  endDate?: string | null
  dateRangeSlug?: string | null
  expansionNumber?: number
  latestExpansionOnly?: boolean
  topMarkets: RetailEconomyReportItem[]
  topSpiking: RetailEconomyReportItem[]
  topCrashing: RetailEconomyReportItem[]
  topQuantitySurplus: RetailEconomyReportItem[]
  topQuantityShortage: RetailEconomyReportItem[]
  eligiblePriceMoverCount: number
  eligibleQuantityMoverCount: number
  totalItemsEvaluated: number
}

export type RetailEconomyReportsResponse =
  | { data: RetailEconomyReportPayload }
  | { exception: string }

export interface RetailEconomyReportsProps {
  region: WoWServerRegion
  desiredSalesPerDay: number
  itemQuality?: number
  requiredLevel?: number
  itemClass?: number
  itemSubClass?: number
  iLvl?: number
  expansionNumber?: number
  latestExpansionOnly?: boolean
  reportDate?: string
}

const isRetailEconomyReportItem = (
  value: unknown
): value is RetailEconomyReportItem => {
  if (!isRecord(value)) return false
  return (
    typeof value.itemID === 'number' &&
    typeof value.itemName === 'string' &&
    isNullableNumber(value.item_class) &&
    isNullableNumber(value.item_subclass) &&
    typeof value.minPrice === 'number' &&
    typeof value.historicPrice === 'number' &&
    (value.saleRate === undefined || typeof value.saleRate === 'number') &&
    typeof value.salesPerDay === 'number' &&
    typeof value.currentQuantity === 'number' &&
    typeof value.regionalQuantity === 'number' &&
    typeof value.avgQuantity === 'number' &&
    typeof value.quantityPercentChange === 'number' &&
    isMarketState(value.quantityState) &&
    typeof value.currentMarketValue === 'number' &&
    typeof value.historicMarketValue === 'number' &&
    typeof value.percentChange === 'number' &&
    isMarketState(value.state) &&
    Array.isArray(value.history) &&
    value.history.every(isEconomyHistoryPoint) &&
    typeof value.historyDays === 'number' &&
    typeof value.link === 'string' &&
    typeof value.priceBaseline === 'string' &&
    typeof value.quantityBaseline === 'string'
  )
}

const isRetailEconomyReportPayload = (
  value: unknown
): value is RetailEconomyReportPayload => {
  if (!isRecord(value)) return false
  const modeOk = value.mode === undefined || isEconomyReportMode(value.mode)
  const expansionNumberOk =
    value.expansionNumber === undefined ||
    typeof value.expansionNumber === 'number'
  const latestExpansionOnlyOk =
    value.latestExpansionOnly === undefined ||
    typeof value.latestExpansionOnly === 'boolean'
  return (
    typeof value.historyDays === 'number' &&
    typeof value.priceBaseline === 'string' &&
    typeof value.quantityBaseline === 'string' &&
    modeOk &&
    isOptionalNullableString(value.startDate) &&
    isOptionalNullableString(value.endDate) &&
    isOptionalNullableString(value.dateRangeSlug) &&
    expansionNumberOk &&
    latestExpansionOnlyOk &&
    Array.isArray(value.topMarkets) &&
    value.topMarkets.every(isRetailEconomyReportItem) &&
    Array.isArray(value.topSpiking) &&
    value.topSpiking.every(isRetailEconomyReportItem) &&
    Array.isArray(value.topCrashing) &&
    value.topCrashing.every(isRetailEconomyReportItem) &&
    Array.isArray(value.topQuantitySurplus) &&
    value.topQuantitySurplus.every(isRetailEconomyReportItem) &&
    Array.isArray(value.topQuantityShortage) &&
    value.topQuantityShortage.every(isRetailEconomyReportItem) &&
    typeof value.eligiblePriceMoverCount === 'number' &&
    typeof value.eligibleQuantityMoverCount === 'number' &&
    typeof value.totalItemsEvaluated === 'number'
  )
}

const isRetailEconomyReportsResponse = (
  body: unknown
): body is RetailEconomyReportsResponse => {
  if (!isRecord(body)) return false
  if ('exception' in body) {
    return typeof body.exception === 'string' && body.exception.trim() !== ''
  }
  return 'data' in body && isRetailEconomyReportPayload(body.data)
}

/**
 * POST /api/wow/economy-reports
 * Assembled retail commodities report vs ~336h Blizzard commodity history
 * (same series Commodity Shortage Futures uses).
 */
const WoWRetailEconomyReports = async ({
  region,
  desiredSalesPerDay,
  itemQuality = 1,
  requiredLevel = -1,
  itemClass = -1,
  itemSubClass = -1,
  iLvl = -1,
  expansionNumber = -1,
  latestExpansionOnly = true,
  reportDate
}: RetailEconomyReportsProps): Promise<RetailEconomyReportsResponse> => {
  const requestBody: Record<string, unknown> = {
    discord_consent: WOW_DISCORD_CONSENT,
    region,
    desired_sales_per_day: desiredSalesPerDay,
    itemQuality,
    required_level: requiredLevel,
    item_class: itemClass,
    item_subclass: itemSubClass,
    ilvl: iLvl,
    expansion_number: expansionNumber,
    latest_expansion_only: latestExpansionOnly
  }
  if (reportDate) {
    requestBody.report_date = reportDate
  }

  const response = await fetch(`${address}/api/wow/economy-reports`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': UserAgent
    },
    body: JSON.stringify(requestBody)
  })

  if (!response.ok) {
    try {
      const errorBody: unknown = await response.json()
      if (
        isRecord(errorBody) &&
        typeof errorBody.exception === 'string' &&
        errorBody.exception.trim() !== ''
      ) {
        return { exception: errorBody.exception }
      }
    } catch {
      // Fall back to status error message below when response is not JSON.
    }
    return {
      exception: `Retail economy reports request failed (${response.status}). POST /api/wow/economy-reports may not be available yet.`
    }
  }

  const body: unknown = await response.json()
  if (!isRetailEconomyReportsResponse(body)) {
    return { exception: 'Invalid retail economy reports response' }
  }
  return body
}

export default WoWRetailEconomyReports
