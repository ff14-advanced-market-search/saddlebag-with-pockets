import { address, UserAgent } from '../client/config'
import { WOW_DISCORD_CONSENT } from '../../constants/wowDiscordConsent'
import {
  isEconomyReportMode,
  isOptionalNullableString
} from '~/utils/economyReportDateRange'
import type { WoWMarketState, WoWServerRegion } from './types'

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
  reportDate?: string
  startDate?: string
  endDate?: string
}

const VALID_MARKET_STATES = new Set<WoWMarketState>([
  'spiking',
  'increasing',
  'stable',
  'decreasing',
  'crashing'
])

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isNullableNumber = (value: unknown): value is number | null =>
  value === null || typeof value === 'number'

const isMarketState = (value: unknown): value is WoWMarketState =>
  typeof value === 'string' && VALID_MARKET_STATES.has(value as WoWMarketState)

const isHistoryPoint = (value: unknown): value is RetailEconomyHistoryPoint => {
  if (!isRecord(value)) return false
  return (
    typeof value.t === 'number' &&
    typeof value.p === 'number' &&
    typeof value.q === 'number' &&
    typeof value.delta === 'number'
  )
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
    value.history.every(isHistoryPoint) &&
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
  return (
    typeof value.historyDays === 'number' &&
    typeof value.priceBaseline === 'string' &&
    typeof value.quantityBaseline === 'string' &&
    modeOk &&
    isOptionalNullableString(value.startDate) &&
    isOptionalNullableString(value.endDate) &&
    isOptionalNullableString(value.dateRangeSlug) &&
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
  reportDate,
  startDate,
  endDate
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
    expansion_number: expansionNumber
  }
  if (reportDate) {
    requestBody.report_date = reportDate
  } else if (endDate) {
    // Legacy: end date is the report date (start ignored by API lookback).
    requestBody.report_date = endDate
  } else if (startDate) {
    requestBody.start_date = startDate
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
