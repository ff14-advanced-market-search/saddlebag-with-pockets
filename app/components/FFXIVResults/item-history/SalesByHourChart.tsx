import type { Options } from 'highcharts'
import Highcharts from 'highcharts'
import HighchartsReact from 'highcharts-react-official'
import type { HomeServerSalesByHour } from '~/requests/FFXIV/GetHistory'
import { hourlyChartOptions } from '../hourlyChartOptions'

export default function SalesByHourChart({
  data,
  chartTime,
  darkMode
}: {
  data: Array<HomeServerSalesByHour>
  chartTime: number
  darkMode: boolean
}) {
  // Get just the sale amounts in order
  const salesData = data.map((d) => d.sale_amt)

  // Generate time categories the same way as the other chart
  const xCategories = salesData.map((_, index) => {
    const hoursToDeduct = salesData.length - index - 1
    const date = new Date(chartTime - hoursToDeduct * 60 * 60 * 1000)
    date.setMinutes(0)
    return {
      name: `${date.getHours().toString().padStart(2, '0')}:00`,
      fullDate: `${date.toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      })} ${date.getHours().toString().padStart(2, '0')}:00`
    }
  })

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
      spacingBottom: 5,
      marginLeft: 80,
      marginRight: 80
    },
    legend: {
      itemStyle: { color: styles?.color },
      align: 'center',
      itemHoverStyle: { color: styles?.hoverColor }
    },
    title: {
      text: undefined,
      style: { color: styles?.color }
    },
    yAxis: [
      {
        title: {
          text: 'No# of Sales',
          style: { color: styles?.color }
        },
        labels: { style: { color: styles?.color } },
        lineColor: styles?.color,
        min: 0,
        softMax: Math.max(...salesData) * 1.1,
        startOnTick: false,
        endOnTick: false,
        tickAmount: 8
      }
    ],
    ...hourlyChartOptions(xCategories, styles.color),
    series: [
      {
        data: salesData,
        name: 'Sales per Hour',
        type: 'line'
      }
    ],
    credits: {
      enabled: false
    }
  }

  return <HighchartsReact highcharts={Highcharts} options={options} />
}
