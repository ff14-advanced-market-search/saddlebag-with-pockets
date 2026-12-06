import { useEffect, useState } from 'react'
import { Link, useNavigation } from '@remix-run/react'
import {
  ArrowDownTrayIcon,
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
  ChartBarSquareIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentIcon,
  LinkIcon
} from '@heroicons/react/24/outline'
import WeeklyPriceQuantityChart from '~/components/Charts/WeeklyPriceQuantityChart'
import EconomyReportDateControls from '~/components/WoW/EconomyReportDateControls'
import type { RetailEconomyReportItem } from '~/requests/WoW/EconomyReports'
import type { WoWServerRegion } from '~/requests/WoW/types'
import { useTypedSelector } from '~/redux/useTypedSelector'
import {
  formatEconomyReportWindowCopy,
  type EconomyReportMode
} from '~/utils/economyReportDateRange'
import { usePageStyledPdfExport } from '~/utils/pdf/usePageStyledPdfExport'
import {
  buildRetailEconomyReportPath,
  buildRetailItemDataHref,
  buildRetailMarketshareHref,
  formatRetailEconomyReportSummary,
  formatRetailGold,
  formatRetailPercentChange,
  formatRetailQuantity,
  formatRetailSaleRate,
  formatRetailSalesPerDay,
  getRetailRegionLabel,
  MIN_RETAIL_MOVER_DAILY_VOLUME_GOLD,
  MIN_RETAIL_MOVER_HISTORIC_PRICE_GOLD,
  RETAIL_ECONOMY_REPORT_HISTORY_DAYS,
  RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY,
  type RetailEconomyReport
} from '~/utils/WoW/economyReports'
import {
  getExpansionName,
  getLatestExpansionNumber
} from '~/utils/WoWFilters/expansions'

export interface RetailEconomyReportLoaderData {
  region: WoWServerRegion
  latestExpansionOnly?: boolean
  report?: RetailEconomyReport
  totalItemsEvaluated?: number
  exception?: string
  mode?: EconomyReportMode
  startDate?: string | null
  endDate?: string | null
  dateRangeSlug?: string | null
}

type CopyFeedback = 'link' | 'summary' | 'error' | null
type MoverTone = 'spiking' | 'crashing' | 'surplus' | 'shortage'

const REGION_OPTIONS: { code: WoWServerRegion; title: string }[] = [
  { code: 'NA', title: 'NA Region' },
  { code: 'EU', title: 'EU Region' }
]

const retailBlizzardAvgColumnLabel = (historyDays: number): string =>
  historyDays === 14 ? '2w Blizzard Avg' : `${historyDays}d Blizzard Avg`

const retailTableColumns = (
  historyDays: number
): { label: string; align: 'left' | 'right' }[] => [
  { label: '#', align: 'left' },
  { label: 'Item', align: 'left' },
  { label: 'Daily Gold Earned', align: 'right' },
  { label: 'Current Price', align: 'right' },
  { label: retailBlizzardAvgColumnLabel(historyDays), align: 'right' },
  { label: 'Price %', align: 'right' },
  { label: 'Quantity', align: 'right' },
  { label: 'Avg Quantity', align: 'right' },
  { label: 'Qty %', align: 'right' },
  { label: 'TSM Sale Rate', align: 'right' },
  { label: 'Est. Sales/Day', align: 'right' }
]

const MOVER_TONES: Record<
  MoverTone,
  { headerAccent: string; iconAccent: string; rising: boolean }
> = {
  spiking: {
    headerAccent:
      'border-emerald-200 bg-emerald-50/80 dark:border-emerald-900/70 dark:bg-emerald-950/40',
    iconAccent: 'text-emerald-600 dark:text-emerald-400',
    rising: true
  },
  crashing: {
    headerAccent:
      'border-red-200 bg-red-50/80 dark:border-red-900/70 dark:bg-red-950/40',
    iconAccent: 'text-red-600 dark:text-red-400',
    rising: false
  },
  surplus: {
    headerAccent:
      'border-sky-200 bg-sky-50/80 dark:border-sky-900/70 dark:bg-sky-950/40',
    iconAccent: 'text-sky-600 dark:text-sky-400',
    rising: true
  },
  shortage: {
    headerAccent:
      'border-violet-200 bg-violet-50/80 dark:border-violet-900/70 dark:bg-violet-950/40',
    iconAccent: 'text-violet-600 dark:text-violet-400',
    rising: false
  }
}

const getChangeToneClass = (delta: number): string => {
  if (delta > 0) {
    return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
  }
  if (delta < 0) {
    return 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300'
  }
  return 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-gray-200'
}

const GoldAmount = ({ value }: { value: number }) => (
  <span className="font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
    {formatRetailGold(value)}
  </span>
)

const ChangePill = ({
  percentChange,
  size
}: {
  percentChange: number
  size: 'sm' | 'md'
}) => {
  const sizing =
    size === 'md'
      ? 'shrink-0 self-start px-2.5 py-1 text-sm sm:self-center'
      : 'px-2 py-0.5 text-xs'
  return (
    <span
      className={`inline-flex rounded-full font-bold tabular-nums ${sizing} ${getChangeToneClass(
        percentChange
      )}`}>
      {formatRetailPercentChange(percentChange)}
    </span>
  )
}

const HistoryChart = ({
  item,
  darkMode
}: {
  item: RetailEconomyReportItem
  darkMode: boolean
}) => {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted || item.history.length === 0) {
    return null
  }

  // Retail economy history is hourly YYYYMMDDHH (~336 pts); chart auto-thins axis ticks.
  return (
    <div className="mt-2 rounded-md border border-slate-200/80 p-1 dark:border-slate-700/80">
      <WeeklyPriceQuantityChart
        weeklyData={item.history}
        darkMode={darkMode}
        itemName={item.itemName}
        height={280}
      />
    </div>
  )
}

const renderSaleRateMetric = (saleRate: number | undefined) => (
  <>
    <span className="text-gray-400 dark:text-gray-600">•</span>
    <span>{`Sale rate ${formatRetailSaleRate(saleRate)}`}</span>
  </>
)

const renderPriceMetrics = (item: RetailEconomyReportItem) => (
  <>
    <span className="inline-flex items-baseline gap-1">
      <GoldAmount value={item.historicPrice} />
      <span aria-hidden="true" className="text-gray-400">
        →
      </span>
      <GoldAmount value={item.minPrice} />
    </span>
    <span className="text-gray-400 dark:text-gray-600">•</span>
    <span className="inline-flex items-baseline gap-1">
      <GoldAmount value={item.currentMarketValue} />
      <span>/day</span>
    </span>
    <span className="text-gray-400 dark:text-gray-600">•</span>
    <span>{`${formatRetailSalesPerDay(item.salesPerDay)} sales/day`}</span>
    {renderSaleRateMetric(item.saleRate)}
    <span className="text-gray-400 dark:text-gray-600">•</span>
    <span>
      Qty {formatRetailQuantity(item.currentQuantity)} (avg{' '}
      {formatRetailQuantity(item.avgQuantity)},{' '}
      {formatRetailPercentChange(item.quantityPercentChange)})
    </span>
  </>
)

const renderQuantityMetrics = (item: RetailEconomyReportItem) => (
  <>
    <span>
      Qty {formatRetailQuantity(item.avgQuantity)} →{' '}
      {formatRetailQuantity(item.regionalQuantity)}
    </span>
    <span className="text-gray-400 dark:text-gray-600">•</span>
    <span className="inline-flex items-baseline gap-1">
      <GoldAmount value={item.currentMarketValue} />
      <span>/day</span>
    </span>
    <span className="text-gray-400 dark:text-gray-600">•</span>
    <span>{`${formatRetailSalesPerDay(item.salesPerDay)} sales/day`}</span>
    {renderSaleRateMetric(item.saleRate)}
  </>
)

const MoverCard = ({
  title,
  subtitle,
  items,
  tone,
  region,
  emptyText,
  darkMode,
  metricsKind,
  showCharts
}: {
  title: string
  subtitle: string
  items: RetailEconomyReportItem[]
  tone: MoverTone
  region: WoWServerRegion
  emptyText: string
  darkMode: boolean
  metricsKind: 'price' | 'quantity'
  showCharts: boolean
}) => {
  let toneStyles = MOVER_TONES.shortage
  if (tone === 'spiking') {
    toneStyles = MOVER_TONES.spiking
  } else if (tone === 'crashing') {
    toneStyles = MOVER_TONES.crashing
  } else if (tone === 'surplus') {
    toneStyles = MOVER_TONES.surplus
  }
  const { headerAccent, iconAccent, rising } = toneStyles
  const Icon = rising ? ArrowTrendingUpIcon : ArrowTrendingDownIcon

  return (
    <article className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <header className={`border-b px-4 py-3 ${headerAccent}`}>
        <div className="flex items-start gap-2">
          <Icon className={`mt-0.5 h-5 w-5 ${iconAccent}`} aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
              {title}
            </h2>
            <p className="mt-1 text-xs leading-snug text-slate-600 dark:text-slate-300">
              {subtitle}
            </p>
          </div>
        </div>
      </header>

      {items.length === 0 ? (
        <p className="px-4 py-5 text-sm text-slate-500 dark:text-slate-400">
          {emptyText}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {items.map((item, index) => {
            const percentChange =
              metricsKind === 'quantity'
                ? item.quantityPercentChange
                : item.percentChange
            const metrics =
              metricsKind === 'quantity'
                ? renderQuantityMetrics(item)
                : renderPriceMetrics(item)
            return (
              <li key={item.itemID} className="px-4 py-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-semibold tabular-nums text-slate-400 dark:text-slate-500">
                        {`#${index + 1}`}
                      </span>
                      <Link
                        to={buildRetailItemDataHref(item.itemID, region)}
                        className="truncate font-semibold text-blue-700 hover:underline dark:text-blue-400">
                        {item.itemName}
                      </Link>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {metrics}
                    </div>
                  </div>
                  <ChangePill percentChange={percentChange} size="md" />
                </div>
                {showCharts && item.history.length > 0 ? (
                  <HistoryChart item={item} darkMode={darkMode} />
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </article>
  )
}

const BiggestMarketsTable = ({
  markets,
  region,
  historyDays
}: {
  markets: readonly RetailEconomyReportItem[]
  region: WoWServerRegion
  historyDays: number
}) => (
  <section className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
    <div className="border-b border-blue-200 bg-blue-50/70 px-4 py-3 dark:border-blue-900/60 dark:bg-blue-950/30">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white">
        Top 10 Biggest Markets
      </h2>
      <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-300">
        {`Highest estimated daily gold earned (Current Min Price × Est. Daily Sales) among retail commodities with ≥ ${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY} est. sales/day and ≥ ${formatRetailGold(
          MIN_RETAIL_MOVER_DAILY_VOLUME_GOLD
        )} current daily gold volume. Historic avg is the ${historyDays}-day Blizzard commodity min price (Shortage Futures series).`}
      </p>
    </div>

    {markets.length === 0 ? (
      <p className="px-4 py-6 text-sm text-gray-500 dark:text-gray-400">
        No commodity market data available for this region right now.
      </p>
    ) : (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-slate-800">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-slate-800/70 dark:text-gray-400">
            <tr>
              {retailTableColumns(historyDays).map((col) => (
                <th
                  key={col.label}
                  scope="col"
                  className={`px-4 py-2.5 ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
            {markets.map((entry, idx) => (
              <tr
                key={entry.itemID}
                className="hover:bg-gray-50 dark:hover:bg-slate-800/40">
                <td className="whitespace-nowrap px-4 py-3 font-semibold text-gray-400 dark:text-gray-500 tabular-nums">
                  {idx + 1}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={buildRetailItemDataHref(entry.itemID, region)}
                      className="font-semibold text-blue-700 hover:underline dark:text-blue-400">
                      {entry.itemName}
                    </Link>
                    <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-slate-800 dark:text-gray-400">
                      Commodity
                    </span>
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <GoldAmount value={entry.currentMarketValue} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <GoldAmount value={entry.minPrice} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <GoldAmount value={entry.historicPrice} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <ChangePill percentChange={entry.percentChange} size="sm" />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-gray-700 dark:text-gray-200 tabular-nums">
                  {formatRetailQuantity(entry.currentQuantity)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-gray-700 dark:text-gray-200 tabular-nums">
                  {formatRetailQuantity(entry.avgQuantity)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <ChangePill
                    percentChange={entry.quantityPercentChange}
                    size="sm"
                  />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-gray-700 dark:text-gray-200 tabular-nums">
                  {formatRetailSaleRate(entry.saleRate)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-gray-700 dark:text-gray-200 tabular-nums">
                  {formatRetailSalesPerDay(entry.salesPerDay)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </section>
)

const RetailReportHeaderActions = ({
  clipboardState,
  hasReport,
  isExportingPdf,
  pendingLoad,
  fullMarketshareUrl,
  onCopyLink,
  onCopySummary,
  onDownloadPdf
}: {
  clipboardState: CopyFeedback
  hasReport: boolean
  isExportingPdf: boolean
  pendingLoad: boolean
  fullMarketshareUrl: string
  onCopyLink: () => void
  onCopySummary: () => void
  onDownloadPdf: () => void
}) => (
  <div data-pdf-exclude="true" className="flex flex-wrap items-center gap-2">
    <button
      type="button"
      onClick={onCopyLink}
      className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700">
      <LinkIcon className="h-4 w-4" aria-hidden="true" />
      {clipboardState === 'link' ? 'Link Copied!' : 'Copy Link'}
    </button>
    {hasReport ? (
      <>
        <button
          type="button"
          onClick={onCopySummary}
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
          {clipboardState === 'summary' ? (
            <ClipboardDocumentCheckIcon
              className="h-4 w-4"
              aria-hidden="true"
            />
          ) : (
            <ClipboardDocumentIcon className="h-4 w-4" aria-hidden="true" />
          )}
          {clipboardState === 'summary' ? 'Summary Copied!' : 'Copy Summary'}
        </button>
        <button
          type="button"
          onClick={onDownloadPdf}
          disabled={isExportingPdf || pendingLoad}
          aria-busy={isExportingPdf}
          className="inline-flex items-center gap-1.5 rounded-md border border-blue-600 bg-white px-3 py-1.5 text-sm font-semibold text-blue-700 shadow-sm hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-blue-500 dark:bg-slate-800 dark:text-blue-300 dark:hover:bg-slate-700">
          <ArrowDownTrayIcon className="h-4 w-4" aria-hidden="true" />
          {isExportingPdf ? 'Generating PDF...' : 'Download PDF'}
        </button>
      </>
    ) : null}
    <Link
      to={fullMarketshareUrl}
      className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700">
      <ChartBarSquareIcon className="h-4 w-4" aria-hidden="true" />
      Full Retail Marketshare
    </Link>
  </div>
)

const RetailEconomyReportView = ({
  data
}: {
  data: RetailEconomyReportLoaderData
}) => {
  const { darkmode } = useTypedSelector((state) => state.user)
  const { state: navState } = useNavigation()
  const pendingLoad = navState === 'loading'
  const [clipboardState, setClipboardState] = useState<CopyFeedback>(null)
  const [showPriceQuantityCharts, setShowPriceQuantityCharts] = useState(false)
  const mode: EconomyReportMode = data.mode ?? 'live'
  const dateRangeSlug = data.dateRangeSlug ?? null
  const { reportRef, isExportingPdf, pdfError, triggerPdfExport } =
    usePageStyledPdfExport({
      identityKey: `${data.region}:${dateRangeSlug ?? 'live'}:${
        data.latestExpansionOnly ? 'latest' : 'all'
      }`,
      report: data.report,
      isLoading: pendingLoad
    })

  useEffect(() => {
    if (!clipboardState) return
    const handle = setTimeout(() => setClipboardState(null), 2500)
    return () => clearTimeout(handle)
  }, [clipboardState])

  const regionTitle = getRetailRegionLabel(data.region)
  // Default ON when loader omits the flag (matches API/FE defaults).
  const latestExpansionOnly = data.latestExpansionOnly !== false
  const latestExpansionNumber = getLatestExpansionNumber()
  const latestExpansionLabel = getExpansionName(latestExpansionNumber)
  const canonicalPath = buildRetailEconomyReportPath(
    data.region,
    dateRangeSlug,
    latestExpansionOnly
  )
  const liveReportPath = buildRetailEconomyReportPath(
    data.region,
    null,
    latestExpansionOnly
  )
  const fullMarketshareUrl = buildRetailMarketshareHref(data.region)
  const days = data.report?.historyDays || RETAIL_ECONOMY_REPORT_HISTORY_DAYS
  const windowCopy = formatEconomyReportWindowCopy({
    mode,
    startDate: data.startDate,
    endDate: data.endDate,
    historyDays: days,
    liveSuffix: 'Blizzard commodity AH history'
  })

  const resolveShareUrl = () => {
    const base =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://saddlebagexchange.com'
    return `${base}${canonicalPath}`
  }

  const writeToClipboard = async (
    payload: string,
    mode: 'link' | 'summary'
  ) => {
    const clipboardApi =
      typeof navigator !== 'undefined' ? navigator.clipboard : undefined
    if (!clipboardApi || typeof clipboardApi.writeText !== 'function') {
      setClipboardState('error')
      return
    }
    try {
      await clipboardApi.writeText(payload)
      setClipboardState(mode)
    } catch {
      setClipboardState('error')
    }
  }

  const onCopySummary = () => {
    if (!data.report) return
    const summaryText = formatRetailEconomyReportSummary({
      region: data.region,
      report: data.report,
      shareUrl: resolveShareUrl(),
      mode,
      startDate: data.startDate,
      endDate: data.endDate
    })
    void writeToClipboard(summaryText, 'summary')
  }

  const onExportPdf = () => {
    const capturedRegion = data.region
    const capturedSourceUrl = resolveShareUrl()
    triggerPdfExport(async (element, shouldCancel) => {
      const { downloadRetailEconomyReportPdf } = await import(
        '~/utils/WoW/economyReportPdf.client'
      )
      if (shouldCancel()) {
        return
      }
      await downloadRetailEconomyReportPdf({
        element,
        region: capturedRegion,
        sourceUrl: capturedSourceUrl,
        shouldCancel
      })
    })
  }

  return (
    <div ref={reportRef} className="mx-auto max-w-6xl space-y-6 pb-8">
      <header className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
              WoW Retail Commodities Economy Reports
            </h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Biggest gold markets plus price and quantity movers for{' '}
              <span className="font-semibold text-blue-700 dark:text-blue-400">
                {`${regionTitle} Commodities`}
              </span>{' '}
              {`(${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day), compared to ${windowCopy}.`}
            </p>
          </div>

          <RetailReportHeaderActions
            clipboardState={clipboardState}
            hasReport={Boolean(data.report)}
            isExportingPdf={isExportingPdf}
            pendingLoad={pendingLoad}
            fullMarketshareUrl={fullMarketshareUrl}
            onCopyLink={() => void writeToClipboard(resolveShareUrl(), 'link')}
            onCopySummary={onCopySummary}
            onDownloadPdf={onExportPdf}
          />
        </div>

        {clipboardState === 'error' ? (
          <p
            data-pdf-exclude="true"
            className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
            Clipboard access failed in this browser context.
          </p>
        ) : null}

        {pdfError ? (
          <p
            role="alert"
            data-pdf-exclude="true"
            className="mt-2 text-xs text-red-600 dark:text-red-400">
            {pdfError}
          </p>
        ) : null}

        <nav
          aria-label="Region selector"
          data-pdf-exclude="true"
          className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-gray-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Region
            </span>
            <div className="flex gap-1">
              {REGION_OPTIONS.map(({ code, title }) => {
                const selected = data.region === code
                const stateClasses = selected
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700'
                return (
                  <Link
                    key={code}
                    to={buildRetailEconomyReportPath(
                      code,
                      dateRangeSlug,
                      latestExpansionOnly
                    )}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${stateClasses}`}>
                    {title}
                  </Link>
                )
              })}
            </div>
          </div>

          <Link
            to={buildRetailEconomyReportPath(
              data.region,
              dateRangeSlug,
              !latestExpansionOnly
            )}
            aria-label={
              latestExpansionOnly
                ? `Latest expansion only: on (${latestExpansionLabel}). Switch to all expansions.`
                : `Latest expansion only: off. Switch to ${latestExpansionLabel} only.`
            }
            title={
              latestExpansionOnly
                ? `Showing ${latestExpansionLabel} only (wow_patchNumber ${latestExpansionNumber}). Click to include all expansions.`
                : `Showing all expansions. Click to limit to ${latestExpansionLabel} (wow_patchNumber ${latestExpansionNumber}).`
            }
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
              latestExpansionOnly
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700'
            }`}>
            Latest expansion only
          </Link>

          <button
            type="button"
            aria-pressed={showPriceQuantityCharts}
            onClick={() => {
              setShowPriceQuantityCharts((current) => !current)
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
              showPriceQuantityCharts
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700'
            }`}>
            <ChartBarSquareIcon className="h-4 w-4" aria-hidden="true" />
            Show price vs quantity charts
          </button>

          <span className="text-xs text-gray-500 dark:text-gray-400">
            {latestExpansionOnly
              ? `${latestExpansionLabel} commodities only (Shortage Futures Blizzard history)`
              : 'Region-wide retail commodities (Shortage Futures Blizzard history)'}
          </span>

          {pendingLoad ? (
            <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
              Loading commodity data...
            </span>
          ) : null}
        </nav>

        <EconomyReportDateControls
          mode={mode}
          reportDate={data.endDate}
          windowStartDate={data.startDate}
          livePath={liveReportPath}
          exception={data.exception}
        />
      </header>

      {data.report ? (
        <div className={pendingLoad ? 'opacity-60 transition-opacity' : ''}>
          {(
            [
              {
                key: 'price',
                cards: [
                  {
                    title: 'Top 5 Spiking',
                    subtitle: `Active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) rising the most vs ${days}-day Blizzard commodity min price`,
                    items: data.report.topSpiking,
                    tone: 'spiking' as const,
                    emptyText: `No active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) are spiking vs the last ${days} days of Blizzard prices right now.`,
                    metricsKind: 'price' as const
                  },
                  {
                    title: 'Top 5 Crashing',
                    subtitle: `Active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) dropping the most vs ${days}-day Blizzard commodity min price`,
                    items: data.report.topCrashing,
                    tone: 'crashing' as const,
                    emptyText: `No active commodities (${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY}+ est. sales/day) are crashing vs the last ${days} days of Blizzard prices right now.`,
                    metricsKind: 'price' as const
                  }
                ]
              },
              {
                key: 'quantity',
                cards: [
                  {
                    title: 'Top 5 Quantity Surplus',
                    subtitle: `Regional supply rising fastest vs ${days}-day Blizzard average — surplus that may pressure prices down`,
                    items: data.report.topQuantitySurplus,
                    tone: 'surplus' as const,
                    emptyText: `No active commodities show a clear quantity surplus vs the last ${days} days right now.`,
                    metricsKind: 'quantity' as const
                  },
                  {
                    title: 'Top 5 Quantity Shortage',
                    subtitle: `Regional supply falling fastest vs ${days}-day Blizzard average — shortages that may lift prices soon`,
                    items: data.report.topQuantityShortage,
                    tone: 'shortage' as const,
                    emptyText: `No active commodities show a clear quantity shortage vs the last ${days} days right now.`,
                    metricsKind: 'quantity' as const
                  }
                ]
              }
            ] as const
          ).map((group, groupIndex) => (
            <div
              key={group.key}
              className={`grid grid-cols-1 gap-6 lg:grid-cols-2${
                groupIndex > 0 ? ' mt-6' : ''
              }`}>
              {group.cards.map((card) => (
                <MoverCard
                  key={card.title}
                  title={card.title}
                  subtitle={card.subtitle}
                  items={card.items}
                  tone={card.tone}
                  region={data.region}
                  emptyText={card.emptyText}
                  darkMode={darkmode}
                  metricsKind={card.metricsKind}
                  showCharts={showPriceQuantityCharts}
                />
              ))}
            </div>
          ))}

          <BiggestMarketsTable
            markets={data.report.topMarkets}
            region={data.region}
            historyDays={days}
          />

          <footer className="mt-6 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-xs text-gray-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-gray-400">
            {`Computed from ${
              data.totalItemsEvaluated ?? data.report.totalItemsEvaluated
            } region-wide retail commodities matching ≥ ${RETAIL_ECONOMY_REPORT_MIN_SALES_PER_DAY} est. sales/day on ${regionTitle}. ${
              mode === 'historical' && data.startDate && data.endDate
                ? `Price crashing/spiking and quantity surplus/shortage compare end-of-range AH values to the ${days}-day Blizzard commodity history for ${data.startDate} → ${data.endDate} UTC (same series as Commodity Shortage Futures).`
                : `Price crashing/spiking and quantity surplus/shortage compare live AH data to the last ${days} days of Blizzard commodity history (same series as Commodity Shortage Futures).`
            } Activity filters still use regional TSM sale rates. Top movers also require ≥ ${formatRetailGold(
              MIN_RETAIL_MOVER_HISTORIC_PRICE_GOLD
            )} Blizzard historic price and ≥ ${formatRetailGold(
              MIN_RETAIL_MOVER_DAILY_VOLUME_GOLD
            )} current daily gold volume.`}
          </footer>
        </div>
      ) : null}
    </div>
  )
}

export default RetailEconomyReportView
