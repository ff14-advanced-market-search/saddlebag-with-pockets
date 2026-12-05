import Select from '~/components/form/select'
import {
  ItemClassSelect,
  ItemQualitySelect
} from '~/components/form/WoW/WoWScanForm'
import { getCommodityItemClasses } from '~/utils/WoWFilters/commodityClasses'
import {
  FOREVER_AUCTION_HOUSE_OPTIONS,
  FOREVER_REGION_OPTIONS,
  type ForeverFormChangeHandler
} from '~/utils/WoWForever/shortageTools'

interface CommodityToolSelectValues {
  itemQuality: string
  itemClass: string
  itemSubClass: string
  region: string
  auctionHouseId: string
}

interface ForeverCommodityToolSelectsProps {
  values: CommodityToolSelectValues
  onChange: ForeverFormChangeHandler
  regionLabel?: string
  auctionHouseLabel?: string
}

/**
 * Shared Forever commodity-tool selects: quality, category, region, auction house.
 */
export default function ForeverCommodityToolSelects({
  values,
  onChange,
  regionLabel = 'Region',
  auctionHouseLabel = 'Auction House (item links)'
}: Readonly<ForeverCommodityToolSelectsProps>) {
  return (
    <>
      <ItemQualitySelect
        defaultValue={values.itemQuality}
        onChange={(value) => {
          onChange('itemQuality', value)
        }}
      />
      <ItemClassSelect
        itemClass={Number.parseInt(values.itemClass, 10)}
        itemSubClass={Number.parseInt(values.itemSubClass, 10)}
        onChange={(itemClassValue, itemSubClassValue) => {
          onChange('itemClass', itemClassValue.toString())
          onChange('itemSubClass', itemSubClassValue.toString())
        }}
        itemClassesOverride={getCommodityItemClasses()}
      />
      <Select
        title={regionLabel}
        id="region"
        name="region"
        defaultValue={values.region}
        options={FOREVER_REGION_OPTIONS}
        onChange={(e) => {
          onChange('region', e.target.value)
        }}
      />
      <Select
        title={auctionHouseLabel}
        id="auctionHouseId"
        name="auctionHouseId"
        defaultValue={values.auctionHouseId}
        options={FOREVER_AUCTION_HOUSE_OPTIONS}
        onChange={(e) => {
          onChange('auctionHouseId', e.target.value)
        }}
      />
    </>
  )
}
