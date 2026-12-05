import { address, UserAgent } from '../client/config'
import { WOW_DISCORD_CONSENT } from '../../constants/wowDiscordConsent'
import { isMarketState } from '../economyReportGuards'
import type { WoWMarketState } from '../WoW/types'
import type { WoWForeverRegion } from '../../utils/WoWForever'

/** Row shape for Forever AH listings; index signature satisfies SmallTable's Record contract. */
type ListingData = {
  price: number
  quantity: number
  [key: string]: string | number | boolean | null | undefined
}

/**
 * Forever listing row from POST /api/wow/forever/listings (single-item).
 * Render listingData / prices as returned — do not pick commodity vs single
 * via is_stackable (item ids are not in both markets; API sets item_type).
 *
 * historicPrice / salesPerDay are not returned — use tsmAvgSalePrice /
 * tsmSoldPerDay. Market values use currentSoldPerDay (= currentQuantity *
 * tsmSaleRate) × minPrice / tsmAvgSalePrice. Optional tsm* are null when
 * TSM raw is missing.
 *
 * Chart series (Aetheryte #444): commodities get ~14 daily regional points from
 * `{R}_forever_itemQuantity_daily` (+ today hourly fold). Singles keep empty
 * arrays. priceTimeData is gold at 4dp copper precision; missing prices are
 * JSON null (Highcharts gaps), not 0. When both series are present they are
 * parallel day-aligned and the same length. currentQuantity stays house-scoped;
 * avgQuantity / series are regional.
 */
export interface ForeverItemListing {
  itemID: number
  itemName: string
  /** API-provided feed label only; do not use for market selection. */
  item_type?: string
  minPrice: number
  listingData: ListingData[]
  currentQuantity: number
  /** currentQuantity * tsmSaleRate (0 when rate is null). */
  currentSoldPerDay: number
  /** currentSoldPerDay * minPrice */
  currentMarketValue: number
  /** currentSoldPerDay * (tsmAvgSalePrice ?? historic fallback) */
  historicMarketValue: number
  percentChange: number
  state: WoWMarketState
  link: string
  auctionHouseId: number
  auctionHouseName: string
  faction: string
  /** Forever house ruleset label, e.g. normal / pvp / rp / rp pvp. */
  gameType: string
  blog?: string
  /** Mean of regional daily quantityTotal samples; -1 when series empty. */
  avgQuantity: number
  /** House currentQuantity vs regional avgQuantity as percent. */
  currentVsAvgQuantityPercent: number
  quantityState: WoWMarketState
  /** Regional daily quantityTotal, oldest → newest (~14 days). */
  quantityTimeData: number[]
  /**
   * Regional daily min price in gold @ 4dp, oldest → newest.
   * Null entries are missing samples (chart gaps), not zero gold.
   */
  priceTimeData: Array<number | null>
  tsmQuantity?: number | null
  tsmMarketValue?: number | null
  tsmAvgSalePrice?: number | null
  tsmSaleRate?: number | null
  tsmSoldPerDay?: number | null
  tsmHistorical?: number | null
}

export type ForeverItemListingResponse =
  | { data: ForeverItemListing }
  | { exception: string }

export interface ForeverListingsProps {
  auctionHouseId: number
  region: WoWForeverRegion
  itemID: number
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isListingDataRow = (value: unknown): value is ListingData =>
  isRecord(value) &&
  typeof value.price === 'number' &&
  typeof value.quantity === 'number'

const isNumberArray = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'number')

const isNullableNumberArray = (value: unknown): value is Array<number | null> =>
  Array.isArray(value) &&
  value.every((entry) => entry === null || typeof entry === 'number')

type ForeverListingChartFields =
  | 'avgQuantity'
  | 'currentVsAvgQuantityPercent'
  | 'quantityState'
  | 'quantityTimeData'
  | 'priceTimeData'

/** Core listing fields plus optional chart series (absent until Aetheryte #444). */
type ForeverItemListingCore = Omit<
  ForeverItemListing,
  ForeverListingChartFields
> &
  Partial<Pick<ForeverItemListing, ForeverListingChartFields>>

/** Chart fields are optional until Aetheryte #444 is live; normalize defaults. */
const withChartDefaults = (
  listing: ForeverItemListingCore
): ForeverItemListing => ({
  ...listing,
  avgQuantity:
    typeof listing.avgQuantity === 'number' ? listing.avgQuantity : -1,
  currentVsAvgQuantityPercent:
    typeof listing.currentVsAvgQuantityPercent === 'number'
      ? listing.currentVsAvgQuantityPercent
      : 100,
  quantityState: isMarketState(listing.quantityState)
    ? listing.quantityState
    : 'stable',
  quantityTimeData: isNumberArray(listing.quantityTimeData)
    ? listing.quantityTimeData
    : [],
  priceTimeData: isNullableNumberArray(listing.priceTimeData)
    ? listing.priceTimeData
    : []
})

const isForeverItemListingCore = (
  value: unknown
): value is ForeverItemListingCore => {
  if (!isRecord(value)) return false
  if (!Array.isArray(value.listingData)) return false
  if (!value.listingData.every(isListingDataRow)) return false
  if (
    value.quantityTimeData !== undefined &&
    !isNumberArray(value.quantityTimeData)
  ) {
    return false
  }
  if (
    value.priceTimeData !== undefined &&
    !isNullableNumberArray(value.priceTimeData)
  ) {
    return false
  }
  if (
    value.avgQuantity !== undefined &&
    typeof value.avgQuantity !== 'number'
  ) {
    return false
  }
  if (
    value.currentVsAvgQuantityPercent !== undefined &&
    typeof value.currentVsAvgQuantityPercent !== 'number'
  ) {
    return false
  }
  if (
    value.quantityState !== undefined &&
    !isMarketState(value.quantityState)
  ) {
    return false
  }
  return (
    typeof value.itemID === 'number' &&
    typeof value.itemName === 'string' &&
    typeof value.minPrice === 'number' &&
    typeof value.currentQuantity === 'number' &&
    typeof value.currentSoldPerDay === 'number' &&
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

/**
 * POST /api/wow/forever/listings
 * Fast single-item Forever mirror of retail /api/wow/v2/listings.
 * Chart series filled for commodities when Aetheryte #444 is deployed.
 */
const ForeverListings = async ({
  auctionHouseId,
  region,
  itemID
}: ForeverListingsProps): Promise<ForeverItemListingResponse> => {
  const response = await fetch(`${address}/api/wow/forever/listings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': UserAgent
    },
    body: JSON.stringify({
      discord_consent: WOW_DISCORD_CONSENT,
      auctionHouseId,
      region,
      itemID
    })
  })

  if (!response.ok) {
    return {
      exception: `Forever listings request failed (${response.status}). POST /api/wow/forever/listings may not be available yet.`
    }
  }

  const body: unknown = await response.json()
  if (!isRecord(body)) {
    return { exception: 'Invalid Forever listings response' }
  }
  if ('exception' in body) {
    return typeof body.exception === 'string'
      ? { exception: body.exception }
      : { exception: 'Invalid Forever listings response' }
  }
  if (!('data' in body) || !isForeverItemListingCore(body.data)) {
    return { exception: 'Invalid Forever listings response' }
  }
  return { data: withChartDefaults(body.data) }
}

export default ForeverListings
