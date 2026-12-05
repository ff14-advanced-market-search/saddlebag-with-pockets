import { z } from 'zod'
import ForeverCommodityToolPage from '~/components/WoWForever/ForeverCommodityToolPage'
import ForeverCommodityToolSelects from '~/components/form/WoWForever/CommodityToolSelects'
import { InputWithLabel } from '~/components/form/InputWithLabel'
import { Results as ShortageResults } from '~/components/WoWResults/ShortagePredictor/Results'
import type {
  ForeverShortagePredictorProps,
  Prediction
} from '~/requests/WoWForever/ShortagePredictor'
import WoWForeverShortagePredictor from '~/requests/WoWForever/ShortagePredictor'
import {
  createForeverToolAction,
  createForeverToolLoader,
  foreverCommoditySelectSchema,
  foreverShortageResultsOptions,
  foreverToolMeta,
  parseFloatString,
  withoutAuctionHouseId
} from '~/utils/WoWForever/shortageTools'
import { parseStringToNumber } from '~/utils/zodHelpers'

const PAGE_URL = '/wow-forever/shortage-predictor'

interface FormValues extends Record<string, string> {
  desiredAvgPrice: string
  desiredSalesPerDay: string
  itemQuality: string
  itemClass: string
  itemSubClass: string
  region: string
  auctionHouseId: string
  desiredPriceVsAvgPercent: string
  desiredQuantityVsAvgPercent: string
}

const defaultFormValues: FormValues = {
  desiredAvgPrice: '1',
  desiredSalesPerDay: '50',
  itemQuality: '1',
  itemClass: '-1',
  itemSubClass: '-1',
  region: 'NA',
  auctionHouseId: '111',
  desiredPriceVsAvgPercent: '120',
  desiredQuantityVsAvgPercent: '50'
}

const inputMap: Record<keyof FormValues, string> = {
  desiredAvgPrice: 'Minimum Desired Average Price',
  desiredSalesPerDay: 'Minimum Desired Sales Per Day',
  itemQuality: 'Item Quality',
  itemClass: 'Item Category',
  itemSubClass: 'Item Sub Category',
  region: 'Region',
  auctionHouseId: 'Auction House (item links)',
  desiredPriceVsAvgPercent: 'Current Price Percent Above Average',
  desiredQuantityVsAvgPercent: 'Current Market Quantity Percentage'
}

const pageTitle = 'Commodity Shortage Futures'
const pageDescription =
  'Find Forever commodity shortages and price spikes early using regional daily quantity history.'

export const meta = foreverToolMeta({
  browserTitle: 'Saddlebag Exchange: WoW Forever Commodity Shortage Futures',
  description: pageDescription,
  path: PAGE_URL
})

export const loader = createForeverToolLoader(defaultFormValues)

export const action = createForeverToolAction<Prediction>({
  inputMap,
  schema: z.object({
    // Gold (4dp); Aetheryte converts gold→copper via *10000 like quantity-manipulation.
    desiredAvgPrice: parseFloatString,
    desiredSalesPerDay: parseStringToNumber.pipe(z.number().int().min(0)),
    desiredPriceVsAvgPercent: parseStringToNumber.pipe(z.number().int().min(0)),
    desiredQuantityVsAvgPercent: parseStringToNumber.pipe(
      z.number().int().min(0)
    ),
    ...foreverCommoditySelectSchema
  }),

  callApi: (fields) =>
    WoWForeverShortagePredictor(
      withoutAuctionHouseId(fields) as ForeverShortagePredictorProps
    )
})

const Index = () => (
  <ForeverCommodityToolPage<FormValues, Prediction>
    pageUrl={PAGE_URL}
    pageTitle={pageTitle}
    pageDescription={pageDescription}
    tip="Regional Forever daily Blizzard quantity history powers this tool (today's unfinalized hourly samples fold into the current day). Auction house is only used for item-data links."
    emptyTitle="No shortage futures found"
    renderResults={(success, renderItemLink) => (
      <ShortageResults
        results={success}
        pageTitle={pageTitle}
        options={foreverShortageResultsOptions(renderItemLink)}
      />
    )}>
    {(loaderData, handleFormChange) => (
      <>
        <InputWithLabel
          defaultValue={loaderData.desiredAvgPrice}
          labelTitle={inputMap.desiredAvgPrice}
          type="number"
          inputTag="Gold"
          name="desiredAvgPrice"
          min={0}
          step={0.0001}
          toolTip="Minimum TSM average sale price in gold (4dp copper precision)."
          onChange={(e) => {
            handleFormChange('desiredAvgPrice', e.target.value)
          }}
        />
        <InputWithLabel
          defaultValue={loaderData.desiredSalesPerDay}
          labelTitle={inputMap.desiredSalesPerDay}
          type="number"
          inputTag="Sales"
          name="desiredSalesPerDay"
          min={0}
          toolTip="Minimum TSM sold-per-day."
          onChange={(e) => {
            handleFormChange('desiredSalesPerDay', e.target.value)
          }}
        />
        <ForeverCommodityToolSelects
          values={loaderData}
          onChange={handleFormChange}
        />
        <InputWithLabel
          defaultValue={loaderData.desiredPriceVsAvgPercent}
          type="number"
          labelTitle={inputMap.desiredPriceVsAvgPercent}
          inputTag="%"
          name="desiredPriceVsAvgPercent"
          min={0}
          toolTip="Maximum current price vs ~14-day average. 120% means at most 20% above average."
          onChange={(e) => {
            handleFormChange('desiredPriceVsAvgPercent', e.target.value)
          }}
        />
        <InputWithLabel
          defaultValue={loaderData.desiredQuantityVsAvgPercent}
          type="number"
          labelTitle={inputMap.desiredQuantityVsAvgPercent}
          inputTag="%"
          name="desiredQuantityVsAvgPercent"
          min={0}
          toolTip="How much of average quantity remains. 50% finds items at or below half stock."
          onChange={(e) => {
            handleFormChange('desiredQuantityVsAvgPercent', e.target.value)
          }}
        />
      </>
    )}
  </ForeverCommodityToolPage>
)

export default Index
