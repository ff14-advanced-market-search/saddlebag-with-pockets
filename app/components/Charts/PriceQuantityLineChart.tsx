import type { Options, PointOptionsObject } from 'highcharts'
import Highcharts from 'highcharts'
import HighchartsReact from 'highcharts-react-official'
import { format, subHours } from 'date-fns'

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

const titleForInterval = (
  itemName: string,
  sampleInterval: PriceQuantitySampleInterval,
  sampleCount: number
) => {
  if (sampleInterval === 'daily') {
    return `${itemName} Price & Quantity previous ${sampleCount} days`
  }
  return `${itemName} Price & Quantity previous 24 hours`
}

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
        color: 'white',
        hoverColor: '#f8f8f8'
      }
    : {}

  const sampleLabel = (index: number, length: number) => {
    const key = timestamps?.at(index)?.toString()
    if (key?.length === 10) {
      return `${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(
        6,
        8
      )} ${key.slice(8, 10)}:00 UTC`
    }
    return labelForInterval(sampleInterval, index, length)
  }
  const xAxisCategories = prices.map((_, index, array) =>
    sampleLabel(index, array.length)
  )

  const options: Options = {
    chart: {
      type: 'line',
      backgroundColor: styles?.backgroundColor
    },
    legend: {
      itemStyle: { color: styles?.color },
      align: 'center',
      itemHoverStyle: { color: styles?.hoverColor }
    },
    title: {
      text: timestamps?.length
        ? `${itemName} Price & Quantity — ${prices.length} hourly samples`
        : titleForInterval(itemName, sampleInterval, prices.length),
      style: { color: styles?.color }
    },
    yAxis: [
      {
        title: {
          text: 'Price',
          style: { color: styles?.color, textAlign: 'center' }
        },
        labels: { style: { color: styles?.color }, align: 'center' },
        lineColor: styles?.color
      },
      {
        title: {
          text: 'Total Quantity',
          style: { color: styles?.color, textAlign: 'center' }
        },
        labels: { style: { color: styles?.color }, align: 'center' },
        lineColor: styles?.color,
        opposite: true
      }
    ],

    xAxis: {
      categories: xAxisCategories,
      labels: { style: { color: styles?.color }, align: 'center' },
      lineColor: styles?.color
    },

    series: [
      {
        data: prices.map<PointOptionsObject>((amount, index, array) => {
          return [sampleLabel(index, array.length), amount]
        }),
        name: 'Minimum Price',
        type: 'area',
        color: '#dae4ff',
        yAxis: 0
      },
      {
        data: quantities.map<PointOptionsObject>((amount, index, array) => {
          return [sampleLabel(index, array.length), amount]
        }),
        name: 'Total Quantity',
        type: 'line',
        color: '#fbb7b2',
        yAxis: 1
      }
    ],
    credits: {
      enabled: false
    }
  }

  return <HighchartsReact highcharts={Highcharts} options={options} />
}
