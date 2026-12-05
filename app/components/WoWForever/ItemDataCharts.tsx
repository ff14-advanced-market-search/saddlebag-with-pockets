import { useEffect, useState } from 'react'
import { ContentContainer } from '../Common'
import type { ForeverItemListing } from '../../requests/WoWForever/Listings'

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

/** Label Forever daily samples from UTC day buckets (oldest → newest). */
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

/** Forever gold keeps copper precision (up to 4 decimal places). */
const formatGoldAxis = (value: number) =>
  value.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4
  })

const formatQuantityAxis = (value: number) => value.toLocaleString()

/**
 * Retail-parity Forever item charts: Price Over Time + Quantity Over Time.
 * Desktop loads Highcharts immediately; mobile waits for a "Load Charts" click
 * so the page stays fast (same gate as wow/item-data).
 */
export default function ForeverItemDataCharts({
  listing,
  darkmode
}: Readonly<{
  listing: ForeverItemListing
  darkmode: boolean
}>) {
  const [chartsLoaded, setChartsLoaded] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)

    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const loadCharts = () => {
    setChartsLoaded(true)
  }

  const shouldShowButton = isMobile && !chartsLoaded
  const shouldLoadCharts = !isMobile || chartsLoaded

  const priceTimeData = listing.priceTimeData
  const quantityTimeData = listing.quantityTimeData
  const hasChartData = priceTimeData.length > 0 && quantityTimeData.length > 0

  if (shouldShowButton) {
    if (hasChartData) {
      return (
        <div className="my-8 text-center">
          <button
            type="button"
            onClick={loadCharts}
            className="rounded bg-blue-500 px-4 py-2 font-bold text-white hover:bg-blue-700">
            Load Charts
          </button>
        </div>
      )
    }
    return null
  }

  if (!shouldLoadCharts || !hasChartData) {
    return null
  }

  // Defer Highcharts until charts are requested (mobile gate / desktop paint).
  const Highcharts = require('highcharts')
  const HighchartsReact = require('highcharts-react-official').default

  const xCategories = priceTimeData.map((_, index, arr) =>
    getDayString(index, arr.length)
  )

  const styles = darkmode
    ? {
        backgroundColor: '#334155',
        color: 'white',
        hoverColor: '#f8f8f8'
      }
    : {}

  const GenericLineChart = ({
    data,
    chartTitle,
    formatY
  }: {
    data: number[]
    chartTitle: string
    formatY: (value: number) => string
  }) => {
    const options: Record<string, unknown> = {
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
        text: chartTitle,
        style: { color: styles?.color }
      },
      yAxis: {
        title: {
          text: undefined,
          style: {
            color: styles?.color,
            textAlign: 'center'
          }
        },
        labels: {
          style: { color: styles?.color },
          align: 'center',
          formatter: function (this: { value?: string | number }) {
            return formatY(Number(this.value ?? 0))
          }
        },
        lineColor: styles?.color
      },
      xAxis: {
        categories: xCategories,
        labels: {
          style: { color: styles?.color },
          align: 'right'
        },
        lineColor: styles?.color
      },
      series: [
        {
          data: data.map((val, ind) => [getDayString(ind, data.length), val]),
          name: chartTitle,
          type: 'line'
        }
      ],
      credits: {
        enabled: false
      },
      tooltip: {
        pointFormatter: function (this: { y?: number }) {
          return `<b>${formatY(Number(this.y ?? 0))}</b>`
        }
      }
    }
    return <HighchartsReact highcharts={Highcharts} options={options} />
  }

  return (
    <>
      {priceTimeData.length > 0 ? (
        <ContentContainer>
          <GenericLineChart
            chartTitle="Price Over Time"
            data={priceTimeData}
            formatY={formatGoldAxis}
          />
        </ContentContainer>
      ) : null}
      {quantityTimeData.length > 0 ? (
        <ContentContainer>
          <GenericLineChart
            chartTitle="Quantity Over Time"
            data={quantityTimeData}
            formatY={formatQuantityAxis}
          />
        </ContentContainer>
      ) : null}
    </>
  )
}
