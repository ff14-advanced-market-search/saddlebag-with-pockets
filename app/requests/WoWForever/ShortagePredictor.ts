import type { WoWForeverRegion } from '~/utils/WoWForever'
import { postForeverCommodityFutures } from './postForeverJson'

export type {
  Prediction,
  PredictionResponse
} from '~/requests/WoW/ShortagePredictor'

export interface ForeverShortagePredictorProps {
  auctionHouseId: number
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
  desiredQuantityVsAvgPercent,
  auctionHouseId
}: ForeverShortagePredictorProps): Promise<Response> =>
  postForeverCommodityFutures({
    desired_avg_price: desiredAvgPrice,
    desired_sales_per_day: desiredSalesPerDay,
    itemQuality,
    item_class: itemClass,
    item_subclass: itemSubClass,
    region,
    auction_house_id: auctionHouseId,
    desired_price_vs_avg_percent: desiredPriceVsAvgPercent,
    desired_quantity_vs_avg_percent: desiredQuantityVsAvgPercent
  })

export default WoWForeverShortagePredictor
