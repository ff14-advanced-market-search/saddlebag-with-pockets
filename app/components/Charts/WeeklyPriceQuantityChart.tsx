import type {
  AxisLabelsFormatterContextObject,
  Options,
  TooltipFormatterContextObject
} from 'highcharts'
import Highcharts from 'highcharts'
import HighchartsReact from 'highcharts-react-official'
import {
  buildEconomyHistoryAxisCategories,
  formatEconomyHistoryTimestamp,
  isHourlyEconomyHistorySeries
} from '~/utils/WoW/economyHistoryChart'

interface WeeklyDataPoint {
  p: number // price
  q: number // quantity
  t: number // timestamp (YYYYMMDD, YYYYMMDD00, or hourly YYYYMMDDHH)
  delta: number // price change %
  tsmP?: number | null // optional TSM price
  tsmQ?: number | null // optional TSM quantity/sales
}

const formatTooltipHtml = (
  points: TooltipFormatterContextObject[],
  itemName: string,
  weeklyData: WeeklyDataPoint[],
  isDarkMode: boolean,
  includeHour: boolean
): string => {
  if (!points.length || !weeklyData.length) return ''

  try {
    const point = points[0]
    const index = point.point.index
    if (index === undefined || index < 0 || index >= weeklyData.length) {
      return ''
    }

    const labelColor = isDarkMode ? '#9ca3af' : '#666666' // gray-400 in dark mode
    const data = weeklyData[index]
    const whenLabel = includeHour ? 'Time' : 'Date'
    return `<div style="min-width: 150px; color: ${
      isDarkMode ? '#f3f4f6' : '#000000'
    };">
      <b>${itemName}</b><br/>
      <span style="color: ${labelColor};">${whenLabel}:</span> ${formatEconomyHistoryTimestamp(
      data.t,
      { includeHour }
    )}<br/>
      <span style="color: ${labelColor};">Min Price:</span> ${data.p.toLocaleString()}<br/>
      <span style="color: ${labelColor};">Quantity:</span> ${data.q.toLocaleString()}<br/>
      ${
        data.tsmP != null
          ? `<span style="color: ${labelColor};">TSM Price:</span> ${data.tsmP.toLocaleString()}<br/>`
          : ''
      }
      ${
        data.tsmQ != null
          ? `<span style="color: ${labelColor};">TSM Sales:</span> ${data.tsmQ.toLocaleString()}<br/>`
          : ''
      }
      <span style="color: ${labelColor};">Delta:</span> ${data.delta.toFixed(
      2
    )}%
    </div>`
  } catch (error) {
    console.error('Error formatting tooltip:', error)
    return ''
  }
}

// Codacy UnusedCode treats TypeScript `this:` params as unused bindings, so
// cast Highcharts callback context instead of declaring a typed this-parameter.
function formatPriceAxisLabel(): string {
  const ctx = this as AxisLabelsFormatterContextObject
  return Number(ctx.value ?? 0).toLocaleString()
}

function formatQuantityAxisLabel(): string {
  const ctx = this as AxisLabelsFormatterContextObject
  return Number(ctx.value ?? 0).toLocaleString()
}

const createPriceQuantityTooltipFormatter = (
  itemName: string,
  weeklyData: WeeklyDataPoint[],
  isDarkMode: boolean,
  includeHour: boolean
) =>
  function (): string {
    const ctx = this as { points?: TooltipFormatterContextObject[] }
    return formatTooltipHtml(
      ctx.points ?? [],
      itemName,
      weeklyData,
      isDarkMode,
      includeHour
    )
  }

/**
 * Displays a dual-axis line chart of price and quantity history, with dark mode support.
 * Accepts daily or hourly `t` values; dense hourly series use day-scale axis ticks.
 *
 * @param weeklyData - Array of data points containing price, quantity, timestamp, and price change percentage.
 * @param darkMode - Whether to render the chart in dark mode.
 * @param itemName - Name of the item to display in the chart title and tooltips.
 *
 * @returns A React component rendering the configured Highcharts chart.
 */
export default function WeeklyPriceQuantityChart({
  weeklyData,
  darkMode,
  itemName,
  height = 400
}: {
  weeklyData: WeeklyDataPoint[]
  darkMode: boolean
  itemName: string
  height?: number
}) {
  const styles = darkMode
    ? {
        backgroundColor: '#334155',
        color: '#f3f4f6', // Light gray text for dark mode
        hoverColor: '#f8f8f8',
        gridLineColor: '#4a5568',
        labelColor: '#9ca3af' // gray-400 for secondary text
      }
    : {
        backgroundColor: '#ffffff',
        color: '#000000',
        hoverColor: '#666666',
        gridLineColor: '#e2e8f0',
        labelColor: '#666666'
      }

  const hourly = isHourlyEconomyHistorySeries(weeklyData)
  const { categories, labelStep } = buildEconomyHistoryAxisCategories(
    weeklyData,
    hourly
  )

  const options: Options = {
    chart: {
      type: 'line',
      backgroundColor: styles.backgroundColor,
      height,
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
        // Left y-axis for price
        title: {
          text: 'Price',
          style: { color: styles.color }
        },
        labels: {
          style: { color: styles.labelColor },
          formatter: formatPriceAxisLabel
        },
        lineColor: styles.labelColor,
        gridLineColor: styles.gridLineColor
      },
      {
        // Right y-axis for quantity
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
        opposite: true
      }
    ],
    xAxis: {
      categories,
      labels: {
        style: { color: styles.labelColor },
        // tickInterval alone spaces dense hourly ticks; labels.step would
        // thin again against that ordinal and leave ~1 visible label.
        rotation: hourly && weeklyData.length > 48 ? -45 : 0,
        autoRotation: hourly ? [-45] : undefined
      },
      tickInterval: labelStep > 1 ? labelStep : undefined,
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
        darkMode,
        hourly
      ),
      padding: 8,
      shadow: true,
      borderWidth: 1,
      borderColor: darkMode ? '#374151' : '#e5e7eb'
    },
    series: [
      {
        name: 'Minimum Price',
        type: 'area',
        data: weeklyData.map((point) => point.p),
        color: darkMode ? '#93c5fd' : '#dae4ff',
        fillOpacity: 0.3,
        yAxis: 0,
        connectNulls: true
      },
      {
        name: 'Total Quantity',
        type: 'line',
        data: weeklyData.map((point) => point.q),
        color: darkMode ? '#fca5a5' : '#fbb7b2',
        yAxis: 1,
        connectNulls: true
      },
      // Optional series: TSM Price
      ...(weeklyData.some((p) => p.tsmP != null)
        ? [
            {
              name: 'TSM Price',
              type: 'line' as const,
              data: weeklyData.map((point) =>
                point.tsmP != null ? point.tsmP : null
              ),
              color: '#22c55e',
              dashStyle: 'ShortDash',
              yAxis: 0,
              connectNulls: true
            }
          ]
        : []),
      // Optional series: TSM Sales
      ...(weeklyData.some((p) => p.tsmQ != null)
        ? [
            {
              name: 'TSM Sales',
              type: 'line' as const,
              data: weeklyData.map((point) =>
                point.tsmQ != null ? point.tsmQ : null
              ),
              color: '#a855f7',
              dashStyle: 'ShortDot',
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

  return <HighchartsReact highcharts={Highcharts} options={options} />
}
