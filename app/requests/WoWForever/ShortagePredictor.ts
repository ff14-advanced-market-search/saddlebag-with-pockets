import { address, UserAgent } from '~/requests/client/config'
import { WOW_DISCORD_CONSENT } from '~/constants/wowDiscordConsent'
import type { WoWForeverRegion } from '~/utils/WoWForever'
import type {
  Prediction,
  PredictionResponse
} from '~/requests/WoW/ShortagePredictor'

export type { Prediction, PredictionResponse }

export interface ForeverShortagePredictorProps {
  desiredAvgPrice: number
  desiredSalesPerDay: number
  itemQuality: number
  itemClass: number
  itemSubClass: number
  region: WoWForeverRegion
  desiredPriceVsAvgPercent: number
  desiredQuantityVsAvgPercent: number
}

const WoWForeverShortagePredictor = async ({
  desiredAvgPrice,
  desiredSalesPerDay,
  itemQuality,
  itemClass,
  itemSubClass,
  region,
  desiredPriceVsAvgPercent,
  desiredQuantityVsAvgPercent
}: ForeverShortagePredictorProps): Promise<Response> => {
  return fetch(`${address}/api/wow/forever/commodityfutures`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': UserAgent
    },
    body: JSON.stringify({
      discord_consent: WOW_DISCORD_CONSENT,
      desired_avg_price: desiredAvgPrice,
      desired_sales_per_day: desiredSalesPerDay,
      itemQuality,
      item_class: itemClass,
      item_subclass: itemSubClass,
      region,
      desired_price_vs_avg_percent: desiredPriceVsAvgPercent,
      desired_quantity_vs_avg_percent: desiredQuantityVsAvgPercent
    })
  })
}

export default WoWForeverShortagePredictor
