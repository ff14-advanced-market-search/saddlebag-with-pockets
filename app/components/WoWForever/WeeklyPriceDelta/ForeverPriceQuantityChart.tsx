import { useRef } from 'react'
import type {
  AxisLabelsFormatterContextObject,
  Options,
  Series,
  TooltipFormatterContextObject
} from 'highcharts'
import Highcharts from 'highcharts'
import HighchartsReact from 'highcharts-react-official'
import {
  formatForeverCount,
  formatForeverMoneyText,
  formatForeverPercent,
  formatForeverRate,
  formatForeverTimestamp,
  type ForeverWeeklyDataPoint
} from '~/utils/WoWForever/weeklyPriceGroupDelta'

function formatPriceAxisLabel(this: AxisLabelsFormatterContextObject): string {
  return formatForeverMoneyText(this.value as number)
}

function formatQuantityAxisLabel(
  this: AxisLabelsFormatterContextObject
): string {
  return formatForeverCount(this.value as number)
}

const createPriceQuantityTooltipFormatter = (
  itemName: string,
  weeklyData: ForeverWeeklyDataPoint[],
  darkMode: boolean
) =>
  function (this: { points?: TooltipFormatterContextObject[] }): string {
    const points = this.points
    if (!points?.length) return ''
    const index = points[0].point.index
    if (index === undefined || index < 0 || index >= weeklyData.length) {
      return ''
    }
    return buildForeverPriceQuantityTooltipHtml(
      itemName,
      weeklyData[index],
      darkMode
    )
  }

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const isFiniteNumber = (value: number | null | undefined): value is number =>
  value != null && Number.isFinite(value)

export const buildForeverPriceQuantityTooltipHtml = (
  itemName: string,
  data: ForeverWeeklyDataPoint,
  isDarkMode: boolean
): string => {
  const labelColor = isDarkMode ? '#9ca3af' : '#666666'
  const textColor = isDarkMode ? '#f3f4f6' : '#000000'
  const dateLabel = formatForeverTimestamp(data.t) || String(data.t)

  const rows: string[] = [
    `<span style="color: ${labelColor};">Date:</span> ${dateLabel}`
  ]

  if (isFiniteNumber(data.p)) {
    rows.push(
      `<span style="color: ${labelColor};">Min Price:</span> ${formatForeverMoneyText(
        data.p
      )}`
    )
  }
  if (isFiniteNumber(data.q)) {
    rows.push(
      `<span style="color: ${labelColor};">Quantity:</span> ${formatForeverCount(
        data.q
      )}`
    )
  }
  if (isFiniteNumber(data.tsmP)) {
    rows.push(
      `<span style="color: ${labelColor};">TSM Price:</span> ${formatForeverMoneyText(
        data.tsmP
      )}`
    )
  }
  if (isFiniteNumber(data.tsmQ)) {
    rows.push(
      `<span style="color: ${labelColor};">TSM Sales:</span> ${formatForeverCount(
        data.tsmQ
      )}`
    )
  }
  if (isFiniteNumber(data.saleRate)) {
    rows.push(
      `<span style="color: ${labelColor};">Sale Rate:</span> ${formatForeverRate(
        data.saleRate
      )}`
    )
  }
  if (isFiniteNumber(data.marketValue)) {
    rows.push(
      `<span style="color: ${labelColor};">Market Value:</span> ${formatForeverMoneyText(
        data.marketValue
      )}`
    )
  }
  if (isFiniteNumber(data.delta)) {
    rows.push(
      `<span style="color: ${labelColor};">Delta:</span> ${formatForeverPercent(
        data.delta
      )}`
    )
  }

  return `<div style="min-width: 170px; color: ${textColor};">
    <b>${escapeHtml(itemName)}</b><br/>
    ${rows.join('<br/>')}
  </div>`
}

export const buildForeverPriceQuantityChartOptions = (
  weeklyData: ForeverWeeklyDataPoint[],
  itemName: string,
  darkMode: boolean,
  seriesVisibility?: Record<string, boolean>,
  onSeriesVisibilityChange?: (seriesId: string, visible: boolean) => void
): Options => {
  const isSinglePoint = weeklyData.length === 1
  const isSeriesVisible = (seriesId: string) =>
    seriesVisibility?.[seriesId] ?? true

  const styles = darkMode
    ? {
        backgroundColor: '#334155',
        color: '#f3f4f6',
        hoverColor: '#f8f8f8',
        gridLineColor: '#4a5568',
        labelColor: '#9ca3af'
      }
    : {
        backgroundColor: '#ffffff',
        color: '#000000',
        hoverColor: '#666666',
        gridLineColor: '#e2e8f0',
        labelColor: '#666666'
      }

  const hasMinPrice = weeklyData.some((point) => isFiniteNumber(point.p))
  const hasQuantity = weeklyData.some((point) => isFiniteNumber(point.q))
  const hasTsmPrice = weeklyData.some((point) => isFiniteNumber(point.tsmP))
  const hasSaleRate = weeklyData.some((point) => isFiniteNumber(point.saleRate))
  const hasTsmSales = weeklyData.some((point) => isFiniteNumber(point.tsmQ))

  return {
    chart: {
      type: 'line',
      backgroundColor: styles.backgroundColor,
      height: 400,
      style: {
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        color: styles.color
      }
    },
    title: {
      text: `${itemName} Price & Quantity`,
      style: { color: styles.color }
    },
    yAxis: [
      {
        title: {
          text: 'Price',
          style: { color: styles.color }
        },
        labels: {
          style: { color: styles.labelColor },
          formatter: formatPriceAxisLabel
        },
        lineColor: styles.labelColor,
        gridLineColor: styles.gridLineColor,
        visible: hasMinPrice || hasTsmPrice
      },
      {
        title: {
          text: 'Total Quantity',
          style: { color: styles.color }
        },
        labels: {
          style: { color: styles.labelColor },
          formatter: formatQuantityAxisLabel
        },
        lineColor: styles.labelColor,
        gridLineColor: styles.gridLineColor,
        opposite: true,
        visible: hasQuantity || hasTsmSales
      },
      {
        title: { text: 'Sale Rate', style: { color: styles.color } },
        labels: {
          style: { color: styles.labelColor },
          formatter: function () {
            return formatForeverRate(Number(this.value))
          }
        },
        min: 0,
        opposite: true,
        gridLineWidth: 0,
        lineColor: styles.labelColor,
        visible: hasSaleRate
      }
    ],
    xAxis: {
      categories: weeklyData.map(
        (point) => formatForeverTimestamp(point.t) || String(point.t)
      ),
      labels: {
        style: { color: styles.labelColor }
      },
      lineColor: styles.labelColor,
      gridLineColor: styles.gridLineColor
    },
    tooltip: {
      shared: true,
      useHTML: true,
      backgroundColor: darkMode ? '#1f2937' : '#ffffff',
      style: {
        color: darkMode ? '#f3f4f6' : '#000000'
      },
      formatter: createPriceQuantityTooltipFormatter(
        itemName,
        weeklyData,
        darkMode
      ),
      padding: 8,
      shadow: true,
      borderWidth: 1,
      borderColor: darkMode ? '#374151' : '#e5e7eb'
    },
    plotOptions: {
      series: {
        marker: {
          enabled: true,
          radius: isSinglePoint ? 5 : 3
        },
        events: onSeriesVisibilityChange
          ? {
              hide(this: Series) {
                if (this.options.id) {
                  onSeriesVisibilityChange(this.options.id, false)
                }
              },
              show(this: Series) {
                if (this.options.id) {
                  onSeriesVisibilityChange(this.options.id, true)
                }
              }
            }
          : undefined
      }
    },
    series: [
      ...(hasMinPrice
        ? [
            {
              id: 'forever-min-price',
              name: 'Minimum Price',
              type: 'area' as const,
              visible: isSeriesVisible('forever-min-price'),
              data: weeklyData.map((point) =>
                isFiniteNumber(point.p) ? point.p : null
              ),
              color: darkMode ? '#93c5fd' : '#3b82f6',
              fillOpacity: 0.25,
              yAxis: 0,
              connectNulls: true
            }
          ]
        : []),
      ...(hasQuantity
        ? [
            {
              id: 'forever-total-quantity',
              name: 'Total Quantity',
              type: 'line' as const,
              visible: isSeriesVisible('forever-total-quantity'),
              data: weeklyData.map((point) =>
                isFiniteNumber(point.q) ? point.q : null
              ),
              color: darkMode ? '#fca5a5' : '#ef4444',
              yAxis: 1,
              connectNulls: true
            }
          ]
        : []),
      ...(hasTsmPrice
        ? [
            {
              id: 'forever-tsm-price',
              name: 'TSM Price',
              type: 'line' as const,
              visible: isSeriesVisible('forever-tsm-price'),
              data: weeklyData.map((point) =>
                isFiniteNumber(point.tsmP) ? point.tsmP : null
              ),
              color: '#22c55e',
              dashStyle: 'ShortDash' as const,
              yAxis: 0,
              connectNulls: true
            }
          ]
        : []),
      ...(hasSaleRate
        ? [
            {
              id: 'forever-sale-rate',
              name: 'Sale Rate',
              type: 'line' as const,
              visible: isSeriesVisible('forever-sale-rate'),
              data: weeklyData.map((point) =>
                isFiniteNumber(point.saleRate) ? point.saleRate : null
              ),
              color: '#f59e0b',
              yAxis: 2,
              connectNulls: false
            }
          ]
        : []),
      ...(hasTsmSales
        ? [
            {
              id: 'forever-tsm-sales',
              name: 'TSM Sales',
              type: 'line' as const,
              visible: isSeriesVisible('forever-tsm-sales'),
              data: weeklyData.map((point) =>
                isFiniteNumber(point.tsmQ) ? point.tsmQ : null
              ),
              color: '#a855f7',
              dashStyle: 'ShortDot' as const,
              yAxis: 1,
              connectNulls: true
            }
          ]
        : [])
    ],
    legend: {
      itemStyle: { color: styles.color },
      align: 'center',
      itemHoverStyle: { color: styles.hoverColor }
    },
    credits: {
      enabled: false
    }
  }
}

interface ForeverPriceQuantityChartProps {
  weeklyData: ForeverWeeklyDataPoint[]
  darkMode: boolean
  itemName: string
  isDaily?: boolean
}

export default function ForeverPriceQuantityChart({
  weeklyData,
  darkMode,
  itemName,
  isDaily = false
}: ForeverPriceQuantityChartProps) {
  const cadenceLower = isDaily ? 'daily' : 'weekly'
  const lastItemNameRef = useRef(itemName)
  const seriesVisibilityRef = useRef<Record<string, boolean>>({})

  if (lastItemNameRef.current !== itemName) {
    lastItemNameRef.current = itemName
    seriesVisibilityRef.current = {}
  }

  const handleSeriesVisibilityChange = (seriesId: string, visible: boolean) => {
    seriesVisibilityRef.current[seriesId] = visible
  }

  const hasMinPrice = weeklyData?.some((point) => isFiniteNumber(point.p))
  const hasQuantity = weeklyData?.some((point) => isFiniteNumber(point.q))
  const hasTsmPrice = weeklyData?.some((point) => isFiniteNumber(point.tsmP))
  const hasSaleRate = weeklyData?.some((point) =>
    isFiniteNumber(point.saleRate)
  )
  const hasTsmSales = weeklyData?.some((point) => isFiniteNumber(point.tsmQ))
  const hasListingData = Boolean(hasMinPrice || hasQuantity)
  const hasAnyPlottableData = Boolean(
    hasMinPrice || hasQuantity || hasTsmPrice || hasTsmSales || hasSaleRate
  )

  if (!weeklyData || weeklyData.length === 0 || !hasAnyPlottableData) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-600 p-6 text-center text-sm text-gray-600 dark:text-gray-300">
        No {cadenceLower} price or quantity snapshots are available yet for{' '}
        <span className="font-semibold">{itemName}</span>.
      </div>
    )
  }

  const isSinglePoint = weeklyData.length === 1
  const options = buildForeverPriceQuantityChartOptions(
    weeklyData,
    itemName,
    darkMode,
    seriesVisibilityRef.current,
    handleSeriesVisibilityChange
  )

  return (
    <div>
      {!hasListingData && (hasTsmPrice || hasTsmSales || hasSaleRate) && (
        <p className="text-xs text-amber-700 dark:text-amber-300 mb-2">
          Listing min-price and quantity snapshots are not populated yet for
          this range. Showing available TSM data.
        </p>
      )}
      {isSinglePoint && (
        <p className="text-xs text-amber-700 dark:text-amber-300 mb-2">
          Only 1 {cadenceLower} snapshot is available for this item so far.
          Trend lines will appear once additional {cadenceLower} snapshots are
          recorded.
        </p>
      )}
      <HighchartsReact highcharts={Highcharts} options={options} />
    </div>
  )
}
