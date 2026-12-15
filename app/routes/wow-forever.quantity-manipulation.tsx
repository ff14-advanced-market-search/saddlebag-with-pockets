import { z } from 'zod'
import ForeverCommodityToolPage from '~/components/WoWForever/ForeverCommodityToolPage'
import ForeverCommodityToolSelects from '~/components/form/WoWForever/CommodityToolSelects'
import { InputWithLabel } from '~/components/form/InputWithLabel'
import { Results as ManipulationResults } from '~/components/WoWResults/QuantityManipulation/Results'
import type {
  ForeverQuantityManipulationProps,
  ManipulationItem
} from '~/requests/WoWForever/QuantityManipulation'
import WoWForeverQuantityManipulation from '~/requests/WoWForever/QuantityManipulation'
import {
  createForeverToolAction,
  createForeverToolLoader,
  foreverCommoditySelectSchema,
  foreverGoblinResultsOptions,
  foreverToolMeta,
  parseFloatString
} from '~/utils/WoWForever/shortageTools'
import { parseStringToNumber } from '~/utils/zodHelpers'

const PAGE_URL = '/wow-forever/quantity-manipulation'

interface FormValues extends Record<string, string> {
  historicPrice: string
  salesPerDay: string
  minQuantityChangePercent: string
  minQuantitySwings: string
  hoursToAnalyze: string
  minPriceMultiplier: string
  itemQuality: string
  itemClass: string
  itemSubClass: string
  region: string
  auctionHouseId: string
}

const defaultFormValues: FormValues = {
  historicPrice: '0.001',
  salesPerDay: '50',
  minQuantityChangePercent: '70',
  minQuantitySwings: '3',
  hoursToAnalyze: '336',
  minPriceMultiplier: '3',
  itemQuality: '1',
  itemClass: '-1',
  itemSubClass: '-1',
  region: 'NA',
  auctionHouseId: '111'
}

const inputMap: Record<keyof FormValues, string> = {
  historicPrice: 'Minimum Historic Price',
  salesPerDay: 'Minimum Sales Per Day',
  minQuantityChangePercent: 'Minimum Quantity Change %',
  minQuantitySwings: 'Minimum Quantity Swings',
  hoursToAnalyze: 'Hours to Analyze (up to 336)',
  minPriceMultiplier: 'Minimum Price Multiplier',
  itemQuality: 'Item Quality',
  itemClass: 'Item Category',
  itemSubClass: 'Item Sub Category',
  region: 'Region',
  auctionHouseId: 'Auction House'
}

const pageTitle = 'Big Goblin Tracker'
const pageDescription =
  'Track suspicious Forever commodity quantity swings and price spikes using two weeks of hourly commodity history per auction house.'

export const meta = foreverToolMeta({
  browserTitle: 'Saddlebag Exchange: WoW Forever Big Goblin Tracker',
  description: pageDescription,
  path: PAGE_URL
})

export const loader = createForeverToolLoader(defaultFormValues)

export const action = createForeverToolAction<ManipulationItem>({
  inputMap,
  schema: z.object({
    // Gold (4dp); Aetheryte converts gold→copper via *10000.
    historicPrice: parseFloatString,
    salesPerDay: parseFloatString,
    minQuantityChangePercent: parseStringToNumber.pipe(z.number().int().min(0)),
    minQuantitySwings: parseStringToNumber.pipe(z.number().int().min(0)),
    hoursToAnalyze: parseStringToNumber.pipe(z.number().int().min(5).max(336)),
    minPriceMultiplier: parseFloatString,
    ...foreverCommoditySelectSchema
  }),

  callApi: (fields) =>
    WoWForeverQuantityManipulation(
      fields as unknown as ForeverQuantityManipulationProps
    )
})

const Index = () => (
  <ForeverCommodityToolPage<FormValues, ManipulationItem>
    pageUrl={PAGE_URL}
    pageTitle={pageTitle}
    pageDescription={pageDescription}
    tip="Analyzes up to two weeks of hourly commodity quantity and minimum price history for your selected auction house. Individual auctions and junk items are excluded."
    emptyTitle="No quantity manipulation found"
    renderResults={(success, renderItemLink) => (
      <ManipulationResults
        results={success}
        pageTitle={pageTitle}
        options={foreverGoblinResultsOptions(renderItemLink)}
      />
    )}>
    {(loaderData, handleFormChange) => (
      <>
        <InputWithLabel
          defaultValue={loaderData.historicPrice}
          labelTitle={inputMap.historicPrice}
          type="number"
          inputTag="Gold"
          name="historicPrice"
          min={0}
          step={0.0001}
          toolTip="Minimum TSM historic/avg sale price in gold (4dp copper precision)."
          onChange={(e) => {
            handleFormChange('historicPrice', e.target.value)
          }}
        />
        <InputWithLabel
          defaultValue={loaderData.salesPerDay}
          labelTitle={inputMap.salesPerDay}
          type="number"
          inputTag="Sales"
          name="salesPerDay"
          min={0}
          step={0.01}
          toolTip="Minimum TSM sold-per-day."
          onChange={(e) => {
            handleFormChange('salesPerDay', e.target.value)
          }}
        />
        <InputWithLabel
          defaultValue={loaderData.minQuantityChangePercent}
          type="number"
          labelTitle={inputMap.minQuantityChangePercent}
          inputTag="%"
          name="minQuantityChangePercent"
          min={0}
          toolTip="Minimum day-to-day quantity change as a percent of average quantity."
          onChange={(e) => {
            handleFormChange('minQuantityChangePercent', e.target.value)
          }}
        />
        <InputWithLabel
          defaultValue={loaderData.minQuantitySwings}
          type="number"
          labelTitle={inputMap.minQuantitySwings}
          inputTag="Swings"
          name="minQuantitySwings"
          min={0}
          toolTip="Minimum number of suspicious day-to-day quantity swings."
          onChange={(e) => {
            handleFormChange('minQuantitySwings', e.target.value)
          }}
        />
        <InputWithLabel
          defaultValue={loaderData.hoursToAnalyze}
          type="number"
          labelTitle={inputMap.hoursToAnalyze}
          inputTag="Hours"
          name="hoursToAnalyze"
          min={5}
          max={336}
          toolTip="Analyze 5 to 336 actual UTC hourly samples (up to two weeks)."
          onChange={(e) => {
            handleFormChange('hoursToAnalyze', e.target.value)
          }}
        />
        <InputWithLabel
          defaultValue={loaderData.minPriceMultiplier}
          type="number"
          labelTitle={inputMap.minPriceMultiplier}
          inputTag="x"
          name="minPriceMultiplier"
          min={0}
          step={0.01}
          toolTip="Minimum multiplier between lowest and highest hourly minimum price."
          onChange={(e) => {
            handleFormChange('minPriceMultiplier', e.target.value)
          }}
        />
        <ForeverCommodityToolSelects
          values={loaderData}
          onChange={handleFormChange}
        />
      </>
    )}
  </ForeverCommodityToolPage>
)

export default Index
