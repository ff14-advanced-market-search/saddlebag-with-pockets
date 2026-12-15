import type { Options, PointOptionsObject } from 'highcharts'
import Highcharts from 'highcharts'
import HighchartsReact from 'highcharts-react-official'
import { format, subHours } from 'date-fns'
import { formatGoldText } from '~/utils/WoW/formatGold'

export type PriceQuantitySampleInterval = 'hourly' | 'daily'

const UTC_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
] as const

const getHourString = (index: number, arrayLength: number) => {
  return `${format(subHours(new Date(), arrayLength - index), 'HH')}:00`
}

/** Label daily samples from UTC day buckets so all timezones see the same date. */
const getDayString = (index: number, arrayLength: number) => {
  const now = new Date()
  const utcDayStartMs = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  )
  const offsetDays = arrayLength - 1 - index
  const day = new Date(utcDayStartMs - offsetDays * 86_400_000)
  return `${UTC_MONTHS[day.getUTCMonth()]} ${day.getUTCDate()}`
}

const labelForInterval = (
  sampleInterval: PriceQuantitySampleInterval,
  index: number,
  arrayLength: number
) =>
  sampleInterval === 'daily'
    ? getDayString(index, arrayLength)
    : getHourString(index, arrayLength)

/**
 * Renders a line chart displaying price and quantity over hourly or daily samples.
 */
export default function PriceQuantityLineChart({
  prices,
  quantities,
  darkMode,
  itemName,
  sampleInterval = 'hourly',
  timestamps
}: {
  prices: Array<number>
  quantities: Array<number>
  darkMode: boolean
  itemName: string
  sampleInterval?: PriceQuantitySampleInterval
  timestamps?: number[]
}) {
  const styles = darkMode
    ? {
        backgroundColor: '#334155',
        color: '#f3f4f6',
        labelColor: '#9ca3af',
        gridLineColor: '#4a5568',
        hoverColor: '#f8f8f8'
      }
    : {
        backgroundColor: '#ffffff',
        color: '#111827',
        hoverColor: '#666666',
        labelColor: '#666666',
        gridLineColor: '#e2e8f0'
      }

  const sampleLabel = (index: number, length: number) => {
    const key = timestamps?.at(index)?.toString()
    if (key?.length === 10) {
      return `${key.slice(4, 6)}/${key.slice(6, 8)} ${key.slice(8, 10)}:00 UTC`
    }
    return labelForInterval(sampleInterval, index, length)
  }
  const xAxisCategories = prices.map((_, index, array) =>
    sampleLabel(index, array.length)
  )

  const options: Options = {
    chart: {
      type: 'line',
      backgroundColor: styles.backgroundColor,
      height: 400,
      style: {
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
      }
    },
    legend: {
      itemStyle: { color: styles?.color },
      align: 'center',
      itemHoverStyle: { color: styles?.hoverColor }
    },
    title: { text: '' },
    tooltip: {
      shared: true,
      backgroundColor: darkMode ? '#1f2937' : '#ffffff',
      style: { color: styles.color },
      borderColor: styles.gridLineColor
    },
    plotOptions: {
      series: { marker: { enabled: prices.length === 1, radius: 3 } }
    },
    yAxis: [
      {
        title: {
          text: 'Price',
          style: { color: styles?.color, textAlign: 'center' }
        },
        labels: {
          style: { color: styles.labelColor },
          formatter() {
            return formatGoldText(Number(this.value))
          }
        },
        gridLineColor: styles.gridLineColor,
        lineColor: styles?.color
      },
      {
        title: {
          text: 'Total Quantity',
          style: { color: styles?.color, textAlign: 'center' }
        },
        labels: { style: { color: styles.labelColor } },
        gridLineColor: styles.gridLineColor,
        lineColor: styles?.color,
        opposite: true
      }
    ],

    xAxis: {
      categories: xAxisCategories,
      labels: { style: { color: styles.labelColor }, rotation: 0 },
      tickInterval: Math.max(1, Math.ceil(prices.length / 5)),
      lineColor: styles?.color
    },

    series: [
      {
        data: prices.map<PointOptionsObject>((amount, index, array) => {
          return [sampleLabel(index, array.length), amount]
        }),
        name: 'Minimum Price',
        type: 'area',
        color: darkMode ? '#93c5fd' : '#3b82f6',
        fillOpacity: 0.25,
        tooltip: {
          pointFormatter() {
            return `Minimum Price: <b>${formatGoldText(this.y ?? 0)}</b><br/>`
          }
        },
        yAxis: 0
      },
      {
        data: quantities.map<PointOptionsObject>((amount, index, array) => {
          return [sampleLabel(index, array.length), amount]
        }),
        name: 'Total Quantity',
        type: 'line',
        color: darkMode ? '#fca5a5' : '#ef4444',
        yAxis: 1
      }
    ],
    credits: {
      enabled: false
    }
  }

  return (
    <div>
      <h3 className="mb-2 whitespace-normal break-words text-lg font-semibold leading-snug text-gray-900 dark:text-gray-100">
        {itemName}
      </h3>
      <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
        {prices.length} {sampleInterval} samples
      </p>
      <HighchartsReact highcharts={Highcharts} options={options} />
    </div>
  )
}
