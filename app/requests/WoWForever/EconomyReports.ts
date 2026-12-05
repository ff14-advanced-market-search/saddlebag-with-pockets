import { address, UserAgent } from '../client/config'
import { WOW_DISCORD_CONSENT } from '../../constants/wowDiscordConsent'
import {
  isEconomyReportMode,
  isOptionalNullableString
} from '~/utils/economyReportDateRange'
import type { WoWMarketState } from '../WoW/types'
import type { WoWForeverRegion } from '../../utils/WoWForever'

export interface ForeverEconomyHistoryPoint {
  t: number
  p: number
  q: number
  delta: number
}

export interface ForeverEconomyReportItem {
  itemID: number
  itemName: string
  item_type: string
  item_class: number | null
  item_subclass: number | null
  minPrice: number
  historicPrice: number
  saleRate: number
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
  history: ForeverEconomyHistoryPoint[]
  historyDays: number
  link: string
  auctionHouseId: number
  auctionHouseName: string
  faction: string
  gameType: string
  priceBaseline: string
}

export interface ForeverEconomyReportPayload {
  historyDays: number
  priceBaseline: string
  quantityBaseline: string
  mode?: 'live' | 'historical'
  windowStart?: number
  windowEndExclusive?: number
  startDate?: string | null
  endDate?: string | null
  dateRangeSlug?: string | null
  topMarkets: ForeverEconomyReportItem[]
  topSpiking: ForeverEconomyReportItem[]
  topCrashing: ForeverEconomyReportItem[]
  topQuantitySurplus: ForeverEconomyReportItem[]
  topQuantityShortage: ForeverEconomyReportItem[]
  eligiblePriceMoverCount: number
  eligibleQuantityMoverCount: number
  totalItemsEvaluated: number
}

export type ForeverEconomyReportsResponse =
  | { data: ForeverEconomyReportPayload }
  | { exception: string }

export interface ForeverEconomyReportsProps {
  auctionHouseId: number
  region: WoWForeverRegion
  desiredSalesPerDay: number
  itemQuality?: number
  requiredLevel?: number
  itemClass?: number
  itemSubClass?: number
  iLvl?: number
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

const isHistoryPoint = (
  value: unknown
): value is ForeverEconomyHistoryPoint => {
  if (!isRecord(value)) return false
  return (
    typeof value.t === 'number' &&
    typeof value.p === 'number' &&
    typeof value.q === 'number' &&
    typeof value.delta === 'number'
  )
}

const isForeverEconomyReportItem = (
  value: unknown
): value is ForeverEconomyReportItem => {
  if (!isRecord(value)) return false
  return (
    typeof value.itemID === 'number' &&
    typeof value.itemName === 'string' &&
    typeof value.item_type === 'string' &&
    isNullableNumber(value.item_class) &&
    isNullableNumber(value.item_subclass) &&
    typeof value.minPrice === 'number' &&
    typeof value.historicPrice === 'number' &&
    typeof value.saleRate === 'number' &&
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
    typeof value.auctionHouseId === 'number' &&
    typeof value.auctionHouseName === 'string' &&
    typeof value.faction === 'string' &&
    typeof value.gameType === 'string' &&
    typeof value.priceBaseline === 'string'
  )
}

const isForeverEconomyReportPayload = (
  value: unknown
): value is ForeverEconomyReportPayload => {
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
    value.topMarkets.every(isForeverEconomyReportItem) &&
    Array.isArray(value.topSpiking) &&
    value.topSpiking.every(isForeverEconomyReportItem) &&
    Array.isArray(value.topCrashing) &&
    value.topCrashing.every(isForeverEconomyReportItem) &&
    Array.isArray(value.topQuantitySurplus) &&
    value.topQuantitySurplus.every(isForeverEconomyReportItem) &&
    Array.isArray(value.topQuantityShortage) &&
    value.topQuantityShortage.every(isForeverEconomyReportItem) &&
    typeof value.eligiblePriceMoverCount === 'number' &&
    typeof value.eligibleQuantityMoverCount === 'number' &&
    typeof value.totalItemsEvaluated === 'number'
  )
}

const isForeverEconomyReportsResponse = (
  body: unknown
): body is ForeverEconomyReportsResponse => {
  if (!isRecord(body)) return false
  if ('exception' in body) {
    return typeof body.exception === 'string' && body.exception.trim() !== ''
  }
  return 'data' in body && isForeverEconomyReportPayload(body.data)
}

/**
 * POST /api/wow/forever/economy-reports
 * Assembled Forever economy report vs ~14 days of Blizzard regional history.
 */
const WoWForeverEconomyReports = async ({
  auctionHouseId,
  region,
  desiredSalesPerDay,
  itemQuality = 1,
  requiredLevel = -1,
  itemClass = -1,
  itemSubClass = -1,
  iLvl = -1,
  reportDate,
  startDate,
  endDate
}: ForeverEconomyReportsProps): Promise<ForeverEconomyReportsResponse> => {
  const requestBody: Record<string, unknown> = {
    discord_consent: WOW_DISCORD_CONSENT,
    auctionHouseId,
    region,
    desired_sales_per_day: desiredSalesPerDay,
    itemQuality,
    required_level: requiredLevel,
    item_class: itemClass,
    item_subclass: itemSubClass,
    ilvl: iLvl
  }
  if (reportDate) {
    requestBody.report_date = reportDate
  } else if (endDate) {
    requestBody.report_date = endDate
  } else if (startDate) {
    requestBody.start_date = startDate
  }

  const response = await fetch(`${address}/api/wow/forever/economy-reports`, {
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
      exception: `Forever economy reports request failed (${response.status}). POST /api/wow/forever/economy-reports may not be available yet.`
    }
  }

  const body: unknown = await response.json()
  if (!isForeverEconomyReportsResponse(body)) {
    return { exception: 'Invalid Forever economy reports response' }
  }
  return body
}

export default WoWForeverEconomyReports
