import type { WoWForeverRegion } from '~/utils/WoWForever'
import type { ErrorResponse } from '~/requests/WoW/QuantityManipulation'
import { postForeverJson } from './postForeverJson'

export type {
  ManipulationItem,
  ManipulationResponse,
  ErrorResponse
} from '~/requests/WoW/QuantityManipulation'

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
  const response = await postForeverJson(
    '/api/wow/forever/quantity-manipulation',
    {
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
