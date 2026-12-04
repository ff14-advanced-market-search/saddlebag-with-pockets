import { useMemo, useState } from 'react'
import type { Options, TooltipFormatterContextObject } from 'highcharts'
import Highcharts from 'highcharts'
import HighchartsReact from 'highcharts-react-official'
import {
  formatForeverPercent,
  getForeverWeekDataForTimestamp,
  type ForeverWeeklyPriceGroupDeltaData
} from '~/utils/WoWForever/weeklyPriceGroupDelta'

const escapeTooltipHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const createDeltaTooltipFormatter = (textColor: string) =>
  function (this: TooltipFormatterContextObject): string {
    if (!this.points) return ''
    const sortedPoints = this.points
      .filter((point) => point.y != null)
      .sort((a, b) => (b.y || 0) - (a.y || 0))

    let html = `<div style="min-width: 150px; color: ${textColor}; font-size: 12px;">
          <b style="font-size: 14px;">${escapeTooltipHtml(
            String(this.x ?? '')
          )}</b><br/>`

    sortedPoints.forEach((point) => {
      html += `<div style="display: flex; justify-content: space-between; margin: 4px 0;">
            <span style="color:${point.color}">●</span>
            <span style="margin-left: 4px; flex-grow: 1;">${escapeTooltipHtml(
              point.series.name
            )}:</span>
            <b style="margin-left: 8px;">${formatForeverPercent(point.y)}</b>
          </div>`
    })

    html += '</div>'
    return html
  }

interface ForeverDeltaChartContainerProps {
  data: ForeverWeeklyPriceGroupDeltaData
  selectedGroup: string | null
  startDate: string
  endDate: string
  darkMode: boolean
  minYAxis: number | null
  maxYAxis: number | null
  onMinYAxisChange: (value: number | null) => void
  onMaxYAxisChange: (value: number | null) => void
  visibleItems: Record<string, boolean>
  visibilityFilter: string
  onVisibleItemsChange: (items: Record<string, boolean>) => void
  onVisibilityFilterChange: (filter: string) => void
  filteredTimestamps: string[]
  formatTimestamp: (timestamp: string) => string
  isDaily?: boolean
}

const DEFAULT_MAX_Y_PRESETS = [5000, 2000, 1000, 500, 200, 100, 50, 25]
const DEFAULT_MIN_Y_PRESETS = [0, -25, -50, -75, -95]
const DEFAULT_MAX_FILTER_PRESETS = [
  5000, 2000, 1000, 500, 200, 100, 50, 25, 0, -25, -50, -75, -85, -95, -100
]
const DEFAULT_MIN_FILTER_PRESETS = [
  -100, -95, -85, -75, -50, -25, 0, 25, 50, 100, 200, 500, 1000, 2000, 5000
]

type FilterMode = 'exclusive' | 'inclusive'

export default function ForeverDeltaChartContainer({
  data,
  selectedGroup,
  startDate,
  endDate,
  darkMode,
  minYAxis,
  maxYAxis,
  onMinYAxisChange,
  onMaxYAxisChange,
  visibleItems,
  visibilityFilter,
  onVisibleItemsChange,
  onVisibilityFilterChange,
  filteredTimestamps,
  formatTimestamp,
  isDaily = false
}: ForeverDeltaChartContainerProps) {
  const [isPeakDeltaFilterEnabled, setIsPeakDeltaFilterEnabled] =
    useState(false)
  const [filterMode, setFilterMode] = useState<FilterMode>('exclusive')
  const [pendingMinPeakDelta, setPendingMinPeakDelta] = useState<number | null>(
    null
  )
  const [pendingMaxPeakDelta, setPendingMaxPeakDelta] = useState<number | null>(
    null
  )

  const styles = darkMode
    ? {
        backgroundColor: '#1e293b',
        color: '#f3f4f6',
        hoverColor: '#f8f8f8',
        gridLineColor: '#334155',
        labelColor: '#94a3b8',
        borderColor: '#475569'
      }
    : {
        backgroundColor: '#ffffff',
        color: '#1f2937',
        hoverColor: '#4b5563',
        gridLineColor: '#e2e8f0',
        labelColor: '#64748b',
        borderColor: '#e2e8f0'
      }

  const isSingleSnapshot = filteredTimestamps.length === 1

  const hasAvailableDeltaData = useMemo(() => {
    if (filteredTimestamps.length === 0) return false

    if (selectedGroup === null) {
      return Object.values(data).some((groupData) =>
        filteredTimestamps.some((timestamp) => {
          const value = groupData.deltas?.[timestamp]
          return value != null && Number.isFinite(value)
        })
      )
    }

    const groupData = Object.prototype.hasOwnProperty.call(data, selectedGroup)
      ? data[selectedGroup]
      : undefined
    if (!groupData) return false

    const hasGroupDelta = filteredTimestamps.some((timestamp) => {
      const value = groupData.deltas?.[timestamp]
      return value != null && Number.isFinite(value)
    })
    if (hasGroupDelta) return true

    const filteredTimestampSet = new Set(filteredTimestamps)
    return Object.values(groupData.item_data).some((itemData) =>
      (itemData.weekly_data || []).some(
        (point) =>
          filteredTimestampSet.has(String(point.t)) &&
          point.delta != null &&
          Number.isFinite(point.delta)
      )
    )
  }, [data, selectedGroup, filteredTimestamps])

  const seriesData = useMemo(() => {
    if (filteredTimestamps.length === 0) return []

    if (selectedGroup === null) {
      return Object.entries(data)
        .filter(([groupName]) => visibleItems[groupName])
        .map(([groupName, groupData]) => ({
          name: groupName,
          data: filteredTimestamps.map((timestamp) => {
            const value = groupData.deltas?.[timestamp]
            return value != null && Number.isFinite(value) ? value : null
          }),
          type: 'line' as const
        }))
    }

    const groupData = Object.prototype.hasOwnProperty.call(data, selectedGroup)
      ? data[selectedGroup]
      : undefined
    if (!groupData) return []

    const series: Array<{
      name: string
      data: Array<number | null>
      type: 'line'
      lineWidth?: number
      dashStyle?: 'LongDash'
      opacity?: number
      zIndex?: number
    }> = []

    if (visibleItems[`${selectedGroup} (Average)`]) {
      series.push({
        name: `${selectedGroup} (Average)`,
        data: filteredTimestamps.map((timestamp) => {
          const value = groupData.deltas?.[timestamp]
          return value != null && Number.isFinite(value) ? value : null
        }),
        type: 'line' as const,
        lineWidth: 3,
        zIndex: 2
      })
    }

    Object.entries(groupData.item_data).forEach(([itemId, itemData]) => {
      const itemName = groupData.item_names[itemId] ?? itemData.itemName
      if (!visibleItems[itemName]) return

      series.push({
        name: itemName,
        data: filteredTimestamps.map((timestamp) => {
          const weekData = getForeverWeekDataForTimestamp(itemData, timestamp)
          const delta = weekData?.delta
          return delta != null && Number.isFinite(delta) ? delta : null
        }),
        type: 'line' as const,
        lineWidth: 1.5,
        dashStyle: 'LongDash',
        opacity: 0.75,
        zIndex: 1
      })
    })

    return series
  }, [data, selectedGroup, visibleItems, filteredTimestamps])

  const handleApplyPeakDeltaFilter = () => {
    if (
      selectedGroup === null ||
      !Object.prototype.hasOwnProperty.call(data, selectedGroup)
    ) {
      return
    }
    const groupData = data[selectedGroup]
    const nextVisible: Record<string, boolean> = {
      [`${selectedGroup} (Average)`]: true
    }

    Object.entries(groupData.item_data).forEach(([itemId, itemData]) => {
      const itemName = groupData.item_names[itemId] ?? itemData.itemName
      const deltasInRange = (itemData.weekly_data || [])
        .filter((point) => {
          const ts = String(point.t)
          return (
            ts >= startDate &&
            ts <= endDate &&
            point.delta != null &&
            Number.isFinite(point.delta)
          )
        })
        .map((point) => point.delta as number)

      let shouldBeVisible = deltasInRange.length > 0
      if (shouldBeVisible) {
        if (filterMode === 'exclusive') {
          for (const delta of deltasInRange) {
            const minFail =
              pendingMinPeakDelta !== null && delta < pendingMinPeakDelta
            const maxFail =
              pendingMaxPeakDelta !== null && delta > pendingMaxPeakDelta
            if (minFail || maxFail) {
              shouldBeVisible = false
              break
            }
          }
        } else {
          shouldBeVisible = deltasInRange.some((delta) => {
            const minPass =
              pendingMinPeakDelta === null || delta >= pendingMinPeakDelta
            const maxPass =
              pendingMaxPeakDelta === null || delta <= pendingMaxPeakDelta
            return minPass && maxPass
          })
        }
      }

      nextVisible[itemName] = shouldBeVisible
    })

    onVisibleItemsChange(nextVisible)
  }

  const filteredVisibleEntries = Object.entries(visibleItems).filter(([name]) =>
    name.toLowerCase().includes(visibilityFilter.toLowerCase())
  )

  const cadenceLabel = isDaily ? 'Daily' : 'Weekly'
  const cadenceLower = isDaily ? 'daily' : 'weekly'

  if (filteredTimestamps.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow text-center">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
          {selectedGroup === null
            ? `All Groups - ${cadenceLabel} Price Deltas`
            : `${selectedGroup} - ${cadenceLabel} Price Deltas`}
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
          No {cadenceLower} price delta snapshots are available yet for this
          date range. Select a specific group above to inspect matched items and
          their current/historic copper-precision pricing.
        </p>
      </div>
    )
  }

  if (!hasAvailableDeltaData) {
    return (
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow text-center">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
          {selectedGroup === null
            ? `All Groups - ${cadenceLabel} Price Deltas`
            : `${selectedGroup} - ${cadenceLabel} Price Deltas`}
        </h3>
        <div className="mt-3 rounded-md bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 px-4 py-3 text-sm text-amber-900 dark:text-amber-100 max-w-2xl mx-auto">
          Listing min-price delta data is not available yet for this date range.{' '}
          {selectedGroup === null
            ? 'Select a group above to inspect TSM price and sale rate data in the item table below.'
            : 'TSM price and sale rate data are shown in the item table below.'}
        </div>
      </div>
    )
  }

  const chartOptions: Options = {
    chart: {
      type: 'line',
      backgroundColor: styles.backgroundColor,
      style: {
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
      },
      height: 600,
      spacingBottom: 20,
      spacingTop: 20,
      spacingLeft: 20,
      spacingRight: 20
    },
    title: {
      text:
        selectedGroup === null
          ? `All Groups - ${cadenceLabel} Price Deltas`
          : `${selectedGroup} - ${cadenceLabel} Price Deltas`,
      style: { color: styles.color, fontSize: '18px' }
    },
    xAxis: {
      categories: filteredTimestamps.map(formatTimestamp),
      labels: {
        style: { color: styles.labelColor },
        rotation: -45
      },
      title: {
        text: isDaily ? 'Date (UTC)' : 'Week (Sunday UTC)',
        style: { color: styles.color }
      },
      lineColor: styles.borderColor,
      gridLineColor: styles.gridLineColor,
      tickColor: styles.borderColor
    },
    yAxis: {
      title: {
        text: 'Price Change %',
        style: { color: styles.color }
      },
      labels: {
        style: { color: styles.labelColor },
        format: '{value}%'
      },
      min: minYAxis ?? undefined,
      max: maxYAxis ?? undefined,
      softMin: minYAxis ?? undefined,
      gridLineColor: styles.gridLineColor,
      lineColor: styles.borderColor,
      tickColor: styles.borderColor
    },
    tooltip: {
      shared: true,
      useHTML: true,
      formatter: createDeltaTooltipFormatter(styles.color),
      backgroundColor: darkMode ? '#1f2937' : '#ffffff',
      style: { color: styles.color },
      padding: 12,
      shadow: true,
      borderWidth: 1,
      borderColor: styles.borderColor,
      borderRadius: 8
    },
    plotOptions: {
      series: {
        connectNulls: true,
        marker: {
          enabled: true,
          radius: isSingleSnapshot ? 5 : 3,
          lineWidth: 1,
          lineColor: styles.borderColor
        },
        states: {
          hover: {
            brightness: darkMode ? 0.3 : -0.2,
            lineWidthPlus: 0
          }
        }
      }
    },
    series: seriesData,
    legend: {
      enabled: false
    },
    credits: { enabled: false }
  }

  return (
    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow">
      {isSingleSnapshot && (
        <div className="mb-3 rounded-md bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
          {isDaily
            ? 'Only 1 daily snapshot is available in this range. As more daily UTC snapshots accumulate, multi-day delta trends will display here.'
            : 'Only 1 weekly snapshot is available in this range. As more Sunday UTC snapshots accumulate, multi-week delta trends will display here.'}
        </div>
      )}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-grow min-w-0">
          <HighchartsReact highcharts={Highcharts} options={chartOptions} />
        </div>

        <div className="md:w-72 flex flex-col bg-gray-50 dark:bg-gray-700 rounded h-[600px]">
          <div className="px-4 pt-3 mb-2">
            <h4 className="font-medium text-sm mb-2 text-gray-900 dark:text-gray-100">
              Zoom in Y-Axis Range:
            </h4>

            <div className="flex items-center mb-2">
              <label
                htmlFor="foreverMaxYAxis"
                className="text-xs font-medium w-16 text-gray-900 dark:text-gray-100">
                Max Price %:
              </label>
              <div className="flex-1 flex gap-2">
                <input
                  type="number"
                  id="foreverMaxYAxis"
                  value={maxYAxis ?? ''}
                  onChange={(e) => {
                    const val = e.target.value
                    const newMax = val === '' ? null : Number(val)
                    if (
                      newMax === null ||
                      minYAxis === null ||
                      newMax > minYAxis
                    ) {
                      onMaxYAxisChange(newMax)
                    }
                  }}
                  placeholder="Auto"
                  className="flex-1 text-xs p-1 rounded border text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600"
                />
                <select
                  aria-label="Max Y-axis presets"
                  value=""
                  onChange={(e) => {
                    const val = e.target.value
                    const newMax = val === 'auto' ? null : Number(val)
                    if (
                      newMax === null ||
                      minYAxis === null ||
                      newMax > minYAxis
                    ) {
                      onMaxYAxisChange(newMax)
                    }
                  }}
                  className="text-xs p-1 rounded border text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600">
                  <option value="">Presets</option>
                  <option value="auto">Auto</option>
                  {DEFAULT_MAX_Y_PRESETS.map((value) => (
                    <option key={value} value={value}>
                      {value}%
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center mb-2">
              <label
                htmlFor="foreverMinYAxis"
                className="text-xs font-medium w-16 text-gray-900 dark:text-gray-100">
                Min Price %:
              </label>
              <div className="flex-1 flex gap-2">
                <input
                  type="number"
                  id="foreverMinYAxis"
                  value={minYAxis ?? ''}
                  onChange={(e) => {
                    const val = e.target.value
                    const newMin = val === '' ? null : Number(val)
                    if (
                      newMin === null ||
                      maxYAxis === null ||
                      newMin < maxYAxis
                    ) {
                      onMinYAxisChange(newMin)
                    }
                  }}
                  placeholder="Auto"
                  className="flex-1 text-xs p-1 rounded border text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600"
                />
                <select
                  aria-label="Min Y-axis presets"
                  value=""
                  onChange={(e) => {
                    const val = e.target.value
                    const newMin = val === 'auto' ? null : Number(val)
                    if (
                      newMin === null ||
                      maxYAxis === null ||
                      newMin < maxYAxis
                    ) {
                      onMinYAxisChange(newMin)
                    }
                  }}
                  className="text-xs p-1 rounded border text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600">
                  <option value="">Presets</option>
                  <option value="auto">Auto</option>
                  {DEFAULT_MIN_Y_PRESETS.map((value) => (
                    <option key={value} value={value}>
                      {value}%
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="mx-4 border-t border-gray-300 dark:border-gray-600 my-2" />

          <h4 className="font-medium px-4 pb-2 text-gray-900 dark:text-gray-100">
            Show/Hide Items
          </h4>

          <div className="px-4 mb-2">
            <input
              type="text"
              placeholder="Search items..."
              value={visibilityFilter}
              onChange={(e) => onVisibilityFilterChange(e.target.value)}
              className="w-full p-2 text-xs border rounded text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 placeholder-gray-500 dark:placeholder-gray-400"
            />
          </div>

          {selectedGroup !== null &&
            Object.prototype.hasOwnProperty.call(data, selectedGroup) && (
              <div className="px-4 mb-2 space-y-2 border-t border-b border-gray-300 dark:border-gray-600 py-2">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPeakDeltaFilterEnabled}
                    onChange={(e) =>
                      setIsPeakDeltaFilterEnabled(e.target.checked)
                    }
                    className="form-checkbox h-4 w-4 text-blue-500"
                  />
                  <span className="text-xs font-medium text-gray-900 dark:text-gray-100">
                    Filter Items by Price Change %
                  </span>
                </label>

                {isPeakDeltaFilterEnabled && (
                  <div className="space-y-2 pl-2">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFilterMode('exclusive')
                          setPendingMinPeakDelta(null)
                          setPendingMaxPeakDelta(null)
                        }}
                        className={`text-xs px-2 py-1 rounded ${
                          filterMode === 'exclusive'
                            ? 'bg-blue-500 text-white'
                            : 'bg-gray-100 dark:bg-gray-600 text-gray-900 dark:text-gray-100'
                        }`}>
                        Exclude Outside
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFilterMode('inclusive')
                          setPendingMinPeakDelta(null)
                          setPendingMaxPeakDelta(null)
                        }}
                        className={`text-xs px-2 py-1 rounded ${
                          filterMode === 'inclusive'
                            ? 'bg-blue-500 text-white'
                            : 'bg-gray-100 dark:bg-gray-600 text-gray-900 dark:text-gray-100'
                        }`}>
                        Include Inside
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <label
                        htmlFor="foreverMaxPeakDelta"
                        className="text-xs w-10 text-gray-900 dark:text-gray-100">
                        Max:
                      </label>
                      <input
                        type="number"
                        id="foreverMaxPeakDelta"
                        value={pendingMaxPeakDelta ?? ''}
                        onChange={(e) => {
                          const val = e.target.value
                          setPendingMaxPeakDelta(
                            val === '' ? null : Number(val)
                          )
                        }}
                        placeholder="Any"
                        className="flex-1 min-w-0 text-xs p-1 rounded border text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600"
                      />
                      <select
                        aria-label="Max delta presets"
                        value=""
                        onChange={(e) => {
                          const val = e.target.value
                          setPendingMaxPeakDelta(
                            val === '' || val === 'any' ? null : Number(val)
                          )
                        }}
                        className="text-xs p-1 rounded border text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600">
                        <option value="">Presets</option>
                        <option value="any">Any</option>
                        {DEFAULT_MAX_FILTER_PRESETS.map((value) => (
                          <option key={value} value={value}>
                            {value}%
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1">
                      <label
                        htmlFor="foreverMinPeakDelta"
                        className="text-xs w-10 text-gray-900 dark:text-gray-100">
                        Min:
                      </label>
                      <input
                        type="number"
                        id="foreverMinPeakDelta"
                        value={pendingMinPeakDelta ?? ''}
                        onChange={(e) => {
                          const val = e.target.value
                          setPendingMinPeakDelta(
                            val === '' ? null : Number(val)
                          )
                        }}
                        placeholder="Any"
                        className="flex-1 min-w-0 text-xs p-1 rounded border text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600"
                      />
                      <select
                        aria-label="Min delta presets"
                        value=""
                        onChange={(e) => {
                          const val = e.target.value
                          setPendingMinPeakDelta(
                            val === '' || val === 'any' ? null : Number(val)
                          )
                        }}
                        className="text-xs p-1 rounded border text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600">
                        <option value="">Presets</option>
                        <option value="any">Any</option>
                        {DEFAULT_MIN_FILTER_PRESETS.map((value) => (
                          <option key={value} value={value}>
                            {value}%
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={handleApplyPeakDeltaFilter}
                      className="w-full bg-blue-500 hover:bg-blue-600 text-white text-xs font-medium py-1 px-2 rounded transition-colors">
                      Apply Filter
                    </button>
                  </div>
                )}
              </div>
            )}

          <div className="overflow-auto desktop-scrollbar px-4 pb-4 flex-grow">
            <div className="space-y-1">
              {filteredVisibleEntries.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400 p-2">
                  No items match your filter criteria
                </p>
              ) : (
                filteredVisibleEntries.map(([name, isVisible]) => (
                  <label
                    key={name}
                    className="flex items-center space-x-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 p-2 rounded">
                    <input
                      type="checkbox"
                      checked={isVisible}
                      onChange={() =>
                        onVisibleItemsChange({
                          ...visibleItems,
                          [name]: !isVisible
                        })
                      }
                      className="form-checkbox h-4 w-4 text-blue-500"
                    />
                    <span
                      className="text-sm text-gray-900 dark:text-gray-100 truncate"
                      title={name}>
                      {name}
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
