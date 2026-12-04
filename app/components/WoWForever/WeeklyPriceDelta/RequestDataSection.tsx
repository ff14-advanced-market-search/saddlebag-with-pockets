import CodeBlock from '~/components/Common/CodeBlock'
import {
  DEFAULT_FOREVER_END_DAY,
  DEFAULT_FOREVER_END_MONTH,
  DEFAULT_FOREVER_END_YEAR,
  normalizeForeverCategory,
  type ForeverWeeklyPriceGroupDeltaData,
  type ForeverWeeklyPriceGroupDeltaRequest
} from '~/utils/WoWForever/weeklyPriceGroupDelta'

interface RequestDataSectionProps {
  data: ForeverWeeklyPriceGroupDeltaData
  request: ForeverWeeklyPriceGroupDeltaRequest
  darkMode: boolean
}

export default function RequestDataSection({
  data,
  request,
  darkMode
}: RequestDataSectionProps) {
  const requestData = {
    region: request.region,
    start_year: request.start_year,
    start_month: request.start_month,
    start_day: request.start_day,
    end_year: request.end_year ?? DEFAULT_FOREVER_END_YEAR,
    end_month: request.end_month ?? DEFAULT_FOREVER_END_MONTH,
    end_day: request.end_day ?? DEFAULT_FOREVER_END_DAY,
    ...(request.daily_data ? { daily_data: true } : {}),
    price_groups:
      request.price_groups.length > 0
        ? request.price_groups.map((group) => ({
            name: group.name,
            item_ids: group.item_ids,
            categories: group.categories.map(normalizeForeverCategory)
          }))
        : Object.entries(data).map(([name, groupData]) => ({
            name,
            item_ids: Object.keys(groupData.item_data).map((id) =>
              Number.parseInt(id, 10)
            ),
            categories: []
          }))
  }

  return (
    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow mt-4">
      <h3
        className={`text-lg font-medium mb-4 ${
          darkMode ? 'text-gray-300' : 'text-gray-900'
        }`}>
        Request Data
      </h3>
      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg">
        <CodeBlock
          title="Request data used for this WoW Forever analysis"
          buttonTitle="Copy"
          codeString={JSON.stringify(requestData, null, 2)}
          onClick={() => {
            alert('Copied to clipboard!')
          }}>
          <p className="italic text-sm text-gray-700 dark:text-gray-300 py-2">
            Copy this JSON to paste into Import Configuration and recreate this
            analysis later.
          </p>
        </CodeBlock>
      </div>
    </div>
  )
}
