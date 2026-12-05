import { useEffect, useState, type ComponentType } from 'react'
import type {
  AxisLabelsFormatterCallbackFunction,
  Options,
  TooltipFormatterCallbackFunction
} from 'highcharts'
import { format, subHours } from 'date-fns'
import { ContentContainer } from '../Common'
import type { PriceQuantitySampleInterval } from '../Charts/PriceQuantityLineChart'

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

const formatDefaultNumber = (value: number) => value.toLocaleString()

/** Forever gold keeps copper precision (up to 4 decimal places). */
export const formatForeverGoldAxis = (value: number) =>
  value.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4
  })

const hourlyCategory = (index: number, length: number, now: Date) =>
  format(subHours(now, length - index), 'MM/dd h aaaa')

/** Label daily samples from UTC day buckets so all timezones see the same date. */
const dailyCategory = (index: number, length: number, now: Date) => {
  const utcDayStartMs = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  )
  const offsetDays = length - 1 - index
  const day = new Date(utcDayStartMs - offsetDays * 86_400_000)
  return `${UTC_MONTHS[day.getUTCMonth()]} ${day.getUTCDate()}`
}

const categoryForInterval = (
  sampleInterval: PriceQuantitySampleInterval,
  index: number,
  length: number,
  now: Date
) =>
  sampleInterval === 'daily'
    ? dailyCategory(index, length, now)
    : hourlyCategory(index, length, now)

// Contextual `this` comes from Highcharts formatter types — module-level, not an SFC.
const createAxisLabelFormatter = (
  formatY: (value: number) => string
): AxisLabelsFormatterCallbackFunction =>
  function () {
    return formatY(Number(this.value ?? 0))
  }

const createPointTooltipFormatter = (
  formatY: (value: number) => string
): TooltipFormatterCallbackFunction =>
  function () {
    return `<b>${formatY(Number(this.y ?? 0))}</b>`
  }

type HighchartsReactProps = {
  highcharts: object
  options: Options
}

type ChartModules = {
  Highcharts: object
  HighchartsReact: ComponentType<HighchartsReactProps>
}

type HistoryLineChartProps = {
  darkMode: boolean
  data: number[]
  chartTitle: string
  xCategories: string[]
  formatY: (value: number) => string
  modules: ChartModules
}

const HistoryLineChart = ({
  darkMode,
  data,
  chartTitle,
  xCategories,
  formatY,
  modules
}: Readonly<HistoryLineChartProps>) => {
  const styles = darkMode
    ? {
        backgroundColor: '#334155',
        color: 'white',
        hoverColor: '#f8f8f8'
      }
    : {
        backgroundColor: undefined,
        color: undefined,
        hoverColor: undefined
      }

  const options: Options = {
    chart: {
      type: 'line',
      backgroundColor: styles.backgroundColor
    },
    legend: {
      itemStyle: { color: styles.color },
      align: 'center',
      itemHoverStyle: { color: styles.hoverColor }
    },
    title: {
      text: chartTitle,
      style: { color: styles.color }
    },
    yAxis: {
      title: {
        text: undefined,
        style: {
          color: styles.color,
          textAlign: 'center'
        }
      },
      labels: {
        style: { color: styles.color },
        align: 'center',
        formatter: createAxisLabelFormatter(formatY)
      },
      lineColor: styles.color
    },
    xAxis: {
      categories: xCategories,
      labels: {
        style: { color: styles.color },
        align: 'right'
      },
      lineColor: styles.color
    },
    series: [
      {
        data: data.map((val, ind) => [xCategories[ind], val]),
        name: chartTitle,
        type: 'line'
      }
    ],
    credits: {
      enabled: false
    },
    tooltip: {
      pointFormatter: createPointTooltipFormatter(formatY)
    }
  }

  const { Highcharts, HighchartsReact } = modules
  return <HighchartsReact highcharts={Highcharts} options={options} />
}

export type ItemHistoryChartsProps = {
  priceTimeData: number[]
  quantityTimeData: number[]
  darkmode: boolean
  /** Retail item-data is hourly; Forever commodity history is daily (~14d). */
  sampleInterval?: PriceQuantitySampleInterval
  /** Price axis / tooltip formatter. Forever should pass copper-precision gold. */
  formatPrice?: (value: number) => string
  formatQuantity?: (value: number) => string
}

/**
 * Shared WoW item-data Price/Quantity Over Time charts with Retail mobile gate:
 * desktop loads Highcharts after mount; mobile waits for Load Charts click
 * (no Highcharts import until then).
 */
export default function ItemHistoryCharts({
  priceTimeData,
  quantityTimeData,
  darkmode,
  sampleInterval = 'hourly',
  formatPrice = formatDefaultNumber,
  formatQuantity = formatDefaultNumber
}: Readonly<ItemHistoryChartsProps>) {
  const [chartsLoaded, setChartsLoaded] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [mobileReady, setMobileReady] = useState(false)
  const [modules, setModules] = useState<ChartModules | null>(null)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
      setMobileReady(true)
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)

    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const hasChartData = priceTimeData.length > 0 && quantityTimeData.length > 0
  const shouldShowButton = mobileReady && isMobile && !chartsLoaded
  const shouldLoadCharts =
    mobileReady && hasChartData && (!isMobile || chartsLoaded)

  useEffect(() => {
    if (!shouldLoadCharts || modules != null) return

    let cancelled = false
    void Promise.all([
      import('highcharts'),
      import('highcharts-react-official')
    ]).then(([highchartsMod, reactMod]) => {
      if (cancelled) return
      const highchartsExport = highchartsMod as {
        default?: object
      }
      const Highcharts = highchartsExport.default ?? highchartsMod
      setModules({
        Highcharts,
        HighchartsReact: reactMod.default as ComponentType<HighchartsReactProps>
      })
    })

    return () => {
      cancelled = true
    }
  }, [shouldLoadCharts, modules])

  if (!mobileReady || !hasChartData) {
    return null
  }

  if (shouldShowButton) {
    return (
      <div className="my-8 text-center">
        <button
          type="button"
          onClick={() => {
            setChartsLoaded(true)
          }}
          className="rounded bg-blue-500 px-4 py-2 font-bold text-white hover:bg-blue-700">
          Load Charts
        </button>
      </div>
    )
  }

  if (!shouldLoadCharts || modules == null) {
    return null
  }

  const now = new Date()
  const xCategories = priceTimeData.map((_, index, arr) =>
    categoryForInterval(sampleInterval, index, arr.length, now)
  )

  return (
    <>
      {priceTimeData.length > 0 ? (
        <ContentContainer>
          <HistoryLineChart
            chartTitle="Price Over Time"
            darkMode={darkmode}
            data={priceTimeData}
            xCategories={xCategories}
            formatY={formatPrice}
            modules={modules}
          />
        </ContentContainer>
      ) : null}
      {quantityTimeData.length > 0 ? (
        <ContentContainer>
          <HistoryLineChart
            chartTitle="Quantity Over Time"
            darkMode={darkmode}
            data={quantityTimeData}
            xCategories={xCategories}
            formatY={formatQuantity}
            modules={modules}
          />
        </ContentContainer>
      ) : null}
    </>
  )
}
