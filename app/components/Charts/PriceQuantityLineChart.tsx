import type { Options, PointOptionsObject } from 'highcharts'
import Highcharts from 'highcharts'
import HighchartsReact from 'highcharts-react-official'
import { format, subDays, subHours } from 'date-fns'

export type PriceQuantitySampleInterval = 'hourly' | 'daily'

const getHourString = (index: number, arrayLength: number) => {
  return `${format(subHours(new Date(), arrayLength - index), 'HH')}:00`
}

const getDayString = (index: number, arrayLength: number) => {
  return format(subDays(new Date(), arrayLength - 1 - index), 'MMM d')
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
  sampleInterval = 'hourly'
}: {
  prices: Array<number>
  quantities: Array<number>
  darkMode: boolean
  itemName: string
  sampleInterval?: PriceQuantitySampleInterval
}) {
  const styles = darkMode
    ? {
        backgroundColor: '#334155',
        color: 'white',
        hoverColor: '#f8f8f8'
      }
    : {}

  const xAxisCategories = prices.map((_, index, array) =>
    labelForInterval(sampleInterval, index, array.length)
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
      text: titleForInterval(itemName, sampleInterval, prices.length),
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
          return [labelForInterval(sampleInterval, index, array.length), amount]
        }),
        name: 'Minimum Price',
        type: 'area',
        color: '#dae4ff',
        yAxis: 0
      },
      {
        data: quantities.map<PointOptionsObject>((amount, index, array) => {
          return [labelForInterval(sampleInterval, index, array.length), amount]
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
