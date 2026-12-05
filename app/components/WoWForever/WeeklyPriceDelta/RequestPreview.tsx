import CodeBlock from '~/components/Common/CodeBlock'
import type { WoWForeverRegion } from '~/utils/WoWForever'
import {
  normalizeForeverCategory,
  type ForeverPriceGroup
} from '~/utils/WoWForever/weeklyPriceGroupDelta'

interface RequestPreviewProps {
  region: WoWForeverRegion
  startYear: number
  startMonth: number
  startDay: number
  endYear: number
  endMonth: number
  endDay: number
  dailyData?: boolean
  priceGroups: ForeverPriceGroup[]
}

export default function RequestPreview({
  region,
  startYear,
  startMonth,
  startDay,
  endYear,
  endMonth,
  endDay,
  dailyData = false,
  priceGroups
}: RequestPreviewProps) {
  const requestData = {
    region,
    start_year: startYear,
    start_month: startMonth,
    start_day: startDay,
    end_year: endYear,
    end_month: endMonth,
    end_day: endDay,
    ...(dailyData ? { daily_data: true } : {}),
    price_groups: priceGroups.map((group) => ({
      name: group.name,
      item_ids: group.item_ids,
      categories: group.categories.map(normalizeForeverCategory)
    }))
  }

  return (
    <div className="mt-8">
      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4">
        Request Data Preview
      </h3>
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
        <CodeBlock
          title={
            dailyData
              ? 'Input for WoW Forever daily price group delta'
              : 'Input for WoW Forever weekly price group delta'
          }
          buttonTitle="Copy"
          codeString={JSON.stringify(requestData, null, 2)}
          onClick={() => {
            alert('Copied to clipboard!')
          }}>
          <p className="italic text-sm text-gray-700 dark:text-gray-300 py-2">
            This is the data that will be sent to the WoW Forever API when you
            submit the form.
          </p>
        </CodeBlock>
      </div>
    </div>
  )
}
