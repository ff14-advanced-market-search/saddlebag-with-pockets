import type { Options } from 'highcharts'
import Highcharts from 'highcharts'
import HighchartsReact from 'highcharts-react-official'

const makeTimeString = ({
  date,
  hoursToDeduct,
  formatString = 'HH:00'
}: {
  date: Date
  hoursToDeduct: number
  formatString?: string
}) => {
  const newDate = new Date(date.getTime() - hoursToDeduct * 60 * 60 * 1000)
  // Set minutes to 00 for consistent hourly display
  newDate.setMinutes(0)
  return {
    name: `${newDate.getHours().toString().padStart(2, '0')}:00`,
    fullDate: `${newDate.toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })} ${newDate.getHours().toString().padStart(2, '0')}:00`
  }
}

const CombinedPriceQuantityChart = ({
  darkMode,
  priceData,
  quantityData,
  chartTitle,
  categoryCount
}: {
  darkMode: boolean
  priceData: number[]
  quantityData: number[]
  chartTitle: string
  categoryCount: number
}) => {
  const now = new Date()
  const xCategories = Array.from({ length: categoryCount }, (_, index) =>
    makeTimeString({ date: now, hoursToDeduct: categoryCount - index - 1 })
  )
  const styles = darkMode
    ? {
        backgroundColor: '#334155',
        color: 'white',
        hoverColor: '#f8f8f8'
      }
    : {}

  const options: Options = {
    chart: {
      type: 'line',
      backgroundColor: styles?.backgroundColor,
      height: 400,
      spacingBottom: 5
    },
    legend: {
      itemStyle: { color: styles?.color },
      align: 'center',
      itemHoverStyle: { color: styles?.hoverColor }
    },
    title: {
      text: chartTitle,
      style: { color: styles?.color },
      margin: 20
    },
    yAxis: [
      {
        title: {
          text: 'Price',
          style: { color: styles?.color }
        },
        labels: { style: { color: styles?.color } },
        lineColor: styles?.color,
        min: 0,
        softMax: Math.max(...priceData) * 1.1,
        startOnTick: false,
        endOnTick: false,
        tickAmount: 8
      },
      {
        title: {
          text: 'Total Quantity',
          style: { color: styles?.color }
        },
        labels: { style: { color: styles?.color } },
        lineColor: styles?.color,
        opposite: true,
        min: 0,
        softMax: Math.max(...quantityData) * 1.1,
        startOnTick: false,
        endOnTick: false,
        tickAmount: 8
      }
    ],
    xAxis: {
      categories: xCategories.map((x) => x.name),
      labels: { style: { color: styles?.color } },
      lineColor: styles?.color
    },
    tooltip: {
      formatter: function () {
        const point = this.point
        const index = point.index || 0
        return `${xCategories[index].fullDate}<br/>${point.series.name}: ${point.y}`
      }
    },
    series: [
      {
        name: 'Minimum Price',
        type: 'area',
        color: '#dae4ff',
        data: priceData,
        yAxis: 0
      },
      {
        name: 'Total Quantity',
        type: 'line',
        color: '#fbb7b2',
        data: quantityData,
        yAxis: 1
      }
    ],
    credits: {
      enabled: false
    }
  }
  return <HighchartsReact highcharts={Highcharts} options={options} />
}

export default CombinedPriceQuantityChart
