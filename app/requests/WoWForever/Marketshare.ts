import { address, UserAgent } from '../client/config'
import { WOW_DISCORD_CONSENT } from '../../constants/wowDiscordConsent'
import type { WoWMarketState } from '../WoW/types'
import type { WoWForeverRegion } from '../../utils/WoWForever'

export interface ForeverMarketshareItem {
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
  currentMarketValue: number
  historicMarketValue: number
  percentChange: number
  state: WoWMarketState
  link: string
  auctionHouseId: number
  auctionHouseName: string
  faction: string
  gameType: string
}

export type ForeverMarketshareResponse =
  | { data: ForeverMarketshareItem[] }
  | { exception: string }

export interface ForeverMarketshareProps {
  auctionHouseId: number
  region: WoWForeverRegion
  desiredAvgPrice: number
  desiredSalesPerDay: number
  itemQuality: number
  requiredLevel: number
  itemClass: number
  itemSubClass: number
  iLvl: number
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isNullableNumber = (value: unknown): value is number | null =>
  value === null || typeof value === 'number'

const isForeverMarketshareItem = (
  value: unknown
): value is ForeverMarketshareItem => {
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
    typeof value.currentMarketValue === 'number' &&
    typeof value.historicMarketValue === 'number' &&
    typeof value.percentChange === 'number' &&
    typeof value.state === 'string' &&
    typeof value.link === 'string' &&
    typeof value.auctionHouseId === 'number' &&
    typeof value.auctionHouseName === 'string' &&
    typeof value.faction === 'string' &&
    typeof value.gameType === 'string'
  )
}

const isForeverMarketshareResponse = (
  body: unknown
): body is ForeverMarketshareResponse => {
  if (!isRecord(body)) return false
  if ('exception' in body) {
    return typeof body.exception === 'string'
  }
  if ('data' in body && Array.isArray(body.data)) {
    return body.data.every(isForeverMarketshareItem)
  }
  return false
}

/**
 * POST /api/wow/forever/marketshare
 * Combines Forever commodity and single listings with ad-hoc TSM salesPerDay.
 */
const WoWForeverMarketshare = async ({
  auctionHouseId,
  region,
  desiredAvgPrice,
  desiredSalesPerDay,
  itemQuality,
  requiredLevel,
  itemClass,
  itemSubClass,
  iLvl
}: ForeverMarketshareProps): Promise<ForeverMarketshareResponse> => {
  const response = await fetch(`${address}/api/wow/forever/marketshare`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': UserAgent
    },
    body: JSON.stringify({
      discord_consent: WOW_DISCORD_CONSENT,
      auctionHouseId,
      region,
      desired_avg_price: desiredAvgPrice,
      desired_sales_per_day: desiredSalesPerDay,
      itemQuality,
      required_level: requiredLevel,
      item_class: itemClass,
      item_subclass: itemSubClass,
      ilvl: iLvl
    })
  })

  if (!response.ok) {
    try {
      const errorBody: unknown = await response.json()
      if (isRecord(errorBody) && typeof errorBody.exception === 'string') {
        return { exception: errorBody.exception }
      }
    } catch {
      // Fall back to status error message below when response is not JSON.
    }
    return {
      exception: `Forever marketshare request failed (${response.status}). POST /api/wow/forever/marketshare may not be available yet.`
    }
  }

  const body: unknown = await response.json()
  if (!isForeverMarketshareResponse(body)) {
    return { exception: 'Invalid Forever marketshare response' }
  }
  return body
}

export default WoWForeverMarketshare
