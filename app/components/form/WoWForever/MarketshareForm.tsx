import { InputWithLabel } from '~/components/form/InputWithLabel'
import Select from '~/components/form/select'
import {
  ItemClassSelect,
  ItemQualitySelect
} from '~/components/form/WoW/WoWScanForm'
import { WOW_FOREVER_MARKETS } from '~/utils/WoWForever'

export interface ForeverMarketshareFormValues {
  desiredAvgPrice: string
  desiredSalesPerDay: string
  region: string
  auctionHouseId: string
  itemClass: string
  itemSubClass: string
  itemQuality: string
  iLvl: string
  requiredLevel: string
}

const REGION_OPTIONS = [
  { label: 'North America (NA Forever)', value: 'NA' },
  { label: 'Europe (EU Forever)', value: 'EU' }
]

const AUCTION_HOUSE_OPTIONS = WOW_FOREVER_MARKETS.map(({ id, label }) => ({
  label: `${label} (${id})`,
  value: String(id)
}))

const ForeverMarketshareForm = ({
  loaderData,
  handleFormChange,
  inputMap
}: {
  handleFormChange: (
    name: keyof ForeverMarketshareFormValues,
    value: string
  ) => void
  loaderData: ForeverMarketshareFormValues
  inputMap: Record<keyof ForeverMarketshareFormValues, string>
}) => {
  return (
    <div className="pt-2 md:pt-4">
      <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
        Combines both commodities and single listings for the selected WoW
        Forever auction house. Estimated daily sales are calculated as Current
        Quantity × TSM Sale Rate.
      </p>
      <InputWithLabel
        defaultValue={loaderData.desiredAvgPrice}
        labelTitle={inputMap.desiredAvgPrice}
        type="number"
        inputTag="Gold"
        name="desiredAvgPrice"
        min={0}
        step={0.0001}
        toolTip="Minimum TSM average sale price in gold (supports full silver/copper precision, e.g. 0.25 = 25s, 0.005 = 50c)."
        onChange={(e) => handleFormChange('desiredAvgPrice', e.target.value)}
      />
      <InputWithLabel
        defaultValue={loaderData.desiredSalesPerDay}
        labelTitle={inputMap.desiredSalesPerDay}
        type="number"
        inputTag="Sales"
        name="desiredSalesPerDay"
        min={0}
        step={0.01}
        toolTip="Minimum estimated daily sales, computed ad-hoc as Current Quantity × TSM Sale Rate."
        onChange={(e) => handleFormChange('desiredSalesPerDay', e.target.value)}
      />
      <Select
        title={inputMap.region}
        id="region"
        name="region"
        defaultValue={loaderData.region}
        options={REGION_OPTIONS}
        onChange={(e) => handleFormChange('region', e.target.value)}
      />
      <Select
        title={inputMap.auctionHouseId}
        id="auctionHouseId"
        name="auctionHouseId"
        defaultValue={loaderData.auctionHouseId}
        options={AUCTION_HOUSE_OPTIONS}
        onChange={(e) => handleFormChange('auctionHouseId', e.target.value)}
      />
      <ItemClassSelect
        itemClass={parseInt(loaderData.itemClass, 10)}
        itemSubClass={parseInt(loaderData.itemSubClass, 10)}
        onChange={(itemClassValue, itemSubClassValue) => {
          handleFormChange('itemClass', itemClassValue.toString())
          handleFormChange('itemSubClass', itemSubClassValue.toString())
        }}
      />
      <ItemQualitySelect
        defaultValue={loaderData.itemQuality}
        onChange={(value) => handleFormChange('itemQuality', value)}
      />
      <InputWithLabel
        defaultValue={loaderData.iLvl}
        labelTitle={inputMap.iLvl}
        type="number"
        inputTag="Level"
        name="iLvl"
        min={-1}
        onChange={(e) => handleFormChange('iLvl', e.target.value)}
      />
      <InputWithLabel
        defaultValue={loaderData.requiredLevel}
        labelTitle={inputMap.requiredLevel}
        type="number"
        inputTag="Level"
        name="requiredLevel"
        min={-1}
        max={70}
        onChange={(e) => handleFormChange('requiredLevel', e.target.value)}
      />
    </div>
  )
}

export default ForeverMarketshareForm
