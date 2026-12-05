import type { WoWForeverRegion } from '~/utils/WoWForever'
import { postForeverJson } from './postForeverJson'

export type {
  Prediction,
  PredictionResponse
} from '~/requests/WoW/ShortagePredictor'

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
}: ForeverShortagePredictorProps): Promise<Response> =>
  postForeverJson('/api/wow/forever/commodityfutures', {
    desired_avg_price: desiredAvgPrice,
    desired_sales_per_day: desiredSalesPerDay,
    itemQuality,
    item_class: itemClass,
    item_subclass: itemSubClass,
    region,
    desired_price_vs_avg_percent: desiredPriceVsAvgPercent,
    desired_quantity_vs_avg_percent: desiredQuantityVsAvgPercent
  })

export default WoWForeverShortagePredictor
