import { address, UserAgent } from '~/requests/client/config'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'
import type { WoWForeverRegion } from '~/utils/WoWForever'
import type {
  ManipulationItem,
  ManipulationResponse,
  ErrorResponse
} from '~/requests/WoW/QuantityManipulation'

export type { ManipulationItem, ManipulationResponse, ErrorResponse }

export interface ForeverQuantityManipulationProps {
  historicPrice: number
  salesPerDay: number
  minQuantityChangePercent: number
  minQuantitySwings: number
  hoursToAnalyze: number
  minPriceMultiplier: number
  itemQuality: number
  itemClass: number
  itemSubClass: number
  region: WoWForeverRegion
}

const WoWForeverQuantityManipulation = async ({
  historicPrice,
  salesPerDay,
  minQuantityChangePercent,
  minQuantitySwings,
  hoursToAnalyze,
  minPriceMultiplier,
  itemQuality,
  itemClass,
  itemSubClass,
  region
}: ForeverQuantityManipulationProps): Promise<Response> => {
  const response = await fetch(
    `${address}/api/wow/forever/quantity-manipulation`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': UserAgent
      },
      body: JSON.stringify({
        discord_consent: WOW_DISCORD_CONSENT,
        region,
        itemQuality,
        historicPrice,
        salesPerDay,
        min_quantity_change_percent: minQuantityChangePercent,
        min_quantity_swings: minQuantitySwings,
        hours_to_analyze: hoursToAnalyze,
        min_price_multiplier: minPriceMultiplier,
        item_class: itemClass,
        item_subclass: itemSubClass
      })
    }
  )

  if (!response.ok) {
    const errorData = (await response.json()) as ErrorResponse
    return new Response(JSON.stringify(errorData), {
      status: response.status,
      headers: { 'Content-Type': 'application/json' }
    })
  }

  return response
}

export default WoWForeverQuantityManipulation
