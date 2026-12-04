import { Link } from '@remix-run/react'
import { useEffect, useMemo, useState } from 'react'
import { ContentContainer, PageWrapper, Title } from '~/components/Common'
import { wowForeverRegionShort } from '~/utils/WoWForever'
import {
  extractSortedTimestamps,
  filterForeverWeeklyDataByRange,
  formatDatePartsToIso,
  formatForeverTimestamp,
  isDefaultEndDate,
  DEFAULT_FOREVER_END_DAY,
  DEFAULT_FOREVER_END_MONTH,
  DEFAULT_FOREVER_END_YEAR,
  type ForeverWeeklyPriceGroupDeltaData,
  type ForeverWeeklyPriceGroupDeltaRequest
} from '~/utils/WoWForever/weeklyPriceGroupDelta'
import ForeverDeltaChartContainer from './ForeverDeltaChartContainer'
import ForeverItemDetailsTable from './ForeverItemDetailsTable'
import ForeverModal from './ForeverModal'
import ForeverPriceQuantityChart from './ForeverPriceQuantityChart'
import RequestDataSection from './RequestDataSection'

interface ForeverDeltaResultsProps {
  data: ForeverWeeklyPriceGroupDeltaData
  request: ForeverWeeklyPriceGroupDeltaRequest
  pageTitle: string
  darkMode: boolean
  homeAuctionHouseId: number
  onEditSearch: () => void
}

export default function ForeverDeltaResults({
  data,
  request,
  pageTitle,
  darkMode,
  homeAuctionHouseId,
  onEditSearch
}: ForeverDeltaResultsProps) {
  const groupNames = useMemo(() => Object.keys(data), [data])
  const allTimestamps = useMemo(() => extractSortedTimestamps(data), [data])

  const [selectedGroup, setSelectedGroup] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')
  const [minYAxis, setMinYAxis] = useState<number | null>(null)
  const [maxYAxis, setMaxYAxis] = useState<number | null>(null)
  const [visibleItems, setVisibleItems] = useState<Record<string, boolean>>({})
  const [visibilityFilter, setVisibilityFilter] = useState('')
  const [showPriceQuantityCharts, setShowPriceQuantityCharts] = useState(false)
  const [selectedItemForChart, setSelectedItemForChart] = useState<
    string | null
  >(null)

  useEffect(() => {
    if (allTimestamps.length === 0) {
      setSelectedDate('')
      setStartDate('')
      setEndDate('')
      return
    }
    setStartDate(allTimestamps[0])
    setEndDate(allTimestamps[allTimestamps.length - 1])
    setSelectedDate(allTimestamps[allTimestamps.length - 1])
  }, [allTimestamps])

  useEffect(() => {
    if (
      selectedGroup !== null &&
      !Object.prototype.hasOwnProperty.call(data, selectedGroup)
    ) {
      setSelectedGroup(null)
    }
  }, [data, selectedGroup])

  const filteredTimestamps = useMemo(() => {
    if (allTimestamps.length === 0) return []
    return allTimestamps.filter(
      (timestamp) => timestamp >= startDate && timestamp <= endDate
    )
  }, [allTimestamps, startDate, endDate])

  useEffect(() => {
    if (filteredTimestamps.length === 0) {
      setSelectedDate('')
      return
    }
    if (!filteredTimestamps.includes(selectedDate)) {
      setSelectedDate(filteredTimestamps[filteredTimestamps.length - 1])
    }
  }, [filteredTimestamps, selectedDate])

  useEffect(() => {
    if (selectedGroup === null) {
      const nextVisible: Record<string, boolean> = {}
      Object.keys(data).forEach((groupName) => {
        nextVisible[groupName] = true
      })
      setVisibleItems(nextVisible)
      return
    }

    const groupData = Object.prototype.hasOwnProperty.call(data, selectedGroup)
      ? data[selectedGroup]
      : undefined
    if (!groupData) {
      setVisibleItems({})
      return
    }

    const nextVisible: Record<string, boolean> = {
      [`${selectedGroup} (Average)`]: true
    }
    const itemCount = Object.keys(groupData.item_data).length
    const defaultVisibility = itemCount <= 75

    Object.entries(groupData.item_data).forEach(([itemId, itemData]) => {
      const itemName = groupData.item_names[itemId] ?? itemData.itemName
      nextVisible[itemName] = defaultVisibility
    })
    setVisibleItems(nextVisible)
  }, [selectedGroup, data])

  const showItemDetails =
    selectedGroup !== null &&
    Object.prototype.hasOwnProperty.call(data, selectedGroup)
  const groupData =
    showItemDetails && selectedGroup !== null ? data[selectedGroup] : null

  const totalMatchedItems = useMemo(
    () =>
      Object.values(data).reduce(
        (sum, group) => sum + Object.keys(group.item_data).length,
        0
      ),
    [data]
  )

  const isDaily = Boolean(request.daily_data)

  const requestedStartIso = formatDatePartsToIso({
    year: request.start_year,
    month: request.start_month,
    day: request.start_day
  })
  const endParts = {
    year: request.end_year ?? DEFAULT_FOREVER_END_YEAR,
    month: request.end_month ?? DEFAULT_FOREVER_END_MONTH,
    day: request.end_day ?? DEFAULT_FOREVER_END_DAY
  }
  const requestedEndLabel = isDefaultEndDate(endParts)
    ? 'Latest'
    : formatDatePartsToIso(endParts)

  const getGroupButtonClass = (isSelected: boolean) =>
    `px-3 py-2 rounded transition-colors duration-200 text-sm font-medium ${
      isSelected
        ? 'bg-blue-500 text-white hover:bg-blue-600'
        : darkMode
        ? 'bg-slate-800 text-gray-100 hover:bg-slate-700'
        : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
    }`

  return (
    <PageWrapper>
      <Title title={pageTitle} />
      <p className="px-2 sm:px-4 mb-2 text-sm text-gray-600 dark:text-gray-300 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
            isDaily
              ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200'
              : 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
          }`}>
          {isDaily ? 'Daily Data' : 'Weekly Data'}
        </span>
        <span>
          {wowForeverRegionShort(request.region)} · {requestedStartIso} →{' '}
          {requestedEndLabel} · {groupNames.length} group
          {groupNames.length === 1 ? '' : 's'} ({totalMatchedItems} matched item
          {totalMatchedItems === 1 ? '' : 's'})
        </span>
      </p>
      <ContentContainer>
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 mb-2">
            <Link
              to="/wow-forever/weekly-price-group-delta"
              reloadDocument
              aria-label="New search"
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg shadow-md transform transition-all duration-200 hover:scale-105 flex items-center gap-2">
              ← New Search
            </Link>
            <button
              type="button"
              onClick={onEditSearch}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg shadow-md transform transition-all duration-200 hover:scale-105 flex items-center gap-2">
              ← Edit This Search
            </button>
            <Link
              to="/wow-forever/weekly-price-group-delta-recommended"
              aria-label="See recommended searches"
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg shadow-md transform transition-all duration-200 hover:scale-105 flex items-center gap-2">
              ← See Recommended Searches
            </Link>
          </div>

          {allTimestamps.length === 0 && (
            <div className="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/30 p-4 text-sm text-amber-900 dark:text-amber-100">
              <p className="font-semibold mb-1">
                {isDaily
                  ? 'Daily history is still populating for this date range'
                  : 'Weekly history is still populating for this date range'}
              </p>
              <p>
                Matched items were found ({totalMatchedItems} total), but no{' '}
                {isDaily
                  ? 'daily UTC snapshots'
                  : 'Sunday UTC weekly snapshots'}{' '}
                exist yet between {requestedStartIso} and {requestedEndLabel}.
                Click any group below to view matched items, copper-precision
                historic prices, and market values.
              </p>
            </div>
          )}

          {allTimestamps.length > 0 && (
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="foreverResultStartDate"
                    className="block text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">
                    {isDaily ? 'Start Date' : 'Start Week'}
                  </label>
                  <select
                    id="foreverResultStartDate"
                    value={startDate}
                    onChange={(e) => {
                      const nextStart = e.target.value
                      setStartDate(nextStart)
                      if (endDate < nextStart) {
                        setEndDate(nextStart)
                      }
                    }}
                    className="w-full p-2 border rounded text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600">
                    {allTimestamps.map((timestamp) => (
                      <option key={timestamp} value={timestamp}>
                        {formatForeverTimestamp(timestamp)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="foreverResultEndDate"
                    className="block text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">
                    {isDaily ? 'End Date' : 'End Week'}
                  </label>
                  <select
                    id="foreverResultEndDate"
                    value={endDate}
                    onChange={(e) => {
                      const nextEnd = e.target.value
                      setEndDate(nextEnd)
                      if (startDate > nextEnd) {
                        setStartDate(nextEnd)
                      }
                    }}
                    className="w-full p-2 border rounded text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600">
                    {allTimestamps.map((timestamp) => (
                      <option key={timestamp} value={timestamp}>
                        {formatForeverTimestamp(timestamp)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="foreverResetRange"
                    className="block text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">
                    Reset Range
                  </label>
                  <button
                    id="foreverResetRange"
                    type="button"
                    disabled={allTimestamps.length <= 1}
                    onClick={() => {
                      setStartDate(allTimestamps[0])
                      setEndDate(allTimestamps[allTimestamps.length - 1])
                    }}
                    className="w-full p-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                    Reset to Full Range
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedGroup(null)}
              aria-current={selectedGroup === null ? 'true' : 'false'}
              className={getGroupButtonClass(selectedGroup === null)}>
              All Groups
            </button>
            {groupNames.map((group) => {
              const count = Object.keys(data[group].item_data).length
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => setSelectedGroup(group)}
                  aria-current={selectedGroup === group ? 'true' : 'false'}
                  className={getGroupButtonClass(selectedGroup === group)}>
                  {group} ({count})
                </button>
              )
            })}
          </div>

          <ForeverDeltaChartContainer
            data={data}
            selectedGroup={selectedGroup}
            startDate={startDate}
            endDate={endDate}
            darkMode={darkMode}
            minYAxis={minYAxis}
            maxYAxis={maxYAxis}
            onMinYAxisChange={setMinYAxis}
            onMaxYAxisChange={setMaxYAxis}
            visibleItems={visibleItems}
            visibilityFilter={visibilityFilter}
            onVisibleItemsChange={setVisibleItems}
            onVisibilityFilterChange={setVisibilityFilter}
            filteredTimestamps={filteredTimestamps}
            formatTimestamp={formatForeverTimestamp}
            isDaily={isDaily}
          />

          {showItemDetails && groupData && filteredTimestamps.length > 0 && (
            <>
              <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
                <button
                  type="button"
                  onClick={() =>
                    setShowPriceQuantityCharts(!showPriceQuantityCharts)
                  }
                  className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg shadow-md transform transition-all duration-200 hover:scale-105 flex items-center gap-2">
                  {showPriceQuantityCharts ? 'Hide' : 'Show'} Price vs Quantity
                  Analysis
                </button>
              </div>

              {showPriceQuantityCharts && (
                <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
                  <div className="grid grid-cols-1 gap-4">
                    {Object.entries(groupData.item_data)
                      .filter(([itemId, itemData]) => {
                        const itemName =
                          groupData.item_names[itemId] ?? itemData.itemName
                        return visibleItems[itemName]
                      })
                      .map(([itemId, itemData]) => (
                        <div
                          key={itemId}
                          className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                          <ForeverPriceQuantityChart
                            weeklyData={filterForeverWeeklyDataByRange(
                              itemData.weekly_data,
                              startDate,
                              endDate,
                              allTimestamps
                            )}
                            darkMode={darkMode}
                            itemName={
                              groupData.item_names[itemId] ?? itemData.itemName
                            }
                            isDaily={isDaily}
                          />
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </>
          )}

          {showItemDetails && groupData && selectedGroup !== null && (
            <ForeverItemDetailsTable
              groupData={groupData}
              selectedGroup={selectedGroup}
              selectedDate={selectedDate}
              setSelectedDate={setSelectedDate}
              filteredTimestamps={filteredTimestamps}
              formatTimestamp={formatForeverTimestamp}
              visibleItems={visibleItems}
              onToggleItemVisibility={(itemName) =>
                setVisibleItems((prev) => ({
                  ...prev,
                  [itemName]: !prev[itemName]
                }))
              }
              onSelectItemForChart={setSelectedItemForChart}
              region={request.region}
              homeAuctionHouseId={homeAuctionHouseId}
              isDaily={isDaily}
            />
          )}

          {selectedItemForChart &&
            groupData &&
            groupData.item_data[selectedItemForChart] && (
              <ForeverModal
                titleId="forever-pq-modal-title"
                maxWidthClass="max-w-4xl"
                onClose={() => setSelectedItemForChart(null)}>
                <div className="flex justify-between items-center mb-4">
                  <h3
                    id="forever-pq-modal-title"
                    className={`text-lg font-medium ${
                      darkMode ? 'text-gray-300' : 'text-gray-900'
                    }`}>
                    Price & Quantity Analysis
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSelectedItemForChart(null)}
                    aria-label="Close price and quantity analysis"
                    className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                    ✕
                  </button>
                </div>
                <div className="mt-4">
                  <ForeverPriceQuantityChart
                    weeklyData={filterForeverWeeklyDataByRange(
                      groupData.item_data[selectedItemForChart].weekly_data,
                      startDate,
                      endDate,
                      allTimestamps
                    )}
                    darkMode={darkMode}
                    itemName={
                      groupData.item_names[selectedItemForChart] ??
                      groupData.item_data[selectedItemForChart].itemName
                    }
                    isDaily={isDaily}
                  />
                </div>
              </ForeverModal>
            )}

          <RequestDataSection
            data={data}
            request={request}
            darkMode={darkMode}
          />
        </div>
      </ContentContainer>
    </PageWrapper>
  )
}
