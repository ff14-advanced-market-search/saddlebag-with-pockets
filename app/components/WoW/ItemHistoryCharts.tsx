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

/** Chart samples; Forever price series may include JSON null gaps. */
type ChartSample = number | null

const formatDefaultNumber = (amount: number) => amount.toLocaleString()

type FormatNumberFn = typeof formatDefaultNumber

/** Forever gold keeps copper precision (up to 4 decimal places). */
export const formatForeverGoldAxis: FormatNumberFn = (amount) =>
  amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4
  })

/**
 * Wall-clock hours between Retail sample indexes.
 * Default 1 = hourly. Retail every-other-hour series uses 2 so ~168
 * points span ~14 days instead of ~7.
 */
const normalizeHoursPerPoint = (hoursPerPoint: number) =>
  Number.isFinite(hoursPerPoint) && hoursPerPoint > 0 ? hoursPerPoint : 1

const hourlyCategory = (
  index: number,
  length: number,
  now: Date,
  hoursPerPoint: number
) =>
  format(
    subHours(now, (length - index) * normalizeHoursPerPoint(hoursPerPoint)),
    'MM/dd h aaaa'
  )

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
  now: Date,
  hoursPerPoint: number
) =>
  sampleInterval === 'daily'
    ? dailyCategory(index, length, now)
    : hourlyCategory(index, length, now, hoursPerPoint)

/** Pure category builder — exported for unit tests. */
export const buildItemHistoryCategories = (
  sampleInterval: PriceQuantitySampleInterval,
  seriesLength: number,
  now: Date,
  hoursPerPoint = 1
) =>
  Array.from({ length: seriesLength }, (_, index) =>
    categoryForInterval(sampleInterval, index, seriesLength, now, hoursPerPoint)
  )

// Contextual `this` comes from Highcharts formatter types — module-level, not an SFC.
const createAxisLabelFormatter = (
  formatY: FormatNumberFn
): AxisLabelsFormatterCallbackFunction =>
  function () {
    return formatY(Number(this.value ?? 0))
  }

const createPointTooltipFormatter = (
  formatY: FormatNumberFn
): TooltipFormatterCallbackFunction =>
  function () {
    // Null samples are Highcharts gaps — do not format as 0 gold/qty.
    if (this.y == null || !Number.isFinite(this.y)) {
      return ''
    }
    return `<b>${formatY(this.y)}</b>`
  }

interface HighchartsReactProps {
  highcharts: object
  options: Options
}

interface ChartModules {
  Highcharts: object
  HighchartsReact: ComponentType<HighchartsReactProps>
}

interface HistoryLineChartProps {
  darkMode: boolean
  data: ChartSample[]
  chartTitle: string
  xCategories: string[]
  formatY: FormatNumberFn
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
        // Pass null through so Highcharts draws gaps (not 0).
        data,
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

export interface ItemHistoryChartsProps {
  /** Forever may include null gaps for missing daily prices. */
  priceTimeData: ChartSample[]
  quantityTimeData: ChartSample[]
  darkmode: boolean
  /** Retail item-data is hourly (or bi-hourly); Forever commodity history is daily (~14d). */
  sampleInterval?: PriceQuantitySampleInterval
  /**
   * Hours of wall-clock time per Retail sample index (hourly path only).
   * Forever daily charts ignore this. Retail every-other-hour series use 2.
   */
  hoursPerPoint?: number
  /** Price axis / tooltip formatter. Forever should pass copper-precision gold. */
  formatPrice?: FormatNumberFn
  formatQuantity?: FormatNumberFn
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
  hoursPerPoint = 1,
  formatPrice = formatDefaultNumber,
  formatQuantity = formatDefaultNumber
}: Readonly<ItemHistoryChartsProps>) {
  const [chartsLoaded, setChartsLoaded] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [mobileReady, setMobileReady] = useState(false)
  const [modules, setModules] = useState<ChartModules | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
      setMobileReady(true)
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)

    return () => {
      window.removeEventListener('resize', checkMobile)
    }
  }, [])

  const hasChartData = priceTimeData.length > 0 || quantityTimeData.length > 0
  const shouldShowButton = mobileReady && isMobile && !chartsLoaded
  const shouldLoadCharts =
    mobileReady && hasChartData && (!isMobile || chartsLoaded)

  useEffect(() => {
    if (!shouldLoadCharts || modules != null) return

    let cancelled = false
    setLoadError(false)
    void Promise.all([
      import('highcharts'),
      import('highcharts-react-official')
    ])
      .then(([highchartsMod, reactMod]) => {
        if (cancelled) return
        const highchartsExport = highchartsMod as {
          default?: object
        }
        const Highcharts = highchartsExport.default ?? highchartsMod
        setModules({
          Highcharts,
          HighchartsReact:
            reactMod.default as ComponentType<HighchartsReactProps>
        })
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [shouldLoadCharts, modules, loadAttempt])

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

  if (loadError) {
    return (
      <div className="my-8 text-center">
        <p className="mb-2 text-sm text-red-600 dark:text-red-400">
          Failed to load charts.
        </p>
        <button
          type="button"
          onClick={() => {
            setLoadError(false)
            setLoadAttempt((attempt) => attempt + 1)
          }}
          className="rounded bg-blue-500 px-4 py-2 font-bold text-white hover:bg-blue-700">
          Retry
        </button>
      </div>
    )
  }

  if (!shouldLoadCharts || modules == null) {
    return null
  }

  const now = new Date()
  const priceCategories = buildItemHistoryCategories(
    sampleInterval,
    priceTimeData.length,
    now,
    hoursPerPoint
  )
  const quantityCategories = buildItemHistoryCategories(
    sampleInterval,
    quantityTimeData.length,
    now,
    hoursPerPoint
  )

  return (
    <>
      {priceTimeData.length > 0 ? (
        <ContentContainer>
          <HistoryLineChart
            chartTitle="Price Over Time"
            darkMode={darkmode}
            data={priceTimeData}
            xCategories={priceCategories}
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
            xCategories={quantityCategories}
            formatY={formatQuantity}
            modules={modules}
          />
        </ContentContainer>
      ) : null}
    </>
  )
}
